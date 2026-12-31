// Write the seven chords of a key in order.
import { question, explain, keysFor } from "./contract.js";
import { chordsInKey } from "../numeral.js";
import { chordSound } from "../gen/progression.js";
import { gradeWritten } from "../grade/written.js";

export const id = "chords-of-key";
export const items = (p) => p.modes.flatMap((m) => keysFor(p, m).map((k) => `cok:${m}:${k}`));

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), [, mode, key] = itemKey.split(":"), chords = chordsInKey(key, mode);
  return question(id, rng, {
    itemKey, wanted: chords.map((c) => c.symbol), key: { root: key, mode }, input: { kind: "chordNames", count: chords.length, qualities: ["", "m", "°"] },
    show: { key, mode, numerals: chords.map((c) => c.numeral) },
  });
}
export function grade(q, given) {
  const list = Array.isArray(given) ? given : [];
  const marked = q.wanted.map((w, i) => gradeWritten(w, list[i] ?? ""));
  const notes = q.wanted.map((wanted, i) => ({ wanted, given: list[i] ?? null, right: marked[i].right }));
  const full = list.length === q.wanted.length, right = full && notes.every((n) => n.right);
  // Every chord sounds right and at least one name is off.
  const spelling = !right && full && marked.every((m) => m.right || m.spelling);
  const line = explain(id, right ? "right" : spelling ? "spelling" : "wrong", { key: q.show.key, mode: q.show.mode, chords: q.wanted.join(" ") });
  return { right, spelling, parts: [{ itemKey: q.itemKey, wanted: q.wanted, given: given ?? null, right }], notes, explain: line };
}
export const hear = (q) => ({ right: chordSound(q.key.root, q.show.numerals, { each: 0.9 }).events, given: null });
