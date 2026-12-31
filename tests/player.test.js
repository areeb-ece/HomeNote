// The audio layer against a hand-made AudioContext and a clock that only moves when told.
import test from "node:test";
import assert from "node:assert/strict";
import { createAudio } from "../js/audio/context.js";
import { createBank, hitOf } from "../js/audio/bank.js";
import { createPlayer } from "../js/audio/player.js";

const RATE = 8000;
const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

function param() {
  return { value: 1, calls: [], setValueAtTime(v, t) { this.calls.push(["set", v, t]); }, linearRampToValueAtTime(v, t) { this.calls.push(["ramp", v, t]); }, cancelScheduledValues(t) { this.calls.push(["cancel", t]); } };
}
function rig({ maxSeconds, render: more } = {}) {
  const sources = [], renders = [], pitched = [];
  let ctx, tickFn = null;
  class Context {
    constructor() { ctx = this; this.currentTime = 0; this.state = "running"; this.sampleRate = RATE; this.destination = {}; }
    node(extra) { return { connect() {}, disconnect() {}, ...extra }; }
    createGain() { return this.node({ gain: param() }); }
    createDynamicsCompressor() { return this.node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }); }
    createBuffer(_, length, rate) { const data = new Float32Array(length); return { duration: length / rate, getChannelData: () => data }; }
    createBufferSource() {
      const src = this.node({ start(t) { this.at = t; sources.push(this); }, stop(t) { this.until = t; } });
      return src;
    }
    resume() { this.state = "running"; return Promise.resolve(); }
  }
  const wave = (seconds, hzs) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => hzs.reduce((s, f) => s + Math.sin((2 * Math.PI * f * i) / RATE), 0) / hzs.length);
  const render = {
    renderNote: (sound, hz, seconds) => (renders.push([sound, seconds]), wave(seconds, [hz])),
    renderChord: (sound, hzs, seconds) => (renders.push([sound, seconds]), wave(seconds, hzs)),
    renderHit: (kind) => (renders.push([kind]), new Float32Array(RATE / 20)),
    ...more,
  };
  const doc = { hidden: false, listeners: [], addEventListener(_, fn) { this.listeners.push(fn); } };
  const audio = createAudio({ AudioContextClass: Context });
  audio.ensure();
  sources.length = 0; // the unlocking blip
  const bank = createBank({ audio, render, maxSeconds });
  const key = Symbol();
  const player = createPlayer({
    audio, bank, key, doc, perf: { now: () => 5000 }, onPitched: () => pitched.push(ctx.currentTime),
    timers: { setInterval: (fn) => (tickFn = fn), clearInterval: () => (tickFn = null) },
  });
  // Moves the clock forward, ticking every `every()` seconds.
  const run = (seconds, every = () => 0.025) => {
    for (const end = ctx.currentTime + seconds; ctx.currentTime < end - 1e-9;) {
      ctx.currentTime = Math.min(end, ctx.currentTime + every());
      tickFn?.();
    }
  };
  return { audio, bank, player, key, ctx, doc, sources, renders, pitched, run, ticking: () => !!tickFn };
}
const notes = [{ t: 0, dur: 0.5, notes: ["C4"] }, { t: 0.5, dur: 0.5, notes: ["E4", "G4"] }, { t: 1.25, dur: 0.5, hit: "x" }];

test("events start at exact times from the start time", () => {
  const r = rig();
  const h = r.player.play(notes, {}, r.key);
  r.run(3, () => 0.031);
  close(h.startTime, 0.05);
  assert.deepEqual(r.sources.map((s) => +s.at.toFixed(9)), [0.05, 0.55, 1.3]);
  close(r.sources[0].until, 0.55); // trimmed to the note's length
  assert.equal(h.position(), null);
  assert.ok(!r.ticking(), "the timer stops when nothing plays");
});

test("a loop joins without a gap", () => {
  const r = rig();
  const h = r.player.play([{ t: 0, dur: 0.3, hit: "X" }, { t: 0.3, dur: 0.3, hit: "x" }], { loop: true });
  r.run(3);
  r.sources.forEach((s, i) => close(s.at, 0.05 + i * 0.3));
  assert.ok(r.sources.length >= 10);
  close(h.position(), (3 - 0.05) % 0.6);
});

