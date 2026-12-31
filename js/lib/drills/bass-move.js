// The bass of a chain of chords, written down as numbers.
import theory from "../content/theory.js";
import { question, explain, keysFor, markLine } from "./contract.js";
import { cueEvents, CUE_SECONDS } from "../gen/cue.js";
import { chain, chordSound } from "../gen/progression.js";
import { placeAbove } from "../note.js";
import { degreeNote } from "../theory.js";

export const id = "bass-move";
const EACH = 1.2;
export const items = (p) => p.degrees.flatMap((a) => p.degrees.filter((b) => b !== a).map((b) => `bass:${p.mode}:${a}>${b}`));

export function make(p, rng) {
  const key = rng.pick(keysFor(p, p.mode)), [from, to] = (p.item ?? rng.pick(items(p))).split(":")[2].split(">");
  // Each bass note gets the chord it most often means.
  const over = Object.fromEntries(p.degrees.map((d) => [d, theory.bassGuess[p.mode][d][0]])), numberOf = Object.fromEntries(Object.entries(over).map(([d, c]) => [c, d]));
  const chords = chain(rng, { mode: p.mode, chords: Object.values(over), length: p.length, has: [over[from], over[to]] });
  const { events, seconds, voices } = chordSound(key, chords, { at: CUE_SECONDS, each: EACH, sound: p.sound, bassDb: p.bassDb });
  return question(id, rng, {
    itemKey: `bass:${p.mode}:${from}>${to}`, wanted: chords.map((c) => numberOf[c]), chords, voices, key: { root: key, mode: p.mode }, replays: p.replays,
    sound: { events: [...cueEvents(key, p.mode), ...events], seconds }, clock: seconds - EACH,
    input: { kind: "degrees", options: p.degrees, count: p.length },
  });
}
/** Three moves are three parts. A move is right when both its ends are. */
export function grade(q, given) {
  const { notes, right } = markLine(q, given);
  const parts = notes.slice(1).map((n, i) => ({ itemKey: `bass:${q.key.mode}:${notes[i].wanted}>${n.wanted}`, wanted: n.wanted, given: n.given, right: notes[i].right && n.right }));
  return { right, spelling: false, parts, notes, explain: explain(id, right ? "right" : "wrong") };
}
const line = (notes) => notes.map((n, i) => ({ t: i * EACH, dur: EACH, notes: [n], sound: "bass" }));
/** The bass by itself. */
export function hear(q, given) {
  const full = Array.isArray(given) && given.length === q.wanted.length && given.some((g, i) => g !== q.wanted[i]);
  return { right: line(q.voices.map((v) => v.bass)), given: full ? line(given.map((d) => placeAbove(degreeNote(q.key.root, d), 40))) : null };
}
