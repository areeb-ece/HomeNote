// Two written notes: name the interval, spelling included, so A4 and d5 are different answers.
import { question, single, explain } from "./contract.js";
import { options, size } from "./interval-choices.js";
import { intervalOf, intervalBetween, intervalNote, hasDoubles } from "../theory.js";
import { LETTERS, midi, nameOf } from "../note.js";

export const id = "interval-name";
// Every natural or singly altered note from E3 to C5 that goes by its usual name.
export const LOWS = [3, 4, 5].flatMap((o) => [...LETTERS].flatMap((l) => ["b", "", "#"].map((a) => l + a + o))).filter((n) => midi(n) >= 52 && midi(n) <= 72 && !/^(E#|B#|Cb|Fb)/.test(n));
const pairIds = (p) => (p.pairs ?? []).map(([low, high]) => intervalBetween(low, high));
export const items = (p) => [...new Set(p.pairs ? pairIds(p) : p.set)].map((i) => `intw:${i}`);
/** Two notes one at a time, then together. */
export const twoNotes = (a, b) => [[a], [b], [a, b]].map((notes, i) => ({ t: i * 0.8, dur: i === 2 ? 1.6 : 0.8, notes, sound: "keys" }));

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), wanted = itemKey.slice("intw:".length);
  const pair = p.pairs && rng.pick(p.pairs.filter(([a, b]) => intervalBetween(a, b) === wanted));
  const low = rng.pick(LOWS.filter((n) => (!pair || nameOf(n) === pair[0]) && !hasDoubles([intervalNote(n, wanted)])));
  const high = intervalNote(low, wanted);
  // The buttons come from the params alone, so they say nothing about this question.
  return question(id, rng, { itemKey, wanted, show: { low, high }, input: { kind: "choices", columns: 3, options: options([...p.set, ...pairIds(p)], { ear: false }) } });
}
export function grade(q, given) {
  const { low, high } = q.show, { letters, name } = intervalOf(q.wanted), right = given === q.wanted;
  return single(q, given, right, { explain: explain(id, right ? "right" : "wrong", { low: nameOf(low), high: nameOf(high), count: letters, name, size: size(q.wanted) }) });
}
export function hear(q, given) {
  const { low, high } = q.show, theirs = given && given !== q.wanted && q.input.options.some((o) => o.id === given);
  return { right: twoNotes(low, high), given: theirs ? twoNotes(low, intervalNote(low, given)) : null };
}
