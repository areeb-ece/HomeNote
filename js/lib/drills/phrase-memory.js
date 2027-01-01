// A two-bar phrase, twice, then silence: hold it in your head and write it down as numbers.
import { question, explain, keysFor, markLine, lastPart } from "./contract.js";
import { cueEvents, CUE_SECONDS } from "../gen/cue.js";
import { degreesOf, stepDegree, placeHome, melodyEvents } from "../gen/melody.js";
import { degreeHalfSteps } from "../theory.js";

export const id = "phrase-memory";
const BPM = 80, LENGTHS = [4, 5, 6];
// Beats of one bar of 4/4, by how many notes it holds.
const BARS = { 1: [[4]], 2: [[2, 2]], 3: [[1, 1, 2], [2, 1, 1]], 4: [[1, 1, 1, 1]] };

export const items = () => LENGTHS.map((n) => `mem:${n}`);

/** Scale steps, mostly by step, from 1, 3 or 5, with at most one note said twice running. */
function line(rng, n) {
  for (;;) {
    const steps = [rng.pick([0, 2, 4])];
    let repeats = 0;
    while (steps.length < n) {
      const size = rng.weighted([1, 2, 3, 0], [0.72, 0.16, 0.05, 0.07]);
      const next = steps[steps.length - 1] + size * (rng.chance(0.5) ? 1 : -1);
      if (next < -2 || next > 8 || (!size && repeats)) continue;
      if (!size) repeats++;
      steps.push(next);
    }
    if (new Set(steps).size >= 3 && Math.max(...steps) - Math.min(...steps) <= 8) return steps;
  }
}

export function make(p, rng) {
  const n = p.item ? Number(lastPart(p.item)) : rng.pick(LENGTHS);
  const mode = p.mode === "any" ? rng.pick(["major", "minor"]) : p.mode;
  const degrees = degreesOf(mode), key = rng.pick(keysFor(p, mode)), steps = line(rng, n);
  const first = rng.pick([1, 2, 3, 4].filter((a) => n - a >= 1 && n - a <= 4));
  let beat = 0;
  const notes = [first, n - first].flatMap((count) => rng.pick(BARS[count])).map((beats, i) => {
    const note = { step: steps[i], beat, beats };
    beat += beats;
    return note;
  });
  const home = placeHome(key, steps.map((s) => degreeHalfSteps(stepDegree(s, degrees))), 55, 79);
  const melody = melodyEvents(notes, { home, degrees, bpm: BPM, at: CUE_SECONDS, sound: p.sound });
  // a beat's rest between the two playings
  const again = ((p.bars * 4 + 1) * 60) / BPM, played = CUE_SECONDS + again + (p.bars * 4 * 60) / BPM, seconds = played + p.gapSec;
  return question(id, rng, {
    itemKey: `mem:${n}`, wanted: steps.map((s) => stepDegree(s, degrees).replace(/[,']/g, "")), key: { root: key, mode }, melody,
    sound: { events: [...cueEvents(key, mode), ...melody, ...melody.map((e) => ({ ...e, t: e.t + again }))], seconds }, clock: seconds, replays: p.replays ?? 0,
    input: { kind: "degrees", options: degrees, count: n, waitSec: seconds, gapSec: p.gapSec },
  });
}
// The phrase is one item for review. Each note is a part of the verdict, so mix-ups show which ones.
export function grade(q, answer) {
  const given = answer ?? [], { notes, right } = markLine(q, given);
  return { right, spelling: false, parts: [{ itemKey: q.itemKey, wanted: q.wanted, given, right }], notes, explain: explain(id, answer === undefined ? "shown" : right ? "right" : "wrong") };
}
export const hear = (q) => ({ right: q.melody.map((e) => ({ ...e, t: e.t - CUE_SECONDS })), given: null });