test("nothing is lost or doubled over 60 s of uneven timers", () => {
  const r = rig();
  let n = 0;
  r.player.play([0, 1, 2, 3].map((i) => ({ t: i * 0.25, dur: 0.25, hit: "x" })), { loop: true, seconds: 1 });
  r.run(60, () => 0.02 + ((n++ * 37) % 11) * 0.006); // 20 to 80 ms
  const times = r.sources.map((s) => s.at);
  assert.ok(times.length >= 240 && times.length <= 241, `${times.length}`);
  times.forEach((t, i) => close(t, 0.05 + i * 0.25));
});

test("a late note sounds at once, a very late one is left out", () => {
  const r = rig();
  r.player.play([0, 0.2, 0.3, 1].map((t) => ({ t, dur: 0.1, hit: "x" })));
  r.sources.length = 0;
  r.run(0.4, () => 0.4);
  assert.deepEqual(r.sources.map((s) => +s.at.toFixed(9)), [0.4]); // 0.35 is 50 ms late, 0.25 is 150 ms late
});

test("a hidden page is scheduled further ahead", () => {
  const r = rig();
  r.doc.hidden = true;
  r.player.play([0, 0.5, 1, 1.4, 2].map((t) => ({ t, dur: 0.1, hit: "x" })));
  assert.equal(r.sources.length, 4);
  r.sources.length = 0;
  r.doc.hidden = false;
  r.run(2.2);
  assert.equal(r.sources.length, 1);
});

test("stopAll ends every sound within 20 ms, pending ones included", () => {
  const r = rig();
  r.doc.hidden = true;
  r.player.play([0, 1].map((t) => ({ t, dur: 1, notes: ["C4"] })), {}, r.key);
  r.player.drone(["C3"], {}, r.key);
  r.player.metronome({ bpm: 120 });
  r.player.noise(10);
  r.run(0.5);
  const now = r.ctx.currentTime;
  r.player.stopAll();
  assert.ok(r.sources.length >= 5);
  for (const s of r.sources) assert.ok(s.until <= now + 0.02, `a source runs to ${s.until}`);
  const count = r.sources.length;
  r.run(3);
  assert.equal(r.sources.length, count);
  assert.ok(!r.ticking());
});

test("one main playback at a time, and subscribers hear of it", () => {
  const r = rig(), seen = [];
  let ended = 0;
  r.player.subscribe((list) => seen.push(list.map((p) => p.kind).join()));
  const first = r.player.play([{ t: 0, dur: 1, hit: "x" }]);
  r.player.play([{ t: 0, dur: 1, hit: "x" }], { main: false });
  const second = r.player.play([{ t: 0, dur: 0.5, hit: "x" }], { onEnd: () => ended++ });
  assert.equal(first.position(), null);
  assert.notEqual(second.id, first.id);
  r.run(2);
  assert.equal(ended, 1);
  assert.equal(seen.at(-1), "");
});

test("pitched sound is refused without the key", () => {
  const r = rig();
  assert.throws(() => r.player.play(notes), /index\.js/);
  assert.throws(() => r.player.play(notes, {}, Symbol()), /index\.js/);
  assert.throws(() => r.player.drone(["C3"]), /index\.js/);
  const bare = createPlayer({ audio: r.audio, bank: r.bank });
  assert.throws(() => bare.play(notes, {}, undefined), /index\.js/);
  assert.equal(r.sources.length, 0);
});

test("a pitched sound is noted when it starts and when it ends or stops, hits are not", () => {
  const r = rig();
  r.player.play([{ t: 0, dur: 1, notes: ["C4"] }], {}, r.key);
  assert.deepEqual(r.pitched, [0]);
  r.run(2);
  assert.equal(r.pitched.length, 2);
  close(r.pitched[1], 1.05, 0.03);
  const d = r.player.drone(["C3"], {}, r.key);
  r.run(65, () => 1);
  d.stop();
  assert.equal(r.pitched.length, 2 + 4, "start, two reminders, stop");
  r.pitched.length = 0;
  r.player.play([{ t: 0, dur: 1, hit: "X" }]);
  r.player.noise(0.5);
  r.run(2);
  assert.deepEqual(r.pitched, []);
});

