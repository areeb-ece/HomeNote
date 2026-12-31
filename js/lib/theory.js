// Degrees, scales, chords, intervals and key signatures. The facts come from theory.json and
// every note is made with shift, so spelling follows from the letter and never from a number.

import theory from "./content/theory.js";
import { LETTERS, parseNote, formatNote, midi, pitchClass, shift } from "./note.js";

const DEGREE = /^(bb|b|##|#|)(\d{1,2})([,']?)$/;
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const HALF = (letter) => MAJOR[LETTERS.indexOf(letter)];
const mod = (n, m) => ((n % m) + m) % m;

/** "b3" → { n: 3, acc: -1, octave: 0 }. A comma after is an octave below, a quote mark above. */
export function parseDegree(text) {
  const m = DEGREE.exec(text);
  if (!m || +m[2] < 1 || +m[2] > 13) throw new RangeError(`"${text}" is not a scale degree`);
  return { n: +m[2], acc: m[1].startsWith("b") ? -m[1].length : m[1].length, octave: m[3] === "," ? -1 : m[3] === "'" ? 1 : 0 };
}
/** Half steps above 1. */
export function degreeHalfSteps(text) {
  const { n, acc, octave } = parseDegree(text);
  return MAJOR[(n - 1) % 7] + 12 * (Math.floor((n - 1) / 7) + octave) + acc;
}
export const degreeNote = (root, degree) => {
  const { n, octave } = parseDegree(degree);
  return shift(root, n - 1 + 7 * octave, degreeHalfSteps(degree));
};
/**
 * The degree a spelled note has over this root. Degrees always count from the major scale,
 * so the scale id only has to exist: it never changes the answer.
 */
export function noteDegree(root, note, scaleId = "major") {
  scaleOf(scaleId);
  const step = mod(LETTERS.indexOf(parseNote(note).letter) - LETTERS.indexOf(parseNote(root).letter), 7);
  const acc = mod(pitchClass(note) - pitchClass(root) - MAJOR[step] + 6, 12) - 6;
  if (Math.abs(acc) > 2) throw new RangeError(`"${note}" has no degree over "${root}"`);
  return (acc < 0 ? "b".repeat(-acc) : "#".repeat(acc)) + (step + 1);
}

function entry(list, id, what) {
  const found = list.find((e) => e.id === id);
  if (!found) throw new RangeError(`"${id}" is not a known ${what}`);
  return found;
}
export const scaleOf = (id) => entry(theory.scales, id, "scale");
export const chordOf = (id) => entry(theory.chords, id, "chord");
export const intervalOf = (id) => entry(theory.intervals, id, "interval");

export const scaleNotes = (root, id) => scaleOf(id).degrees.map((d) => degreeNote(root, d));
export const chordNotes = (root, id) => chordOf(id).formula.map((d) => degreeNote(root, d));

/** Named from letters and half steps together, so C to D# and C to Eb differ. */
export function intervalBetween(low, high) {
  const a = parseNote(low), b = parseNote(high);
  if ((a.octave == null) !== (b.octave == null)) throw new RangeError(`give both "${low}" and "${high}" an octave, or neither`);
  let letters = LETTERS.indexOf(b.letter) - LETTERS.indexOf(a.letter), half;
  if (a.octave == null) {
    // Bare names are read upward within one octave.
    half = HALF(b.letter) + b.acc - HALF(a.letter) - a.acc + (letters < 0 ? 12 : 0);
    letters = mod(letters, 7);
  } else {
    letters += 7 * (b.octave - a.octave);
    half = midi(high) - midi(low);
    if (letters < 0 || half < 0) throw new RangeError(`"${high}" is below "${low}"`);
  }
  const found = theory.intervals.find((i) => i.letters === letters + 1 && i.semitones === half);
  if (!found) throw new RangeError(`no interval from "${low}" to "${high}"`);
  return found.id;
}
export function intervalNote(note, id, direction = "up") {
  if (direction !== "up" && direction !== "down") throw new RangeError(`"${direction}" is not up or down`);
  const { letters, semitones } = intervalOf(id), sign = direction === "up" ? 1 : -1;
  return shift(note, sign * (letters - 1), sign * semitones);
}
/**
 * The ear can't tell twins of one size apart, so they share an id: the major, minor or
 * perfect one, and between an augmented and a diminished one, the smaller number.
 */
export function earInterval(id) {
  const odd = (i) => +/^[Ad]/.test(i.id), size = intervalOf(id).semitones;
  return theory.intervals.filter((i) => i.semitones === size).sort((a, b) => odd(a) - odd(b) || a.letters - b.letters)[0].id;
}

export function keySignature(key, mode = "major") {
  const { naming } = theory;
  if (mode !== "major" && mode !== "minor") throw new RangeError(`"${mode}" has no key signature here: use major or minor`);
  const found = (mode === "major" ? naming.majorKeys : naming.minorKeys).find(([name]) => name === key);
  if (!found) throw new RangeError(`"${key} ${mode}" is not a key`);
  const fifths = found[1], count = Math.abs(fifths), sign = fifths > 0 ? "#" : fifths < 0 ? "b" : "";
  const order = fifths < 0 ? naming.flatOrder : naming.sharpOrder;
  return { count, sign, notes: order.slice(0, count).map((letter) => formatNote({ letter, acc: Math.sign(fifths) })) };
}
export const keyScale = (key, mode = "major") => scaleNotes(key, mode === "minor" ? "naturalMinor" : mode);
export const hasDoubles = (notes) => notes.some((n) => Math.abs(parseNote(n).acc) === 2);
