// Two notes of a key after its cue: how far apart are they?
import { question, single, explain, keysFor } from "./contract.js";
import { options, heardAs, size } from "./interval-choices.js";
import { cueEvents, CUE_SECONDS } from "../gen/cue.js";
import { degreesOf, stepDegree, placeHome } from "../gen/melody.js";
import { degreeHalfSteps, degreeNote, earInterval, intervalNote, intervalOf } from "../theory.js";

export const id = "interval-key";
const BEAT = 0.8;
const ids = (p) => [...new Set(p.set.map(earInterval))];
export const items = (p) => ids(p).flatMap((i) => p.directions.map((d) => `intk:${i}:${d}`));

export function make(p, rng) {
  const [, wanted, way] = (p.item ?? rng.pick(items(p))).split(":"), degrees = degreesOf(p.mode), key = rng.pick(keysFor(p, p.mode));
  // Every place in the scale that is this far apart, so the lower note says nothing.
  const pairs = [];
  for (let a = -3; a <= 7; a++) for (let b = a + 1; b <= a + 7 && b <= 9; b++) {
    const both = [a, b].map((s) => stepDegree(s, degrees));
    if (degreeHalfSteps(both[1]) - degreeHalfSteps(both[0]) === intervalOf(wanted).semitones) pairs.push(both);
  }
  const low = rng.pick(pairs), line = way === "up" ? low : [low[1], low[0]], home = placeHome(key, line.map(degreeHalfSteps));
  const melody = line.map((d, i) => ({ t: CUE_SECONDS + i * BEAT, dur: BEAT, notes: [degreeNote(home, d)], sound: p.sound ?? "keys" }));
  return question(id, rng, {
    itemKey: `intk:${wanted}:${way}`, wanted, way, line: line.map((d) => d.replace(/[,']/g, "")), key: { root: key, mode: p.mode }, melody,
    sound: { events: [...cueEvents(key, p.mode), ...melody], seconds: CUE_SECONDS + 2 * BEAT }, clock: CUE_SECONDS + BEAT,
    input: { kind: "choices", columns: 3, options: options(p.set, { ear: true }) },
  });
}
export const grade = (q, given) => single(q, given, given === q.wanted, { explain: explain(id, "other", { from: q.line[0], to: q.line[1], way: q.way, name: heardAs(q.wanted), size: size(q.wanted) }) });
/** Both start on the first note, so only the distance differs. */
export function hear(q, given) {
  const at = q.melody.map((e) => ({ ...e, t: e.t - CUE_SECONDS }));
  return { right: at, given: given && given !== q.wanted ? [at[0], { ...at[1], notes: [intervalNote(at[0].notes[0], given, q.way)] }] : null };
}
