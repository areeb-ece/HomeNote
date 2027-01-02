// A chart as sound: what somebody wrote, played back. A chart gives no beats, so the notes of
// a bar are spread evenly across it.
import { degreeHalfSteps, degreeNote } from "../theory.js";
import { placeAbove } from "../note.js";
import { placeHome } from "./melody.js";
import { chordSound } from "./progression.js";

const spread = (list, i, barSeconds, put) => list.map((v, k) => put(v, { t: (i + k / list.length) * barSeconds, dur: barSeconds / list.length }));

/** @param {{ melody: string[], bass: string[], chords: string[] }[]} bars */
export function chartEvents(bars, { key, barSeconds }) {
  const steps = bars.flatMap((b) => b.melody.map(degreeHalfSteps)), home = steps.length ? placeHome(key, steps, 54, 84) : `${key}4`, { voices } = chordSound(key, bars.flatMap((b) => b.chords));
  let n = 0;
  return bars.flatMap((bar, i) => [
    ...spread(bar.melody, i, barSeconds, (d, at) => ({ ...at, notes: [degreeNote(home, d)], sound: "flute", gain: 0.8 })),
    ...spread(bar.bass, i, barSeconds, (d, at) => ({ ...at, notes: [placeAbove(degreeNote(key, d), 40)], sound: "bass", gain: 0.8 })),
    ...spread(bar.chords, i, barSeconds, (_, at) => ({ ...at, notes: voices[n++].upper, sound: "keys", gain: 0.35 })),
  ]).sort((a, b) => a.t - b.t);
}
/** Two of the same kind one after the other, to hear them apart. */
export function pairEvents(part, pair, key) {
  if (part === "chords") return chordSound(key, pair).events;
  const home = placeHome(key, pair.map(degreeHalfSteps), 54, 76);
  return pair.map((d, i) => ({ t: i * 0.9, dur: 0.8, notes: [degreeNote(home, d)], sound: "keys" }));
}
/** The part of a song's events between two times, slowed to speed (1 is as written). */
export function slice(events, from, to, speed = 1) {
  return events.filter((e) => (e.hit ? e.t >= from - 1e-6 && e.t < to - 1e-6 : e.t < to - 1e-6 && e.t + e.dur > from + 1e-6))
    .map((e) => ({ ...e, t: Math.max(0, e.t - from) / speed, dur: (e.hit ? e.dur : Math.min(e.t + e.dur, to) - Math.max(e.t, from)) / speed }));
}
