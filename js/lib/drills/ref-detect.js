// One note: is it one of the reference notes, or something else?
import { question, single, explain, lastPart } from "./contract.js";
import { farAway, soundOf, route, HOLD, TWELVE } from "./ref-notes.js";
import { midi } from "../note.js";

export const id = "ref-detect";
export const items = (p) => [...p.notes, "none"].map((n) => `ref:det:${n}`);

export function make(p, rng) {
  const others = TWELVE.filter((n) => !p.notes.includes(n)), near = others.filter((n) => route(n, p.notes).half === 1);
  let wanted, note = null;
  // Half of the others are a half step from a reference note, so high against low is no help.
  while (!note) {
    wanted = p.item ? lastPart(p.item) : rng.chance(p.foilShare) ? "none" : rng.pick(p.notes);
    note = farAway(wanted !== "none" ? wanted : rng.pick(rng.chance(0.5) ? near : others.filter((n) => !near.includes(n))), p, rng);
  }
  return question(id, rng, {
    itemKey: `ref:det:${wanted}`, wanted, note, sound: { events: [{ t: 0, dur: HOLD, notes: [note], sound: soundOf(p, rng) }], seconds: HOLD }, clock: 0, carry: midi(note), anchors: p.notes,
    input: { kind: "choices", options: [...p.notes.map((n) => ({ id: n, note: n })), { id: "none", label: "None of these" }] },
  });
}
export function grade(q, given) {
  const name = q.note.replace(/\d/, ""), way = route(name, q.anchors);
  return single(q, given, given === q.wanted, { explain: explain(id, q.wanted !== "none" ? "ref" : way.half <= 2 ? "near" : "none", way) });
}
/** Nothing afterwards but the note itself: comparing would leave more notes in the ear. */
export const hear = (q) => ({ right: q.sound.events, given: null });
