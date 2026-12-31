// Spell a chord from its root and type, the notes in any order.
import { question, single, explain } from "./contract.js";
import { chordNotes, chordOf, hasDoubles } from "../theory.js";
import { midi, placeAbove } from "../note.js";
import { gradeWritten } from "../grade/written.js";

export const id = "spell-chord";
export const ROOTS = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const rootsOf = (p) => (p.roots === "all12" ? ROOTS : p.roots);
export const items = (p) => p.set.flatMap((c) => rootsOf(p).filter((r) => !p.avoidDoubles || !hasDoubles(chordNotes(r, c))).map((r) => `spell:${c}:${r}`));

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), [, chord, root] = itemKey.split(":"), wanted = chordNotes(root, chord), { name, symbol } = chordOf(chord);
  return question(id, rng, { itemKey, wanted, input: { kind: "notes", count: wanted.length, accidentals: true }, show: { root, chord: name, symbol: root + symbol } });
}
/** One mark for each slot the person filled: the note found there, or the one still missing. */
function marks(wanted, given) {
  const slots = wanted.map((_, i) => given[i] || null), left = [...wanted], out = slots.map(() => null);
  for (const key of ["right", "spelling"]) slots.forEach((g, i) => {
    const at = out[i] || !g ? -1 : left.findIndex((w) => gradeWritten(w, g)[key]);
    if (at >= 0) out[i] = { wanted: left.splice(at, 1)[0], given: g, right: key === "right" };
  });
  return out.map((m, i) => m ?? { wanted: left.shift(), given: slots[i], right: false });
}
export function grade(q, given) {
  const list = Array.isArray(given) ? given : [];
  const { right, spelling } = gradeWritten(q.wanted.join(" "), list.join(" "), { anyOrder: true });
  const line = explain(id, right ? "right" : spelling ? "spelling" : "wrong", { root: q.show.root, chord: q.show.chord, notes: q.wanted.join(" ") });
  return { ...single(q, list, right, { spelling, explain: line }), notes: marks(q.wanted, list) };
}
const play = (names) => {
  const notes = [];
  for (const n of names) notes.push(placeAbove(n, notes.length ? midi(notes[notes.length - 1]) + 1 : 48));
  return [...notes.map((n, i) => ({ t: i * 0.4, dur: 0.4, notes: [n], sound: "keys" })), { t: notes.length * 0.4, dur: 1.6, notes, sound: "keys" }];
};
export function hear(q, given) {
  const full = Array.isArray(given) && given.length === q.wanted.length && given.every((g) => /^[A-G](##|#|bb|b)?$/.test(g)) && !grade(q, given).right;
  const theirs = full ? play(given) : null;
  // A jumbled answer can climb out of range; better unplayed than shrill.
  return { right: play(q.wanted), given: theirs?.at(-1).notes.every((n) => midi(n) <= 84) ? theirs : null };
}
