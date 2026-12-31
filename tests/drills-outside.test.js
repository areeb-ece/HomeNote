// The outside-note and key-change drills of weeks 24 to 27.
import test from "node:test";
import assert from "node:assert/strict";
import * as detect from "../js/lib/drills/outside-detect.js";
import * as name from "../js/lib/drills/outside-name.js";
import * as change from "../js/lib/drills/key-change.js";
import { DRILLS, makeQuestion } from "../js/lib/drills/index.js";
import { drillInfo } from "../js/lib/drills/contract.js";
import { isOutside } from "../js/lib/gen/progression.js";
import { midi, pitchClass } from "../js/lib/note.js";
import { chordNotes, degreeNote, keyScale } from "../js/lib/theory.js";
import { numeralChord } from "../js/lib/numeral.js";
import { holdsUp, paramsUsed } from "./drill-harness.js";

const EXPLAIN = {
  "outside-detect": {
    right: "You caught the outside note.", none: "Every chord stayed in the key.",
    missed: "You missed {label}. It brings in {note}.", extra: "You caught it. The other taps were on chords from the key.",
    both: "You missed {label}, which brings in {note}. Some taps were on chords from the key.",
  },
  "outside-name": { right: "{degree}, from {chord}: a half step {way} {plain}.", wrong: "It was {degree}, from {chord}: a half step {way} {plain}. Listen again." },
  "key-change": {
    stay: "Home stayed.", moved: "Home moved to {target}: {root} {mode}.",
    wrongStay: "Home stayed. Hum the first chord's home note and check it at the end.", wrong: "Home moved to {target}: {root} {mode}.",
  },
};
for (const drill of [detect, name, change]) {
  if (!DRILLS.has(drill.id)) DRILLS.set(drill.id, drill);
  drillInfo(drill.id).explain ??= EXPLAIN[drill.id];
}
const many = (id, params, count = 600) => Array.from({ length: count }, (_, i) => makeQuestion(id, params, i * 7919 + 1));
const borrowedSet = { labels: ["iv", "bVI", "bVII", "V/V", "V7/IV", "bIII", "bII"] };

holdsUp("outside-detect", {
  params: [...paramsUsed("outside-detect"), borrowedSet],
  correct: (q) => q.wanted.map((r) => r.from + 0.3), wrong: (q) => (q.wanted.length ? [] : [1]),
});
holdsUp("outside-name", { params: [...paramsUsed("outside-name"), { degrees: ["b2", "b3", "#4", "b6", "b7"] }] });
holdsUp("key-change");

test("outside regions match the chords, which stay off both ends", () => {
  const places = new Array(8).fill(0);
  for (const p of [{ labels: ["V/V", "V/vi", "V/ii"] }, borrowedSet]) for (const q of many("outside-detect", p, 1500)) {
    const out = q.chords.map((c) => isOutside(c));
    assert.ok(!out[0] && !out[7], q.chords.join(" "));
    const found = [];
    out.forEach((o, i) => { if (!o) return; places[i]++; if (out[i - 1]) found.at(-1)[1] = i + 1; else found.push([i, i + 1]); });
    assert.deepEqual(q.wanted.map((r) => [Math.round(r.from / 1.3), Math.round(r.to / 1.3)]), found);
    const label = q.itemKey.slice(5), all = q.wanted.flatMap((r) => r.labels);
    if (label === "none") assert.equal(all.length, 0); else assert.ok(all.includes(label) && all.length <= 3, `${label}: ${q.chords}`);
  }
  const inner = places.slice(1, 7);
  assert.ok(Math.max(...inner) < 1.35 * Math.min(...inner), String(inner));
});
test("taps are matched to regions", () => {
  const q = makeQuestion("outside-detect", { labels: ["V/V"], item: "outd:V/V" }, 3), [r] = q.wanted;
  assert.equal(detect.grade(q, [...q.wanted.map((x) => x.to + 0.6), r.from]).right, true);
  const bad = detect.grade(q, [0.2]);
  assert.deepEqual([bad.right, bad.wrong, bad.regions[0].tapped], [false, [0.2], false]);
  assert.equal(detect.grade(q, []).right, false);
  const none = makeQuestion("outside-detect", { item: "outd:none" }, 3);
  assert.deepEqual([detect.grade(none, []).right, detect.grade(none, undefined).right], [true, false]);
});
test("the outside chord's top note is the answer and doesn't stand out", () => {
  const list = many("outside-name", { degrees: ["b2", "b3", "#4", "b6", "b7"] });
  let high = 0, low = 0;
  for (const q of list) {
    const tops = q.voices.map((v) => midi(v.upper.at(-1))), mine = tops[q.at], rest = tops.filter((_, i) => i !== q.at);
    assert.equal(pitchClass(q.voices[q.at].upper.at(-1)), pitchClass(degreeNote(q.key.root, q.wanted)));
    assert.deepEqual(q.voices.map((v) => v.upper.length), [3, 3, 3, 3]);
    assert.equal(q.chords.filter((c) => isOutside(c)).length, 1);
    high += rest.every((t) => t < mine); low += rest.every((t) => t > mine);
  }
  for (const n of [high, low]) assert.ok(n / list.length > 0.15 && n / list.length < 0.45, `${n / list.length}`);
});
test("a key change is what it says", () => {
  const list = many("key-change", {}, 4000);
  let guessed = 0, stays = 0;
  for (const q of list) {
    const { root, mode } = q.newKey, chord = (r, type) => chordNotes(r, type).map(pitchClass).sort().join();
    const heard = (i) => [...new Set(q.voices.at(i).upper.map(pitchClass))].sort().join();
    assert.equal(heard(-2), chord(degreeNote(root, "5"), "maj"));
    assert.equal(heard(-1), chord(root, mode === "major" ? "maj" : "min"));
    if (q.wanted === "stay") assert.equal(root, q.key.root); else assert.equal(root, degreeNote(q.key.root, q.wanted));
    assert.equal(heard(0) === heard(-1), q.wanted === "stay", "same first and last chord only when home stayed");
    if (q.pivot) for (const scale of [keyScale(q.key.root), keyScale(root, mode)]) {
      const fits = new Set(scale.map(pitchClass));
      assert.ok(numeralChord(root, q.pivot).notes.every((n) => fits.has(pitchClass(n))), `${q.key.root} ${root} ${q.pivot}`);
    }
    const inKey = new Set(keyScale(q.key.root).map(pitchClass));
    const outside = q.sound.events.some((e) => e.notes.some((n) => !inKey.has(pitchClass(n))));
    guessed += outside !== (q.wanted === "stay"); stays += q.wanted === "stay";
    assert.ok(q.sound.events.every((e) => e.notes.every((n) => midi(n) >= 38 && midi(n) <= 84)));
    assert.equal(q.sound.events.length, 18);
  }
  assert.ok(guessed / list.length < 0.77, `outside note predicts ${guessed / list.length}`);
  assert.ok(Math.abs(stays / list.length - 0.5) < 0.04);
  assert.equal(change.weight("kc:stay", { targets: ["stay", "5", "4"] }), 2);
});
