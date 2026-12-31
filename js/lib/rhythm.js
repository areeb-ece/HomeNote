// Rhythm patterns are one character per step: X accented, x plain, g soft, "-" the last hit keeps
// sounding, "." silence. bpm counts the beats in beatsPerBar (eighths in 6/8, 7/8 and 12/8).
// A polyrhythm instead has layers on a grid that spans its beats.

import rhythms from "./content/rhythms.js";

const isHit = (c) => c === "X" || c === "x" || c === "g";
const byTime = (a, b) => a.t - b.t;

export function patternOf(id) {
  const found = [...rhythms.patterns, ...rhythms.polyrhythms].find((p) => p.id === id);
  if (!found) throw new RangeError(`There is no rhythm "${id}"`);
  return found;
}
export const isPoly = (entry) => Array.isArray(entry.layers);

/** The start of every step in seconds, then the end of the pattern. */
export function stepTimes(pattern) {
  const { steps, beatsPerBar, stepsPerBeat, bpm, tempoMap } = pattern;
  if (typeof steps !== "string") throw new RangeError("this rhythm has no steps");
  const perBar = beatsPerBar * stepsPerBeat, times = [0];
  // Counted from the start of each run of one tempo, so rounding doesn't pile up step by step.
  let from = 0, at = 0, tempo = tempoMap?.[0] ?? bpm;
  for (let i = 0; i < steps.length; i++) {
    const now = tempoMap?.[Math.floor(i / perBar)] ?? bpm;
    if (now !== tempo) { from = times[i]; at = i; tempo = now; }
    times.push(from + ((i + 1 - at) * 60) / tempo / stepsPerBeat);
  }
  return times;
}

// Where each hit starts and the first step after it that isn't holding it.
function spans(steps) {
  const out = [];
  for (let i = 0; i < steps.length; i++) {
    if (!isHit(steps[i])) continue;
    let end = i + 1;
    while (steps[end] === "-") end++;
    out.push({ step: i, end, hit: steps[i] });
  }
  return out;
}
const timed = (steps, times) => spans(steps).map(({ step, end, hit }) => ({ step, t: times[step], dur: times[end] - times[step], hit }));

export const hits = (pattern) => timed(pattern.steps, stepTimes(pattern));
/** Each hit's length in beats, for drawing. */
export const noteLengths = (pattern) => spans(pattern.steps).map((s) => (s.end - s.step) / pattern.stepsPerBeat);

// The beat of a bar (from 0) that starts each group.
const groupStarts = (grouping) => grouping.map((_, i) => grouping.slice(0, i).reduce((a, b) => a + b, 0));

// The clicks of one bar as { beat, hit, beats long }. In 6/8 and 12/8 only the felt beat clicks.
function barClicks({ meter, beatsPerBar, grouping }) {
  const every = meter === "6/8" || meter === "12/8" ? 3 : 1;
  const strong = grouping ? groupStarts(grouping) : [0];
  const out = [];
  for (let beat = 0; beat < beatsPerBar; beat += every) out.push({ beat, hit: strong.includes(beat) ? "X" : "x", length: every });
  return out;
}

export function patternEvents(pattern, { repeats = 1, countIn = 0, click = false } = {}) {
  const times = stepTimes(pattern), length = times[times.length - 1];
  const { beatsPerBar, stepsPerBeat, tempoMap, bpm } = pattern;
  const beat = 60 / (tempoMap?.[0] ?? bpm), bar = beatsPerBar * beat, start = countIn * bar;
  const clicks = barClicks(pattern), events = [];
  for (let b = 0; b < countIn; b++) for (const c of clicks)
    events.push({ t: b * bar + c.beat * beat, dur: c.length * beat, hit: c.hit, sound: "click" });
  const own = timed(pattern.steps, times);
  for (let r = 0; r < repeats; r++) {
    const offset = start + r * length;
    if (click) for (let b = 0; b < pattern.bars; b++) for (const c of clicks) {
      const step = (b * beatsPerBar + c.beat) * stepsPerBeat;
      events.push({ t: offset + times[step], dur: times[step + c.length * stepsPerBeat] - times[step], hit: c.hit, sound: "click" });
    }
    for (const h of own) events.push({ t: offset + h.t, dur: h.dur, hit: h.hit, sound: "drum" });
  }
  return { events: events.sort(byTime), seconds: start + repeats * length, start, bars: repeats * pattern.bars };
}

const polyLength = (entry) => (entry.beats * 60) / entry.bpm;

export function polyLayers(entry) {
  if (!isPoly(entry)) throw new RangeError("this rhythm is not a polyrhythm");
  const step = polyLength(entry) / entry.grid;
  const times = Array.from({ length: entry.grid + 1 }, (_, i) => i * step);
  return entry.layers.map((steps) => ({ hits: timed(steps, times) }));
}

export function polyEvents(entry, { repeats = 1, countInBeats = 0 } = {}) {
  const layers = polyLayers(entry), length = polyLength(entry), beat = 60 / entry.bpm, start = countInBeats * beat;
  const events = [];
  for (let b = 0; b < countInBeats; b++) events.push({ t: b * beat, dur: beat, hit: b ? "x" : "X", sound: "click" });
  for (let r = 0; r < repeats; r++) layers.forEach(({ hits: list }, layer) => {
    for (const h of list) events.push({ t: start + r * length + h.t, dur: h.dur, hit: h.hit, sound: "drum", layer });
  });
  return { events: events.sort(byTime), seconds: start + repeats * length, start };
}

const SYLLABLES = { 1: [], 2: ["and"], 3: ["trip", "let"], 4: ["e", "and", "a"], 6: ["", "", "", "", ""] };

/** What to say on each step. With a grouping the numbers start again at each group. */
export function countWords({ steps, beatsPerBar, stepsPerBeat, grouping }) {
  const rest = SYLLABLES[stepsPerBeat];
  if (!rest) throw new RangeError(`no way to count ${stepsPerBeat} steps to a beat`);
  const numbers = (grouping ?? [beatsPerBar]).flatMap((n) => Array.from({ length: n }, (_, i) => String(i + 1)));
  return Array.from(steps, (_, i) => {
    const sub = i % stepsPerBeat;
    return sub ? rest[sub - 1] : numbers[Math.floor(i / stepsPerBeat) % beatsPerBar];
  });
}

/** The smallest gap in seconds between neighbouring hits, the pattern looping round. */
export function closestHits(pattern) {
  const times = stepTimes(pattern), length = times[times.length - 1];
  const at = spans(pattern.steps).map((s) => times[s.step]);
  return at.reduce((best, t, i) => Math.min(best, (i + 1 < at.length ? at[i + 1] : at[0] + length) - t), length);
}
