// Turns the detector's frames into the one note being held. Sliding in is fine: the hold counts
// from where the pitch settles, so only frames within the grading window of its middle count.

import rules from "../content/rules.js";
import { cents, pitchClass } from "../note.js";

const DROPOUT = 80, OCTAVE_WAIT = 100, MEDIAN = 5, KEEP = 400; // ms, ms, frames, frames

export const median = (list) => {
  const s = [...list].sort((a, b) => a - b), mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/**
 * `clarity` and `db` are the floors a frame must pass, `jumpCents` how far from the held pitch
 * starts a new note. push() times are in milliseconds.
 */
export function createTracker({ clarity = 0.9, db = -50, holdMs = rules.coldCheck.holdMs, jumpCents = 70 } = {}) {
  const floor = { clarity, db };
  let recent = [], stretch = [], lastGood = -Infinity, octaveSince = null, status = "quiet", hz = null, ms = 0, best = null;

  function reset() { recent = []; stretch = []; octaveSince = null; hz = null; ms = 0; }
  const middle = () => median(stretch.map((f) => f.hz));

  function push(frame) {
    const { t } = frame;
    const good = frame.hz > 0 && frame.clarity >= floor.clarity && frame.db >= floor.db;
    if (t - lastGood > DROPOUT) {
      reset();
      if (!good) status = frame.db >= floor.db ? "unclear" : "quiet";
    }
    if (!good) return;
    lastGood = t;
    let f = frame.hz;
    // A sudden octave is usually the detector's mistake, until it lasts.
    const leap = stretch.length ? cents(hz, f) : 0;
    if (Math.abs(Math.abs(leap) - 1200) < 80) {
      octaveSince ??= t;
      if (t - octaveSince < OCTAVE_WAIT) f /= leap > 0 ? 2 : 0.5;
      else reset();
    } else octaveSince = null;
    recent.push(f);
    if (recent.length > MEDIAN) recent.shift();
    const smooth = median(recent);
    if (stretch.length && Math.abs(cents(hz, smooth)) > jumpCents) stretch = [];
    stretch.push({ t, hz: smooth });
    if (stretch.length > KEEP) stretch.shift();
    for (hz = middle(); stretch.length > 1 && Math.abs(cents(hz, stretch[0].hz)) > rules.coldCheck.withinCents; hz = middle()) stretch.shift();
    ms = t - stretch[0].t;
    status = ms >= holdMs ? "held" : "moving";
    if (!best || ms > best.ms) best = { hz, ms };
  }

  return { push, state: () => ({ status, hz, ms, best: best && { ...best } }) };
}

/** Signed cents from the nearest octave of a note name ("Eb", "Eb4") to hz: -600 up to 600. */
export function centsToClass(hz, noteName) {
  const from = 100 * (69 + 12 * Math.log2(hz / 440) - pitchClass(noteName));
  return ((((from + 600) % 1200) + 1200) % 1200) - 600;
}
