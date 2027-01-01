// The Sketchpad's music: meters, rows, roles, edits, undo and the events a sketch plays.
// Pure: every edit returns a new sketch. `at` and `len` are in beats of the meter's written unit.
import rhythms from "./content/rhythms.js";
import theory from "./content/theory.js";
import { LETTERS, midi, parseNote, pitchClass, shift } from "./note.js";
import { degreeNote, keyScale, keySignature } from "./theory.js";
import { chordsInKey, numeralChord } from "./numeral.js";
import { voice } from "./gen/voicing.js";
import { positionsOf } from "./guitar.js";

const EPS = 1e-6, MAX_BARS = 64;
const COURSE = ["4/4", "3/4", "5/4", "6/8", "7/8", "12/8"];

/** steps: grid steps in one beat. grouping: how the beats of a bar are felt. */
export const METERS = COURSE.map((meter) => {
  const [n, unit] = meter.split("/").map(Number), found = rhythms.patterns.find((p) => p.meter === meter);
  const grouping = found?.grouping ?? (unit === 8 && n % 3 === 0 ? Array(n / 3).fill(3) : Array(n).fill(1));
  return { meter, unit, beats: found?.beatsPerBar ?? n, steps: unit === 8 ? 2 : 4, grouping };
});
export const meterOf = (meter) => METERS.find((m) => m.meter === meter) ?? METERS[0];
export const barBeats = (sketch) => meterOf(sketch.meter).beats;
export const totalBeats = (sketch) => sketch.bars * barBeats(sketch);
export const secondsPerBeat = (sketch) => 60 / sketch.bpm;

/** The note lengths on offer, in beats, with their plain names. */
export function lengthsFor(meter) {
  const named = { 0.25: "Quarter beat", 0.5: "Half beat", 1: "Whole beat", 2: "Two beats", 3: "Three beats", 4: "Four beats" };
  return (meterOf(meter).unit === 8 ? [0.5, 1, 2, 3] : [0.25, 0.5, 1, 2, 4]).map((len) => ({ len, name: named[len] }));
}

export const newSketch = ({ week, id, title = "Sketch", at = 0, sound = "keys" }) => ({
  id, kind: "sketch", week, at, title, meter: "4/4", bars: 4, bpm: 90, key: "C", mode: "major", sound, loop: true,
  melody: [], bass: [], chords: [], drums: [],
});

export const keysFor = (mode) => (mode === "minor" ? theory.naming.drillKeysMinor : theory.naming.drillKeysMajor);

// Each half step above home has one usual name: b3 rather than #2, #4 rather than b5.
const CHROMATIC = ["1", "b2", "2", "b3", "3", "4", "#4", "5", "b6", "6", "b7", "7"];
/** The note at this MIDI number, spelled for the key. */
export function spell(number, key) {
  const step = (((number - pitchClass(key)) % 12) + 12) % 12;
  let name;
  try { name = degreeNote(key, CHROMATIC[step]); } catch {
    name = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"][number % 12];
  }
  return name + Math.round((number - midi(name + "0")) / 12);
}
const inScale = (note, key, mode) => keyScale(key, mode).some((n) => pitchClass(n) === pitchClass(note));

// MIDI numbers: E3 to G5 for a melody a guitar can read, E2 to G3 for the bass.
const RANGE = { melody: [52, 79], bass: [40, 55] };
/** The roll's rows, highest first: { note, inKey, home }. Notes the sketch already has are always there. */
export function rowsFor(track, key, mode = "major", { outside = false, notes = [] } = {}) {
  const [low, high] = RANGE[track], have = new Set(notes.map(midi)), rows = [];
  for (let m = Math.max(high, ...have); m >= Math.min(low, ...have); m--) {
    const note = spell(m, key), inKey = inScale(note, key, mode);
    if (inKey || outside || have.has(m)) rows.push({ note: notes.find((n) => midi(n) === m) ?? note, inKey, home: pitchClass(note) === pitchClass(key) });
  }
  return rows;
}

