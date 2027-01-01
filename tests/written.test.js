import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { gradeWritten, words } from "../js/lib/grade/written.js";
import { exampleOf, writtenFor, written } from "../js/lib/lesson-example.js";
import { scaleNotes, chordNotes } from "../js/lib/theory.js";
import { chordsInKey, numeralChord } from "../js/lib/numeral.js";

const { lessons } = JSON.parse(fs.readFileSync(new URL("../spec/data/lessons.json", import.meta.url), "utf8"));
const of = Object.fromEntries(lessons.map((l) => [l.id, l]));
const grade = (id, text) => gradeWritten(of[id].write.check, text, of[id].write);

test("every model answer the app can mark is marked right", () => {
  for (const l of lessons.filter((l) => l.write.check)) {
    const model = l.write.check.split(" ").map((w) => w.replace("?", "").split("|"));
    assert.ok(gradeWritten(l.write.check, model.map((w) => w[0]).join(" "), l.write).right, l.id);
    assert.ok(gradeWritten(l.write.check, model.map((w) => w.at(-1)).join(", "), l.write).right, l.id + " (alternatives)");
    assert.ok(!gradeWritten(l.write.check, "", l.write).right, l.id + " (empty)");
  }
});
test("every model answer, typed exactly as the app shows it, is marked right", () => {
  for (const l of lessons.filter((l) => l.write.check)) assert.ok(gradeWritten(l.write.check, l.write.answer, l.write).right, `${l.id}: ${l.write.answer}`);
});
test("leaving room for words doesn't let a wrong answer through", () => {
  assert.ok(grade("w08-2", "a 2nd and a 6th").right); assert.ok(!grade("w08-2", "a sixth; a second").right); assert.ok(!grade("w08-2", "a second").right);
  assert.ok(grade("w24-2", "A7 with C#").right); assert.ok(!grade("w24-2", "A or D7, with C#").right); assert.ok(!grade("w24-2", "D or A, with C#").right);
  assert.ok(!grade("w26-3", "A, with G").right); assert.ok(!grade("w10-1", "C# E F Ab C").right, "a missing A is still missing");
  assert.ok(grade("w07-1", "(F C) (Bb F)").right); assert.ok(!grade("w12-3", "Em (C major)").right);
});
test("the answers agree with the engine", () => {
  const all = (...lists) => lists.flat().join(" "), sym = (key, ...n) => n.map((x) => numeralChord(key, x).symbol);
  const want = {
    "w03-1": scaleNotes("D", "major"), "w04-3": scaleNotes("Eb", "major"), "w10-1": [...chordNotes("A", "maj"), ...chordNotes("F", "min")],
    "w10-2": [...chordNotes("F#", "dim"), ...chordNotes("G", "aug")], "w11-1": chordsInKey("D").map((c) => c.symbol), "w11-3": [...sym("E", "I", "IV", "V"), ...sym("F", "I", "IV", "V")],
    "w12-1": [...sym("G", "vi", "ii"), ...sym("E", "vi", "ii")], "w12-2": sym("A", "iii", "vii°"), "w13-2": sym("D", "I@3"), "w14-2": chordsInKey("E", "minor").map((c) => c.symbol),
    "w14-3": [...numeralChord("D", "V").notes, ...numeralChord("E", "V").notes], "w15-1": scaleNotes("C", "melodicMinor"), "w15-3": scaleNotes("E", "blues"),
    "w16-1": [...scaleNotes("D", "dorian"), ...scaleNotes("E", "phrygian")], "w16-2": scaleNotes("G", "mixolydian"), "w16-3": scaleNotes("C", "lydian"),
    "w17-3": sym("G", "vi"), "w18-1": [...sym("D", "I", "V", "vi", "IV"), ...sym("E", "I", "V", "vi", "IV")], "w18-3": sym("B", "i", "bVI", "bIII", "bVII"),
    "w22-1": ["maj7", "7", "m7"].flatMap((c) => chordNotes("F", c)), "w22-2": ["m7b5", "dim7"].flatMap((c) => chordNotes("B", c)), "w22-3": sym("G", "ii7", "V7", "Imaj7"),
    "w23-2": ["sus4", "sus2", "add9"].flatMap((c) => chordNotes("A", c)), "w24-1": sym("C", "V7/ii"), "w24-3": sym("D", "V/vi", "V/ii"),
    "w25-1": [...sym("G", "iv"), "Eb"], "w25-2": [...sym("E", "bVI", "bVII", "I"), ...sym("A", "bVI", "bVII", "I")], "w27-1": [...sym("A", "bII"), ...sym("D", "bII")], "w27-2": sym("D", "subV7"),
  };
  for (const [id, list] of Object.entries(want)) assert.ok(grade(id, all(list)).right, `${id}: engine says ${all(list)}, data says ${of[id].write.check}`);
  assert.ok(grade("w27-3", all(scaleNotes("G", "wholeTone"))).right, all(scaleNotes("G", "wholeTone")));
});
test("the way people type is accepted", () => {
  assert.ok(grade("w03-1", "d, e, f♯, g, a, b, c♯").right); assert.ok(grade("w11-1", "D em f#m G A bm c#dim").right);
  assert.ok(grade("w13-2", "d/f#").right); assert.ok(grade("w06-1", "6th, 3rd, 4th").right); assert.ok(grade("w06-2", "Major Sixth and Perfect Fifth").right);
  assert.ok(grade("w07-2", "F# and C").right); assert.ok(grade("w28-3", "four bars").right); assert.ok(grade("w04-2", "A: F# C# G#").right);
  assert.deepEqual(words("bb"), ["bb"]); assert.ok(gradeWritten("Bb", "bb").right);
});
test("numeral case matters", () => { assert.ok(grade("w11-2", "I V vi IV").right); assert.ok(!grade("w11-2", "I V VI IV").right); });
test("right sound with the wrong name is its own kind of wrong", () => {
  const r = grade("w10-1", "A Db E F G# C");
  assert.deepEqual([r.right, r.spelling, r.parts.filter((p) => p.spelling).map((p) => p.wanted)], [false, true, ["C#", "Ab"]]);
  assert.equal(grade("w10-1", "A C E F Ab C").spelling, false);
});
test("missing and extra words are wrong and reported", () => {
  assert.equal(grade("w03-1", "D E F# G A B").parts.at(-1).given, null); assert.deepEqual(grade("w03-2", "B D F# A").extra, ["A"]);
  assert.ok(!grade("w07-2", "C F# G").right);
});
test("every example becomes a picture", () => {
  for (const l of lessons) for (const k of ["a", "b"]) {
    const e = exampleOf(l.hear[k]);
    if (e.kind === "rhythm") assert.equal(e.pattern.steps.length, e.pattern.bars * e.pattern.beatsPerBar * e.pattern.stepsPerBeat, l.id);
    else assert.ok(e.notes.length && e.items.length, l.id);
  }
  assert.equal(exampleOf(of["w01-1"].hear.a).pattern.beatsPerBar, 4); assert.equal(exampleOf(of["w01-1"].hear.b).pattern.beatsPerBar, 3);
  assert.equal(exampleOf("X:.5 x:.5 g:.5 r:.5").pattern.steps, "Xxg.");
});
test("guitar notes are written an octave up", () => {
  assert.deepEqual(written({ notes: ["E2"] }, writtenFor(["E2"], "guitar")).notes, ["E3"]); assert.equal(writtenFor(["C3", "E3"], "keyboard").clef, "bass"); assert.equal(writtenFor(["C4"], "keyboard").clef, "treble");
});
