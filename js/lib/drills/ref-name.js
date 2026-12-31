// Any note at all: which is it? The way there is the nearest reference note, then a step or two.
import { question, single, explain, lastPart } from "./contract.js";
import { farAway, soundOf, route, HOLD, TWELVE } from "./ref-notes.js";
import { midi } from "../note.js";

export const id = "ref-name";
export const items = () => TWELVE.map((n) => `ref:name:${n}`);
const OTHER = { "C#": "Db", Eb: "D#", "F#": "Gb", "G#": "Ab", Bb: "A#" };

export function make(p, rng) {
  let wanted, note = null;
  while (!note) { wanted = p.item ? lastPart(p.item) : rng.pick(TWELVE); note = farAway(wanted, p, rng); }
  return question(id, rng, {
    itemKey: `ref:name:${wanted}`, wanted, note, sound: { events: [{ t: 0, dur: HOLD, notes: [note], sound: soundOf(p, rng) }], seconds: HOLD }, clock: 0, carry: midi(note),
    input: { kind: "choices", columns: 3, options: TWELVE.map((n) => ({ id: n, label: OTHER[n] ? `${n} or ${OTHER[n]}` : n })) },
  });
}
export function grade(q, given) {
  const way = route(q.wanted);
  return single(q, given, given === q.wanted, { explain: explain(id, way.half ? "near" : "anchor", way) });
}
export const hear = (q) => ({ right: q.sound.events, given: null });
