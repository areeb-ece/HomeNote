import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as T from "../js/lib/theory.js";
import { midi } from "../js/lib/note.js";

const data = (f) => JSON.parse(fs.readFileSync(new URL(`../spec/data/${f}`, import.meta.url), "utf8"));
const ref = data("reference-answers.json"), theory = data("theory.json");

test("degrees are read, counted and spelled", () => {
  assert.deepEqual(T.parseDegree("b3"), { n: 3, acc: -1, octave: 0 });
  assert.deepEqual(T.parseDegree("bb7"), { n: 7, acc: -2, octave: 0 });
  assert.deepEqual(T.parseDegree("7,"), { n: 7, acc: 0, octave: -1 });
  assert.deepEqual(T.parseDegree("1'"), { n: 1, acc: 0, octave: 1 });
  for (const [d, h] of [["1", 0], ["b3", 3], ["#4", 6], ["9", 14], ["11", 17], ["13", 21], ["7,", -1], ["1'", 12]]) assert.equal(T.degreeHalfSteps(d), h, d);
  assert.equal(T.degreeNote("F", "b3"), "Ab"); assert.equal(T.degreeNote("F3", "b3"), "Ab3");
  assert.equal(T.degreeNote("C4", "7,"), "B3"); assert.equal(T.degreeNote("C4", "9"), "D5");
  assert.equal(T.noteDegree("F", "Ab"), "b3"); assert.equal(T.noteDegree("A", "C", "naturalMinor"), "b3");
});
test("noteDegree inverts degreeNote", () => {
  for (const [root] of theory.naming.majorKeys) for (const acc of ["b", "", "#"]) for (let n = 1; n <= 7; n++) {
    let note;
    try { note = T.degreeNote(root, acc + n); } catch (e) { assert.ok(e instanceof RangeError); continue; }
    assert.equal(T.noteDegree(root, note), acc + n, `${root} ${acc}${n}`);
  }
});
test("scales match the reference answers", () => {
  for (const [id, keys] of Object.entries(ref.scales)) for (const [root, want] of Object.entries(keys)) assert.deepEqual(T.scaleNotes(root, id), want, `${root} ${id}`);
});
test("chords match the reference answers", () => {
  for (const [id, roots] of Object.entries(ref.chords)) for (const [root, want] of Object.entries(roots)) assert.deepEqual(T.chordNotes(root, id), want, `${root} ${id}`);
});
test("scales and chords with octaves rise", () => {
  for (const notes of [...theory.scales.map((s) => T.scaleNotes("A3", s.id)), ...theory.chords.map((c) => T.chordNotes("A3", c.id))]) {
    for (let i = 1; i < notes.length; i++) assert.ok(midi(notes[i]) > midi(notes[i - 1]), String(notes));
  }
});
test("intervals match the reference answers", () => {
  for (const { low, high, id } of ref.intervals) assert.equal(T.intervalBetween(low, high), id, `${low} ${high}`);
});
test("intervals survive a round trip in both directions", () => {
  for (const from of ["C4", "D4", "F4", "G4", "A3", "Bb3", "E4"]) for (const { id, letters } of theory.intervals) {
    const up = T.intervalNote(from, id), down = T.intervalNote(from, id, "down");
    assert.equal(T.intervalBetween(from, up), id, `${from} up ${id}`);
    assert.equal(T.intervalBetween(down, from), id, `${from} down ${id}`);
    if (letters < 8) assert.equal(T.intervalBetween(from.slice(0, -1), up.slice(0, -1)), id);
  }
  assert.equal(T.intervalBetween("C", "C"), "P1"); assert.equal(T.intervalBetween("C4", "C5"), "P8");
});
test("twins of one size share an id by ear", () => {
  const twins = { d5: "A4", A2: "m3", A5: "m6", d7: "M6" };
  for (const { id } of theory.intervals) assert.equal(T.earInterval(id), twins[id] ?? id, id);
});
test("key signatures agree with the key's scale", () => {
  let keys = 0;
  for (const [mode, list] of [["major", theory.naming.majorKeys], ["minor", theory.naming.minorKeys]]) for (const [key, fifths] of list) {
    const sig = T.keySignature(key, mode);
    assert.equal(sig.count, Math.abs(fifths), `${key} ${mode}`);
    assert.equal(sig.sign, fifths > 0 ? "#" : fifths < 0 ? "b" : "");
    assert.equal(sig.notes.length, sig.count);
    assert.deepEqual([...sig.notes].sort(), T.keyScale(key, mode).filter((n) => n.length > 1).sort(), `${key} ${mode}`);
    keys++;
  }
  assert.equal(keys, 30);
  assert.deepEqual(T.keySignature("D").notes, ["F#", "C#"]);
  assert.deepEqual(T.keyScale("A", "dorian"), T.scaleNotes("A", "dorian"));
});
test("double accidentals are noticed", () => {
  assert.ok(T.hasDoubles(["C", "F##"])); assert.ok(T.hasDoubles(["Bbb3"])); assert.ok(!T.hasDoubles(["C#", "Eb"]));
});
test("what can't be read is refused", () => {
  for (const f of [
    () => T.parseDegree("0"), () => T.parseDegree("14"), () => T.parseDegree("x3"), () => T.parseDegree("7,,"),
    () => T.degreeNote("H", "1"), () => T.noteDegree("Cb", "C##"), () => T.noteDegree("C", "D", "nope"),
    () => T.scaleOf("nope"), () => T.chordOf("nope"), () => T.intervalOf("nope"), () => T.scaleNotes("C", "nope"),
    () => T.intervalBetween("C", "Cb"), () => T.intervalBetween("B#3", "C4"), () => T.intervalBetween("C4", "B3"),
    () => T.intervalBetween("C4", "E"), () => T.intervalNote("C", "M3", "sideways"), () => T.earInterval("x"),
    () => T.keySignature("G#"), () => T.keySignature("C", "dorian"), () => T.keyScale("C", "nope"),
  ]) assert.throws(f, RangeError, String(f));
});
