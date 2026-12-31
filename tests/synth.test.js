// What the renderer makes, measured: pitch, level, ends, and that unpitched sounds stay that way.
import test from "node:test";
import assert from "node:assert/strict";
import { SOUNDS, renderChord, renderHit, renderNote } from "../js/lib/synth/render.js";
import { detectPitch } from "../js/lib/listen/pitch.js";
import { encodeWav } from "../js/lib/export/wav.js";
import { hz, midiToHz } from "../js/lib/note.js";

const RATES = [44100, 48000];
const IDS = SOUNDS.map((s) => s.id);
const MIDIS = Array.from({ length: 17 }, (_, i) => 40 + 3 * i); // E2 to E6
const HITS = ["click", "clickAccent", "tap", "tapAccent", "tapSoft", "kick", "snare", "hat", "hatOpen", "noise"];
const cents = (got, want) => 1200 * Math.log2(got / want);
const dB = (x) => 20 * Math.log10(x);
const cut = (buf, rate, from, to) => buf.subarray(Math.round(from * rate), Math.round(to * rate));
const rms = (buf) => Math.sqrt(buf.reduce((a, v) => a + v * v, 0) / buf.length);
const loud = (buf, rate) => rms(cut(buf, rate, 0.02, 0.52));
const peak = (buf) => buf.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
const mean = (buf) => buf.reduce((a, v) => a + v, 0) / buf.length;

/** The strength of one frequency, Hann-windowed. */
function goertzel(buf, rate, f) {
  const k = 2 * Math.cos((2 * Math.PI * f) / rate);
  let y1 = 0, y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const y = buf[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / buf.length)) + k * y1 - y2;
    y2 = y1; y1 = y;
  }
  return (4 * Math.sqrt(Math.max(0, y1 * y1 + y2 * y2 - k * y1 * y2))) / buf.length;
}

/** The period by plain autocorrelation over half a second, for notes below the detector's range. */
function lowPitch(buf, rate) {
  const window = Math.round(0.4 * rate), first = Math.floor(rate / 400), last = Math.ceil(rate / 30);
  const x = cut(buf, rate, 0.1, 0.1 + 0.4 + (last + 2) / rate);
  const at = (t) => {
    let r = 0, a = 0, b = 0;
    for (let i = 0; i < window; i++) { r += x[i] * x[i + t]; a += x[i] * x[i]; b += x[i + t] * x[i + t]; }
    return r / Math.sqrt(a * b);
  };
  const values = [];
  for (let t = first; t <= last; t++) values[t] = at(t);
  let top = 0;
  for (let t = first + 1; t < last; t++) if (values[t] >= values[t - 1] && values[t] >= values[t + 1]) top = Math.max(top, values[t]);
  for (let t = first + 1; t < last; t++) {
    const [a, b, c] = [values[t - 1], values[t], values[t + 1]];
    if (b >= a && b >= c && b > top - 0.03) return rate / (t + (a - c) / (2 * (a - 2 * b + c)));
  }
  return null;
}

test("the seven sounds", () => {
  assert.deepEqual(IDS, ["keys", "guitar", "driven", "bass", "organ", "pad", "flute"]);
  assert.deepEqual(SOUNDS.filter((s) => s.sustained).map((s) => s.id), ["organ", "pad", "flute"]);
  assert.ok(Object.isFrozen(SOUNDS) && SOUNDS.every((s) => Object.isFrozen(s) && s.name));
});

