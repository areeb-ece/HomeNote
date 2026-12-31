// One line out of several: the top or the bass of a chain of chords.
import { question, explain, keysFor, markLine } from "./contract.js";
import { cueEvents, CUE_SECONDS } from "../gen/cue.js";
import { chain, chordSound, bassDegree } from "../gen/progression.js";
import { degreesOf } from "../gen/melody.js";
import { numeralChord } from "../numeral.js";
import { noteDegree, degreeNote } from "../theory.js";
import { midi, nameOf, placeAbove } from "../note.js";

export const id = "line-follow";
const EACH = 1.3;
export const items = (p) => [`line:${p.line}`];

/** A top line that moves: mostly to a near note, and never holding one note all the way. */
function tops(rng, chords) {
  const own = chords.map((c) => numeralChord("C", c).notes.map((n) => +noteDegree("C", n)));
  for (;;) {
    const line = [rng.pick(own[0])];
    for (const list of own.slice(1)) {
      const from = line[line.length - 1], far = (d) => Math.min((d - from + 7) % 7, (from - d + 7) % 7);
      line.push(rng.weighted(list, list.map((d) => [1, 6, 3, 1][far(d)])));
    }
    if (new Set(line).size > chords.length / 2) return line.map(String);
  }
}
const leaps = (voices) => voices.some((v, i) => i && Math.abs(midi(v.upper.at(-1)) - midi(voices[i - 1].upper.at(-1))) > 6);
export function make(p, rng) {
  const key = rng.pick(keysFor(p)), chords = chain(rng, { chords: p.chords, length: p.length });
  const play = () => chordSound(key, chords, { at: CUE_SECONDS, each: EACH, sound: p.sound, bassDb: p.line === "bass" ? 0 : -3, tops: tops(rng, chords).map((d) => degreeNote(key, d)) });
  // The chords have a ceiling. A top line that would have to drop an octave to stay under it is drawn again.
  let made = play();
  for (let i = 0; i < 60 && leaps(made.voices); i++) made = play();
  const { events, seconds, voices } = made;
  return question(id, rng, {
    itemKey: `line:${p.line}`, wanted: p.line === "top" ? voices.map((v) => noteDegree(key, nameOf(v.upper[v.upper.length - 1]))) : chords.map(bassDegree),
    line: p.line, voices, key: { root: key, mode: "major" }, replays: p.replays,
    sound: { events: [...cueEvents(key), ...events], seconds }, clock: seconds - EACH,
    input: { kind: "degrees", options: degreesOf("major"), count: p.length }, show: { line: p.line },
  });
}
export function grade(q, given) {
  const { notes, right } = markLine(q, given);
  return { right, spelling: false, parts: [{ itemKey: q.itemKey, wanted: q.wanted, given: given ?? null, right }], notes, explain: explain(id, right ? "right" : "wrong") };
}
/** That line by itself. */
export function hear(q, given) {
  const low = q.line === "bass" ? 40 : 60, sound = q.line === "bass" ? "bass" : "keys", play = (notes) => notes.map((n, i) => ({ t: i * EACH, dur: EACH, notes: [n], sound }));
  const full = Array.isArray(given) && given.length === q.wanted.length && given.some((g, i) => g !== q.wanted[i]);
  return { right: play(q.voices.map((v) => (q.line === "bass" ? v.bass : v.upper[v.upper.length - 1]))), given: full ? play(given.map((d) => placeAbove(degreeNote(q.key.root, d), low))) : null };
}
