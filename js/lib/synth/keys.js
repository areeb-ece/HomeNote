// Keys: eight partials, each a little sharper than a whole multiple and dying sooner than the
// one below, with a short puff of noise for the hammer.

import { biquad } from "./string.js";

const STRETCH = 0.00008;

export function renderKeys(hz, length, sampleRate, rng) {
  const out = new Float32Array(length);
  const tau = Math.min(2.5, Math.max(0.35, 1.6 * Math.sqrt(220 / hz)));
  for (let n = 1; n <= 8; n++) {
    // Divided by the first partial's stretch, so the fundamental is exact.
    const f = n * hz * Math.sqrt((1 + STRETCH * n * n) / (1 + STRETCH));
    if (f > sampleRate * 0.45) break;
    const w = (2 * Math.PI * f) / sampleRate, r = Math.exp(-(1 + 0.45 * (n - 1)) / (tau * sampleRate));
    const k1 = 2 * r * Math.cos(w), k2 = r * r;
    // A decaying sine by recursion: no sine call per sample.
    let y2 = 0, y1 = (r * Math.sin(w)) / n ** 1.3;
    for (let i = 1; i < length; i++) {
      out[i] += y1;
      const y = k1 * y1 - k2 * y2;
      y2 = y1; y1 = y;
    }
  }
  const hammer = new Float32Array(Math.min(length, Math.round(sampleRate * 0.02)));
  const fall = Math.exp(-1 / (sampleRate * 0.004));
  for (let i = 0, a = 0.5; i < hammer.length; i++, a *= fall) hammer[i] = a * (2 * rng.next() - 1);
  biquad(hammer, "bandpass", Math.max(1200, hz * 4), 0.8, sampleRate);
  for (let i = 0; i < hammer.length; i++) out[i] += hammer[i];
  return out;
}
