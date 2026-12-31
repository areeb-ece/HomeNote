// Does the phrase stop at home or away from it?
import { question, single, explain, keysFor, lastPart } from "./contract.js";
import { phrase, degreesOf, halfStepsOf, keysThatFit, placeHome, melodyEvents } from "../gen/melody.js";

export const id = "ends-home";
const BPM = 100;
export const items = () => ["ends:home", "ends:away"];

export function make(p, rng) {
  const mode = rng.pick(p.modes), key = rng.pick(keysFor(p, mode)), degrees = degreesOf(mode);
  const wanted = p.item ? lastPart(p.item) : rng.pick(["home", "away"]);
  let notes, half;
  do {
    const end = wanted === "home" ? rng.pick([0, 7]) : rng.pick([1, 1, 3, 4, 5, 6, -1, -2, -3]);
    // It comes back to its first note equally often either way, so that says nothing.
    const start = rng.chance(0.3) ? end : rng.pick([0, 2, 4, -3, 7].filter((s) => (s - end) % 7));
    notes = phrase(rng, { start, end });
    half = halfStepsOf(notes, degrees);
  } while (keysThatFit(half) !== 1);
  const home = placeHome(key, half), melody = melodyEvents(notes, { home, degrees, bpm: BPM, sound: p.sound }), last = melody[melody.length - 1];
  return question(id, rng, {
    itemKey: `ends:${wanted}`, wanted, key: { root: key, mode }, home, melody,
    sound: { events: melody, seconds: last.t + last.dur }, clock: last.t,
    input: { kind: "choices", options: [{ id: "home", label: "Home" }, { id: "away", label: "Away" }] },
  });
}
export const grade = (q, given) => single(q, given, given === q.wanted, { explain: explain(id, q.wanted) });
/** The phrase, then the home note to compare its ending with. */
export const hear = (q) => ({ right: [...q.melody, { t: q.sound.seconds + 0.3, dur: 1.6, notes: [q.home], sound: q.melody[0].sound }], given: null });
