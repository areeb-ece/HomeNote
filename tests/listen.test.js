// The listening code against signals made with the app's own sounds, fed through the detector
// the way the mic feeds it: a 4096-sample window every 1100 or so samples.
import test from "node:test";
import assert from "node:assert/strict";
import { renderNote } from "../js/lib/synth/render.js";
import { detectPitch } from "../js/lib/listen/pitch.js";
import { createTracker, centsToClass } from "../js/lib/listen/track.js";
import { createOnsets, notesFrom } from "../js/lib/listen/onset.js";
import { estimateLatency } from "../js/lib/listen/latency.js";
import { hz } from "../js/lib/note.js";
import { createRng } from "../js/lib/rng.js";

const RATE = 48000, SIZE = 4096, STEP = 1104;
const off = (got, want) => 1200 * Math.log2(got / want);

// A sung-like tone whose pitch follows f(t): flute partials with a little breath.
function sung(seconds, f) {
  const rng = createRng(5);
  let phase = 0;
  return Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => {
    phase += (2 * Math.PI * f(i / RATE)) / RATE;
    return 0.2 * (Math.sin(phase) + 0.12 * Math.sin(2 * phase)) + 0.002 * (2 * rng.next() - 1);
  });
}
const vibrato = (base, t) => base * 2 ** ((30 * Math.sin(2 * Math.PI * 5.5 * t)) / 1200);

/** Windows as the mic would hand them over, with a jittering clock. */
function* windows(signal, jitter = 0) {
  const rng = createRng(11), frame = new Float32Array(SIZE);
  for (let end = STEP; end <= signal.length; end += STEP + Math.round((rng.next() - 0.5) * jitter)) {
    frame.fill(0);
    frame.set(signal.subarray(Math.max(0, end - SIZE), end), Math.max(0, SIZE - end));
    yield { frame, t: end / RATE };
  }
}

function track(signal, opts) {
  const tracker = createTracker(opts), states = [];
  for (const { frame, t } of windows(signal)) {
    tracker.push({ t: t * 1000, ...detectPitch(frame, RATE) });
    states.push({ t, ...tracker.state() });
  }
  return { states, end: tracker.state() };
}

test("a held note with vibrato stays held, and is measured truly", (t) => {
  const { states, end } = track(sung(2.5, (s) => vibrato(220, s)));
  const first = states.findIndex((s) => s.status === "held");
  assert.ok(first > 0 && states[first].t < 0.95, `held at ${states[first]?.t}`);
  assert.ok(states.slice(first).every((s) => s.status === "held"));
  assert.ok(Math.abs(off(end.hz, 220)) < 6, `${off(end.hz, 220)}`);
  t.diagnostic(`held at ${states[first].t.toFixed(2)} s, off ${off(end.hz, 220).toFixed(1)} cents`);
});

test("a slide from 200 cents below counts from where it settles", (t) => {
  const slide = 0.5;
  const { states, end } = track(sung(2.2, (s) => vibrato(330 * 2 ** (Math.min(0, s / slide - 1) / 6), s)));
  const last = states.at(-1);
  assert.equal(end.status, "held");
  // Only the last quarter of the slide is within 50 cents.
  assert.ok(end.ms <= (last.t - slide * 0.7) * 1000, `${end.ms} ms counted`);
  assert.ok(end.ms >= (last.t - slide - 0.25) * 1000, `${end.ms} ms counted`);
  assert.ok(Math.abs(off(end.hz, 330)) < 10, `${off(end.hz, 330)}`);
  t.diagnostic(`counted ${Math.round(end.ms)} ms of ${Math.round(last.t * 1000)}, off ${off(end.hz, 330).toFixed(1)} cents`);
});

test("noise is never held, and is told apart from quiet", () => {
  const rng = createRng(3);
  const noise = Float32Array.from({ length: RATE * 3 }, () => 0.3 * (2 * rng.next() - 1));
  const loud = track(noise);
  assert.ok(loud.states.every((s) => s.status !== "held"));
  assert.equal(loud.end.status, "unclear");
  assert.equal(loud.end.best, null);
  assert.equal(track(new Float32Array(RATE)).end.status, "quiet");
});

test("a short dropout doesn't reset, a long one does, and a passing octave is ignored", () => {
  const run = (bad) => {
    const tracker = createTracker();
    for (let t = 0; t <= 1000; t += 20) tracker.push({ t, hz: 200, clarity: 0.99, db: -20, ...bad(t) });
    return tracker.state();
  };
  assert.equal(run((t) => (t > 400 && t <= 460 ? { hz: null, clarity: 0, db: -90 } : {})).ms, 1000);
  const long = run((t) => (t > 400 && t <= 600 ? { hz: null, clarity: 0, db: -90 } : {}));
  assert.ok(long.ms < 400 && long.best.ms === 400, `${long.ms} ${long.best.ms}`);
  assert.equal(run((t) => (t > 400 && t <= 480 ? { hz: 400 } : {})).ms, 1000);
  const octave = run((t) => (t > 400 ? { hz: 400 } : {}));
  assert.ok(Math.abs(octave.hz - 400) < 1 && octave.ms < 600, `${octave.hz} ${octave.ms}`);
});

test("cents from the nearest octave of a name", () => {
  assert.ok(Math.abs(centsToClass(440, "A")) < 1e-9);
  assert.ok(Math.abs(centsToClass(110 * 2 ** (20 / 1200), "A4") - 20) < 1e-6);
  const at = (c) => centsToClass(440 * 2 ** (c / 1200), "A");
  assert.ok(Math.abs(at(599) - 599) < 1e-6);
  assert.ok(Math.abs(at(601) + 599) < 1e-6);
  assert.ok(Math.abs(at(-599) + 599) < 1e-6);
  assert.ok(Math.abs(Math.abs(at(600)) - 600) < 1e-6);
  assert.ok(Math.abs(centsToClass(hz("B3"), "Cb")) < 1e-9);
});

