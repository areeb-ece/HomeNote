// The geometry behind the drawings: where a note sits on a staff, how a length is written,
// which notes share a beam, and where to play notes on a guitar. Numbers only, no DOM.

import { LETTERS, parseNote, midi } from "./note.js";
import { keySignature } from "./theory.js";
import { positionsOf } from "./guitar.js";

const step = (letter, octave) => 7 * octave + LETTERS.indexOf(letter);
// The bottom line of each staff. treble8 takes written pitches, so it reads as treble.
const BOTTOM = { treble: step("E", 4), treble8: step("E", 4), bass: step("G", 2) };

/** Steps (line, space, line …) above the bottom line. The octave belongs to the letter. */
export function staffPosition(note, clef = "treble") {
  if (!(clef in BOTTOM)) throw new RangeError(`"${clef}" is not a clef`);
  const { letter, octave } = parseNote(note);
  if (octave == null) throw new RangeError(`"${note}" has no octave`);
  return step(letter, octave) - BOTTOM[clef];
}
/** The staff steps that need a ledger line to reach a note at this position. */
export function ledgerSteps(pos) {
  const out = [];
  for (let s = -2; s >= pos; s -= 2) out.push(s);
  for (let s = 10; s <= pos; s += 2) out.push(s);
  return out;
}

/** "F", "F major", "D minor" or { key, mode } → { key, mode }. */
export function parseKey(key) {
  if (typeof key !== "string") return { key: key.key, mode: key.mode ?? "major" };
  const [name, mode = "major"] = key.trim().split(/\s+/);
  return { key: name, mode };
}
// Where the signs of a signature are written, in the order they are written, on the treble staff.
const SHARP_STEPS = [8, 5, 9, 6, 3, 7, 4], FLAT_STEPS = [4, 7, 3, 6, 2, 5, 1];
export function keySignaturePositions(key, clef = "treble") {
  if (!(clef in BOTTOM)) throw new RangeError(`"${clef}" is not a clef`);
  if (!key) return [];
  const { key: name, mode } = parseKey(key), sig = keySignature(name, mode);
  const places = sig.sign === "b" ? FLAT_STEPS : SHARP_STEPS;
  // The bass staff has the same pattern two steps lower.
  return sig.notes.map((note, i) => ({ letter: parseNote(note).letter, sign: sig.sign, step: places[i] - (clef === "bass" ? 2 : 0) }));
}

/**
 * Which accidentals to write. events: [{ notes: [...], tied }] or { bar: true }. A sign holds
 * for its line or space until the barline, so it isn't written twice, and going back to a
 * plain note needs a natural. Returns, per event, one of -2..2 or null per note.
 */
export function accidentalsFor(events, key = null) {
  const sig = {};
  for (const s of keySignaturePositions(key)) sig[s.letter] = s.sign === "b" ? -1 : 1;
  let bar = new Map();
  return events.map((e) => {
    if (e.bar) { bar = new Map(); return []; }
    return (e.notes ?? []).map((note) => {
      const { letter, acc, octave } = parseNote(note), at = letter + octave;
      const now = bar.get(at) ?? sig[letter] ?? 0;
      bar.set(at, acc);
      return e.tied || acc === now ? null : acc;
    });
  });
}

/**
 * Columns for the accidentals of one chord, 0 nearest the noteheads. Signs within a sixth of
 * each other can't share a column; the outer ones are placed first, as engravers do.
 */
export function staggerAccidentals(positions) {
  const order = positions.map((_, i) => i).sort((a, b) => positions[b] - positions[a]);
  const turns = [];
  while (order.length) { turns.push(order.shift()); if (order.length) turns.push(order.pop()); }
  const columns = [], out = [];
  for (const i of turns) {
    let c = 0;
    while (columns[c]?.some((p) => Math.abs(p - positions[i]) < 6)) c++;
    (columns[c] ??= []).push(positions[i]);
    out[i] = c;
  }
  return out;
}

/** Stems go up when the notes sit mostly below the middle line (step 4), else down. */
export const stemUp = (positions) => Math.min(...positions) + Math.max(...positions) < 8;

/** Which heads of a chord cross the stem because they are a second apart: -1 left, 1 right. */
export function chordOffsets(positions, up) {
  const order = positions.map((_, i) => i).sort((a, b) => (up ? positions[a] - positions[b] : positions[b] - positions[a]));
  const out = positions.map(() => 0);
  for (let k = 1; k < order.length; k++) {
    const i = order[k], before = order[k - 1];
    if (Math.abs(positions[i] - positions[before]) <= 1 && !out[before]) out[i] = up ? 1 : -1;
  }
  return out;
}

// Lengths in twelfths of a quarter-note beat, so thirds are whole numbers.
const PLAIN = [[72, 1, 1], [48, 1, 0], [36, 2, 1], [24, 2, 0], [18, 4, 1], [12, 4, 0], [9, 8, 1], [6, 8, 0], [3, 16, 0]];
const TRIPLETS = [[32, 1], [16, 2], [8, 4], [4, 8], [2, 16]];
const piece = ([u, value, dots], tuplet = null) => ({ value, dots: tuplet ? 0 : dots, tuplet, units: u, beats: u / 12 });

/**
 * A length in quarter-note beats as written notes: value 1 (whole) to 16, dots, and tuplet 3
 * for triplets. A length with no single symbol comes back as several, to be tied.
 */
