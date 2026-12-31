// What the two reference-pitch drills share: a note anywhere, in any sound, far from the last one.
import theory from "../content/theory.js";
import { midi, pitchClass, placeAbove } from "../note.js";

const LOW = 48, HIGH = 83, SOUNDS = ["keys", "guitar", "organ", "flute", "pad"];
export const HOLD = 1.5;
/** The names the course uses for the twelve notes in this track. */
export const TWELVE = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
export const named = (pc) => TWELVE[pc];
const OTHER = { "C#": "Db", Eb: "D#", "F#": "Gb", "G#": "Ab", Bb: "A#" };
/** All twelve as choices, with both names where there are two. */
export const noteChoices = () => TWELVE.map((n) => ({ id: n, label: OTHER[n] ? `${n} or ${OTHER[n]}` : n }));

/** A place for this note more than an octave from the last one. Null when there is none, unless the note was asked for by name. */
export function farAway(name, p, rng) {
  const all = [];
  for (let n = placeAbove(name, LOW); midi(n) <= HIGH; n = placeAbove(name, midi(n) + 1)) all.push(n);
  const gap = (n) => (p.before == null ? Infinity : Math.abs(midi(n) - p.before)), far = all.filter((n) => gap(n) >= p.minJump);
  if (far.length) return rng.pick(far);
  return p.item ? all.sort((a, b) => gap(b) - gap(a))[0] : null;
}
export const soundOf = (p, rng) => rng.pick(p.sounds ?? SOUNDS);
const step = (n) => (n === 1 ? "a half step" : n === 2 ? "a whole step" : `${n} half steps`);
/** The way from the nearest note known from memory: { anchor, step, side, way }. */
export function route(name, anchors = theory.referenceNotes.anchors) {
  const from = (a) => ((pitchClass(name) - pitchClass(a) + 18) % 12) - 6;
  const anchor = [...anchors].sort((a, b) => Math.abs(from(a)) - Math.abs(from(b)))[0], n = from(anchor);
  return { note: name, anchor, half: Math.abs(n), step: step(Math.abs(n)), side: n < 0 ? "below" : "above", way: n < 0 ? "down" : "up" };
}
