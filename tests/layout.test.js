import test from "node:test";
import assert from "node:assert/strict";
import { accidentalsFor, beamGroups, beatUnits, chooseFrets, chordOffsets, fretWindow, keySignaturePositions, ledgerSteps, splitDuration, staffPosition, staggerAccidentals, stemUp } from "../js/lib/layout.js";
import { midi, parseNote } from "../js/lib/note.js";
import { midiAt } from "../js/lib/guitar.js";
import { parseSound } from "../js/lib/sound-text.js";
import theory from "../js/lib/content/theory.js";
import course from "../js/lib/content/lessons.js";

test("staff positions count lines and spaces from the bottom line", () => {
  assert.equal(staffPosition("E4"), 0);
  assert.equal(staffPosition("G4"), 2, "the treble clef's line");
  assert.equal(staffPosition("B4"), 4);
  assert.equal(staffPosition("F5"), 8);
  assert.equal(staffPosition("C4"), -2);
  assert.equal(staffPosition("C6"), 12);
  assert.equal(staffPosition("E4", "treble8"), 0, "written pitches");
  assert.equal(staffPosition("G2", "bass"), 0);
  assert.equal(staffPosition("F3", "bass"), 6, "the bass clef's line");
  assert.equal(staffPosition("C4", "bass"), 10);
});

test("the octave belongs to the letter", () => {
  assert.equal(staffPosition("B#3"), staffPosition("B3"));
  assert.equal(staffPosition("Cb4"), staffPosition("C4"));
  assert.throws(() => staffPosition("E"), RangeError);
  assert.throws(() => staffPosition("E4", "alto"), RangeError);
});

test("ledger lines", () => {
  assert.deepEqual(ledgerSteps(0), []);
  assert.deepEqual(ledgerSteps(-1), []);
  assert.deepEqual(ledgerSteps(-2), [-2]);
  assert.deepEqual(ledgerSteps(-5), [-2, -4]);
  assert.deepEqual(ledgerSteps(9), []);
  assert.deepEqual(ledgerSteps(13), [10, 12]);
});

test("signatures of all 30 keys, on both staves", () => {
  const { naming } = theory;
  const keys = [...naming.majorKeys.map(([k, f]) => [k, "major", f]), ...naming.minorKeys.map(([k, f]) => [k, "minor", f])];
  assert.equal(keys.length, 30);
  const sharps = [["F", 8], ["C", 5], ["G", 9], ["D", 6], ["A", 3], ["E", 7], ["B", 4]];
  const flats = [["B", 4], ["E", 7], ["A", 3], ["D", 6], ["G", 2], ["C", 5], ["F", 1]];
  for (const [key, mode, fifths] of keys) {
    const want = (fifths < 0 ? flats : sharps).slice(0, Math.abs(fifths));
    for (const [clef, shift] of [["treble", 0], ["treble8", 0], ["bass", -2]]) {
      const got = keySignaturePositions(`${key} ${mode}`, clef);
      assert.deepEqual(got.map((s) => [s.letter, s.step]), want.map(([l, s]) => [l, s + shift]), `${key} ${mode} ${clef}`);
      assert.ok(got.every((s) => s.sign === (fifths < 0 ? "b" : "#")));
      // each sign sits on a line or space of its own letter, inside or just above the staff
      const bottom = clef === "bass" ? "GABCDEF" : "EFGABCD";
      for (const s of got) assert.ok(bottom[((s.step % 7) + 7) % 7] === s.letter && s.step >= -1 && s.step <= 9, `${key} ${s.letter}`);
    }
  }
  assert.deepEqual(keySignaturePositions(null), []);
  assert.deepEqual(keySignaturePositions("F"), keySignaturePositions({ key: "F" }));
});

