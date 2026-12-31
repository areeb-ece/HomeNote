// A longer arrangement heard once or twice: mark where each section starts and give it a letter.
import { question, explain } from "./contract.js";
import { makeForm, formEvents } from "../gen/form.js";

export const id = "form-map";
export const items = () => ["form"];
const LETTERS = ["A", "B", "C", "D"];

export function make(p, rng) {
  const form = makeForm(rng, { sections: p.sections, bars: p.bars, key: p.key });
  const { events, seconds, barSeconds } = formEvents(form);
  return question(id, rng, {
    itemKey: "form", wanted: form.map.map(({ start, letter }) => ({ start, letter })), sound: { events, seconds }, clock: seconds, replays: p.replays, barSeconds,
    input: { kind: "sections", bars: form.bars, barSeconds, letters: LETTERS, seconds },
  });
}

/** The events that start between two times, cut off at the second one. */
const slice = (events, from, to) => events.filter((e) => e.t >= from - 1e-6 && e.t < to - 1e-6).map((e) => ({ ...e, t: Math.max(0, e.t - from), dur: Math.min(e.dur, to - e.t) }));

/** Neighbours with one letter become one long section. */
function merged(list) {
  const sorted = [...list].sort((a, b) => a.start - b.start);
  return sorted.filter((s, i) => i === 0 || s.letter !== sorted[i - 1].letter);
}
/** Letters renamed by first appearance, so only the pattern of repeats counts. */
function renamed(list) {
  const seen = [];
  return list.map(({ start, letter }) => {
    if (!seen.includes(letter)) seen.push(letter);
    return { start, letter: LETTERS[seen.indexOf(letter)] ?? letter };
  });
}
const usable = (given) => Array.isArray(given) && given.some((s) => s?.start === 0) && given.every((s) => Number.isInteger(s?.start) && typeof s.letter === "string");

/** Given starts paired with wanted ones, closest first, each used once. */
function pairs(wanted, given) {
  const near = wanted.flatMap((w, i) => given.map((g, j) => ({ i, j, off: Math.abs(w.start - g.start) })))
    .filter((p) => p.off <= 1 && (p.i === 0) === (p.j === 0)).sort((a, b) => a.off - b.off || a.i - b.i);
  const match = new Map(), used = new Set();
  for (const { i, j } of near) if (!match.has(i) && !used.has(j)) { match.set(i, j); used.add(j); }
  return { match, used };
}

/** @param given [{ start (bar from 0), letter }] */
export function grade(q, given) {
  const wanted = renamed(merged(q.wanted)), got = usable(given) ? merged(given) : [], mine = renamed(got);
  const { match, used } = pairs(wanted, mine);
  const sections = wanted.map((w, i) => {
    const g = mine[match.get(i)];
    return { start: w.start, letter: w.letter, givenStart: g?.start ?? null, givenLetter: g?.letter ?? null, boundary: !!g, right: !!g && g.letter === w.letter };
  });
  const extra = mine.filter((_, j) => !used.has(j)).map((s) => s.start);
  const boundaries = sections.every((s) => s.boundary) && !extra.length, letters = sections.every((s) => !s.boundary || s.right);
  const right = boundaries && letters;
  const values = { n: sections.slice(1).filter((s) => s.boundary).length, of: wanted.length - 1, extra: extra.length };
  return {
    right, spelling: false, parts: [{ itemKey: "form", wanted: q.wanted, given: given ?? null, right }], sections, extra,
    explain: explain(id, given === undefined ? "shown" : right ? "right" : !got.length ? "wrong" : letters ? "boundary" : boundaries ? "letters" : "wrong", values),
  };
}

/** The first two bars of each section in turn, so the letters can be compared. */
export function hear(q) {
  const events = [], length = 2 * q.barSeconds;
  q.wanted.forEach(({ start }, i) => {
    const from = start * q.barSeconds, at = i * (length + 0.5);
    for (const e of slice(q.sound.events, from, from + length)) events.push({ ...e, t: e.t + at });
  });
  return { right: events, given: null };
}
