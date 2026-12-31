// One chord: what type is it? The second listen plays it a note at a time.
import { question, single, explain, capital } from "./contract.js";
import { chordNotes, chordOf } from "../theory.js";
import { midi, nameOf, pitchClass, placeAbove } from "../note.js";

export const id = "chord-quality";
const HOLD = 1.8, STEP = 0.4, ROOTS = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const items = (p) => p.set.map((c) => `chord:${c}`);

/** The chord's notes going up from `low`, starting on its root, third or fifth. */
export function stack(names, inversion, low) {
  const out = [];
  for (const n of [...names.slice(inversion), ...names.slice(0, inversion)]) out.push(placeAbove(n, out.length ? midi(out[out.length - 1]) + 1 : low));
  return out;
}
const sounds = (notes, sound) => ({
  together: { events: [{ t: 0, dur: HOLD, notes, sound }], seconds: HOLD },
  apart: { events: notes.map((n, i) => ({ t: i * STEP, dur: i === notes.length - 1 ? 2 * STEP : STEP, notes: [n], sound })), seconds: (notes.length + 1) * STEP },
});

export function make(p, rng) {
  const wanted = p.item?.slice("chord:".length) ?? rng.pick(p.set), sound = p.sound ?? "keys";
  const root = rng.pick(ROOTS.filter((r) => pitchClass(r) !== p.before)), inversion = rng.pick(p.inversions);
  const notes = stack(chordNotes(root, wanted), inversion, rng.int(48, 57)), { together, apart } = sounds(notes, sound);
  return question(id, rng, {
    itemKey: `chord:${wanted}`, wanted, notes, inversion, sound: together, again: apart, clock: 0, replays: p.replays, carry: pitchClass(root),
    input: { kind: "choices", columns: p.set.length > 4 ? 2 : undefined, options: p.set.map((c) => ({ id: c, label: capital(chordOf(c).name) })) },
  });
}
export const grade = (q, given) => single(q, given, given === q.wanted, { explain: explain(id, "other", { name: capital(chordOf(q.wanted).name), feel: chordOf(q.wanted).feel }) });
/** Together, then a note at a time. Their type starts on the same root. */
export function hear(q, given) {
  const { sound } = q.sound.events[0], both = (notes) => { const { together, apart } = sounds(notes, sound); return [...together.events, ...apart.events.map((e) => ({ ...e, t: e.t + HOLD }))]; };
  const [low] = q.notes, theirs = given && given !== q.wanted && !q.inversion;
  return { right: both(q.notes), given: theirs ? both(stack(chordNotes(nameOf(low), given), 0, midi(low))) : null };
}
