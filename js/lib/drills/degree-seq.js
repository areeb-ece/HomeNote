// A short tune after the key cue, written down as numbers.
import { question, explain, keysFor } from "./contract.js";
import { cueEvents, CUE_SECONDS } from "../gen/cue.js";
import { degreesOf, stepDegree, placeHome, melodyEvents } from "../gen/melody.js";
import { degreeHalfSteps } from "../theory.js";

export const id = "degree-seq";
const BPM = 80;
const plain = (d) => d.replace(/[,']/g, "");

export const items = (p) => [`seq:${p.mode}:${p.length}`];

export function make(p, rng) {
  const degrees = degreesOf(p.mode), key = rng.pick(keysFor(p, p.mode));
  const allowed = Array.from({ length: 11 }, (_, i) => i - 3).filter((s) => p.degrees.includes(degrees[(s + 7) % 7]));
  let steps;
  do {
    steps = [rng.pick(allowed.filter((s) => s >= 0 && s <= 4))];
    while (steps.length < p.length) {
      const from = steps[steps.length - 1], other = allowed.filter((s) => s !== from && Math.abs(s - from) <= p.maxLeap);
      const near = other.filter((s) => Math.abs(s - from) === 1);
      steps.push(rng.pick(near.length && rng.chance(0.6) ? near : other));
    }
  } while (new Set(steps).size < Math.min(3, p.length, allowed.length));
  const line = steps.map((step, i) => ({ step, beat: i, beats: 1 }));
  const home = placeHome(key, steps.map((s) => degreeHalfSteps(stepDegree(s, degrees))));
  const melody = melodyEvents(line, { home, degrees, bpm: BPM, at: CUE_SECONDS, sound: p.sound });
  const seconds = CUE_SECONDS + (p.length * 60) / BPM;
  return question(id, rng, {
    itemKey: items(p)[0], wanted: steps.map((s) => plain(stepDegree(s, degrees))), key: { root: key, mode: p.mode }, melody,
    sound: { events: [...cueEvents(key, p.mode), ...melody], seconds }, clock: seconds - 60 / BPM, replays: p.replays,
    input: { kind: "degrees", options: p.degrees, count: p.length },
  });
}
// The whole line is one item for review. Each note is a part, so mix-ups show which ones.
export function grade(q, given = []) {
  const notes = q.wanted.map((wanted, i) => ({ itemKey: `deg:${q.key.mode}:${wanted}`, wanted, given: given[i] ?? null, right: given[i] === wanted }));
  const right = given.length === q.wanted.length && notes.every((n) => n.right);
  return { right, spelling: false, parts: [{ itemKey: q.itemKey, wanted: q.wanted, given, right }], notes, explain: explain(id, right ? "right" : "wrong") };
}
export const hear = (q) => ({ right: q.melody.map((e) => ({ ...e, t: e.t - CUE_SECONDS })), given: null });
