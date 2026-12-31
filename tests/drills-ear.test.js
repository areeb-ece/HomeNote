// The ear drills of weeks 6 to 21: intervals, chords, modes, lines, whole songs and reference notes.
import test from "node:test";
import assert from "node:assert/strict";
import { holdsUp, paramsUsed, share, near } from "./drill-harness.js";
import { DRILLS, makeQuestion } from "../js/lib/drills/index.js";
import { paramsOf } from "../js/lib/drills/contract.js";
import { midi, pitchClass } from "../js/lib/note.js";
import { modeRiff } from "../js/lib/gen/mode-riff.js";
import { createRng } from "../js/lib/rng.js";
import { scaleOf } from "../js/lib/theory.js";

const firstOff = (q) => q.wanted.map((d, i) => (i ? d : q.input.options.find((o) => o !== d)));
for (const id of ["step-leap", "interval-key", "interval-free", "chord-quality", "inversion-id", "cadence-id", "mode-id"]) holdsUp(id);
holdsUp("ref-detect", { params: [...paramsUsed("ref-detect"), { before: 60 }] });
holdsUp("ref-name", { params: [...paramsUsed("ref-name"), { before: 65 }] });
holdsUp("bass-move", { wrong: firstOff, params: [...paramsUsed("bass-move"), { mode: "minor", degrees: ["1", "b3", "4", "5", "b6", "b7"] }] });
holdsUp("progression-id", { wrong: firstOff });
holdsUp("line-follow", { wrong: firstOff });
const copy = (q) => q.wanted.map((b) => ({ ...b }));
holdsUp("dictation", { count: 150, params: [...paramsUsed("dictation"), { mode: "minor", level: 2, bars: 4 }], correct: copy, wrong: (q) => [] });

