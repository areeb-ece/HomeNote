// Hear a pattern once, then tap it back over the click.
import { question, explain, lastPart } from "./contract.js";
import { patternOf, patternEvents, hits, closestHits } from "../rhythm.js";
import { gradeTaps } from "../grade/taps.js";
import rules from "../content/rules.js";

export const id = "rhythm-tap";
export const items = (p) => (Array.isArray(p.patterns) ? p.patterns : []).map((r) => `rhy:${r}`);

export function make(p, rng) {
  if (!Array.isArray(p.patterns)) throw new RangeError("rhythm-tap needs a list of patterns; the session fills in the week's");
  const pattern = patternOf(p.item ? lastPart(p.item) : rng.pick(p.patterns));
  const model = patternEvents(pattern, { countIn: 1, click: true }), length = model.seconds - model.start;
  const clicks = patternEvents(pattern, { repeats: p.repeats, click: true });
  const from = model.seconds, seconds = from + clicks.seconds;
  const wanted = Array.from({ length: p.repeats }, (_, r) => hits(pattern).map((h) => from + r * length + h.t)).flat();
  return question(id, rng, {
    itemKey: `rhy:${pattern.id}`, wanted,
    sound: { events: [...model.events, ...clicks.events.filter((e) => e.sound === "click").map((e) => ({ ...e, t: e.t + from }))], seconds },
    tolerance: Math.min(p.toleranceMs / 1000, rules.rhythm.gapShare * closestHits(pattern)), bars: clicks.bars,
    // `model` is when the pattern itself plays, so the grid can follow it.
    clock: from, input: { kind: "tap", from, seconds, model: [model.start, model.seconds] }, show: { pattern: p.grid === false ? null : pattern.id },
  });
}
/** @param given tap times in seconds from the start of the sound, latency already taken off */
export function grade(q, given) {
  const t = gradeTaps(q.wanted, given ?? [], { tolerance: q.tolerance, bars: q.bars });
  // Early and late are only worth saying about taps that landed.
  const lean = given === undefined ? "shown" : !given.length ? "none" : t.averageMs === null ? "off"
    : Math.abs(t.averageMs) >= 15 ? (t.averageMs < 0 ? "early" : "late") : t.right ? "even" : "some";
  return { right: t.right, spelling: false, parts: [{ itemKey: q.itemKey, wanted: q.wanted.length, given: t.hits, right: t.right }], taps: t, explain: explain(id, lean, { ms: Math.abs(Math.round(t.averageMs ?? 0)) }) };
}
