// The same distances with no key to lean on. Both notes change every time.
import { question, single, explain } from "./contract.js";
import { options, heardAs, size } from "./interval-choices.js";
import { earInterval, intervalNote, hasDoubles } from "../theory.js";
import { midi } from "../note.js";

export const id = "interval-free";
const BEAT = 0.8, LOW = ["E3", "F3", "F#3", "G3", "Ab3", "A3", "Bb3", "B3", "C4", "C#4", "D4", "Eb4", "E4"];
const ways = (p) => (p.play === "harmonic" ? ["together"] : p.directions);
export const items = (p) => [...new Set(p.set.map(earInterval))].flatMap((i) => ways(p).map((d) => `int:${i}:${d}`));

const sounding = (low, high, way, sound) => (way === "together"
  ? [{ t: 0, dur: 2 * BEAT, notes: [low, high], sound }]
  : (way === "up" ? [low, high] : [high, low]).map((n, i) => ({ t: i * BEAT, dur: BEAT, notes: [n], sound })));

export function make(p, rng) {
  const [, wanted, way] = (p.item ?? rng.pick(items(p))).split(":"), sound = p.sound ?? "keys";
  const fits = LOW.filter((n) => { const high = intervalNote(n, wanted); return !hasDoubles([high]) && !p.before?.includes(midi(n)) && !p.before?.includes(midi(high)); });
  const low = rng.pick(fits), high = intervalNote(low, wanted);
  return question(id, rng, {
    itemKey: `int:${wanted}:${way}`, wanted, way, low, sound: { events: sounding(low, high, way, sound), seconds: 2 * BEAT }, clock: way === "together" ? 0 : BEAT,
    input: { kind: "choices", columns: 3, options: options(p.set, { ear: true }) }, carry: [midi(low), midi(high)],
  });
}
export const grade = (q, given) => single(q, given, given === q.wanted, { explain: explain(id, "other", { name: heardAs(q.wanted), size: size(q.wanted) }) });
export function hear(q, given) {
  const { sound } = q.sound.events[0], line = (i) => { const other = intervalNote(q.low, i); return sounding(q.low, other, q.way, sound); };
  return { right: line(q.wanted), given: given && given !== q.wanted ? line(given) : null };
}
