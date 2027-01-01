// A chord shape on the top three strings: place the next chord, moving as little as possible.
import { question, single, explain, keysFor } from "./contract.js";
import known from "../content/progressions.js";
import { numeralChord } from "../numeral.js";
import { hasDoubles } from "../theory.js";
import { triadShapes, movement, midiAt, noteAt } from "../guitar.js";
import { pitchClass } from "../note.js";

export const id = "voice-lead";
const TOP = 15, TRIADS = ["maj", "min", "dim", "aug"];
const plain = (n) => !/[@/]/.test(n) && TRIADS.includes(numeralChord("C", n).chord);
const onNeck = (frets) => Array.isArray(frets) && frets.length === 3 && frets.every((f) => Number.isInteger(f) && f >= 0 && f <= TOP);
const steps = (n) => `${n} half step${n === 1 ? "" : "s"}`;
/** Every change between two different plain triads in the loops learned so far, with its mode. */
function changes(p) {
  const out = new Map();
  for (const { id: loop, fromWeek, mode, chords } of known.progressions) {
    if (fromWeek > 19 || !["major", "minor"].includes(mode) || (p.progression !== "any" && p.progression !== loop)) continue;
    chords.slice(1).forEach((to, i) => { const from = chords[i]; if (from !== to && plain(from) && plain(to)) out.set(`vl:${from}>${to}`, { from, to, mode }); });
  }
  return out;
}
export const items = (p) => [...changes(p).keys()];

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), { from, to, mode } = changes(p).get(itemKey);
  const key = rng.pick(keysFor(p, mode).filter((k) => [from, to].every((n) => !hasDoubles(numeralChord(k, n).notes))));
  const a = numeralChord(key, from), b = numeralChord(key, to), fits = (s) => Math.max(...s.frets) - Math.min(...s.frets) <= p.maxSpan;
  const start = rng.pick(triadShapes(a.notes).filter((s) => fits(s) && Math.max(...s.frets) <= 12));
  const shapes = triadShapes(b.notes).filter(fits), best = Math.min(...shapes.map((s) => movement(start, s)));
  const shape = shapes.find((s) => movement(start, s) === best);
  return question(id, rng, {
    itemKey, wanted: { frets: shape.frets }, best, shape, classes: b.notes.map(pitchClass), maxSpan: p.maxSpan, key: { root: key, mode },
    input: { kind: "shape", maxFret: TOP, start: { frets: start.frets } },
    show: { key, mode, from: { symbol: a.symbol, frets: start.frets, notes: start.notes }, to: { symbol: b.symbol } },
  });
}
export function grade(q, given) {
  const frets = given?.frets, placed = onNeck(frets), moved = placed ? movement(q.input.start, { frets }) : null;
  const sounded = placed ? new Set(frets.map((f, i) => midiAt(3 - i, f) % 12)) : null;
  const reason = !placed || !q.classes.every((c) => sounded.has(c)) ? "notes"
    : Math.max(...frets) - Math.min(...frets) > q.maxSpan ? "span" : moved > q.best + 1 ? "far" : "right";
  const line = explain(id, reason, { to: q.show.to.symbol, span: q.maxSpan, moved: moved === null ? "" : steps(moved), best: steps(q.best) });
  return { ...single(q, given, reason === "right", { explain: line }), reason, frets: q.wanted.frets, moved, best: q.best };
}
export function hear(q, given) {
  const pair = (notes) => [q.show.from.notes, notes].map((n, i) => ({ t: i, dur: i ? 1.6 : 1, notes: n, sound: "keys" }));
  const theirs = onNeck(given?.frets) && String(given.frets) !== String(q.wanted.frets);
  return { right: pair(q.shape.notes), given: theirs ? pair(given.frets.map((f, i) => noteAt(3 - i, f))) : null };
}
