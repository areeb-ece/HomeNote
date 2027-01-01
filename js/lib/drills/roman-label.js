// Chord symbols in a key: give their numerals.
import { question, explain, keysFor, markLine } from "./contract.js";
import theory from "../content/theory.js";
import { numeralChord } from "../numeral.js";
import { hasDoubles } from "../theory.js";
import { chain, chordSound } from "../gen/progression.js";

export const id = "roman-label";
const listOf = (p, mode) => (mode === "minor" ? [...theory.chordsInKey.naturalMinor, "V"] : p.chords);
export const items = (p) => p.modes.flatMap((m) => [...new Set(p.fixed ?? listOf(p, m))].map((c) => `rn:${m}:${c}`));
/** Whether the chain can be written plainly here, and no symbol could mean two of the options. */
function readable(key, chords, options) {
  const symbols = options.map((o) => numeralChord(key, o).symbol);
  return new Set(symbols).size === symbols.length && chords.every((c) => !hasDoubles(numeralChord(key, c).notes));
}

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), [, mode, must] = itemKey.split(":");
  const options = [...new Set([...listOf(p, mode), ...(p.fixed ?? [])])];
  const chords = p.fixed ? [...p.fixed] : chain(rng, { mode, chords: options, length: p.length, has: [must] });
  const key = p.key ?? rng.pick(keysFor(p, mode).filter((k) => readable(k, chords, options)));
  if (!readable(key, chords, options)) throw new RangeError(`${key} ${mode} can't show these chords without two readings`);
  return question(id, rng, {
    itemKey, wanted: chords, key: { root: key, mode }, input: { kind: "numerals", options, count: chords.length },
    show: { key, mode, symbols: chords.map((c) => numeralChord(key, c).symbol) },
  });
}
export function grade(q, given) {
  const { notes, right } = markLine(q, given, { keyOf: (c) => `rn:${q.key.mode}:${c}` });
  return { right, spelling: false, parts: notes, notes, explain: explain(id, right ? "right" : "wrong", { key: q.key.root, mode: q.key.mode }) };
}
export function hear(q, given) {
  const play = (chords) => chordSound(q.key.root, chords).events;
  const full = Array.isArray(given) && given.length === q.wanted.length && given.every((g) => q.input.options.includes(g)) && given.some((g, i) => g !== q.wanted[i]);
  return { right: play(q.wanted), given: full ? play(given) : null };
}
