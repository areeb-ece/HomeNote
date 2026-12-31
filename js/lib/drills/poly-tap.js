// Two rhythms at once: hear both, then tap one with each hand over the click.
import { question, explain, lastPart } from "./contract.js";
import { patternOf, polyEvents, polyLayers } from "../rhythm.js";
import { gradeTaps } from "../grade/taps.js";
import rhythms from "../content/rhythms.js";
import rules from "../content/rules.js";

export const id = "poly-tap";
const MIN_MODEL = 3; // seconds: a shorter round is played again
const pool = (p) => (Array.isArray(p.patterns) ? p.patterns : rhythms.polyrhythms.map((r) => r.id));
export const items = (p) => pool(p).map((r) => `poly:${r}`);

// The two layers sound different, so each hand knows its own.
const voiced = (events, at = 0) => events.map(({ layer, ...e }) => ({ ...e, t: e.t + at, ...(layer === 1 && { sound: "hat", hit: "X" }) }));

export function make(p, rng) {
  const entry = patternOf(p.item ? lastPart(p.item) : rng.pick(pool(p)));
  const beat = 60 / entry.bpm, round = entry.beats * beat, rounds = Math.max(1, Math.ceil(MIN_MODEL / round - 1e-9));
  const countIn = Math.min(4, Math.max(2, entry.beats));
  const model = polyEvents(entry, { repeats: rounds, countInBeats: countIn });
  const from = model.seconds, seconds = from + rounds * round;
  const clicks = Array.from({ length: rounds * entry.beats }, (_, i) => ({ t: from + i * beat, dur: beat, hit: i % entry.beats ? "x" : "X", sound: "click" }));
  const layers = polyLayers(entry).map((l) => l.hits.map((h) => h.t));
  const wanted = layers.map((hits) => Array.from({ length: rounds }, (_, r) => hits.map((t) => from + r * round + t)).flat());
  const tolerance = layers.map((hits) => Math.min(p.toleranceMs / 1000, rules.rhythm.gapShare * Math.min(...hits.map((t, i) => (i + 1 < hits.length ? hits[i + 1] : hits[0] + round) - t))));
  return question(id, rng, {
    itemKey: `poly:${entry.id}`, wanted, tolerance, pattern: entry.id,
    // extra taps are allowed by the bar of four beats
    bars: rounds * Math.max(1, Math.round(entry.beats / 4)),
    sound: { events: [...voiced(model.events), ...clicks], seconds }, clock: from,
    input: { kind: "twoTaps", from, seconds, model: [model.start, from], rounds }, show: { pattern: entry.id },
  });
}
/** @param given [left, right]: tap times in seconds from the start of the sound */
export function grade(q, given) {
  const layers = q.wanted.map((wanted, i) => gradeTaps(wanted, given?.[i] ?? [], { tolerance: q.tolerance[i], bars: q.bars }));
  const [a, b] = layers.map((l) => l.right), right = a && b;
  return {
    right, spelling: false, layers,
    parts: [{ itemKey: q.itemKey, wanted: q.wanted.map((w) => w.length), given: layers.map((l) => l.hits), right }],
    explain: explain(id, given === undefined ? "shown" : right ? "right" : a ? "second" : b ? "first" : "both"),
  };
}
export const hear = (q) => ({ right: voiced(polyEvents(patternOf(q.pattern)).events), given: null });
