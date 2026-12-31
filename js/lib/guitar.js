// The fretboard. Strings are numbered as players number them: 6 is the low E, 1 the high E.
// Pitches are sounding pitches; guitar staff notation is written an octave higher.

import theory from "./content/theory.js";
import { midi, nameOf, pitchClass } from "./note.js";

const { tuning, frets: FRETS } = theory.guitar;
const STRINGS = [6, 5, 4, 3, 2, 1];
const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

export function openNote(string) {
  if (!STRINGS.includes(string)) throw new RangeError(`There is no string ${string}`);
  return tuning[6 - string];
}
export function midiAt(string, fret) {
  if (!Number.isInteger(fret) || fret < 0 || fret > FRETS) throw new RangeError(`There is no fret ${fret}`);
  return midi(openNote(string)) + fret;
}
/** Every place that sounds exactly this pitch, octave included. */
export function positionsOf(note, { maxFret = FRETS } = {}) {
  const target = midi(note);
  return STRINGS.map((string) => ({ string, fret: target - midi(openNote(string)) })).filter((p) => p.fret >= 0 && p.fret <= maxFret);
}
/** Every fret on one string that sounds this note in any octave. */
export function fretsOf(name, string, maxFret = 12) {
  const want = pitchClass(name), open = midi(openNote(string)), out = [];
  for (let fret = 0; fret <= maxFret; fret++) if ((open + fret) % 12 === want) out.push(fret);
  return out;
}
export function noteAt(string, fret, prefer = "#") {
  const m = midiAt(string, fret);
  return (prefer === "b" ? FLATS : SHARPS)[m % 12] + (Math.floor(m / 12) - 1);
}

/** How far up and along the upper note of an interval sits from the lower one, or null. */
export function intervalShape(intervalId, fromString) {
  openNote(fromString);
  const interval = theory.intervals.find((i) => i.id === intervalId);
  if (!interval) throw new RangeError(`There is no interval "${intervalId}"`);
  if (!interval.guitar) return null;
  const { stringsOver, fretShift } = interval.guitar, to = fromString - stringsOver;
  if (to < 1) return null;
  // G to B is a third, not a fourth, so anything crossing it sits one fret higher.
  return { stringsOver, fretShift: fretShift + (fromString >= 3 && to <= 2 ? 1 : 0) };
}

/** The movable one-octave major scale, root at this fret of the low E string. */
export function majorShape(fret) {
  if (!Number.isInteger(fret) || fret < 0 || fret + 4 > FRETS) throw new RangeError(`The scale shape doesn't fit at fret ${fret}`);
  return [[6, 0], [6, 2], [6, 4], [5, 0], [5, 2], [5, 4], [4, 1], [4, 2]]
    .map(([string, up], i) => ({ string, fret: fret + up, degree: (i % 7) + 1 }));
}

/** Every way to play a three-note chord, one note each on the G, B and high E strings. */
export function triadShapes(noteNames) {
  if (noteNames?.length !== 3) throw new RangeError("A triad has three notes");
  const names = noteNames.map(nameOf), classes = names.map(pitchClass);
  if (new Set(classes).size !== 3) throw new RangeError(`${names.join(" ")} is not three different notes`);
  const MAX = 15, choices = [3, 2, 1].map((s) => classes.flatMap((c) => fretsOf(SHARPS[c], s, MAX)));
  const out = [];
  for (const g of choices[0]) for (const b of choices[1]) for (const e of choices[2]) {
    const frets = [g, b, e], pitches = [midiAt(3, g), midiAt(2, b), midiAt(1, e)];
    const which = pitches.map((m) => classes.indexOf(m % 12));
    if (new Set(which).size !== 3 || Math.max(...frets) - Math.min(...frets) > 3) continue;
    // The octave belongs to the letter, so count it from the name (B#3 sounds as C4).
    const notes = pitches.map((m, i) => names[which[i]] + (m - midi(names[which[i]] + "0")) / 12);
    out.push({ frets, notes, lowest: which[pitches.indexOf(Math.min(...pitches))] });
  }
  const height = (s) => s.frets[0] + s.frets[1] + s.frets[2];
  return out.sort((x, y) => height(x) - height(y));
}

/** Total half steps moved between two shapes, string by string. */
export const movement = (shapeA, shapeB) => shapeA.frets.reduce((sum, f, i) => sum + Math.abs(shapeB.frets[i] - f), 0);
