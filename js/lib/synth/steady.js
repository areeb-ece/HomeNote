// The sounds that hold: organ, pad and flute. No vibrato anywhere, so the pitch stays measurable.

import { biquad } from "./string.js";

// Adds a sine of amplitude `amp` at `hz` to `out`, by recursion.
function addSine(out, hz, amp, sampleRate) {
  if (hz > sampleRate * 0.45) return;
  const w = (2 * Math.PI * hz) / sampleRate, k = 2 * Math.cos(w);
  let y2 = -amp * Math.sin(w), y1 = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] += y1;
    const y = k * y1 - y2;
    y2 = y1; y1 = y;
  }
}

const ORGAN = [[1, 1], [2, 0.5], [3, 0.3], [4, 0.2], [6, 0.12]];

export function renderOrgan(hz, length, sampleRate) {
  const out = new Float32Array(length);
  for (const [n, amp] of ORGAN) addSine(out, n * hz, amp, sampleRate);
  return out;
}

// The step of a sawtooth smoothed over one sample each side (PolyBLEP), against aliasing.
function blep(t, dt) {
  if (t < dt) { const x = t / dt; return x + x - x * x - 1; }
  if (t > 1 - dt) { const x = (t - 1) / dt; return x * x + x + x + 1; }
  return 0;
}

export function renderPad(hz, length, sampleRate, rng) {
  // Two saws a few cents apart, but never beating faster than 1.2 Hz, and unequal so the
  // fundamental can't cancel.
  const beat = Math.min(1.2, hz * 0.0046);
  const d1 = (hz - 0.4 * beat) / sampleRate, d2 = (hz + 0.6 * beat) / sampleRate;
  const out = new Float32Array(length);
  let p1 = 0.5, p2 = 0.5 + 0.05 * (rng.next() - 0.5);
  for (let i = 0; i < length; i++) {
    out[i] = 2 * p1 - 1 - blep(p1, d1) + 0.66 * (2 * p2 - 1 - blep(p2, d2));
    if ((p1 += d1) >= 1) p1 -= 1;
    if ((p2 += d2) >= 1) p2 -= 1;
  }
  return biquad(out, "lowpass", Math.min(4500, Math.max(900, hz * 3.5)), 0.7, sampleRate);
}

export function renderFlute(hz, length, sampleRate, rng) {
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) out[i] = 2 * rng.next() - 1;
  biquad(out, "bandpass", Math.max(900, hz * 2), 1, sampleRate);
  for (let i = 0; i < length; i++) out[i] *= 0.05;
  addSine(out, hz, 1, sampleRate);
  addSine(out, 2 * hz, 0.12, sampleRate);
  return out;
}
