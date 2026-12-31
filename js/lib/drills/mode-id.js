// Two bars over a held home note: which mode?
import { question, single, explain, capital } from "./contract.js";
import { modeRiff, telling } from "../gen/mode-riff.js";
import { scaleOf, degreeNote } from "../theory.js";
import { placeAbove } from "../note.js";
import theory from "../content/theory.js";

export const id = "mode-id";
export const items = (p) => p.set.map((s) => `mode:${s}`);

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), wanted = itemKey.slice(5), key = rng.pick(theory.naming.drillKeysMajor);
  const { events, seconds } = modeRiff(rng, wanted, { key, set: p.set, sound: p.sound ?? "guitar" });
  return question(id, rng, {
    itemKey, wanted, set: p.set, key: { root: key, mode: wanted }, sound: { events, seconds }, clock: seconds - 0.8,
    input: { kind: "choices", options: p.set.map((s) => ({ id: s, label: capital(scaleOf(s).name) })) },
  });
}
export function grade(q, given) {
  const { name, tellingNote, compareWith } = scaleOf(q.wanted), note = telling(q.wanted, q.set).join(" and ");
  return single(q, given, given === q.wanted, { explain: explain(id, tellingNote ? "telling" : "plain", { name: capital(name), base: scaleOf(compareWith).name, note }) });
}
/** The scale over its home note, up to the octave: the right one, then theirs. */
export function hear(q, given) {
  const root = placeAbove(q.key.root, 52);
  const run = (s) => { const up = [...scaleOf(s).degrees, "1'"]; return [{ t: 0, dur: up.length * 0.4 + 0.4, notes: [placeAbove(q.key.root, 40)], sound: "organ", gain: 0.45 }, ...up.map((d, i) => ({ t: i * 0.4, dur: i === up.length - 1 ? 0.8 : 0.4, notes: [degreeNote(root, d)], sound: "guitar" }))]; };
  return { right: run(q.wanted), given: given && given !== q.wanted ? run(given) : null };
}
