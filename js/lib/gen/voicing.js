// Where the notes of a chord are played: bass between E2 and E3, the rest between G3 and G5,
// each chord moving as little as it can from the one before.
import { midi, placeAbove, pitchClass, octaveOf, nameOf } from "../note.js";
import { numeralChord } from "../numeral.js";

const BASS_LOW = 40, LOW = 55, HIGH = 79, MIDDLE = 66;
const up = (note) => nameOf(note) + (octaveOf(note) + 1);

/** Every close position of these names inside the upper range, lowest note first. */
export function positions(names) {
  const out = [];
  for (let first = 0; first < names.length; first++) {
    const order = [...names.slice(first), ...names.slice(0, first)];
    let notes = [];
    for (const n of order) notes.push(placeAbove(n, notes.length ? midi(notes[notes.length - 1]) + 1 : LOW));
    for (; midi(notes[notes.length - 1]) <= HIGH; notes = notes.map(up)) out.push(notes);
  }
  return out;
}
const distance = (a, b) => {
  const near = (from, to) => from.reduce((sum, n) => sum + Math.min(...to.map((m) => Math.abs(midi(n) - midi(m)))), 0);
  return near(a, b) + near(b, a);
};

/**
 * @param {{ notes: string[], bass: string }} chord as numeralChord() gives it
 * @param {string[] | null} [before] the upper notes of the chord before
 * @returns {{ bass: string, upper: string[] }}
 */
export function voice(chord, before = null) {
  const names = [...new Set(chord.notes.map(nameOf))];
  const cost = (p) => (before ? distance(before, p) : 0) * 10 + Math.abs(p.reduce((s, n) => s + midi(n), 0) / p.length - MIDDLE);
  const upper = positions(names).sort((a, b) => cost(a) - cost(b))[0];
  return { bass: placeAbove(nameOf(chord.bass), BASS_LOW), upper };
}

/** Numerals → voicings, one after another. */
export function voiceAll(key, numerals) {
  let before = null;
  return numerals.map((n) => { const v = voice(numeralChord(key, n), before); before = v.upper; return v; });
}
export const sameClass = (a, b) => pitchClass(a) === pitchClass(b);
