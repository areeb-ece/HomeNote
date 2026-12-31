// How does the phrase end?
import theory from "../content/theory.js";
import { question, single, explain, keysFor, capital } from "./contract.js";
import { chordSound } from "../gen/progression.js";

export const id = "cadence-id";
const EACH = 1.1, MIDDLE = ["ii", "IV", "vi"];
const four = theory.cadences.map((c) => c.id);
export const items = (p) => (p.level === "four" ? four : ["closed", "open"]).map((c) => `cad:${c}`);

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), wanted = itemKey.slice(4), key = rng.pick(keysFor(p));
  const cadence = rng.pick(theory.cadences.filter((c) => c.id === wanted || c.ending === wanted));
  const [last2, last] = cadence.chords, second = last2 === "any" ? rng.pick(["I", ...MIDDLE]) : last2;
  // Opens at home, then something that isn't already the chord that comes next.
  const chords = ["I", rng.pick([...MIDDLE, "I@3"].filter((c) => c !== second && !(second === "I" && c === "I@3"))), second, last];
  const { events, seconds } = chordSound(key, chords, { each: EACH, sound: p.sound });
  return question(id, rng, {
    itemKey, wanted, chords, key: { root: key, mode: "major" }, sound: { events, seconds }, clock: seconds - EACH,
    input: { kind: "choices", options: items(p).map((k) => ({ id: k.slice(4), label: capital(k.slice(4)) })) },
  });
}
export const grade = (q, given) => single(q, given, given === q.wanted, { explain: explain(id, q.wanted) });
/** Just the ending, and home after it when it stopped somewhere else. */
export function hear(q) {
  const end = q.chords.slice(-2);
  return { right: chordSound(q.key.root, end[1] === "I" ? end : [...end, "I"], { each: EACH }).events, given: null };
}