test("accidentals follow the key and the bar", () => {
  const ev = (...n) => n.map((x) => (x === "|" ? { bar: true } : { notes: x.split("+") }));
  assert.deepEqual(accidentalsFor(ev("F#4", "F#4", "F4", "F4", "|", "F#4")), [[1], [null], [0], [null], [], [1]]);
  assert.deepEqual(accidentalsFor(ev("Bb4", "B4", "|", "Bb4", "B4"), "F"), [[null], [0], [], [null], [0]]);
  assert.deepEqual(accidentalsFor(ev("F#4", "F#5"), "G"), [[null], [null]]);
  assert.deepEqual(accidentalsFor(ev("F4", "F5"), "G"), [[0], [0]], "each octave needs its own");
  assert.deepEqual(accidentalsFor(ev("Eb4+G4+Bb4")), [[-1, null, -1]]);
  assert.deepEqual(accidentalsFor(ev("F##4", "F#4"), "G"), [[2], [1]]);
  assert.deepEqual(accidentalsFor([{ notes: ["F#4"] }, { bar: true }, { notes: ["F#4"], tied: true }]), [[1], [], [null]]);
});

test("accidentals in a chord take columns", () => {
  assert.deepEqual(staggerAccidentals([0, 6]), [0, 0], "a seventh apart share a column");
  assert.deepEqual(staggerAccidentals([0, 2]), [1, 0], "the upper one sits nearest");
  assert.deepEqual(staggerAccidentals([-2, 0, 2, 4]), [0, 2, 1, 0], "outer ones first, then inwards");
  assert.deepEqual(staggerAccidentals([]), []);
});

test("stems and seconds", () => {
  assert.equal(stemUp([0]), true);
  assert.equal(stemUp([4]), false, "the middle line points down");
  assert.equal(stemUp([0, 9]), false);
  assert.deepEqual(chordOffsets([0, 2, 4], true), [0, 0, 0]);
  assert.deepEqual(chordOffsets([0, 1, 4], true), [0, 1, 0]);
  assert.deepEqual(chordOffsets([5, 6], false), [-1, 0]);
  assert.deepEqual(chordOffsets([5, 6, 7], false), [0, -1, 0]);
  assert.deepEqual(chordOffsets([2, 2], true), [0, 1], "a unison is moved too");
});

const written = (beats) => splitDuration(beats).map((p) => `${p.value}${".".repeat(p.dots)}${p.tuplet ? "t" : ""}`).join("+");

test("lengths as written notes", () => {
  const want = [[4, "1"], [3, "2."], [2, "2"], [1.5, "4."], [1, "4"], [0.75, "8."], [0.5, "8"], [0.25, "16"], [6, "1."],
    [1 / 3, "8t"], [2 / 3, "4t"], [1 / 6, "16t"], [4 / 3, "2t"], [8 / 3, "1t"],
    [2.5, "2+8"], [3.5, "2.+8"], [1.25, "4+16"], [1.75, "4.+16"], [2.25, "2+16"], [3.75, "2.+8."], [5, "1+4"], [8, "1.+2"],
    [1 + 1 / 3, "2t"], [2 + 1 / 3, "2+8t"], [1 + 2 / 3, "4+4t"], [0.333, "8t"]];
  for (const [beats, text] of want) assert.equal(written(beats), text, `${beats}`);
});

test("every sixteenth and triplet length from 0.25 to 4 adds up", () => {
  for (let u = 2; u <= 48; u++) {
    if (u % 3 && u % 2) continue;
    const parts = splitDuration(u / 12);
    assert.equal(parts.reduce((a, p) => a + p.units, 0), u, `${u}/12`);
    for (const p of parts) assert.equal(p.units, p.tuplet ? (48 / p.value) * 2 / 3 : (48 / p.value) * (p.dots ? 1.5 : 1));
  }
  for (const bad of [0, -1, 0.1, 0.125, 1 / 12]) assert.throws(() => splitDuration(bad), RangeError, `${bad}`);
});

const bar = (...beats) => beats.map((b) => (b < 0 ? { ...splitDuration(-b)[0], rest: true } : splitDuration(b)[0]));

test("beams stay inside a beat", () => {
  assert.equal(beatUnits("4/4"), 12);
  assert.equal(beatUnits("6/8"), 18);
  assert.equal(beatUnits("12/8"), 18);
  assert.equal(beatUnits("7/8"), 12);
  assert.deepEqual(beamGroups(bar(0.5, 0.5, 0.5, 0.5)), [[0, 1], [2, 3]]);
  assert.deepEqual(beamGroups(bar(0.25, 0.25, 0.25, 0.25, 0.75, 0.25)), [[0, 1, 2, 3], [4, 5]]);
  assert.deepEqual(beamGroups(bar(1 / 3, 1 / 3, 1 / 3, 1)), [[0, 1, 2]]);
  assert.deepEqual(beamGroups(bar(0.5, -0.5, 0.5, 0.5)), [[2, 3]]);
  assert.deepEqual(beamGroups(bar(1, 0.5, 1, 0.5)), []);
  assert.deepEqual(beamGroups(bar(0.5, 0.5, 0.5, 0.5, 0.5, 0.5), "6/8"), [[0, 1, 2], [3, 4, 5]]);
});