test("hit kinds", () => {
  const kind = (hit, sound) => hitOf({ hit, sound }).kind;
  assert.deepEqual([kind("X", "click"), kind("x", "click")], ["clickAccent", "click"]);
  assert.deepEqual([kind("X", "drum"), kind("x"), kind("g", "drum")], ["tapAccent", "tap", "tapSoft"]);
  assert.deepEqual([kind("x", "kick"), kind("x", "hatOpen")], ["kick", "hatOpen"]);
});

test("the cache reuses lengths and drops the least recently used", async () => {
  const r = rig({ maxSeconds: 2 });
  const get = (note, dur) => r.bank.get({ notes: [note], dur });
  const a = get("C4", 0.9);
  assert.equal(get("C4", 1), a);
  assert.equal(r.renders.length, 1);
  get("D4", 1);
  get("C4", 1); // now D4 is the older one
  get("E4", 1);
  assert.equal(get("C4", 1), a);
  assert.equal(r.renders.length, 3);
  get("D4", 1);
  assert.equal(r.renders.length, 4);
  await r.bank.prepare([{ t: 0, dur: 0.25, notes: ["F4"] }, { t: 0, dur: 0.25, notes: ["F4"] }]);
  assert.equal(r.renders.length, 5);
});

test("the drone loops without a jump", () => {
  const r = rig();
  r.player.drone(["A3"], {}, r.key);
  const src = r.sources[0], data = src.buffer.getChannelData(0);
  assert.ok(src.loop);
  assert.ok(data.length > 5.8 * RATE && data.length < 6.2 * RATE);
  const step = (2 * Math.PI * 220) / RATE;
  assert.ok(Math.abs(data[0] - data.at(-1)) <= step * 1.1, "the seam is as smooth as the wave");
  // In phase across the cross-fade, so it never dips.
  for (let i = 0; i < RATE / 2; i += 400) assert.ok(Math.max(...data.slice(i, i + 80).map(Math.abs)) > 0.95);
});

test("a tempo change keeps the place in the beat", () => {
  const r = rig(), beats = [];
  const m = r.player.metronome({ bpm: 60, beatsPerBar: 3, onBeat: (b) => beats.push(b) });
  r.run(1.52); // one and a half beats after the first click at 0.02
  r.sources.length = 0;
  m.setBpm(120);
  r.run(2);
  close(r.sources[0].at, 1.52 + 0.25);
  close(r.sources[1].at, 1.52 + 0.75);
  assert.deepEqual(beats.slice(0, 5), [0, 1, 2, 0, 1]);
  m.stop();
  assert.ok(!r.ticking());
});

test("6/8 clicks in two", () => {
  const r = rig(), beats = [];
  r.player.metronome({ bpm: 180, beatsPerBar: 6, clicksPerBar: 2, onBeat: (b) => beats.push(b) });
  r.run(2.5);
  assert.deepEqual(beats, [0, 3, 0]);
  r.sources.forEach((s, i) => close(s.at, 0.02 + i));
});

test("audio time and performance time convert both ways", () => {
  const r = rig();
  r.ctx.currentTime = 2;
  r.ctx.outputLatency = 0.1;
  close(r.player.audioTimeToPerformance(2), 5100);
  close(r.player.performanceToAudio(5100), 2);
  r.ctx.getOutputTimestamp = () => ({ contextTime: 1.5, performanceTime: 4000 });
  close(r.player.audioTimeToPerformance(2), 4500);
  close(r.player.performanceToAudio(4500), 2);
  r.ctx.getOutputTimestamp = () => ({ contextTime: 0, performanceTime: 0 });
  close(r.player.audioTimeToPerformance(2), 5100);
});