/** In the chord, in the key but not in the chord, or outside the key. */
export function roleOf(note, numeral, key, mode = "major") {
  if (numeral && numeralChord(key, numeral).notes.some((n) => pitchClass(n) === pitchClass(note))) return "chord";
  return inScale(note, key, mode) ? "passing" : "outside";
}

const covers = (item, beat) => beat >= item.at - EPS && beat < item.at + item.len - EPS;
export function chordAt(sketch, beat) {
  const found = sketch.chords.find((c) => covers(c, beat));
  if (!found) return null;
  const { symbol, notes } = numeralChord(sketch.key, found.numeral);
  return { numeral: found.numeral, symbol, notes };
}
export const noteAt = (sketch, track, beat, note) => sketch[track].find((n) => covers(n, beat) && (note == null || midi(n.note) === midi(note))) ?? null;

const EXTRAS = { major: ["V7", "iv", "bVI", "bVII", "V/V", "V/vi", "V/ii"], minor: ["V", "V7", "IV", "bII"] };
/** The chords offered in a key: its own first, then the ones borrowed most. */
export function palette(key, mode = "major") {
  const own = chordsInKey(key, mode).map((c) => ({ numeral: c.numeral, symbol: c.symbol, inKey: true }));
  const more = EXTRAS[mode === "minor" ? "minor" : "major"].flatMap((numeral) => {
    // A very sharp key can need a triple sharp, which has no name.
    try { return [{ numeral, symbol: numeralChord(key, numeral).symbol, inKey: false }]; } catch { return []; }
  });
  return [...own, ...more];
}

/** Everything that sounds, in beats: { track, at, len, note | drum }. Past the end is cut. */
export function parts(sketch, { tracks = ["melody", "chords", "bass", "drums"] } = {}) {
  const end = totalBeats(sketch), out = [];
  const add = (track, at, len, more) => { if (at >= 0 && at < end - EPS) out.push({ track, at, len: Math.min(len, end - at), ...more }); };
  for (const track of ["melody", "bass"]) if (tracks.includes(track)) for (const n of sketch[track]) add(track, n.at, n.len, { note: n.note });
  if (tracks.includes("chords")) {
    let before = null;
    for (const c of [...sketch.chords].sort((a, b) => a.at - b.at)) {
      const v = voice(numeralChord(sketch.key, c.numeral), before);
      before = v.upper;
      for (const note of v.upper) add("chords", c.at, c.len, { note });
      // Without a bass line of its own, the chord brings its lowest note.
      if (!sketch.bass.length) add("chords", c.at, c.len, { note: v.bass, low: true });
    }
  }
  if (tracks.includes("drums")) for (const d of sketch.drums) add("drums", d.at, 1 / meterOf(sketch.meter).steps, { drum: d.sound });
  return out.sort((a, b) => a.at - b.at);
}

const GAIN = { melody: 0.6, chords: 0.3, bass: 0.55, drums: 0.8 };
/** The sketch as the app's events, in seconds. */
export function sketchEvents(sketch, opts) {
  const s = secondsPerBeat(sketch);
  const events = parts(sketch, opts).map((p) => (p.drum
    ? { t: p.at * s, dur: p.len * s, hit: "x", sound: p.drum, gain: GAIN.drums }
    : { t: p.at * s, dur: p.len * s, notes: [p.note], sound: p.track === "bass" || p.low ? "bass" : p.track === "melody" ? sketch.sound ?? "keys" : "keys", gain: GAIN[p.track] }));
  return { events, seconds: totalBeats(sketch) * s };
}
/** The same events starting `from` seconds in: a loop wraps round, a single play drops what has gone. */
export function fromTime({ events, seconds }, from, loop) {
  if (!from) return { events, seconds };
  if (loop) return { events: events.map((e) => ({ ...e, t: (e.t - from + seconds) % seconds })).sort((a, b) => a.t - b.t), seconds };
  return { events: events.filter((e) => e.t >= from - EPS).map((e) => ({ ...e, t: Math.max(0, e.t - from) })), seconds: seconds - from };
}

/* ── edits ── */
const byAt = (list) => list.sort((a, b) => a.at - b.at);

