// The detector, on waves made here, so that it and the renderer can't share a mistake.
import test from "node:test";
import assert from "node:assert/strict";
import { detectPitch } from "../js/lib/listen/pitch.js";

const N = 4096, RATES = [44100, 48000];
// Every half step from D2 (73.4 Hz) to F6 (1396.9 Hz).
const PITCHES = Array.from({ length: 52 }, (_, i) => 440 * 2 ** ((38 + i - 69) / 12));
const off = (got, want) => 1200 * Math.log2(got / want);

function random(seed) {
  let s = seed;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const frame = (f) => Float32Array.from({ length: N }, (_, i) => f(i));
/** Harmonics as [number, amplitude], those above Nyquist left out. */
const additive = (hz, rate, parts, phase = 0.3) => {
  const used = parts.filter(([k]) => k * hz < rate / 2);
  const total = used.reduce((a, [, amp]) => a + amp, 0);
  return frame((i) => used.reduce((a, [k, amp]) => a + amp * Math.sin(2 * Math.PI * k * hz * (i / rate) + phase * k), 0) * (0.5 / total));
};
const series = (from, to, amp) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, amp(from + i)]);
const WAVES = {
  sine: (hz, rate) => additive(hz, rate, [[1, 1]]),
  "naive saw": (hz, rate) => frame((i) => 0.4 * (2 * ((i * hz / rate + 0.1) % 1) - 1)),
  "band-limited saw": (hz, rate) => additive(hz, rate, series(1, 300, (k) => 1 / k)),
  "naive square": (hz, rate) => frame((i) => ((i * hz / rate + 0.1) % 1 < 0.5 ? 0.4 : -0.4)),
  "band-limited square": (hz, rate) => additive(hz, rate, series(1, 150, (k) => (k % 2 ? 1 / k : 0))),
  "missing fundamental": (hz, rate) => additive(hz, rate, [[2, 1], [3, 0.8], [4, 0.5]]),
  "weak fundamental": (hz, rate) => additive(hz, rate, [[1, 0.1], [2, 1], [3, 0.3], [4, 0.6]]),
  "weak fundamental, even harmonics": (hz, rate) => additive(hz, rate, [[1, 0.15], [2, 1], [4, 0.6]]),
};

for (const [name, make] of Object.entries(WAVES)) {
  test(`${name}: within 3 cents and clear, D2 to F6`, (t) => {
    let worst = 0, least = 1;
    for (const rate of RATES) for (const hz of PITCHES) {
      // A missing fundamental needs two neighbouring harmonics under Nyquist and the low-pass.
      const r = detectPitch(make(hz, rate), rate);
      assert.ok(r.hz, `${hz} at ${rate}: nothing heard`);
      worst = Math.max(worst, Math.abs(off(r.hz, hz)));
      least = Math.min(least, r.clarity);
      assert.ok(Math.abs(off(r.hz, hz)) < 3, `${hz.toFixed(1)} at ${rate}: heard ${r.hz.toFixed(2)}`);
      assert.ok(r.clarity > 0.9, `${hz.toFixed(1)} at ${rate}: clarity ${r.clarity}`);
    }
    t.diagnostic(`worst ${worst.toFixed(2)} cents, lowest clarity ${least.toFixed(3)}`);
  });
}

test("a note with some noise on it keeps its octave", () => {
  const next = random(5);
  for (const rate of RATES) for (const hz of PITCHES) {
    const wave = additive(hz, rate, series(1, 12, (k) => 1 / k)).map((v) => v + 0.02 * (next() * 2 - 1));
    const r = detectPitch(wave, rate);
    assert.ok(Math.abs(off(r.hz, hz)) < 10, `${hz} at ${rate}: heard ${r.hz}`);
  }
});

test("silence and quiet frames are no pitch", () => {
  assert.deepEqual(detectPitch(new Float32Array(N), 48000), { hz: null, clarity: 0, db: -200 });
  const quiet = additive(220, 48000, [[1, 1]]).map((v) => v * 0.006);
  const r = detectPitch(quiet, 48000);
  assert.ok(r.db < -50); assert.equal(r.hz, null); assert.equal(r.clarity, 0);
  assert.equal(detectPitch(new Float32Array(N).fill(0.5), 48000).hz, null);
});

test("noise is never taken for a note", (t) => {
  let most = 0;
  for (const rate of RATES) for (let seed = 1; seed <= 100; seed++) {
    const next = random(seed), white = frame(() => next() - 0.5);
    let b0 = 0, b1 = 0, b2 = 0, brown = 0;
    const pink = frame(() => {
      const w = next() - 0.5;
      b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527;
      return 0.2 * (b0 + b1 + b2 + w * 0.1848);
    });
    const deep = frame(() => (brown = 0.995 * brown + 0.05 * (next() - 0.5)));
    for (const [name, wave] of [["white", white], ["pink", pink], ["brown", deep]]) {
      const r = detectPitch(wave, rate);
      if (r.hz !== null) most = Math.max(most, r.clarity);
      assert.ok(r.hz === null || r.clarity < 0.9, `${name} ${seed} at ${rate}: ${r.hz} with ${r.clarity}`);
    }
  }
  t.diagnostic(`highest clarity on noise ${most.toFixed(3)}`);
});

test("the level is in dBFS", () => {
  const r = detectPitch(frame((i) => 0.5 * Math.sin(i / 10)), 48000);
  assert.ok(Math.abs(r.db - -9.03) < 0.1, String(r.db));
});

test("a frame takes a few milliseconds", (t) => {
  const wave = additive(98, 48000, series(1, 10, (k) => 1 / k));
  for (let i = 0; i < 20; i++) detectPitch(wave, 48000);
  const start = performance.now();
  for (let i = 0; i < 100; i++) detectPitch(wave, 48000);
  const each = (performance.now() - start) / 100;
  t.diagnostic(`${each.toFixed(2)} ms per frame`);
  assert.ok(each < 16, `${each} ms`);
});
