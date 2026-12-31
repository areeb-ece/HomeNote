// The mic and tap wrappers against hand-made browser objects.
import test from "node:test";
import assert from "node:assert/strict";
import { createMic } from "../js/audio/mic.js";
import { createTaps } from "../js/audio/taps.js";

function rig({ fail, hold } = {}) {
  const asked = [], wired = [], tracks = [], events = {}, lost = [];
  let tick = null, release;
  const destination = { name: "destination" };
  const analyser = { name: "analyser", connect: (to) => wired.push(["analyser", to.name]), getFloatTimeDomainData: (out) => out.forEach((_, i) => (out[i] = 0.3 * Math.sin((2 * Math.PI * 220 * i) / 48000))) };
  const context = {
    currentTime: 1, sampleRate: 48000, destination,
    createAnalyser: () => analyser,
    createMediaStreamSource: () => ({ connect: (to) => wired.push(["source", to.name]), disconnect: () => wired.push(["source", "off"]) }),
  };
  const audio = { context, available: true, unlock: () => Promise.resolve(true) };
  const track = () => {
    const t = { stopped: false, on: {}, stop() { this.stopped = true; }, addEventListener(n, fn) { this.on[n] = fn; }, removeEventListener(n) { delete this.on[n]; } };
    tracks.push(t);
    return t;
  };
  const mediaDevices = {
    async getUserMedia(constraints) {
      asked.push(constraints);
      if (hold) await new Promise((done) => (release = done));
      if (fail) throw Object.assign(new Error(), { name: fail });
      const list = [track()];
      return { getTracks: () => list };
    },
    enumerateDevices: async () => [{ kind: "audioinput", deviceId: "a", label: "Interface" }, { kind: "audiooutput", deviceId: "b", label: "Out" }],
    addEventListener: (n, fn) => (events[n] = fn),
    removeEventListener: (n) => delete events[n],
  };
  const mic = createMic({ audio, mediaDevices, onLost: (why) => lost.push(why), timers: { setInterval: (fn, ms) => (assert.equal(ms, 23), (tick = fn)), clearInterval: () => (tick = null) } });
  return { mic, context, asked, wired, tracks, events, lost, tick: () => tick?.(), ticking: () => !!tick, release: () => release() };
}

test("asks with the exact constraints, only when opened", async () => {
  const r = rig();
  assert.equal(r.asked.length, 0);
  assert.deepEqual(await r.mic.open(), { ok: true });
  assert.deepEqual(r.asked[0], { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  await r.mic.open({ deviceId: "a" });
  assert.deepEqual(r.asked[1].audio.deviceId, { exact: "a" });
  assert.ok(r.tracks[0].stopped, "the earlier input is let go");
  assert.deepEqual(await r.mic.devices(), [{ id: "a", label: "Interface" }]);
});

test("frames carry pitch and time, and the room is never played back", async () => {
  const r = rig();
  await r.mic.open();
  const got = [];
  const off = r.mic.listen((f) => got.push(f));
  r.tick();
  r.tick(); // the clock hasn't moved
  r.context.currentTime = 1.023;
  r.tick();
  assert.deepEqual(got.map((f) => f.t), [1, 1.023]);
  assert.ok(Math.abs(got[0].hz - 220) < 1 && got[0].samples.length === 4096);
  assert.ok(Math.abs(r.mic.level() - 20 * Math.log10(0.3 / Math.SQRT2)) < 0.2);
  assert.deepEqual(r.wired, [["source", "analyser"]]);
  off();
  r.context.currentTime = 2;
  r.tick();
  assert.equal(got.length, 2);
});

test("refusals come back as codes", async () => {
  for (const [name, reason] of [["NotAllowedError", "denied"], ["NotFoundError", "missing"], ["OverconstrainedError", "missing"], ["NotReadableError", "busy"], ["TypeError", "unsupported"]]) {
    const r = rig({ fail: name });
    assert.deepEqual(await r.mic.open(), { ok: false, reason });
    assert.equal(r.mic.isOpen, false);
  }
  const none = createMic({ audio: {}, mediaDevices: undefined });
  assert.deepEqual(await none.open(), { ok: false, reason: "unsupported" });
});

test("close stops the tracks, and a lost input is reported", async () => {
  const r = rig();
  await r.mic.open();
  assert.ok(r.mic.isOpen && r.ticking());
  r.mic.close();
  assert.ok(r.tracks[0].stopped && !r.mic.isOpen && !r.ticking());
  assert.equal(r.mic.level(), -200);
  assert.deepEqual(r.events, {});
  await r.mic.open();
  r.events.devicechange();
  assert.ok(r.mic.isOpen);
  r.tracks[1].on.ended();
  assert.deepEqual(r.lost, ["devices", "ended"]);
  assert.ok(!r.mic.isOpen && r.tracks[1].stopped);
});

test("closed while the browser was still asking: nothing stays on", async () => {
  const r = rig({ hold: true });
  const opening = r.mic.open();
  r.mic.close();
  r.release();
  assert.deepEqual(await opening, { ok: false, reason: "cancelled" });
  assert.ok(r.tracks[0].stopped && !r.mic.isOpen);
});

function element(extra = {}) {
  const on = {};
  return {
    ...extra,
    addEventListener: (n, fn) => (on[n] = fn),
    removeEventListener: (n, fn) => { if (on[n] === fn) delete on[n]; },
    on,
    fire(type, props = {}) {
      const e = { timeStamp: 0, prevented: false, preventDefault() { this.prevented = true; }, ...props };
      on[type]?.(e);
      return e;
    },
  };
}

test("taps are audio times less the latency, from keys and the pad", () => {
  const doc = element(), pad = element({ ownerDocument: doc });
  const taps = createTaps({ target: pad, toAudioTime: (ms) => ms / 1000 + 10, latencyMs: 100 });
  const seen = [];
  taps.onTap((t) => seen.push(t));
  assert.equal(doc.fire("keydown", { key: " " }).prevented, false);
  taps.start();
  assert.ok(doc.fire("keydown", { key: " ", timeStamp: 1000 }).prevented);
  assert.ok(doc.fire("keydown", { key: " ", repeat: true, timeStamp: 1100 }).prevented, "held Space doesn't scroll");
  assert.ok(doc.fire("keyup", { key: " " }).prevented);
  doc.fire("keydown", { key: "a", timeStamp: 1200 });
  assert.equal(doc.fire("keydown", { key: "Enter", ctrlKey: true }).prevented, false);
  pad.fire("pointerdown", { button: 0, timeStamp: 1500 });
  pad.fire("pointerdown", { button: 2, timeStamp: 1600 });
  doc.fire("keydown", { key: "Enter", timeStamp: 2000 });
  const times = taps.stop();
  assert.deepEqual(times.map((t) => +t.toFixed(3)), [10.9, 11.4, 11.9]);
  assert.deepEqual(seen, times);
  assert.ok(doc.fire("keyup", { key: "Enter" }).prevented, "let go after stop, still no click");
  assert.deepEqual([Object.keys(doc.on), Object.keys(pad.on)], [[], []]);
  taps.start();
  taps.destroy();
  assert.deepEqual([Object.keys(doc.on), Object.keys(pad.on)], [[], []]);
});
