// A signature and which key it means, or a key and what is in it.
import { question, single, explain, lastPart } from "./contract.js";
import theory from "../content/theory.js";
import { keySignature } from "../theory.js";

export const id = "key-signature";
const MOST = 6, CHOICES = 4;

const pool = (p, mode) => theory.naming[mode === "minor" ? "minorKeys" : "majorKeys"]
  .filter(([, n]) => n && Math.abs(n) <= MOST && p.signs.includes(n > 0 ? "sharps" : "flats")).map(([key]) => key);
const nameIn = (key, mode) => (mode === "minor" ? key + "m" : key);
export const items = (p) => p.modes.flatMap((m) => pool(p, m).map((k) => `sig:${nameIn(k, m)}`));

export function make(p, rng) {
  const name = lastPart(p.item ?? rng.pick(items(p))), mode = name.endsWith("m") ? "minor" : "major", key = name.replace(/m$/, "");
  // Wrong choices come from the whole pool alike, so no count or sign stands out as the likely one.
  const others = rng.shuffle(pool(p, mode).filter((k) => k !== key)).slice(0, CHOICES - 1);
  const keys = rng.shuffle([key, ...others]), contents = rng.chance(0.5);
  return question(id, rng, {
    itemKey: `sig:${name}`, wanted: key,
    input: { kind: "choices", options: keys.map((k) => (contents ? { id: k, notes: keySignature(k, mode).notes } : { id: k, note: k, mode })) },
    show: contents ? { ask: "contents", key, mode } : { ask: "key", signature: { count: keySignature(key, mode).count, sign: keySignature(key, mode).sign }, mode },
  });
}
export function grade(q, given) {
  const { notes, sign, count } = keySignature(q.wanted, q.show.mode);
  const line = q.show.mode === "minor" ? "minor" : sign === "#" ? "sharps" : count === 1 ? "oneFlat" : "flats";
  return single(q, given, given === q.wanted, { explain: explain(id, line, { key: q.wanted, last: notes[count - 1], before: notes[count - 2] ?? "" }) });
}