for (const sound of IDS) {
  test(`${sound}: in tune, level, and clean at both ends, E2 to E6`, (t) => {
    let worst = 0, least = 1, top = 0, offset = 0;
    for (const rate of RATES) for (const m of MIDIS) {
      const want = midiToHz(m), buf = renderNote(sound, want, 1, rate), at = `${sound} ${m} at ${rate}`;
      assert.ok(buf.every(Number.isFinite), at);
      assert.ok(buf.length >= rate && buf.length <= rate * 1.4, `${at}: ${buf.length} samples`);
      const from = Math.round(0.15 * rate), r = detectPitch(buf.subarray(from, from + 4096), rate);
      assert.ok(r.hz && Math.abs(cents(r.hz, want)) < 5, `${at}: heard ${r.hz}, wanted ${want}`);
      assert.ok(r.clarity >= 0.9, `${at}: clarity ${r.clarity}`);
      worst = Math.max(worst, Math.abs(cents(r.hz, want))); least = Math.min(least, r.clarity);
      top = Math.max(top, peak(buf)); offset = Math.max(offset, Math.abs(mean(buf)));
      assert.ok(peak(buf) <= 0.9, `${at}: peak ${peak(buf)}`);
      assert.ok(Math.abs(mean(buf)) < 0.01, `${at}: offset ${mean(buf)}`);
      assert.ok(buf[0] === 0 && buf.at(-1) === 0, at);
      assert.ok(Math.abs(buf.at(-2)) < 0.01, at);
      if (SOUNDS.find((s) => s.id === sound).sustained)
        for (let i = 1; i < rate * 0.001; i++) assert.ok(Math.abs(buf[i] - buf[i - 1]) <= 0.05, `${at}: a jump at sample ${i}`);
    }
    t.diagnostic(`worst ${worst.toFixed(2)} cents, lowest clarity ${least.toFixed(3)}, highest peak ${top.toFixed(3)}, offset ${offset.toFixed(5)}`);
  });
}

test("all sounds are equally loud, within 1 dB", (t) => {
  let worst = 0;
  for (const rate of RATES) for (const m of MIDIS) for (const seconds of [0.3, 1, 2]) {
    const levels = IDS.map((id) => dB(loud(renderNote(id, midiToHz(m), seconds, rate), rate)));
    const spread = Math.max(...levels) - Math.min(...levels);
    // A note shorter than the window is levelled on what is held, so compare only full ones.
    if (seconds > 0.52) { worst = Math.max(worst, spread); assert.ok(spread < 1, `${m} at ${rate}: ${levels.map((v) => v.toFixed(2))}`); }
    else {
      const held = IDS.map((id) => dB(rms(cut(renderNote(id, midiToHz(m), seconds, rate), rate, 0.02, seconds))));
      assert.ok(Math.max(...held) - Math.min(...held) < 1, `${m} at ${rate}, ${seconds} s: ${held.map((v) => v.toFixed(2))}`);
    }
  }
  t.diagnostic(`widest spread ${worst.toFixed(3)} dB`);
});

test("chords are as loud as single notes and do not clip", (t) => {
  let worst = 0, top = 0;
  const chords = [["E2", "B2"], ["C3", "E3", "G3"], ["C4", "Eb4", "G4"], ["E2", "B2", "E3", "G#3", "B3", "E4"], ["A4", "C5", "E5", "G5"]];
  for (const id of IDS) for (const notes of chords) {
    const buf = renderChord(id, notes.map(hz), 1, 48000);
    const diff = dB(loud(buf, 48000) / loud(renderNote(id, hz(notes[0]), 1, 48000), 48000));
    worst = Math.max(worst, Math.abs(diff)); top = Math.max(top, peak(buf));
    assert.ok(Math.abs(diff) < 1, `${id} ${notes}: ${diff} dB`);
    assert.ok(peak(buf) <= 0.9 && buf.at(-1) === 0 && Math.abs(mean(buf)) < 0.01, `${id} ${notes}`);
  }
  t.diagnostic(`widest ${worst.toFixed(3)} dB, highest peak ${top.toFixed(3)}`);
});

test("bass has no octave error from E1 to E3", (t) => {
  let worst = 0;
  for (const rate of RATES) for (let m = 28; m <= 52; m += 3) {
    const got = lowPitch(renderNote("bass", midiToHz(m), 1, rate), rate);
    worst = Math.max(worst, Math.abs(cents(got, midiToHz(m))));
    assert.ok(Math.abs(cents(got, midiToHz(m))) < 8, `${m} at ${rate}: ${got}`);
  }
  t.diagnostic(`worst ${worst.toFixed(2)} cents`);
  const e2 = detectPitch(renderNote("bass", hz("E2"), 1, 48000).subarray(7200, 11296), 48000);
  assert.ok(Math.abs(cents(e2.hz, hz("E2"))) < 5);
});

