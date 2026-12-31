// Numbers sung along with a marker, over a held home note.
import { question, explain, keysFor } from "./contract.js";
import { degreeNote } from "../theory.js";
import { placeAbove } from "../note.js";
import { sung } from "../grade/sung.js";

export const id = "sing-pattern";
const LEAD = 4; // clicks before the first note

export const items = () => [];

export function make(p, rng) {
  const key = rng.pick(keysFor(p, p.mode)), beat = 60 / p.bpm, seconds = (LEAD + p.pattern.length) * beat;
  const home = placeAbove(key, 52);
  const steps = p.pattern.map((degree, i) => ({ t: (LEAD + i) * beat, dur: beat, degree }));
  const notes = p.pattern.map((d) => degreeNote(home, d));
  return question(id, rng, {
    itemKey: null, wanted: p.pattern, key: { root: key, mode: p.mode }, notes,
    sound: {
      events: [
        { t: 0, dur: p.drone === false ? LEAD * beat : seconds, notes: [placeAbove(key, 45)], sound: "pad", gain: 0.6 },
        ...Array.from({ length: LEAD + p.pattern.length }, (_, i) => ({ t: i * beat, dur: beat, hit: i % 4 ? "x" : "X", sound: "click", gain: 0.6 })),
      ],
      seconds,
    },
    clock: 0, input: { kind: "singAlong", steps }, show: { pattern: p.pattern },
  });
}
/** @param given { notes: ({ hz, ms } | null)[] } or { self } */
export function grade(q, given) {
  if (given?.self) return { right: given.self === "matched", spelling: false, parts: [], notes: null, explain: "" };
  const notes = q.notes.map((n, i) => { const r = sung(n, given?.notes?.[i] && { ...given.notes[i], ms: Infinity }); return { wanted: q.wanted[i], ...r }; });
  const right = notes.every((n) => n.right);
  return { right, spelling: false, parts: [], notes, explain: explain(id, right ? "right" : "wrong") };
}
export const hear = (q) => ({ right: q.input.steps.map((s, i) => ({ t: i * s.dur, dur: s.dur, notes: [q.notes[i]], sound: "keys" })), given: null });