export function splitDuration(beats) {
  let u = Math.round(beats * 12);
  if (!(u > 0) || Math.abs(beats * 12 - u) > 0.05) throw new RangeError(`${beats} beats can't be written`);
  const single = PLAIN.find((p) => p[0] === u);
  if (single) return [piece(single)];
  const triplet = TRIPLETS.find((t) => t[0] === u);
  if (triplet) return [piece(triplet, 3)];
  let tail = null;
  if (u % 3) {
    // the smallest triplet that leaves whole beats, else one that leaves whole sixteenths
    const small = [...TRIPLETS].reverse().filter((t) => t[0] <= u);
    tail = small.find((t) => (u - t[0]) % 12 === 0) ?? small.find((t) => (u - t[0]) % 3 === 0);
    if (!tail) throw new RangeError(`${beats} beats can't be written`);
    u -= tail[0];
  }
  const out = [];
  while (u > 0) {
    const p = PLAIN.find((q) => q[0] <= u);
    out.push(piece(p));
    u -= p[0];
  }
  if (tail) out.push(piece(tail, 3));
  return out;
}

/** The felt beat in twelfths of a quarter: a dotted quarter in 6/8, 9/8 and 12/8. */
export function beatUnits(meter) {
  const [n, d] = String(meter ?? "4/4").split("/").map(Number);
  return d === 8 && n > 3 && n % 3 === 0 ? 18 : 12;
}
/**
 * Groups of note indexes that share a beam. notes: one bar as [{ value, units, rest }].
 * Eighths and shorter beam with their neighbours inside one beat; a rest breaks the beam.
 */
export function beamGroups(notes, meter = null) {
  const beat = beatUnits(meter), out = [];
  let at = 0, group = [], inBeat = -1;
  const close = () => { if (group.length > 1) out.push(group); group = []; };
  notes.forEach((n, i) => {
    const b = Math.floor(at / beat), flagged = !n.rest && n.value >= 8 && at + n.units <= (b + 1) * beat;
    if (!flagged || b !== inBeat) close();
    if (flagged) { group.push(i); inBeat = b; }
    at += n.units;
  });
  close();
  return out;
}

/** The stretch of neck to draw for these positions: at least `span` frets, the nut if near. */
export function fretWindow(positions, { span = 4, maxFret = 22 } = {}) {
  const frets = positions.map((p) => p.fret).filter((f) => f > 0);
  const low = frets.length ? Math.min(...frets) : 0, high = frets.length ? Math.max(...frets) : 0;
  const open = positions.some((p) => p.fret === 0);
  let from = open || low <= 2 || high <= span ? 0 : low - 1;
  let to = Math.min(maxFret, Math.max(high + (from ? 1 : 0), from + span));
  if (to - from < span) from = Math.max(0, to - span);
  return { from, to };
}

// Every way to put these pitches on different strings within a reach of four frets.
function placements(notes, maxFret) {
  const out = [], used = new Set(), at = [];
  const places = notes.map((note) => positionsOf(note, { maxFret }).map((p) => ({ ...p, note })));
  (function put(i) {
    if (i === places.length) {
      const fretted = at.filter((p) => p.fret > 0).map((p) => p.fret);
      const top = Math.max(0, ...fretted), low = fretted.length ? Math.min(...fretted) : null;
      if (low != null && top - low > 4) return;
      const sum = fretted.reduce((a, b) => a + b, 0);
      out.push({ at: [...at], top, low, cost: top + sum * 0.1 + (low == null ? 0 : (top - low) * 0.3) });
      return;
    }
    for (const p of places[i]) {
      if (used.has(p.string)) continue;
      used.add(p.string); at.push(p);
      put(i + 1);
      used.delete(p.string); at.pop();
    }
  })(0);
  return out.sort((a, b) => a.cost - b.cost);
}

/**
 * Where to play a line of sounding notes and chords. events: [{ notes }] or note arrays.
 * Returns one entry per event: [{ string, fret, note }] in the order of its notes, [] for a
 * rest, or null when it can't be played (out of range, too wide). If everything fits in open
 * position it stays there; otherwise the hand moves as little as it can.
 */
export function chooseFrets(events, { maxFret = 22 } = {}) {
  const lists = events.map((e) => (Array.isArray(e) ? e : e?.notes ?? []));
  let options = lists.map((notes) => (notes.length ? placements(notes, maxFret) : null));
  const openPosition = options.every((o) => !o || !o.length || o.some((p) => p.top <= 4));
  options = options.map((o) => o && (openPosition ? o.filter((p) => p.top <= 4) : o).slice(0, 40));
  const move = openPosition ? 0.02 : 1.5;
  // hand: the lowest and highest fret used since it last moved, never more than five frets
  let paths = [{ total: 0, hand: null, chain: null }];
  options.forEach((o, i) => {
    if (!o?.length) return;
    // the best way to each placement with each hand, or an early saving would hide a later shift
    const next = new Map();
    o.forEach((p, n) => {
      for (const from of paths) {
        let hand = from.hand, shift = 0;
        if (p.low != null) {
          const low = Math.min(p.low, hand?.[0] ?? p.low), top = Math.max(p.top, hand?.[1] ?? p.top);
          if (top - low <= 4) hand = [low, top];
          else {
            // any shift has a price of its own, plus a little per fret travelled
            shift = 8 + (p.low < hand[0] ? hand[0] - p.low : p.top - hand[1]);
            hand = [p.low, p.top];
          }
        }
        const total = from.total + p.cost + shift * move, key = `${n}:${hand}`;
        if (!next.has(key) || total < next.get(key).total) next.set(key, { total, hand, chain: { i, at: p.at, before: from.chain } });
      }
    });
    paths = [...next.values()].sort((a, b) => a.total - b.total).slice(0, 120);
  });
  const out = lists.map((notes) => (notes.length ? null : []));
  for (let c = paths.reduce((a, b) => (b.total < a.total ? b : a)).chain; c; c = c.before) out[c.i] = c.at;
  return out;
}

/** MIDI numbers of a set of notes, for placing marks whatever their spelling. */
export const midiSet = (notes) => new Set(notes.map(midi));
