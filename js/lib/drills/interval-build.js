// A note and an interval: write the other note. The name counts, not just the sound.
import { question, single, explain } from "./contract.js";
import { LOWS, twoNotes } from "./interval-name.js";
import { size } from "./interval-choices.js";
import { intervalOf, intervalNote, hasDoubles } from "../theory.js";
import { midi, nameOf, pitchClass, placeAbove } from "../note.js";
import { gradeWritten } from "../grade/written.js";

export const id = "interval-build";
export const items = (p) => p.set.map((i) => `intb:${i}`);

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), interval = itemKey.slice("intb:".length), direction = rng.pick(p.directions);
  const from = rng.pick(LOWS.filter((n) => !hasDoubles([intervalNote(n, interval, direction)]))), to = intervalNote(from, interval, direction);
  return question(id, rng, {
    itemKey, wanted: nameOf(to), from, to, input: { kind: "notes", count: 1, accidentals: true },
    show: { note: nameOf(from), interval, name: intervalOf(interval).name, direction },
  });
}
/** @param given ["Ab"], "Ab", or { midi } from the mic, where any spelling of the pitch counts */
export function grade(q, given) {
  const sung = typeof given?.midi === "number", name = sung ? null : [given].flat()[0] ?? null;
  const marked = sung ? { right: ((Math.round(given.midi) % 12) + 12) % 12 === pitchClass(q.wanted), spelling: false } : gradeWritten(q.wanted, name ?? "");
  const { note, direction, interval, name: called } = q.show;
  const line = explain(id, marked.right ? "right" : marked.spelling ? "spelling" : "wrong", { note, direction: direction === "up" ? "above" : "below", name: called, answer: q.wanted, count: intervalOf(interval).letters, size: size(interval) });
  return { ...single(q, sung ? given : name, marked.right, { spelling: marked.spelling, explain: line }), notes: [{ wanted: q.wanted, given: name, right: marked.right }] };
}
export function hear(q, given) {
  const name = typeof given?.midi === "number" ? null : [given].flat()[0];
  // Their note goes on the same side of the given one.
  const theirs = name && /^[A-G](##|#|bb|b)?$/.test(name) && name !== q.wanted ? placeAbove(name, midi(q.from) - (q.show.direction === "up" ? 0 : 11)) : null;
  return { right: twoNotes(q.from, q.to), given: theirs ? twoNotes(q.from, theirs) : null };
}
