// A mode's name: which scale number gives it its flavor?
import { question, single, explain } from "./contract.js";
import { ROOTS } from "./spell-chord.js";
import { scaleOf, degreeNote, degreeHalfSteps, hasDoubles } from "../theory.js";
import { placeAbove } from "../note.js";

export const id = "telling-note";
const CHOICES = ["b2", "b3", "#4", "6", "b7"];
export const items = (p) => p.set.map((s) => `tell:${s}`);

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), scale = itemKey.slice("tell:".length), { name, degrees, tellingNote } = scaleOf(scale);
  const root = placeAbove(rng.pick(ROOTS.filter((r) => !hasDoubles(degrees.map((d) => degreeNote(r, d))))), 52);
  // The same buttons every time, in scale order, so neither their place nor their set says anything.
  const all = [...new Set([...CHOICES, ...p.set.map((s) => scaleOf(s).tellingNote)])].sort((a, b) => degreeHalfSteps(a) - degreeHalfSteps(b));
  return question(id, rng, { itemKey, wanted: tellingNote, root, show: { scale: name }, input: { kind: "choices", columns: 3, options: all.map((d) => ({ id: d, label: d })) } });
}
export function grade(q, given) {
  const { name, compareWith, tellingNote } = scaleOf(q.itemKey.slice("tell:".length)), right = given === q.wanted;
  return single(q, given, right, { explain: explain(id, right ? "right" : "wrong", { name, base: scaleOf(compareWith).name, note: tellingNote }) });
}
export function hear(q) {
  const { degrees } = scaleOf(q.itemKey.slice("tell:".length));
  return { right: [...degrees, "8"].map((d, i) => ({ t: i * 0.35, dur: i === degrees.length ? 1 : 0.35, notes: [degreeNote(q.root, d)], sound: "keys" })), given: null };
}
