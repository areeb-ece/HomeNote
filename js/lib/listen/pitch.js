// The pitch of one frame of sound, by the McLeod method: compare the frame with a delayed copy
// of itself (the normalised square difference), and take the shortest delay that matches nearly
// as well as the best one. A second-order low-pass goes first, so that sharp edges don't make
// the match depend on where the samples happen to fall.

const MIN_HZ = 70, MAX_HZ = 1400, SLACK = 1.02, FLOOR_DB = -50, LOWPASS_HZ = 2500;
// How far under the best match a shorter delay may be and still count. Small for a clean note,
// so a weak fundamental isn't heard an octave up; wider as the signal gets rougher.
const MARGIN = 0.012, ROUGH = 0.5;

let signal = new Float64Array(4096), nsdf = new Float64Array(1024);

// Removes the mean, filters, and returns the RMS of the unfiltered frame.
function prepare(samples, sampleRate) {
  const n = samples.length;
  let mean = 0, power = 0;
  for (let i = 0; i < n; i++) mean += samples[i];
  mean /= n;
  const w = (2 * Math.PI * LOWPASS_HZ) / sampleRate, cos = Math.cos(w), alpha = Math.sin(w) * Math.SQRT1_2;
  const b = (1 - cos) / 2 / (1 + alpha), a1 = (-2 * cos) / (1 + alpha), a2 = (1 - alpha) / (1 + alpha);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n; i++) {
    const x = samples[i] - mean;
    power += x * x;
    const y = b * (x + 2 * x1 + x2) - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    signal[i] = y;
  }
  return Math.sqrt(power / n);
}

// nsdf[t] = 2 sum(x[i] x[i+t]) / sum(x[i]^2 + x[i+t]^2), over a window of fixed length.
function compare(window, lags) {
  const x = signal;
  let head = 0;
  for (let i = 0; i < window; i++) head += x[i] * x[i];
  let tail = head;
  for (let t = 1; t <= lags; t++) {
    tail += x[t + window - 1] * x[t + window - 1] - x[t - 1] * x[t - 1];
    let r0 = 0, r1 = 0, r2 = 0, r3 = 0, i = 0;
    for (; i + 3 < window; i += 4) {
      r0 += x[i] * x[i + t];
      r1 += x[i + 1] * x[i + 1 + t];
      r2 += x[i + 2] * x[i + 2 + t];
      r3 += x[i + 3] * x[i + 3 + t];
    }
    for (; i < window; i++) r0 += x[i] * x[i + t];
    nsdf[t] = head + tail > 0 ? (2 * (r0 + r1 + r2 + r3)) / (head + tail) : 0;
  }
}

// The top of the parabola through a peak and its neighbours: [delay, height].
function vertex(t) {
  const a = nsdf[t - 1], b = nsdf[t], c = nsdf[t + 1], bend = a - 2 * b + c;
  if (!(bend < 0)) return [t, b];
  const shift = (a - c) / (2 * bend);
  return [t + shift, b - ((a - c) * shift) / 4];
}

/**
 * @param {Float32Array} samples one frame, normally 4096 long
 * @returns {{ hz: number|null, clarity: number, db: number }} clarity is 0 to 1; trust hz from
 *   about 0.9 up. hz is null for silence or when nothing from 70 to 1400 Hz repeats.
 */
export function detectPitch(samples, sampleRate) {
  const n = samples.length;
  if (signal.length < n) signal = new Float64Array(n);
  const db = n ? 20 * Math.log10(prepare(samples, sampleRate) || 1e-10) : -200;
  const none = { hz: null, clarity: 0, db };
  const lags = Math.min(Math.ceil((sampleRate / MIN_HZ) * SLACK) + 1, n >> 1);
  if (!(db >= FLOOR_DB) || lags < 4) return none;
  if (nsdf.length <= lags) nsdf = new Float64Array(lags + 1);
  compare(n - lags, lags);

  // One candidate for each stretch above zero, after the stretch that starts at no delay.
  const peaks = [];
  let t = 1;
  while (t < lags && nsdf[t] > 0) t++;
  let top = 0;
  for (; t < lags; t++) {
    const inside = nsdf[t] > 0;
    if (inside && nsdf[t] > nsdf[t - 1] && nsdf[t] >= nsdf[t + 1] && (!top || nsdf[t] > nsdf[top])) top = t;
    if (top && (!inside || t === lags - 1)) { peaks.push(vertex(top)); top = 0; }
  }
  let best = 0;
  for (const [, height] of peaks) best = Math.max(best, height);
  if (!(best > 0)) return none;
  const enough = best - MARGIN - ROUGH * Math.max(0, 1 - best);
  const [delay, height] = peaks.find((p) => p[1] >= enough);
  const hz = sampleRate / delay;
  if (hz < MIN_HZ / SLACK || hz > MAX_HZ * SLACK) return none;
  return { hz, clarity: Math.min(1, Math.max(0, height)), db };
}
