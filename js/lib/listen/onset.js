// Where notes start, and which notes they were. An onset is a jump in loudness, or a burst of
// new energy in the spectrum (spectral flux) well above what has been usual lately, which also
// catches a note plucked again while it still rings.

import { cents } from "../note.js";
import { median } from "./track.js";

const SIZE = 1024, GAP = 0.07, FLOOR_DB = -50;
const RISE_DB = 6; // louder than the recent average by this much
const FLUX = 0.3, OVER = 2; // the share of the spectrum that is new, and times the recent median
const PAST = 0.3, RECENT = 0.05; // seconds

// Magnitudes of a windowed frame, by the usual in-place radix-2 transform.
function spectrum(x) {
  const n = x.length, re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0, j = 0; i < n; i++) {
    re[j] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
    for (let bit = n >> 1; bit > 0 && !((j ^= bit) & bit); bit >>= 1);
  }
  for (let size = 2; size <= n; size *= 2) {
    const step = (-2 * Math.PI) / size;
    for (let k = 0; k < size / 2; k++) {
      const c = Math.cos(step * k), s = Math.sin(step * k);
      for (let a = k; a < n; a += size) {
        const b = a + size / 2, r = re[b] * c - im[b] * s, q = re[b] * s + im[b] * c;
        re[b] = re[a] - r; im[b] = im[a] - q; re[a] += r; im[a] += q;
      }
    }
  }
  return Float64Array.from({ length: n / 2 }, (_, i) => Math.hypot(re[i], im[i]));
}

/**
 * push(frame, t): t is the time in seconds of the frame's last sample. Frames may overlap (as
 * an analyser's do) or follow one another; only what is new since the last call is read.
 * Returns the times of the onsets found, each at most once and about one hop late.
 */
export function createOnsets({ sampleRate, hop = 512 }) {
  const history = new Float32Array(SIZE);
  let filled = 0, end = null, spectra = [], levels = [], fluxes = [], last = -Infinity, held = null;
  const past = Math.round((PAST * sampleRate) / hop), recent = Math.max(1, Math.round((RECENT * sampleRate) / hop));

  function analyse(t) {
    let power = 0;
    for (const v of history) power += v * v;
    const db = 10 * Math.log10(power / SIZE + 1e-20), mags = spectrum(history);
    // Against two hops back, so that an attack spread over several hops still adds up.
    const before = spectra.length > 1 ? spectra[0] : null;
    let up = 0, all = 1e-9;
    for (let i = 1; i < mags.length; i++) {
      all += mags[i];
      up += Math.max(0, mags[i] - (before ? before[i] : 0));
    }
    const flux = up / all;
    const usual = fluxes.length ? median(fluxes) : 0;
    const quiet = levels.length ? 10 * Math.log10(levels.reduce((s, d) => s + 10 ** (d / 10), 0) / levels.length) : -200;
    const rise = db - Math.max(quiet, FLOOR_DB - RISE_DB);
    const strength = db < FLOOR_DB ? 0 : Math.max(flux / Math.max(FLUX, OVER * usual), rise / RISE_DB);
    spectra = [...spectra.slice(-1), mags];
    levels = [...levels, db].slice(-recent);
    fluxes = [...fluxes, flux].slice(-past);

    // Report the top of the burst, once it has started to fall.
    let found = null;
    if (held && strength <= held.strength) {
      if (held.t - last >= GAP) found = last = held.t;
      held = null;
    }
    if (strength > 1 && t - last >= GAP && (!held || strength > held.strength)) held = { t, strength };
    return found;
  }

  return function push(frame, t) {
    const at = Math.round(t * sampleRate), out = [];
    // A first call, or a stall longer than the frame: start again from what is here.
    if (end === null || at - end > frame.length) { end = at - frame.length; filled = 0; history.fill(0); }
    while (at - end >= hop - filled) {
      const take = hop - filled;
      history.copyWithin(0, take);
      const to = frame.length - (at - end) + take;
      // Refill the whole window from this frame where it can, so a jittery clock leaves no seam.
      const from = Math.max(0, to - history.length);
      history.set(frame.subarray(from, to), history.length - (to - from));
      end += take;
      filled = 0;
      const found = analyse(end / sampleRate);
      if (found !== null) out.push(found);
    }
    return out;
  };
}

const MOVE = 70, STAY = 0.08;

// One stretch between onsets, cut again wherever the pitch moves and stays moved.
function parts(frames) {
  const out = [[]];
  let away = [];
  for (const f of frames) {
    const part = out.at(-1);
    if (!part.length || Math.abs(cents(median(part.map((p) => p.hz)), f.hz)) <= MOVE) { part.push(f); away = []; continue; }
    if (away.length && Math.abs(cents(away[0].hz, f.hz)) > MOVE) away = [];
    away.push(f);
    if (f.t - away[0].t >= STAY - 1e-9) { out.push(away); away = []; }
  }
  return out;
}

/**
 * @param {{ onsets: number[], frames: { t: number, hz: number|null, clarity: number, db?: number }[],
 *   lag?: number }} heard times in seconds. A frame's t is the end of its window, so `lag`
 *   (half a window) is taken off before deciding which note it belongs to.
 * @returns {{ t: number, hz: number, clarity: number }[]}
 */
export function notesFrom({ onsets, frames, lag = 0.043 }) {
  const clear = frames.filter((f) => f.hz > 0 && f.clarity >= 0.9 && !(f.db < FLOOR_DB));
  const notes = [];
  [...onsets].sort((a, b) => a - b).forEach((from, i, all) => {
    const to = all[i + 1] ?? Infinity;
    const cut = parts(clear.filter((f) => f.t - lag >= from && f.t - lag < to));
    // Two frames are enough for a fast note that has no more, but beside a longer part they are
    // the blur between two notes.
    const long = cut.filter((p) => p.length >= 3);
    const found = long.length ? long : cut.filter((p) => p.length === 2).slice(0, 1);
    found.forEach((p, k) => notes.push({
      t: k ? p[0].t - lag : from,
      hz: median(p.map((f) => f.hz)),
      clarity: median(p.map((f) => f.clarity)),
    }));
  });
  return notes;
}