test("a fret window shows at least four frets, and the nut when it is near", () => {
  const at = (...f) => f.map((fret) => ({ string: 6, fret }));
  assert.deepEqual(fretWindow(at(0, 2)), { from: 0, to: 4 });
  assert.deepEqual(fretWindow(at(3, 5)), { from: 2, to: 6 });
  assert.deepEqual(fretWindow(at(5, 7, 9)), { from: 4, to: 10 });
  assert.deepEqual(fretWindow(at(2)), { from: 0, to: 4 });
  assert.deepEqual(fretWindow([]), { from: 0, to: 4 });
  assert.deepEqual(fretWindow(at(22)), { from: 18, to: 22 });
});

const places = (text) => chooseFrets(parseSound(text).filter((t) => t.notes));
const shown = (list) => list.map((e) => e && e.map((p) => `${p.string}/${p.fret}`).join(" "));

test("open position when everything fits there", () => {
  assert.deepEqual(shown(places("E2 A2 D3 G3 B3 E4")), ["6/0", "5/0", "4/0", "3/0", "2/0", "1/0"]);
  assert.deepEqual(shown(places("C3+E3+G3+C4+E4")), ["5/3 4/2 3/0 2/1 1/0"]);
  assert.deepEqual(shown(places("C4 D4 E4 G4")), ["2/1", "2/3", "1/0", "1/3"]);
});

test("higher up, the hand stays put", () => {
  const got = places("C5 D5 E5 F5 G5 E5 C5");
  const frets = got.map((e) => e[0].fret);
  assert.ok(Math.max(...frets) - Math.min(...frets) <= 4, `${shown(got)}`);
});

test("what can't be played is null", () => {
  assert.deepEqual(chooseFrets([["D2"]]), [null], "below the low E");
  assert.deepEqual(chooseFrets([["E6"]]), [null]);
  assert.deepEqual(chooseFrets([["C4"]], { maxFret: 0 }), [null]);
  assert.deepEqual(chooseFrets([["E2", "F2"]]), [null], "both only on the low string");
  assert.deepEqual(chooseFrets([{ notes: null }, { notes: ["E2"] }, ["D2"]]).map((e) => e && e.length), [0, 1, null]);
});

test("every lesson example can be played, at the right pitch", () => {
  const lessons = Array.isArray(course) ? course : course.lessons;
  assert.equal(lessons.length, 84);
  let chords = 0;
  // two parts written together, too far apart for any one hand: these must come back null
  const beyond = new Set(["w13-2 G2+D4+G4+B4", "w30-3 G2+C5"]);
  for (const lesson of lessons) for (const side of ["a", "b"]) {
    const text = lesson.hear?.[side];
    if (!text) continue;
    const events = parseSound(text).filter((t) => t.notes);
    chooseFrets(events).forEach((got, i) => {
      const where = `${lesson.id} ${side} ${events[i].notes.join("+")}`;
      if (beyond.has(`${lesson.id} ${events[i].notes.join("+")}`)) return assert.equal(got, null, where);
      assert.ok(got, `${where} has no placement`);
      assert.deepEqual(got.map((p) => p.note), events[i].notes, where);
      for (const p of got) assert.equal(midiAt(p.string, p.fret), midi(p.note), where);
      assert.equal(new Set(got.map((p) => p.string)).size, got.length, `${where}: one note a string`);
      const fretted = got.map((p) => p.fret).filter((f) => f > 0);
      if (fretted.length) assert.ok(Math.max(...fretted) - Math.min(...fretted) <= 4, `${where}: span`);
      if (got.length > 1) chords++;
    });
  }
  assert.ok(chords > 50, `${chords} chords`);
  assert.ok(lessons.every((l) => !l.hear?.a || parseSound(l.hear.a).every((t) => !t.notes || t.notes.every((n) => parseNote(n).octave != null))));
});
