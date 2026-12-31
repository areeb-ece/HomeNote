// One note after the key cue: which number is it?
import { question, single, explain, keysFor, lastPart } from "./contract.js";
import { cueEvents, CUE_SECONDS } from "../gen/cue.js";
import { degreeNote } from "../theory.js";
import { midi, placeAbove } from "../note.js";

export const id = "degree-id";
const HOLD = 1.2;
// The window starts at the same pitch whatever the key, so a note falls below home as often as
// above it, and counting up from 1 doesn't help.
const LOW = { 1: 55, 2: 52 };

export const items = (p) => p.degrees.map((d) => `deg:${p.mode}:${d}`);

export function make(p, rng) {
  const key = rng.pick(keysFor(p, p.mode)), degree = p.item ? lastPart(p.item) : rng.pick(p.degrees);
  const low = LOW[p.octaves] + 12 * rng.int(0, p.octaves - 1), name = degreeNote(key, degree);
  return question(id, rng, {
    itemKey: `deg:${p.mode}:${degree}`, wanted: degree, key: { root: key, mode: p.mode }, low,
    sound: { events: [...cueEvents(key, p.mode), { t: CUE_SECONDS, dur: HOLD, notes: [placeAbove(name, low)], sound: p.sound ?? "keys" }], seconds: CUE_SECONDS + HOLD },
    clock: CUE_SECONDS,
    input: { kind: "degrees", options: p.degrees },
  });
}
export const grade = (q, given) => single(q, given, given === q.wanted, { explain: explain(id, q.wanted) });

/** The note, then home. The wrong choice is played in the octave nearest the note that was asked. */
export function hear(q, given) {
  const note = (d) => placeAbove(degreeNote(q.key.root, d), q.low), asked = note(q.wanted);
  const home = placeAbove(q.key.root, midi(asked) - 6);
  const line = (n) => [{ t: 0, dur: 0.8, notes: [n], sound: "keys" }, { t: 0.8, dur: 1.2, notes: [home], sound: "keys" }];
  return { right: line(asked), given: given && given !== q.wanted ? line(note(given)) : null };
}