const BEAT = 0.6; // 100 BPM

// Notes one after another; each is cut off (with the sound's own release) at the next.
function phrase(sound, names, beats) {
  const out = new Float32Array(Math.round((beats.reduce((a, b) => a + b, 0) * BEAT + 1) * RATE));
  let at = 0.25;
  const starts = names.map((name, i) => {
    const start = at, note = renderNote(sound, hz(name), beats[i] * BEAT - 0.01, RATE, i + 1);
    const from = Math.round(start * RATE);
    for (let k = 0; k < note.length && from + k < out.length; k++) out[from + k] += note[k];
    at += beats[i] * BEAT;
    return start;
  });
  return { signal: out, starts };
}

function hear(signal, jitter) {
  const push = createOnsets({ sampleRate: RATE }), onsets = [], frames = [];
  for (const { frame, t } of windows(signal, jitter)) {
    onsets.push(...push(frame, t));
    frames.push({ t, ...detectPitch(frame, RATE) });
  }
  return { onsets, notes: notesFrom({ onsets, frames }) };
}

const PHRASES = [
  ["guitar", ["E3", "G3", "A3", "B3", "D4"], [1, 1, 0.5, 0.5, 1]],
  ["guitar", ["C4", "C4", "C4", "D4", "D4"], [1, 0.5, 0.5, 1, 1]],
  ["guitar", ["E2", "E2", "G2", "A2", "E2"], [1, 1, 1, 1, 1]],
  ["flute", ["G4", "A4", "B4", "A4", "D5"], [1, 1, 0.5, 0.5, 1]],
  ["keys", ["C4", "E4", "G4", "E4", "C4"], [0.5, 0.5, 0.5, 0.5, 1]],
];

for (const [sound, names, beats] of PHRASES) {
  test(`${sound} phrase ${names.join(" ")} comes back`, (t) => {
    for (const jitter of [0, 400]) {
      const { signal, starts } = phrase(sound, names, beats);
      const { notes } = hear(signal, jitter);
      assert.equal(notes.length, names.length, `jitter ${jitter}: ${notes.map((n) => `${n.t.toFixed(2)}:${n.hz.toFixed(0)}`)}`);
      const pitch = notes.map((n, i) => off(n.hz, hz(names[i]))), late = notes.map((n, i) => (n.t - starts[i]) * 1000);
      assert.ok(pitch.every((c) => Math.abs(c) < 15), `${pitch}`);
      assert.ok(late.every((ms) => Math.abs(ms) < 80), `${late}`);
      t.diagnostic(`jitter ${jitter}: worst ${Math.max(...pitch.map(Math.abs)).toFixed(1)} cents, onsets ${late.map(Math.round)} ms`);
    }
  });
}

test("a legato line with no new attack is split where the pitch moves", () => {
  const names = ["G4", "A4", "B4", "C5", "A4"];
  const signal = sung(0.6 * names.length, (s) => vibrato(hz(names[Math.min(names.length - 1, Math.floor(s / 0.6))]), s));
  const { notes } = hear(signal);
  assert.deepEqual(notes.map((n) => Math.round(off(n.hz, hz("A4")) / 100) + 0), [-2, 0, 2, 3, 0]);
});

test("one long note is one note, and steady noise or silence is none", () => {
  for (const signal of [sung(3, (s) => vibrato(220, s)), phrase("flute", ["A3"], [5]).signal, phrase("guitar", ["A2"], [5]).signal]) {
    assert.equal(hear(signal).notes.length, 1);
  }
  const rng = createRng(9);
  assert.equal(hear(Float32Array.from({ length: RATE * 3 }, () => 0.1 * (2 * rng.next() - 1))).notes.length, 0);
  assert.deepEqual(hear(new Float32Array(RATE)).onsets, []);
});

const clicks = Array.from({ length: 16 }, (_, i) => 1 + i * BEAT);
function tapped(late, jitter, seed = 2) {
  const rng = createRng(seed);
  return clicks.map((c) => c + late + (rng.next() - 0.5) * 2 * jitter);
}

test("latency: the median offset, despite jitter, gaps, a stray tap and a wild start", () => {
  const taps = tapped(0.18, 0.025);
  const r = estimateLatency(clicks, taps);
  assert.deepEqual([r.ok, r.why, r.used], [true, null, 12]);
  assert.ok(Math.abs(r.ms - 180) <= 12 && r.spreadMs <= 40, JSON.stringify(r));
  const messy = taps.filter((_, i) => i !== 6 && i !== 11);
  messy.splice(8, 0, clicks[9] - 0.25); // an extra one between clicks
  messy[0] = clicks[0] - 0.2;
  const m = estimateLatency(clicks, messy);
  assert.equal(m.ok, true, JSON.stringify(m));
  assert.equal(m.used, 10);
  assert.ok(Math.abs(m.ms - 180) <= 15, JSON.stringify(m));
});

test("latency: a hopeless tapper and too few taps are refused", () => {
  const wild = estimateLatency(clicks, tapped(0, 0.25, 8));
  assert.deepEqual([wild.ok, wild.why], [false, "spread"]);
  const few = estimateLatency(clicks, tapped(0.1, 0.01).slice(0, 8));
  assert.deepEqual([few.ok, few.why, few.used], [false, "few", 4]);
  assert.deepEqual(estimateLatency(clicks, []), { ok: false, ms: 0, spreadMs: 0, used: 0, why: "few" });
});