/** A new note trims the one it starts inside and replaces those it covers. */
export function addNote(sketch, track, { at, len, note }) {
  const end = Math.min(totalBeats(sketch), at + len);
  if (at < 0 || end - at < EPS) return sketch;
  const rest = sketch[track].flatMap((n) => {
    if (n.at + n.len <= at + EPS || n.at >= end - EPS) return [n];
    return n.at < at - EPS ? [{ ...n, len: at - n.at }] : [];
  });
  return { ...sketch, [track]: byAt([...rest, { at, len: end - at, note }]) };
}
export const removeNote = (sketch, track, at) => ({ ...sketch, [track]: sketch[track].filter((n) => Math.abs(n.at - at) > EPS) });
/** Moves a note. Unchanged if it would leave the sketch or land on another note. */
export function moveNote(sketch, track, at, to) {
  const old = sketch[track].find((n) => Math.abs(n.at - at) < EPS);
  if (!old) return sketch;
  const next = { ...old, ...to }, rest = sketch[track].filter((n) => n !== old);
  if (next.at < -EPS || next.at + next.len > totalBeats(sketch) + EPS) return sketch;
  if (rest.some((n) => next.at < n.at + n.len - EPS && n.at < next.at + next.len - EPS)) return sketch;
  return { ...sketch, [track]: byAt([...rest, next]) };
}
/** A longer note stops at the next one. */
export function resize(sketch, track, at, len) {
  const old = sketch[track].find((n) => Math.abs(n.at - at) < EPS);
  if (!old) return sketch;
  const room = Math.min(totalBeats(sketch), ...sketch[track].filter((n) => n.at > old.at + EPS).map((n) => n.at)) - old.at;
  const next = Math.min(room, Math.max(1 / meterOf(sketch.meter).steps, len));
  return next === old.len ? sketch : { ...sketch, [track]: sketch[track].map((n) => (n === old ? { ...n, len: next } : n)) };
}

/** The places a chord can go: one per bar, or two, split where the meter is felt. */
export function chordSlots(sketch, half = false) {
  const { beats, grouping } = meterOf(sketch.meter);
  let split = beats / 2;
  if (half) {
    const edges = grouping.reduce((list, g) => [...list, (list.at(-1) ?? 0) + g], []).slice(0, -1);
    if (edges.length) split = edges.reduce((best, e) => (Math.abs(e - beats / 2) <= Math.abs(best - beats / 2) ? e : best));
  }
  return Array.from({ length: sketch.bars }, (_, bar) => (half
    ? [{ bar, at: bar * beats, len: split }, { bar, at: bar * beats + split, len: beats - split }]
    : [{ bar, at: bar * beats, len: beats }])).flat();
}
/** Puts a chord (or nothing, with null) over these beats. */
export function setChord(sketch, at, len, numeral) {
  const end = at + len;
  const rest = sketch.chords.flatMap((c) => {
    const stop = c.at + c.len;
    if (stop <= at + EPS || c.at >= end - EPS) return [c];
    return [...(c.at < at - EPS ? [{ ...c, len: at - c.at }] : []), ...(stop > end + EPS ? [{ ...c, at: end, len: stop - end }] : [])];
  });
  return { ...sketch, chords: byAt(numeral ? [...rest, { at, len, numeral }] : rest) };
}
export function toggleDrum(sketch, at, sound) {
  const is = (d) => Math.abs(d.at - at) < EPS && (d.sound === sound || (sound === "hat" && d.sound === "hatOpen"));
  return { ...sketch, drums: sketch.drums.some(is) ? sketch.drums.filter((d) => !is(d)) : byAt([...sketch.drums, { at, sound }]) };
}

export function setBars(sketch, bars) {
  const next = { ...sketch, bars: Math.max(1, Math.min(MAX_BARS, Math.round(bars) || sketch.bars)) };
  const end = totalBeats(next), cut = (list) => list.filter((x) => x.at < end - EPS).map((x) => (x.len != null && x.at + x.len > end ? { ...x, len: end - x.at } : x));
  return { ...next, melody: cut(sketch.melody), bass: cut(sketch.bass), chords: cut(sketch.chords), drums: cut(sketch.drums) };
}

