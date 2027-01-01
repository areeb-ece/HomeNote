// Name each chord of a loop.
import { question, explain, keysFor, markLine } from "./contract.js";
import { cueEvents, CUE_SECONDS } from "../gen/cue.js";
import { chain, chordSound } from "../gen/progression.js";

export const id = "progression-id";
const EACH = 1.4;
export const items = (p) => p.chords.map((c) => `prog:${p.mode}:${c}`);

export function make(p, rng) {
  const key = rng.pick(keysFor(p, p.mode)), itemKey = p.item ?? rng.pick(items(p)), must = itemKey.slice(`prog:${p.mode}:`.length);
  const chords = chain(rng, { mode: p.mode, chords: p.chords, length: p.length, has: [must] });
  const { events, seconds } = chordSound(key, chords, { at: CUE_SECONDS, each: EACH, sound: p.sound });
  return question(id, rng, {
    itemKey, wanted: chords, key: { root: key, mode: p.mode }, replays: p.replays,
    sound: { events: [...cueEvents(key, p.mode), ...events], seconds }, clock: seconds - EACH,
    input: { kind: "numerals", options: p.chords, count: p.length },
  });
}
export function grade(q, given) {
  const { notes, right } = markLine(q, given, { keyOf: (c) => `prog:${q.key.mode}:${c}` });
  return { right, spelling: false, parts: notes, notes, explain: explain(id, right ? "right" : "wrong") };
}
export function hear(q, given) {
  const play = (chords) => chordSound(q.key.root, chords, { each: EACH }).events;
  const full = Array.isArray(given) && given.length === q.wanted.length && given.some((g, i) => g !== q.wanted[i]);
  return { right: play(q.wanted), given: full ? play(given) : null };
}