test("the same arguments make the same samples, and the seed varies a string", () => {
  for (const id of IDS) assert.deepEqual(renderNote(id, 220, 0.5, 44100, 4), renderNote(id, 220, 0.5, 44100, 4), id);
  for (const kind of HITS) assert.deepEqual(renderHit(kind, 44100, 3), renderHit(kind, 44100, 3), kind);
  for (const id of ["guitar", "driven", "bass", "keys"]) assert.notDeepEqual(renderNote(id, 220, 0.5, 44100, 1), renderNote(id, 220, 0.5, 44100, 2), id);
  assert.deepEqual(renderNote("driven", 110, 0.5, 48000, 9), renderChord("driven", [110], 0.5, 48000, 9));
});

test("nonsense is refused", () => {
  assert.throws(() => renderNote("kazoo", 220, 1, 48000), RangeError);
  assert.throws(() => renderNote("keys", NaN, 1, 48000), RangeError);
  assert.throws(() => renderNote("keys", 220, 0, 48000), RangeError);
  assert.throws(() => renderChord("keys", [], 1, 48000), RangeError);
  assert.throws(() => renderHit("toString", 48000), RangeError);
});

test("a driven power chord is distorted as one sound", (t) => {
  for (const rate of RATES) {
    const freqs = [hz("E2"), hz("B2")];
    const chord = renderChord("driven", freqs, 1.2, rate);
    const each = freqs.map((f, i) => renderNote("driven", f, 1.2, rate, 1 + i * 7919));
    const apart = Float32Array.from(chord, (_, i) => (each[0][i] + each[1][i]) / Math.SQRT2);
    const a = cut(chord, rate, 0.1, 1.1), b = cut(apart, rate, 0.1, 1.1);
    const likeness = a.reduce((s, v, i) => s + v * b[i], 0) / (a.length * rms(a) * rms(b));
    // Two strings an E2 and a B2 make a third-order product at 2 E2 - B2, near the E below.
    const low = 2 * freqs[0] - freqs[1];
    const mixed = goertzel(a, rate, low), separate = goertzel(b, rate, low);
    t.diagnostic(`at ${rate}: ${low.toFixed(1)} Hz is ${dB(mixed / rms(a)).toFixed(1)} dB under the chord, ${dB(mixed / separate).toFixed(1)} dB over the separate notes; likeness ${likeness.toFixed(2)}`);
    assert.ok(mixed > 4 * separate && mixed > 0.05 * rms(a), `${mixed} against ${separate}`);
    assert.ok(likeness < 0.97, String(likeness)); // over 5% of the sound is new
  }
});

test("the cabinet takes the top off a driven chord", (t) => {
  for (const rate of RATES) {
    const buf = cut(renderChord("driven", ["E3", "B3", "E4"].map(hz), 1, rate), rate, 0, 0.6);
    let all = 0, high = 0;
    for (let f = 25; f < rate / 2; f += 5) { const p = goertzel(buf, rate, f) ** 2; all += p; if (f > 8000) high += p; }
    t.diagnostic(`at ${rate}: above 8 kHz is ${(10 * Math.log10(high / all)).toFixed(1)} dB`);
    assert.ok(high / all < 0.005, String(high / all));
  }
});

test("triads really contain their third", (t) => {
  let least = Infinity;
  for (const id of ["keys", "guitar"]) for (const rate of RATES) for (const root of [hz("C3"), hz("A3"), hz("F4")]) {
    const major = root * 2 ** (4 / 12), minor = root * 2 ** (3 / 12), fifth = root * 2 ** (7 / 12);
    for (const [third, other] of [[major, minor], [minor, major]]) {
      const buf = cut(renderChord(id, [root, third, fifth], 1, rate), rate, 0.05, 0.85);
      const here = goertzel(buf, rate, third), there = goertzel(buf, rate, other);
      least = Math.min(least, dB(here / rms(buf)));
      assert.ok(here > 6 * there && here > 0.15 * rms(buf), `${id} ${root} at ${rate}: ${here} against ${there}, chord ${rms(buf)}`);
    }
  }
  t.diagnostic(`the third is at worst ${least.toFixed(1)} dB under the chord`);
});

