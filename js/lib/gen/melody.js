// Melodies as steps of a scale: 0 is home, 1 the next scale note, -1 the one below. Working in
// steps keeps every note in the key; degrees and note names are only put on at the end.
import { scaleOf, degreeHalfSteps, degreeNote } from "../theory.js";
import { midi, pitchClass, placeAbove } from "../note.js";

const mod = (n, m) => ((n % m) + m) % m;
// One bar of 4/4 in beats. The last bar always ends on a long note, so the ending's length
// never says whether it is home.
const BARS = [[1, 1, 1, 1], [1, 1, 0.5, 0.5, 1], [1, 0.5, 0.5, 1, 1], [0.5, 0.5, 1, 1, 1], [1.5, 0.5, 1, 1], [1, 1, 1, 0.5, 0.5]];
const LAST = [[1, 1, 2], [0.5, 0.5, 1, 2], [1, 0.5, 0.5, 2], [0.5, 0.5, 0.5, 0.5, 2]];
const CHORDS = { home: [0, 2, 4], away: [3, 5, 0], tension: [4, 6, 1] };

export const degreesOf = (mode) => scaleOf(mode === "minor" ? "naturalMinor" : mode).degrees;
/** A step → "3", "3'" or "5,". More than one octave from home isn't written this way. */
export function stepDegree(step, degrees) {
  const octave = Math.floor(step / degrees.length);
  return degrees[mod(step, degrees.length)] + (octave < 0 ? ",".repeat(-octave) : "'".repeat(octave));
}

/**
 * @param {ReturnType<import("../rng.js").createRng>} rng
 * @param {{ mode?: string, bars?: number, end?: number|null, start?: number, maxLeap?: number, low?: number, high?: number }} o
 *   end and start: a step. low and high: the steps it stays between.
 * @returns {{ step: number, beat: number, beats: number }[]}
 */
export function phrase(rng, { bars = 2, end = null, start = null, maxLeap = 4, low = -3, high = 7, chords } = {}) {
  const rhythm = Array.from({ length: bars }, (_, i) => rng.pick(i === bars - 1 ? LAST : BARS)).flat();
  const jobs = chords ?? Array.from({ length: bars }, (_, i) => (i === bars - 1 ? "tension" : "home"));
  const last = rhythm.length - 1, out = [];
  let beat = 0, step = 0, leap = 0;
  rhythm.forEach((beats, i) => {
    const chord = CHORDS[jobs[Math.min(bars - 1, Math.floor(beat / 4))]], strong = beat % 2 === 0;
    const inChord = (s) => chord.includes(mod(s, 7)), fits = (s) => s >= low && s <= high;
    // The ending is walked into from above or below by the toss of a coin, so the direction it
    // arrives from never says where it is.
    if (end !== null && i === last - 1 && i > 0) { const from = step; step = end + (rng.chance(0.5) ? 1 : -1) * rng.pick([1, 1, 2]); leap = step - from; }
    else if (i === 0) step = start ?? rng.pick(chord.filter(fits));
    else if (i === last && end !== null) step = end;
    else {
      const from = step, near = [-1, 1].map((d) => from + d);
      let choices;
      if (Math.abs(leap) >= 3) choices = [from - Math.sign(leap)];
      else {
        const all = Array.from({ length: 2 * maxLeap + 1 }, (_, k) => from - maxLeap + k).filter((s) => s !== from);
        const kind = rng.weighted(["step", "chord", "leap"], [0.7, 0.2, 0.1]);
        choices = kind === "step" ? near : kind === "chord" ? all.filter(inChord) : all;
      }
      // Two notes from the end, come close enough to walk there.
      if (end !== null && i === last - 2) choices = toward(end, from);
      let ok = choices.filter(fits);
      if (strong && rng.chance(0.85)) { const on = ok.filter(inChord); ok = on.length ? on : near.concat(from - 2, from + 2).filter((s) => fits(s) && inChord(s)); }
      step = ok.length ? rng.pick(ok) : rng.pick(near.filter(fits));
      leap = step - from;
    }
    out.push({ step, beat, beats });
    beat += beats;
  });
  return out;
}

// Steps near the ending that `from` can reach, or the nearest there is.
const toward = (end, from) => { const near = [-3, -2, -1, 0, 1, 2, 3].map((d) => end + d).filter((s) => s !== from && Math.abs(s - from) <= 4); return near.length ? near : [from + 4 * Math.sign(end - from)]; };

const MAJOR_STEPS = new Set([0, 2, 4, 5, 7, 9, 11]);
/** How many major keys hold every one of these notes. One means the key can't be mistaken. */
export function keysThatFit(halfSteps) {
  let n = 0;
  for (let home = 0; home < 12; home++) if (halfSteps.every((h) => MAJOR_STEPS.has(mod(h - home, 12)))) n++;
  return n;
}
export const halfStepsOf = (notes, degrees) => notes.map((n) => degreeHalfSteps(stepDegree(n.step, degrees)));

/** The octave of home that puts the whole line between two MIDI numbers, nearest their middle. */
export function placeHome(key, halfSteps, low = 52, high = 76) {
  const lo = Math.min(...halfSteps), hi = Math.max(...halfSteps), middle = (low + high) / 2;
  const homes = [1, 2, 3, 4, 5].map((o) => key + o).filter((h) => midi(h) + lo >= low && midi(h) + hi <= high);
  if (!homes.length) return placeAbove(key, low - lo);
  return homes.sort((a, b) => Math.abs(midi(a) + (lo + hi) / 2 - middle) - Math.abs(midi(b) + (lo + hi) / 2 - middle))[0];
}
/** Steps in beats → timed events. */
export const melodyEvents = (notes, { home, degrees, bpm, at = 0, sound = "keys" }) => notes.map((n) => ({
  t: at + (n.beat * 60) / bpm, dur: (n.beats * 60) / bpm, notes: [degreeNote(home, stepDegree(n.step, degrees))], sound,
}));
export const classOf = pitchClass;
