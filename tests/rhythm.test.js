import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as R from "../js/lib/rhythm.js";

const data = JSON.parse(fs.readFileSync(new URL("../spec/data/rhythms.json", import.meta.url), "utf8"));
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg ?? ""} ${a} is not ${b}`);
const sorted = (events) => events.every((e, i) => !i || e.t >= events[i - 1].t);

test("every pattern gives sorted events of the right total length", () => {
  for (const p of data.patterns) {
    assert.equal(p.steps.length, p.bars * p.beatsPerBar * p.stepsPerBeat, p.id);
    const want = Array.from({ length: p.bars }, (_, b) => (p.beatsPerBar * 60) / (p.tempoMap?.[b] ?? p.bpm)).reduce((a, b) => a + b);
    near(R.stepTimes(p).at(-1), want, p.id);
    const countIn = (p.beatsPerBar * 60) / (p.tempoMap?.[0] ?? p.bpm);
    const out = R.patternEvents(R.patternOf(p.id), { repeats: 2, countIn: 1, click: true });
    near(out.start, countIn, p.id); near(out.seconds, countIn + 2 * want, p.id);
    assert.equal(out.bars, 2 * p.bars);
    assert.ok(sorted(out.events), p.id);
    for (const e of out.events) assert.ok(e.dur > 0 && e.t + e.dur <= out.seconds + 1e-9, p.id);
    assert.equal(out.events.filter((e) => e.sound === "drum").length, 2 * [...p.steps].filter((c) => "Xxg".includes(c)).length, p.id);
    assert.equal(R.countWords(p).length, p.steps.length);
    assert.equal(R.noteLengths(p).length, R.hits(p).length);
    assert.ok(R.closestHits(p) > 0 && R.closestHits(p) <= want, p.id);
  }
});
test("every polyrhythm gives sorted events of the right total length", () => {
  for (const p of data.polyrhythms) {
    for (const layer of p.layers) assert.equal(layer.length, p.grid, p.id);
    const length = (p.beats * 60) / p.bpm, entry = R.patternOf(p.id);
    assert.ok(R.isPoly(entry));
    const out = R.polyEvents(entry, { repeats: 2, countInBeats: 3 });
    near(out.start, (3 * 60) / p.bpm); near(out.seconds, out.start + 2 * length);
    assert.ok(sorted(out.events));
    for (const e of out.events) assert.ok(e.dur > 0 && e.t + e.dur <= out.seconds + 1e-9, p.id);
    assert.deepEqual([...new Set(out.events.filter((e) => e.sound === "drum").map((e) => e.layer))].sort(), [0, 1]);
  }
});
test("3 against 2 starts together", () => {
  const [a, b] = R.polyLayers(R.patternOf("r30a")), beat = 60 / 72;
  assert.deepEqual(a.hits.map((h) => h.step), [0, 2, 4]); assert.deepEqual(b.hits.map((h) => h.step), [0, 3]);
  assert.equal(a.hits[0].t, b.hits[0].t); near(b.hits[1].t, beat);
});
test("r26a speeds up at the third bar", () => {
  const p = R.patternOf("r26a"), slow = 60 / 90 / 2, fast = 60 / 112 / 2;
  const want = [], steps = [0, 2, 4, 5, 6], lengths = [2, 2, 1, 1, 2];
  for (let bar = 0, from = 0; bar < 4; bar++) {
    const d = bar < 2 ? slow : fast;
    steps.forEach((s, i) => want.push({ t: from + s * d, dur: lengths[i] * d }));
    from += 8 * d;
  }
  const got = R.patternEvents(p).events;
  assert.equal(got.length, want.length);
  got.forEach((e, i) => { near(e.t, want[i].t, i); near(e.dur, want[i].dur, i); assert.equal(e.sound, "drum"); });
  const counted = R.patternEvents(p, { countIn: 2, click: true }).events.filter((e) => e.sound === "click");
  near(counted[1].t, 60 / 90); near(counted.at(-1).dur, 60 / 112);
});
test("ties, silence and lengths", () => {
  const p = { steps: "x--.g-X.", beatsPerBar: 4, stepsPerBeat: 2, bars: 1, bpm: 60 };
  assert.deepEqual(R.hits(p), [{ step: 0, t: 0, dur: 1.5, hit: "x" }, { step: 4, t: 2, dur: 1, hit: "g" }, { step: 6, t: 3, dur: .5, hit: "X" }]);
  assert.deepEqual(R.noteLengths(p), [1.5, 1, .5]);
  assert.equal(R.closestHits(p), 1); // from the last hit round to the first
});
test("6/8 and 12/8 click the felt beat", () => {
  for (const [id, hits] of [["r08a", "Xx"], ["r25a", "Xxxx"]]) {
    const p = R.patternOf(id);
    const clicks = R.patternEvents(p, { countIn: 1 }).events.filter((e) => e.sound === "click");
    assert.equal(clicks.map((c) => c.hit).join(""), hits);
    clicks.forEach((c, i) => near(c.t, (i * 3 * 60) / p.bpm));
    const under = R.patternEvents(p, { click: true }).events.filter((e) => e.sound === "click");
    assert.equal(under.length, hits.length);
  }
});
test("grouped bars accent each group and are counted by group", () => {
  const clicks = R.patternEvents(R.patternOf("r29a"), { countIn: 1 }).events.filter((e) => e.sound === "click");
  assert.equal(clicks.map((c) => c.hit).join(""), "XxXxXxx");
  assert.equal(R.countWords(R.patternOf("r29a")).join(" "), "1 2 1 2 1 2 3");
  assert.equal(R.countWords(R.patternOf("r28a")).join(" "), "1 and 2 and 3 and 1 and 2 and");
});
test("counting words follow the subdivision", () => {
  const words = (id, n) => R.countWords(R.patternOf(id)).slice(0, n).join(",");
  assert.equal(words("r01a", 4), "1,and,2,and");
  assert.equal(words("r02a", 5), "1,e,and,a,2");
  assert.equal(words("r06a", 4), "1,trip,let,2");
  assert.equal(words("r07a", 7), "1,,,,,,2");
  assert.equal(words("r08a", 6), "1,2,3,4,5,6");
  assert.equal(words("r03a", 16).split(",")[8], "1");
});
test("unknown rhythms are refused", () => {
  assert.throws(() => R.patternOf("r99z"), RangeError);
  assert.throws(() => R.stepTimes(R.patternOf("r30a")), RangeError);
  assert.throws(() => R.polyLayers(R.patternOf("r01a")), RangeError);
});
