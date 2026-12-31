// A note from memory, with nothing played first. The rules for when it counts are in
// session/reference.js.
import { question, single, lastPart, explain } from "./contract.js";
import { sung } from "../grade/sung.js";

export const id = "ref-cold";
export const items = (p) => p.notes.map((n) => `ref:cold:${n}`);

export function make(p, rng) {
  const note = p.item ? lastPart(p.item) : rng.pick(p.notes);
  return question(id, rng, { itemKey: `ref:cold:${note}`, wanted: note, input: { kind: "cold" }, show: { note } });
}
/** @param given { hz, ms }, { cents } from a tuner, or { self: "matched" | "little" | "far" } */
export function grade(q, given) {
  const { right, cents } = sung(q.wanted, given);
  return { ...single(q, given, right, { explain: explain(id, right ? "right" : cents === null ? "wrong" : cents > 0 ? "high" : "low") }), cents };
}