test("hits are clean, dry and have no pitch", (t) => {
  const clarity = {};
  for (const rate of RATES) for (const kind of HITS.filter((k) => k !== "noise")) for (let seed = 1; seed <= 20; seed++) {
    const buf = renderHit(kind, rate, seed), at = `${kind} ${seed} at ${rate}`;
    assert.ok(buf.every(Number.isFinite) && peak(buf) <= 0.91, at);
    assert.ok(Math.abs(mean(buf)) < 0.01, `${at}: offset ${mean(buf)}`);
    assert.ok(buf[0] === 0 && buf.at(-1) === 0, at);
    if (kind === "kick") continue; // a drum with a low note of its own, never used before the cold check
    // Frames as the mic drills read them, starting before, at and inside the hit.
    const padded = new Float32Array(buf.length + 8192); padded.set(buf, 4096);
    for (let from = 256; from < 4096 + buf.length; from += 256) {
      const r = detectPitch(padded.subarray(from, from + 4096), rate);
      if (r.hz === null) continue;
      clarity[kind] = Math.max(clarity[kind] ?? 0, r.clarity);
      assert.ok(r.clarity < 0.9, `${at}, frame ${from}: ${r.hz} Hz with ${r.clarity}`);
    }
  }
  t.diagnostic(`highest clarity ${Object.entries(clarity).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(", ")}`);
  assert.ok(peak(renderHit("tapSoft", 48000)) < peak(renderHit("tap", 48000)));
  assert.ok(peak(renderHit("tap", 48000)) < peak(renderHit("tapAccent", 48000)));
  assert.ok(peak(renderHit("click", 48000)) < peak(renderHit("clickAccent", 48000)));
});

test("the noise loops without a seam", () => {
  for (const rate of RATES) {
    const buf = renderHit("noise", rate);
    assert.equal(buf.length, 4 * rate);
    assert.ok(peak(buf) <= 0.9 && Math.abs(mean(buf)) < 0.01);
    // The step over the join is no bigger than an ordinary step.
    const steps = Float32Array.from({ length: buf.length - 1 }, (_, i) => buf[i + 1] - buf[i]);
    assert.ok(Math.abs(buf[0] - buf.at(-1)) < 4 * rms(steps));
    // Nor is there a dip or a bump where the two ends are faded together.
    const whole = rms(buf);
    for (let t = 0; t < 4; t += 0.25) assert.ok(Math.abs(dB(rms(cut(buf, rate, t, t + 0.25)) / whole)) < 2, `${t} s`);
    for (let from = 0; from + 4096 < buf.length; from += 4096) assert.ok(detectPitch(buf.subarray(from, from + 4096), rate).clarity < 0.9);
  }
});

test("wav files have a proper header and the samples come back", () => {
  const left = Float32Array.from([0, 0.5, -0.5, 1, -2]), right = Float32Array.from([0.25, 0, 0, -1, 2]);
  const view = new DataView(encodeWav([left, right], 44100));
  const text = (at) => String.fromCharCode(...new Uint8Array(view.buffer, at, 4));
  assert.deepEqual([text(0), text(8), text(12), text(36)], ["RIFF", "WAVE", "fmt ", "data"]);
  assert.equal(view.byteLength, 44 + 20);
  assert.equal(view.getUint32(4, true), view.byteLength - 8);
  assert.deepEqual([view.getUint16(20, true), view.getUint16(22, true), view.getUint32(24, true), view.getUint32(28, true), view.getUint16(32, true), view.getUint16(34, true), view.getUint32(40, true)],
    [1, 2, 44100, 176400, 4, 16, 20]);
  [left, right].forEach((channel, c) => channel.forEach((v, i) =>
    assert.ok(Math.abs(view.getInt16(44 + i * 4 + c * 2, true) / 32767 - Math.max(-1, Math.min(1, v))) < 1 / 32000)));
  assert.throws(() => encodeWav([left, new Float32Array(2)], 44100), RangeError);
});

test("a two-second note renders quickly", (t) => {
  const times = [];
  for (const id of IDS) {
    let worst = 0;
    for (const f of [hz("E2"), hz("A4"), hz("E6")]) {
      for (let i = 0; i < 4; i++) renderNote(id, f, 2, 48000);
      let best = Infinity;
      for (let i = 0; i < 5; i++) { const start = performance.now(); renderNote(id, f, 2, 48000, i); best = Math.min(best, performance.now() - start); }
      worst = Math.max(worst, best);
    }
    times.push(`${id} ${worst.toFixed(1)}`);
    assert.ok(worst < 60, `${id}: ${worst} ms`);
  }
  t.diagnostic(`ms: ${times.join(", ")}`);
});
