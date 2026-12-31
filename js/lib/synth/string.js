// Plucked strings: a delay line one period long with a gentle low-pass in the loop. The delay
// the filter adds, and the fraction of a sample left over, are both accounted for exactly at the
// fundamental, so the note is in tune. Also the filters the other voices share, and the
// distortion of the driven guitar.

/**
 * A second-order filter, run over `buf` in place (the usual "cookbook" coefficients).
 * @param {"lowpass"|"highpass"|"bandpass"|"peaking"} type gain (dB) counts for peaking only
 */
export function biquad(buf, type, freq, q, sampleRate, gain = 0) {
  const w = (2 * Math.PI * Math.min(freq, sampleRate * 0.45)) / sampleRate;
  const cos = Math.cos(w), alpha = Math.sin(w) / (2 * q), A = 10 ** (gain / 40);
  let b0, b1, b2, a0 = 1 + alpha, a2 = 1 - alpha;
  if (type === "lowpass") { b1 = 1 - cos; b0 = b2 = b1 / 2; }
  else if (type === "highpass") { b1 = -(1 + cos); b0 = b2 = -b1 / 2; }
  else if (type === "bandpass") { b0 = alpha; b1 = 0; b2 = -alpha; }
  else { b0 = 1 + alpha * A; b1 = -2 * cos; b2 = 1 - alpha * A; a0 = 1 + alpha / A; a2 = 1 - alpha / A; }
  const c0 = b0 / a0, c1 = b1 / a0, c2 = b2 / a0, d1 = (-2 * cos) / a0, d2 = a2 / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i], y = c0 * x + c1 * x1 + c2 * x2 - d1 * y1 - d2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    buf[i] = y;
  }
  return buf;
}

// t60: seconds to fall 60 dB at `ref` Hz, shorter the higher the note. stretch: how much the
// loop dulls each pass (0.5 is darkest). pick: where along the string it is plucked. hard: the
// low-pass on the pluck itself. body: one resonance, [Hz, dB].
const KINDS = {
  guitar: { t60: 6, ref: 82, slope: 0.4, stretch: 0.2, pick: 0.13, hard: 5000, noise: 0.5, body: [210, 2.5] },
  driven: { t60: 7, ref: 82, slope: 0.4, stretch: 0.3, pick: 0.17, hard: 3000, noise: 0.3, body: null },
  bass: { t60: 6, ref: 55, slope: 0.4, stretch: 0.5, pick: 0.22, hard: 900, noise: 0.35, body: [95, 3] },
};

/** One plucked string, `length` samples, not yet levelled. */
export function renderString(kind, hz, length, sampleRate, rng) {
  const k = KINDS[kind], period = sampleRate / hz, w = (2 * Math.PI) / period, s = k.stretch;
  const lpDelay = Math.atan2(s * Math.sin(w), 1 - s + s * Math.cos(w)) / w;
  const lpGain = Math.hypot(1 - s + s * Math.cos(w), s * Math.sin(w));
  const n = Math.floor(period - lpDelay - 0.1), d = period - lpDelay - n;
  // All-pass whose phase delay at the fundamental is exactly d samples.
  const c = Math.sin(((1 - d) * w) / 2) / Math.sin(((1 + d) * w) / 2);
  const t60 = k.t60 * (k.ref / hz) ** k.slope;
  const g = Math.min(0.99999, 10 ** (-3 / (t60 * hz)) / lpGain);

  // The pluck: one period of the string's speed (a pulse as wide as the pick position, which
  // keeps the fundamental strong) plus noise through the same comb, then rounded off.
  const len = Math.round(period), at = Math.max(1, Math.round(len * k.pick));
  const raw = new Float32Array(len), exc = new Float32Array(len);
  for (let i = 0; i < len; i++) raw[i] = 2 * rng.next() - 1;
  for (let i = 0; i < len; i++) exc[i] = (i < at ? 1 - at / len : -at / len) + k.noise * (raw[i] - raw[(i - at + len) % len]);
  const a = Math.exp((-2 * Math.PI * k.hard) / sampleRate);
  let y = 0, mean = 0;
  // Twice round, so the filter has no start-up step inside the period.
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < len; i++) { y = (1 - a) * exc[i] + a * y; if (pass) raw[i] = y; }
  for (let i = 0; i < len; i++) mean += raw[i] / len;
  for (let i = 0; i < len; i++) raw[i] -= mean;

  const out = new Float32Array(length), line = new Float64Array(n);
  let p = 0, last = 0, apIn = 0, apOut = 0;
  for (let i = 0; i < length; i++) {
    const x = line[p], low = (1 - s) * x + s * last;
    last = x;
    apOut = c * (low - apOut) + apIn;
    apIn = low;
    const v = (i < len ? raw[i] : 0) + g * apOut;
    line[p] = out[i] = v;
    if (++p === n) p = 0;
  }
  if (k.body) biquad(out, "peaking", k.body[0], 1.2, sampleRate, k.body[1]);
  return out;
}

const DRIVE = 6, BIAS = 0.15, CABINET = 4800;

/**
 * Soft clipping then a cabinet-like low-pass, on strings already mixed together. Runs at twice
 * the sample rate so the clipping folds back less. Changes `buf` in place.
 */
export function drive(buf, sampleRate) {
  let peak = 1e-9;
  for (let i = 0, end = Math.min(buf.length, Math.ceil(sampleRate * 0.1)); i < end; i++) peak = Math.max(peak, Math.abs(buf[i]));
  const gain = DRIVE / peak, rest = Math.tanh(BIAS), up = new Float32Array(buf.length * 2);
  let last = 0;
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i];
    up[2 * i] = Math.tanh((gain * (last + x)) / 2 + BIAS) - rest;
    up[2 * i + 1] = Math.tanh(gain * x + BIAS) - rest;
    last = x;
  }
  // Fourth-order Butterworth.
  biquad(up, "lowpass", CABINET, 0.5412, sampleRate * 2);
  biquad(up, "lowpass", CABINET, 1.3066, sampleRate * 2);
  for (let i = 0; i < buf.length; i++) buf[i] = up[2 * i + 1];
  return buf;
}
