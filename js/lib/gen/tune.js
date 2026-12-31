// The library tunes, from "degree:beats" words to notes in a key.
import tunes from "../content/tunes.js";
import { degreeHalfSteps, degreeNote } from "../theory.js";
import { placeHome } from "./melody.js";

/** The tunes the course has reached by this week. */
export const tunesBy = (week) => tunes.tunes.filter((t) => t.fromWeek <= week);

/** [{ degree, beat, beats }], up to the end of the note that fills `limit` beats. */
export function lineOf(tune, limit = Infinity) {
  const out = [];
  let beat = 0;
  for (const word of tune.notes.split(" ")) {
    const [degree, beats] = word.split(":");
    if (beat >= limit) break;
    out.push({ degree, beat, beats: +beats });
    beat += +beats;
  }
  return out;
}
/** The whole tune as timed events. */
export function tuneEvents(tune, { key = "C", bpm = 90, sound = "keys" } = {}) {
  const line = lineOf(tune), home = placeHome(key, line.map((n) => degreeHalfSteps(n.degree)), 52, 81), beat = 60 / bpm;
  return line.map((n) => ({ t: n.beat * beat, dur: n.beats * beat, notes: [degreeNote(home, n.degree)], sound }));
}
