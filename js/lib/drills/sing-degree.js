// A number on screen: sing it against the key.
import { question, single, explain, keysFor, lastPart } from "./contract.js";
import { cueEvents, CUE_SECONDS } from "../gen/cue.js";
import { degreeNote } from "../theory.js";
import { placeAbove } from "../note.js";
import { sung } from "../grade/sung.js";

export const id = "sing-degree";
export const items = (p) => p.degrees.map((d) => `sing:${p.mode}:${d}`);

export function make(p, rng) {
  const key = rng.pick(keysFor(p, p.mode)), degree = p.item ? lastPart(p.item) : rng.pick(p.degrees);
  return question(id, rng, {
    itemKey: `sing:${p.mode}:${degree}`, wanted: degree, key: { root: key, mode: p.mode }, note: placeAbove(degreeNote(key, degree), 52),
    sound: { events: cueEvents(key, p.mode), seconds: CUE_SECONDS }, input: { kind: "sing" }, show: { degree },
  });
}
/** @param given { hz, ms } from the mic, or { self: "matched" | "little" | "far" } */
export function grade(q, given) {
  const { right, cents } = sung(q.note, given);
  return { ...single(q, given, right, { explain: explain(id, q.wanted) }), cents };
}
export const hear = (q) => ({ right: [{ t: 0, dur: 2, notes: [q.note], sound: "keys" }], given: null });
