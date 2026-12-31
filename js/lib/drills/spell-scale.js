// Write out a scale. The letters matter: the right sound under the wrong name is a miss here.
import { question, single, explain } from "./contract.js";
import theory from "../content/theory.js";
import { scaleNotes, scaleOf, hasDoubles } from "../theory.js";
import { gradeWritten } from "../grade/written.js";

export const id = "spell-scale";
const rootsOf = (p) => (Array.isArray(p.roots) ? p.roots : theory.naming[p.roots]);

export const items = (p) => p.scales.flatMap((s) => rootsOf(p).filter((r) => !p.avoidDoubles || !hasDoubles(scaleNotes(r, s))).map((r) => `scale:${s}:${r}`));

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), [, scale, root] = itemKey.split(":"), wanted = scaleNotes(root, scale);
  return question(id, rng, { itemKey, wanted, input: { kind: "notes", count: wanted.length, accidentals: true }, show: { root, scale: scaleOf(scale).name } });
}
export function grade(q, given = []) {
  const marked = gradeWritten(q.wanted.join(" "), given.join(" "));
  const line = explain(id, marked.right ? "right" : marked.spelling ? "spelling" : "wrong");
  return { ...single(q, given, marked.right, { spelling: marked.spelling, explain: line }), notes: marked.parts };
}