const all12 = ["m2", "M2", "m3", "M3", "P4", "A4", "P5", "m6", "M6", "m7", "M7", "P8"];
const notes = (q) => q.sound.events.at(-1).notes.concat(q.sound.events.at(-2).notes).map(midi);
/** The best anyone could do from one clue alone: for every value of it, always the commonest answer. */
function bestFrom(id, params, clue, count = 6000) {
  const seen = {};
  for (let s = 1; s <= count; s++) { const q = makeQuestion(id, params, s), k = clue(q); (seen[k] ??= {})[String(q.wanted)] = (seen[k][String(q.wanted)] ?? 0) + 1; }
  return Object.values(seen).reduce((n, by) => n + Math.max(...Object.values(by)), 0) / count;
}
test("one note of an interval alone says little about the interval", () => {
  const first = (q) => q.sound.events.at(-2).notes[0];
  const p = { set: all12, directions: ["up", "down"] };
  assert.ok(bestFrom("interval-free", p, first) < 0.2, `free ${bestFrom("interval-free", p, first)}`);
  for (const [name, pick] of [["highest", Math.max], ["lowest", Math.min]]) { const got = bestFrom("interval-free", p, (q) => pick(...notes(q))); assert.ok(got < 0.21, `${name} ${got}`); }
  assert.ok(bestFrom("interval-key", p, first) < 0.25, `in a key ${bestFrom("interval-key", p, first)}`);
});
test("neither the root, the lowest nor the highest note gives a chord's type or its bass away", () => {
  const p = { set: ["maj", "min", "dim", "aug"] };
  near(bestFrom("chord-quality", p, (q) => midi(q.sound.events[0].notes[0])), 1 / 4, "lowest note", 0.06);
  near(bestFrom("chord-quality", p, (q) => midi(q.sound.events[0].notes.at(-1))), 1 / 4, "highest note", 0.12);
  near(bestFrom("inversion-id", { inversions: [0, 1, 2] }, (q) => midi(q.sound.events[0].notes[0])), 1 / 3, "bass note", 0.06);
  near(bestFrom("inversion-id", { inversions: [0, 1, 2] }, (q) => midi(q.sound.events[1].notes.at(-1))), 1 / 3, "top note", 0.06);
});
test("neighbouring questions share no chord root and no interval note", () => {
  let before;
  for (let s = 1; s < 300; s++) { const q = makeQuestion("chord-quality", { before }, s); assert.notEqual(q.carry, before); before = q.carry; }
  before = undefined;
  for (let s = 1; s < 300; s++) { const q = makeQuestion("interval-free", { set: all12, before }, s); assert.ok(!before?.some((n) => q.carry.includes(n))); before = q.carry; }
});
test("the second listen of a chord spreads the same notes out", () => {
  const q = makeQuestion("chord-quality", { set: ["maj7"] }, 4);
  assert.deepEqual(q.again.events.map((e) => e.notes[0]), q.sound.events[0].notes);
});
test("mode riffs use the telling note twice, once on a strong beat, and fit no other choice", () => {
  const set = ["naturalMinor", "dorian", "phrygian", "mixolydian", "lydian", "major"];
  for (const id of set) for (let s = 1; s < 200; s++) {
    const { notes: line } = modeRiff(createRng(s), id, { key: "D", set }), tell = scaleOf(id).tellingNote, bare = line.map((n) => n.degree.replace(/[,']/, ""));
    if (tell) { assert.ok(bare.filter((d) => d === tell).length >= 2, `${id} ${bare}`); assert.ok(line.some((n, i) => bare[i] === tell && n.beat % 2 === 0)); }
    assert.equal(set.filter((x) => bare.every((d) => scaleOf(x).degrees.includes(d))).join(), id, bare.join(" "));
  }
});
test("a cadence question can't be guessed from its first half", () => {
  for (const level of ["open-closed", "four"]) near(bestFrom("cadence-id", { level }, (q) => q.chords.slice(0, 2).join()), level === "four" ? 1 / 4 : 1 / 2, level, 0.1);
});
test("a follow-the-line answer isn't one note held", () => {
  for (let s = 1; s < 300; s++) assert.ok(new Set(makeQuestion("line-follow", {}, s).wanted).size > 2);
});
test("the top line of a follow-the-line question never jumps further than half an octave", () => {
  let far = 0;
  for (const p of paramsUsed("line-follow")) for (let s = 1; s < 400; s++) { const top = makeQuestion("line-follow", p, s).voices.map((v) => midi(v.upper.at(-1))); far += top.some((n, i) => i && Math.abs(n - top[i - 1]) > 6); }
  assert.equal(far, 0);
});
test("about 45% of detect questions are something else, half of those a half step away", () => {
  let none = 0, near1 = 0, before = null;
  for (let s = 1; s <= 4000; s++) {
    const q = makeQuestion("ref-detect", { notes: ["E", "A"], ...(before !== null && { before }) }, s), m = midi(q.note);
    if (before !== null) assert.ok(Math.abs(m - before) >= 13, `${before} then ${m}`);
    before = m;
    if (q.wanted === "none") { none++; if ([4, 9].some((r) => [1, 11].includes((((m - r) % 12) + 12) % 12))) near1++; }
  }
  assert.ok(Math.abs(none / 4000 - 0.45) < 0.05, String(none / 4000));
  assert.ok(Math.abs(near1 / none - 0.5) < 0.06, String(near1 / none));
  near(share("ref-detect", { notes: ["E", "A"] }, (q) => (midi(q.note) > 66 ? "E" : "A")), 0.3, "high against low", 0.05);
});
test("ref-name says the way from the nearest note", () => {
  const q = makeQuestion("ref-name", { item: "ref:name:G" }, 2), r = DRILLS.get("ref-name").grade(q, "A");
  assert.equal(r.explain, "A, then a whole step down: G.");
  assert.equal(r.parts[0].given, "A");
});
test("a chart is marked in pairs, and one missed note doesn't spoil the bar", () => {
  const q = makeQuestion("dictation", { maxMistakes: 1 }, 9), { grade } = DRILLS.get("dictation"), chart = copy(q);
  chart[1] = { ...chart[1], melody: chart[1].melody.slice(1) };
  const one = grade(q, chart);
  assert.deepEqual([one.mistakes, one.right, one.byPart], [1, true, { melody: 1, bass: 0, chords: 0 }]);
  chart[0] = { ...chart[0], chords: ["ii"] };
  const two = grade(q, chart);
  assert.deepEqual([two.mistakes, two.right], [2, false]);
  assert.ok(two.notes.some((n) => n.itemKey === `prog:major:${q.wanted[0].chords[0]}` && n.given === "ii"));
});
test("practice songs keep to their level", () => {
  for (let s = 1; s < 200; s++) {
    const one = makeQuestion("dictation", { level: 1 }, s).wanted, three = makeQuestion("dictation", { level: 3 }, s).wanted;
    assert.ok(one.every((b) => b.chords.length === 1 && b.bass.length === 1 && ["I", "IV", "V", "vi"].includes(b.chords[0])));
    assert.equal(one.at(-1).chords.at(-1), "I");
    assert.equal(new Set(three.flatMap((b) => b.chords).filter((c) => c.includes("/") || /^(b|iv)/.test(c))).size, 1);
  }
});