/** Each thing stays in its bar. Note values are kept, so a quarter becomes two eighths. */
export function setMeter(sketch, meter) {
  const from = meterOf(sketch.meter), to = meterOf(meter);
  if (from === to) return sketch;
  const k = to.unit / from.unit, step = 1 / to.steps, snap = (x) => Math.round(x / step) * step;
  const place = (x) => {
    const bar = Math.floor(x.at / from.beats + EPS), offset = snap((x.at - bar * from.beats) * k);
    return offset < to.beats - EPS ? { at: bar * to.beats + offset, room: to.beats - offset } : null;
  };
  const move = (list, sized) => list.flatMap((x) => {
    const p = place(x);
    if (!p) return [];
    if (!sized) return [{ ...x, at: p.at }];
    return [{ ...x, at: p.at, len: Math.max(step, snap(x.len * k)) }];
  });
  // A chord that filled its bar still fills it.
  const chords = sketch.chords.flatMap((c) => {
    const p = place(c);
    if (!p) return [];
    const filled = c.at + c.len >= (Math.floor(c.at / from.beats + EPS) + 1) * from.beats - EPS;
    return [{ ...c, at: p.at, len: filled ? p.room : Math.min(p.room, Math.max(step, snap(c.len * k))) }];
  });
  const tidy = (list) => list.map((n, i) => (i + 1 < list.length ? { ...n, len: Math.min(n.len, list[i + 1].at - n.at) } : n)).filter((n) => n.len > EPS);
  return setBars({ ...sketch, meter: to.meter, bpm: Math.round(sketch.bpm * k), melody: tidy(move(sketch.melody, true)), bass: tidy(move(sketch.bass, true)), chords, drums: move(sketch.drums, false) }, sketch.bars);
}

/** Numerals stay; notes move by the distance between the two home notes, spelled by letter. */
export function transposeTo(sketch, key, mode = sketch.mode) {
  const letters = (LETTERS.indexOf(parseNote(key).letter) - LETTERS.indexOf(parseNote(sketch.key).letter) + 7) % 7;
  const half = (pitchClass(key) - pitchClass(sketch.key) + 12) % 12;
  const near = [-12, 0, 12].map((o) => half + o).sort((a, b) => Math.abs(a - (letters * 12) / 7) - Math.abs(b - (letters * 12) / 7))[0];
  // The shorter way, up or down.
  const [dl, dh] = Math.abs(near) <= 6 ? [letters, near] : [letters - 7, near - 12];
  const move = (n) => {
    try { return { ...n, note: shift(n.note, dl, dh) }; } catch { return { ...n, note: spell(midi(n.note) + dh, key) }; }
  };
  return { ...sketch, key, mode, melody: sketch.melody.map(move), bass: sketch.bass.map(move) };
}
/** A new mode keeps the notes; the key is renamed where that mode spells it differently. */
export function setMode(sketch, mode) {
  const keys = keysFor(mode), key = keys.includes(sketch.key) ? sketch.key : keys.find((k) => pitchClass(k) === pitchClass(sketch.key)) ?? keys[0];
  return transposeTo(sketch, key, mode);
}
export const keySign = (key, mode) => { const sig = keySignature(key, mode); return sig.sign === "b" ? -sig.count : sig.count; };

/** Fret numbers for a line: each note near the one before, low on the neck when there is a choice. */
export function tabOf(notes) {
  let before = null;
  return byAt([...notes]).map((n) => {
    const cost = (p) => p.fret * 0.4 + (before == null ? 0 : Math.abs(p.fret - before));
    const best = positionsOf(n.note).sort((a, b) => cost(a) - cost(b))[0];
    if (best && best.fret) before = best.fret;
    return { ...n, string: best?.string ?? null, fret: best?.fret ?? null };
  });
}
/* ── undo ── */
const KEEP = 100;
export const history = (present) => ({ past: [], present, future: [] });
export const push = (h, next) => (next === h.present ? h : { past: [...h.past, h.present].slice(-KEEP), present: next, future: [] });
export const undo = (h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past.at(-1), future: [h.present, ...h.future] } : h);
export const redo = (h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h);
