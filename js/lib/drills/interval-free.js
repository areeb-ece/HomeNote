// The same distances with no key to lean on. Both notes change every time.
import { question, single, explain } from "./contract.js";
import { options, heardAs, size } from "./interval-choices.js";
import { earInterval, intervalNote, intervalOf, hasDoubles } from "../theory.js";
import { midi } from "../note.js";

export const id = "interval-free";
const BEAT = 0.8, NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
// The middle of the two notes is what is chosen, so that neither the top note nor the bottom
// one says much about the distance. Everything stays between E3 and E5.
const MIDDLES = Array.from({ length: 13 }, (_, i) => 58 + i);
const lowFrom = (middle, half) => { const m = Math.ceil(middle - half); return NAMES[m % 12] + (Math.floor(m / 12) - 1); };
const ways = (p) => (p.play === "harmonic" ? ["together"] : p.directions);
export const items = (p) => [...new Set(p.set.map(earInterval))].flatMap((i) => ways(p).map((d) => `int:${i}:${d}`));

const sounding = (low, high, way, sound) => (way === "together"
  ? [{ t: 0, dur: 2 * BEAT, notes: [low, high], sound }]
  : (way === "up" ? [low, high] : [high, low]).map((n, i) => ({ t: i * BEAT, dur: BEAT, notes: [n], sound })));

export function make(p, rng) {
  const [, wanted, way] = (p.item ?? rng.pick(items(p))).split(":"), sound = p.sound ?? "keys";
  const half = intervalOf(wanted).semitones / 2, fits = MIDDLES.map((m) => lowFrom(m, half)).filter((n) => { const high = intervalNote(n, wanted); return !hasDoubles([high]) && !p.before?.includes(midi(n)) && !p.before?.includes(midi(high)); });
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
