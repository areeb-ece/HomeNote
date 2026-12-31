// The cold check's door: the gate alone, then through createSound.
import test from "node:test";
import assert from "node:assert/strict";
import { createGate } from "../js/audio/gate.js";
import { createSound } from "../js/audio/index.js";

const DAY = 864e5, NOON = new Date(2026, 11, 31, 12).getTime();

function fakeStore() {
  const state = { saved: { lastPitchedAt: 0, ref: { checks: [], skippedOn: null } } };
  return { state, patch(key, part) { state[key] = { ...state[key], ...part }; } };
}
function setup(answer) {
  const store = fakeStore(), clock = { at: NOON }, asked = [];
  const ask = () => new Promise((resolve) => {
    const finish = (a) => {
      if (a === "done") store.patch("saved", { ref: { ...store.state.saved.ref, checks: [{ firstOfDay: true, at: clock.at }] } });
      resolve(a);
    };
    asked.push(finish);
    if (answer) finish(answer);
  });
  return { store, clock, asked, ask, gate: createGate({ store, ask, now: () => clock.at }) };
}

test("due asks; done and skip open it, cancel does not", async () => {
  for (const [answer, allowed] of [["done", true], ["skip", true], ["cancel", false]]) {
    const s = setup(answer);
    assert.equal(await s.gate.allow(), allowed, answer);
    assert.equal(await s.gate.allow(), allowed, answer);
    assert.equal(s.asked.length, allowed ? 1 : 2);
    assert.equal(s.store.state.saved.ref.skippedOn, answer === "skip" ? "2026-12-31" : null);
  }
});

test("it falls due again the next day", async () => {
  const s = setup("skip");
  await s.gate.allow();
  s.clock.at += DAY;
  await s.gate.allow();
  assert.equal(s.asked.length, 2);
  assert.equal(s.store.state.saved.ref.skippedOn, "2027-01-01");
});

test("presses at the same time share one question", async () => {
  const s = setup();
  const both = Promise.all([s.gate.allow(), s.gate.allow()]);
  assert.equal(s.asked.length, 1);
  s.asked[0]("skip");
  assert.deepEqual(await both, [true, true]);
});

test("note() saves when a pitch last sounded", () => {
  const s = setup();
  s.gate.note();
  assert.equal(s.store.state.saved.lastPitchedAt, NOON);
});

// createSound with a context that does nothing but remember what was started.
function app(answer, { Context, state = "suspended" } = {}) {
  const sources = [], problems = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = (extra) => ({ connect() {}, disconnect() {}, ...extra });
  let resumed = 0;
  class Fake {
    constructor() { Object.assign(this, { currentTime: 0, state, sampleRate: 1000, destination: {} }); }
    createGain() { return node({ gain: param() }); }
    createDynamicsCompressor() { return node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }); }
    createBuffer(_, length, rate) { const data = new Float32Array(length); return { duration: length / rate, getChannelData: () => data }; }
    createBufferSource() { return node({ start() { if (this.buffer.duration > 0.001) sources.push(this); }, stop() {} }); }
    resume() { resumed++; this.state = "running"; return Promise.resolve(); }
  }
  const s = setup(answer);
  const sound = createSound({
    store: s.store, ask: s.ask, now: () => s.clock.at, AudioContextClass: Context === undefined ? Fake : Context, doc: {},
    onProblem: (m) => problems.push(m), timers: { setInterval: () => 1, clearInterval() {} },
    render: { renderNote: () => new Float32Array(100), renderChord: () => new Float32Array(100), renderHit: () => new Float32Array(50), SOUNDS: [] },
  });
  return { ...s, sound, sources, problems, resumed: () => resumed };
}
const note = [{ t: 0, dur: 0.5, notes: ["C4"] }];
const tap = [{ t: 0, dur: 0.5, hit: "x" }];

test("the sound card is unlocked inside the press, before the question", async () => {
  const a = app();
  const waiting = a.sound.play(note);
  assert.equal(a.resumed(), 1);
  assert.equal(a.sources.length, 0);
  await null;
  a.asked[0]("skip");
  assert.ok(await waiting);
  assert.equal(a.sources.length, 1);
  assert.equal(a.store.state.saved.lastPitchedAt, NOON);
});

test("refused: nothing sounds and nothing is noted", async () => {
  const a = app("cancel");
  assert.equal(await a.sound.play(note), null);
  assert.equal(await a.sound.drone(["C3"]), null);
  assert.equal(a.sources.length, 0);
  assert.equal(a.store.state.saved.lastPitchedAt, 0);
});

test("hits, clicks and noise pass while the check is due", async () => {
  const a = app("cancel");
  assert.ok(await a.sound.play(tap));
  assert.ok(a.sound.noise(1));
  assert.ok(a.sound.metronome({ bpm: 90 }));
  assert.equal(a.asked.length, 0);
  assert.equal(a.store.state.saved.lastPitchedAt, 0);
});

test("stopAll while the question is open drops the play and the drone", async () => {
  const a = app();
  const play = a.sound.play(note), drone = a.sound.drone(["C3"]);
  await null;
  a.sound.stopAll();
  assert.equal(a.asked.length, 1);
  a.asked[0]("skip");
  assert.deepEqual(await Promise.all([play, drone]), [null, null]);
  assert.equal(a.sources.length, 0);
});

test("stopAll while rendering drops the play", async () => {
  const a = app("skip");
  const play = a.sound.play(tap);
  a.sound.stopAll();
  assert.equal(await play, null);
  assert.equal(a.sources.length, 0);
});

test("of two presses, only the later one plays", async () => {
  const a = app();
  const first = a.sound.play(note), second = a.sound.play(note);
  await null;
  a.asked[0]("skip");
  assert.equal(await first, null);
  assert.ok(await second);
  assert.equal(a.sources.length, 1);
});

test("no audio at all: null and one plain sentence", async () => {
  const a = app("skip", { Context: null });
  assert.equal(await a.sound.play(note), null);
  assert.equal(a.problems.length, 1);
  assert.equal(a.sound.noise(1), null);
});
