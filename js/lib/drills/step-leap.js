// Two notes of a key: neighbours in the scale, or not?
import { question, single, explain, keysFor } from "./contract.js";
import { degreesOf, stepDegree, placeHome } from "../gen/melody.js";
import { degreeHalfSteps, degreeNote } from "../theory.js";

export const id = "step-leap";
const BEAT = 0.8;
export const items = () => ["stepleap"];

export function make(p, rng) {
  const mode = p.mode, key = rng.pick(keysFor(p, mode)), degrees = degreesOf(mode), wanted = rng.pick(["step", "leap"]);
  const from = rng.int(0, 7), to = rng.pick(Array.from({ length: 12 }, (_, i) => i - 2).filter((s) => (wanted === "step" ? Math.abs(s - from) === 1 : Math.abs(s - from) >= 2 && Math.abs(s - from) <= 5)));
  const both = [from, to].map((s) => stepDegree(s, degrees)), home = placeHome(key, both.map(degreeHalfSteps));
  const events = both.map((d, i) => ({ t: i * BEAT, dur: BEAT, notes: [degreeNote(home, d)], sound: p.sound ?? "keys" }));
  return question(id, rng, {
    itemKey: "stepleap", wanted, key: { root: key, mode }, sound: { events, seconds: 2 * BEAT }, clock: BEAT,
    input: { kind: "choices", options: [{ id: "step", label: "Step" }, { id: "leap", label: "Leap" }] },
  });
}
export const grade = (q, given) => single(q, given, given === q.wanted, { explain: explain(id, q.wanted) });
export const hear = (q) => ({ right: q.sound.events, given: null });
