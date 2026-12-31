import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseSound, soundEvents } from "../js/lib/sound-text.js";

const load = (f) => JSON.parse(fs.readFileSync(new URL(`../spec/data/${f}`, import.meta.url), "utf8"));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test("every example in the lessons and the primer parses", () => {
  const { lessons } = load("lessons.json"), { cards } = load("primer.json");
  assert.equal(lessons.length, 84);
  for (const l of lessons) assert.ok(l.hear?.a && l.hear?.b, l.id);
  for (const item of [...lessons, ...cards]) {
    if (!item.hear) continue;
    for (const side of ["a", "b"]) {
      const { events, seconds, beats } = soundEvents(item.hear[side], { click: !!item.hear.click });
      assert.ok(events.length && beats > 0, item.id);
      near(seconds, (beats * 60) / 96);
      events.forEach((e, i) => assert.ok(e.dur > 0 && e.t < seconds && (!i || e.t >= events[i - 1].t), item.id));
    }
  }
});
test("tokens read as notes, hits and rests", () => {
  assert.deepEqual(parseSound("E3 C4+E4+G4:2 r:.5 g:.25"), [
    { notes: ["E3"], hit: null, rest: false, beats: 1 },
    { notes: ["C4", "E4", "G4"], hit: null, rest: false, beats: 2 },
    { notes: null, hit: null, rest: true, beats: .5 },
    { notes: null, hit: "g", rest: false, beats: .25 },
  ]);
});
test("rests are silent but take time, and tempo sets the seconds", () => {
  const { events, seconds, beats } = soundEvents("E3 r:1 F3:2", { bpm: 60 });
  assert.equal(beats, 4); assert.equal(seconds, 4);
  assert.deepEqual(events, [{ t: 0, dur: 1, notes: ["E3"] }, { t: 2, dur: 2, notes: ["F3"] }]);
});
test("the click ticks every whole beat with an accent every fourth", () => {
  const { events } = soundEvents("E3:4.5", { bpm: 60, click: true });
  const clicks = events.filter((e) => e.sound === "click");
  assert.deepEqual(clicks.map((e) => e.hit).join(""), "XxxxX");
  assert.deepEqual(clicks.map((e) => e.t), [0, 1, 2, 3, 4]);
});
test("in w30-2 the first hits are together and the layers fall at 0 1 2 against 0 1.5", () => {
  const { hear } = load("lessons.json").lessons.find((l) => l.id === "w30-2");
  const { events } = soundEvents(hear.a, { bpm: 60 });
  assert.deepEqual(events[0].notes, ["C5", "C3"]);
  const at = (n) => events.filter((e) => e.t < 3 && e.notes.includes(n)).map((e) => e.t);
  assert.deepEqual(at("C5"), [0, 1, 2]); assert.deepEqual(at("C3"), [0, 1.5]);
});
test("unreadable text is refused", () => {
  for (const bad of ["H4", "E", "C4+:1", "C4:0", "C4:x", "C4:1:1", "r4", "XX"]) assert.throws(() => parseSound(bad), RangeError, bad);
  assert.throws(() => parseSound(null), RangeError);
  assert.throws(() => soundEvents("E3", { bpm: 0 }), RangeError);
});
