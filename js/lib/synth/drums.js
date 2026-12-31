// Unpitched sounds. Clicks and taps are bursts of noise through wide band-passes, because they
// may sound before the day's cold note check and so must not suggest a note.

import { biquad } from "./string.js";

// Noise that dies away with time constant `tau` seconds.
function burst(length, tau, sampleRate, rng) {
  const out = new Float32Array(length), fall = Math.exp(-1 / (tau * sampleRate));
  for (let i = 0, a = 1; i < length; i++, a *= fall) out[i] = a * (2 * rng.next() - 1);
  return out;
}

function addScaled(out, part, amount) {
  let peak = 1e-9;
  for (let i = 0; i < part.length; i++) peak = Math.max(peak, Math.abs(part[i]));
  for (let i = 0; i < Math.min(out.length, part.length); i++) out[i] += (part[i] * amount) / peak;
}

// Peak to 1, scaled to `level`, with a half-millisecond fade in and a fade to zero at the end.
function finish(buf, level, sampleRate) {
  let peak = 1e-9;
  for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i]));
  const rise = Math.round(sampleRate * 0.0005), tail = Math.round(buf.length * 0.25);
  for (let i = 0; i < buf.length; i++) {
    const left = buf.length - 1 - i;
    buf[i] *= (level / peak) * Math.min(1, i / rise) * Math.min(1, left / tail);
  }
  return buf;
}

// A band of noise: [centre Hz, Q, decay seconds, amount].
function bands(seconds, list, level, sampleRate, rng) {
  const out = new Float32Array(Math.round(seconds * sampleRate));
  for (const [hz, q, tau, amount] of list) addScaled(out, biquad(burst(out.length, tau, sampleRate, rng), "bandpass", hz, q, sampleRate), amount);
  return finish(out, level, sampleRate);
}

// A sine sliding from `from` to `to` Hz, dying with time constant `tau`.
function thump(length, from, to, slide, tau, sampleRate) {
  const out = new Float32Array(length);
  for (let i = 0, phase = 0; i < length; i++) {
    const t = i / sampleRate;
    out[i] = Math.exp(-t / tau) * Math.sin(phase);
    phase += (2 * Math.PI * (to + (from - to) * Math.exp(-t / slide))) / sampleRate;
  }
  return out;
}

function hat(seconds, tau, level, sampleRate, rng) {
  const out = burst(Math.round(seconds * sampleRate), tau, sampleRate, rng);
  biquad(out, "highpass", 7000, 0.7, sampleRate);
  biquad(out, "highpass", 7000, 0.7, sampleRate);
  return finish(out, level, sampleRate);
}

const PINK_SECONDS = 4, SEAM_SECONDS = 0.25, PINK_RMS = 0.1;

function pinkNoise(sampleRate, rng) {
  const length = Math.round(PINK_SECONDS * sampleRate), seam = Math.round(SEAM_SECONDS * sampleRate);
  const warm = Math.round(0.2 * sampleRate), raw = new Float32Array(warm + length + seam);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < raw.length; i++) {
    const white = 2 * rng.next() - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    raw[i] = b0 + b1 + b2 + white * 0.1848;
  }
  biquad(raw, "highpass", 40, 0.7, sampleRate);
  const out = raw.slice(warm, warm + length);
  // The samples that would follow the last one are faded into the start, so the loop has no seam.
  for (let i = 0; i < seam; i++) {
    const a = (Math.PI / 2) * (i / seam);
    out[i] = out[i] * Math.sin(a) + raw[warm + length + i] * Math.cos(a);
  }
  let sum = 0;
  for (let i = 0; i < length; i++) sum += out[i] * out[i];
  const gain = PINK_RMS / Math.sqrt(sum / length);
  for (let i = 0; i < length; i++) out[i] = Math.max(-0.9, Math.min(0.9, out[i] * gain));
  return out;
}

const tap = (level, bright) => (sr, rng) =>
  bands(0.06, [[750 * bright, 1.3, 0.008, 1], [1700 * bright, 1.5, 0.004, 0.6 * bright], [320, 1, 0.006, 0.4]], level, sr, rng);

const HITS = {
  click: (sr, rng) => bands(0.025, [[2600, 1.4, 0.0028, 1]], 0.55, sr, rng),
  clickAccent: (sr, rng) => bands(0.03, [[3600, 1.4, 0.0035, 1], [1800, 1.2, 0.003, 0.5]], 0.85, sr, rng),
  tap: tap(0.6, 1),
  tapAccent: tap(0.85, 1.2),
  tapSoft: tap(0.28, 0.85),
  kick(sr, rng) {
    const out = thump(Math.round(0.35 * sr), 150, 48, 0.035, 0.09, sr);
    addScaled(out, biquad(burst(Math.round(0.02 * sr), 0.003, sr, rng), "lowpass", 2500, 0.7, sr), 0.25);
    return finish(out, 0.9, sr);
  },
  snare(sr, rng) {
    const out = new Float32Array(Math.round(0.25 * sr));
    addScaled(out, biquad(burst(out.length, 0.05, sr, rng), "highpass", 1500, 0.7, sr), 0.9);
    addScaled(out, thump(out.length, 230, 180, 0.02, 0.03, sr), 0.35);
    addScaled(out, thump(out.length, 400, 330, 0.02, 0.02, sr), 0.2);
    return finish(out, 0.7, sr);
  },
  hat: (sr, rng) => hat(0.09, 0.018, 0.35, sr, rng),
  hatOpen: (sr, rng) => hat(0.45, 0.11, 0.35, sr, rng),
  noise: pinkNoise,
};

export function renderDrum(kind, sampleRate, rng) {
  if (!Object.hasOwn(HITS, kind)) throw new RangeError(`There is no hit "${kind}"`);
  return HITS[kind](sampleRate, rng);
}
