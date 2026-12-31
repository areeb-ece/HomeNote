// A note to find on one string, or anywhere on the keys for keyboard players.
import { question, single, explain } from "./contract.js";
import { fretsOf, midiAt } from "../guitar.js";
import { pitchClass } from "../note.js";

export const id = "fret-find";
const NATURAL = ["C", "D", "E", "F", "G", "A", "B"];
const NAMES = [...NATURAL, "C#", "D#", "F#", "G#", "A#", "Db", "Eb", "Gb", "Ab", "Bb"];
const onKeys = (p) => p.instrument === "keyboard";

export const items = (p) => (onKeys(p) ? ["keys"] : p.strings).flatMap((s) => NAMES.map((n) => `fret:${s}:${n}`));

export function make(p, rng) {
  const [string, note] = p.item ? p.item.split(":").slice(1) : [String(onKeys(p) ? "keys" : rng.pick(p.strings)), rng.weighted(NAMES, NAMES.map((n) => (n.length === 1 ? 5 : 2)))];
  return question(id, rng, {
    itemKey: `fret:${string}:${note}`, wanted: note, maxFret: p.maxFret,
    input: string === "keys" ? { kind: "piano" } : { kind: "fretboard", string: +string, maxFret: p.maxFret }, show: { note, string: string === "keys" ? null : +string },
  });
}
/**
 * @param given { string, fret } tapped, { midi } played or tapped on the keys, or { self }. The mic
 *   hears a pitch, not a string, so there a note counts when the asked string can play it.
 */
export function grade(q, given) {
  const { string } = q.show, frets = string ? fretsOf(q.wanted, string, q.maxFret) : [];
  let right = false;
  if (given?.self) right = given.self === "matched";
  else if (given?.fret != null) right = given.string === string && frets.includes(given.fret);
  else if (given?.midi != null) right = string ? frets.some((f) => midiAt(string, f) === given.midi) : given.midi % 12 === pitchClass(q.wanted);
  return { ...single(q, given, right, { explain: explain(id, string ? "string" : "keys", { note: q.wanted, frets: frets.join(" or ") }) }), frets };
}
