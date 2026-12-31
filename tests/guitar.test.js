import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as G from "../js/lib/guitar.js";
import { midi } from "../js/lib/note.js";

const { intervals } = JSON.parse(fs.readFileSync(new URL("../spec/data/theory.json", import.meta.url), "utf8"));

test("open strings and frets", () => {
  assert.deepEqual([6, 5, 4, 3, 2, 1].map(G.openNote), ["E2", "A2", "D3", "G3", "B3", "E4"]);
  assert.equal(G.midiAt(6, 0), midi("E2")); assert.equal(G.midiAt(1, 12), midi("E5"));
  assert.equal(G.noteAt(6, 1), "F2"); assert.equal(G.noteAt(6, 2), "F#2");
  assert.equal(G.noteAt(6, 2, "b"), "Gb2"); assert.equal(G.noteAt(2, 1, "b"), "C4");
});
test("positions keep the octave, frets of a name do not", () => {
  assert.deepEqual(G.positionsOf("E4"), [{ string: 5, fret: 19 }, { string: 4, fret: 14 }, { string: 3, fret: 9 }, { string: 2, fret: 5 }, { string: 1, fret: 0 }]);
  assert.deepEqual(G.positionsOf("E4", { maxFret: 5 }), [{ string: 2, fret: 5 }, { string: 1, fret: 0 }]);
  assert.deepEqual(G.positionsOf("C2"), []);
  assert.deepEqual(G.fretsOf("E", 6), [0, 12]); assert.deepEqual(G.fretsOf("Bb", 5), [1]);
  assert.deepEqual(G.fretsOf("E#4", 4, 15), [3, 15]);
});
test("every interval shape on every string sounds its interval", () => {
  let shapes = 0;
  for (const i of intervals) for (const from of [6, 5, 4, 3, 2, 1]) {
    const s = G.intervalShape(i.id, from);
    if (!i.guitar || from - i.guitar.stringsOver < 1) { assert.equal(s, null, `${i.id} from ${from}`); continue; }
    shapes++;
    assert.equal(G.midiAt(from - s.stringsOver, 7 + s.fretShift) - G.midiAt(from, 7), i.semitones, `${i.id} from ${from}`);
  }
  assert.ok(shapes > 50);
});
test("crossing from G to B adds a fret", () => {
  assert.equal(G.intervalShape("P4", 3).fretShift, 1); assert.equal(G.intervalShape("P4", 4).fretShift, 0);
  assert.equal(G.intervalShape("P4", 2).fretShift, 0); assert.equal(G.intervalShape("P8", 4).fretShift, 3);
});
test("the movable major scale", () => {
  const shape = G.majorShape(3);
  assert.deepEqual(shape.map((p) => G.noteAt(p.string, p.fret)), ["G2", "A2", "B2", "C3", "D3", "E3", "F#3", "G3"]);
  assert.deepEqual(shape.map((p) => p.degree), [1, 2, 3, 4, 5, 6, 7, 1]);
});
test("triad shapes match lesson w10-3", () => {
  const major = G.triadShapes(["C", "E", "G"]);
  assert.deepEqual(major.map((s) => s.frets.join("-")), ["0-1-0", "5-5-3", "9-8-8", "12-13-12"]);
  assert.deepEqual(major[1], { frets: [5, 5, 3], notes: ["C4", "E4", "G4"], lowest: 0 });
  assert.deepEqual(major.map((s) => s.lowest), [2, 0, 1, 2]);
  const minor = G.triadShapes(["C", "Eb", "G"]);
  const five = minor.find((s) => s.frets.join("-") === "5-4-3");
  assert.deepEqual(five.notes, ["C4", "Eb4", "G4"]);
  assert.equal(G.movement(major[1], five), 1);
  assert.equal(G.movement(major[1], major[2]), 4 + 3 + 5);
});
test("octaves follow the spelling", () => {
  const s = G.triadShapes(["G#", "B#", "D#"]).find((x) => x.notes.includes("B#3"));
  assert.ok(s);
  for (const shape of G.triadShapes(["Cb", "Eb", "Gb"]))
    shape.notes.forEach((n, i) => assert.equal(midi(n), G.midiAt(3 - i, shape.frets[i])));
});
test("errors", () => {
  for (const bad of [() => G.openNote(0), () => G.openNote(7), () => G.midiAt(6, -1), () => G.midiAt(6, 23),
    () => G.noteAt(6, 1.5), () => G.positionsOf("E"), () => G.fretsOf("H", 6), () => G.intervalShape("Q9", 6),
    () => G.intervalShape("M3", 9), () => G.majorShape(19), () => G.triadShapes(["C", "E"]),
    () => G.triadShapes(["C", "B#", "G"])]) assert.throws(bad, RangeError, String(bad));
});
