// Which of a triad's notes is at the bottom?
import { question, single, explain } from "./contract.js";
import { chordNotes } from "../theory.js";
import { positions } from "../gen/voicing.js";
import { louder } from "../gen/progression.js";
import { pitchClass, placeAbove } from "../note.js";

export const id = "inversion-id";
const HOLD = 2, GAIN = 0.6, ROOTS = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"], NAMES = ["Root", "Third", "Fifth"];
export const items = (p) => p.set.flatMap((c) => p.inversions.map((i) => `inv:${c}:${i}`));

export function make(p, rng) {
  const [, chord, wanted] = (p.item ?? rng.pick(items(p))).split(":"), names = chordNotes(rng.pick(ROOTS.filter((r) => pitchClass(r) !== p.before)), chord);
  // The upper notes are the same three in any order, so only the bass answers.
  const upper = rng.pick(positions(names)), bass = placeAbove(names[wanted], 40), sound = p.sound ?? "keys";
  return question(id, rng, {
    itemKey: `inv:${chord}:${wanted}`, wanted, names, upper, carry: pitchClass(names[0]),
    sound: { events: [{ t: 0, dur: HOLD, notes: [bass], sound: "bass", gain: louder(GAIN, p.bassDb) }, { t: 0, dur: HOLD, notes: upper, sound, gain: GAIN }], seconds: HOLD }, clock: 0,
    input: { kind: "choices", columns: 3, options: p.inversions.map((i) => ({ id: String(i), label: NAMES[i] })) },
  });
}
export const grade = (q, given) => single(q, given, given === q.wanted, { explain: explain(id, q.wanted) });
export function hear(q, given) {
  const [, upper] = q.sound.events, over = (i) => [{ t: 0, dur: HOLD, notes: [placeAbove(q.names[i], 40)], sound: "bass", gain: GAIN }, upper];
  return { right: over(q.wanted), given: given && given !== q.wanted ? over(given) : null };
}
