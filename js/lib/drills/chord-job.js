// A chord inside a short progression: is it home, away or tension?
import { question, single, explain, keysFor, capital } from "./contract.js";
import theory from "../content/theory.js";
import { jobOf, numeralChord } from "../numeral.js";
import { hasDoubles } from "../theory.js";
import { chain, chordSound } from "../gen/progression.js";

export const id = "chord-job";
const JOBS = ["home", "away", "tension"];
export const items = (p) => p.modes.flatMap((m) => Object.keys(theory.functions[m]).map((c) => `job:${m}:${c}`));

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), [, mode, numeral] = itemKey.split(":");
  const around = mode === "minor" ? [...theory.chordsInKey.naturalMinor, "V"] : theory.chordsInKey.major;
  const line = chain(rng, { mode, chords: [...new Set([...around, numeral])], length: rng.int(3, 4), has: [numeral] });
  const key = rng.pick(keysFor(p, mode).filter((k) => line.every((c) => !hasDoubles(numeralChord(k, c).notes))));
  const jobs = jobOf(numeral, mode);
  return question(id, rng, {
    itemKey, wanted: jobs[0], jobs, key: { root: key, mode }, input: { kind: "choices", options: JOBS.map((j) => ({ id: j, label: capital(j) })) },
    show: { key, mode, numeral, chain: line, at: line.indexOf(numeral) },
  });
}
export function grade(q, given) {
  const [job, other] = q.jobs;
  return single(q, given, q.jobs.includes(given), { explain: explain(id, other ? "both" : job, { numeral: q.show.numeral, job, other }) });
}
export const hear = (q) => ({ right: chordSound(q.key.root, q.show.chain).events, given: null });
