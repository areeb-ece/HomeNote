// A lesson's sound example as something to draw: a rhythm on a grid, or notes for a staff,
// a piano roll and an instrument. Works out the picture from the same text that is played.
import { parseSound, soundEvents } from "./sound-text.js";
import { midi, shift } from "./note.js";

const near = (x) => Math.abs(x - Math.round(x)) < 1e-6;

/**
 * @param {string} text the lesson notation
 * @returns {{ kind: "rhythm", pattern: object } | { kind: "notes", events: object[], seconds: number, beats: number, items: object[], notes: string[] }}
 *   notes: every pitch once, low to high
 */
export function exampleOf(text) {
  const list = parseSound(text);
  if (list.every((s) => !s.notes)) return { kind: "rhythm", pattern: patternFrom(list) };
  const { events, seconds, beats } = soundEvents(text);
  const notes = [...new Set(list.flatMap((s) => s.notes ?? []))].sort((a, b) => midi(a) - midi(b));
  return { kind: "notes", events, seconds, beats, items: list.map((s) => (s.rest ? { rest: true, beats: s.beats } : { notes: s.notes, beats: s.beats })), notes };
}

function patternFrom(list) {
  let at = 0;
  const starts = list.map((s) => { const t = at; at += s.beats; return t; });
  const stepsPerBeat = [1, 2, 3, 4, 6].find((n) => [...starts, at].every((t) => near(t * n)));
  if (!stepsPerBeat) throw new RangeError("this rhythm doesn't fit a grid");
  const steps = list.map((s) => (s.hit ?? ".") + (s.hit ? "-" : ".").repeat(Math.round(s.beats * stepsPerBeat) - 1)).join("");
  // Loud hits an even distance apart are the downbeats, so they say how long a bar is.
  const loud = list.map((s, i) => (s.hit === "X" ? Math.round(starts[i] * stepsPerBeat) : -1)).filter((s) => s >= 0);
  const gap = loud[1] - loud[0], even = loud.length > 1 && loud.every((s, i) => s === i * gap) && near(steps.length / gap);
  const total = steps.length / stepsPerBeat, beatsPerBar = even ? gap / stepsPerBeat : near(total / 4) ? 4 : total;
  return { steps, stepsPerBeat, beatsPerBar, bars: total / beatsPerBar, bpm: 96, meter: `${beatsPerBar}/4` };
}

/** How to write the notes down: guitar music is written an octave above where it sounds. */
export function writtenFor(notes, instrument) {
  if (instrument === "guitar") return { clef: "treble8", up: 7, half: 12 };
  const middle = notes.map(midi).sort((a, b) => a - b)[Math.floor(notes.length / 2)];
  return { clef: middle < 58 ? "bass" : "treble", up: 0, half: 0 };
}
export const written = (item, { up, half }) => (item.notes ? { ...item, notes: item.notes.map((n) => shift(n, up, half)) } : item);

/**
 * Which of the two examples a lesson's question points at, or null when it asks for something
 * else ("What changed?") and the answer can only be compared.
 * @param {{ ask: string, answer: string }} hear
 * @returns {"a"|"b"|null}
 */
export function pickOf({ ask, answer }) {
  if ((ask.match(/\bwhich\b/gi) ?? []).length !== 1 || /\b(each|both|changed)\b/i.test(ask)) return null;
  const said = [...answer.split(/\.(?:\s|$)/)[0].matchAll(/\bthe (first|second)\b(?! (?:chord|note|pair))/gi)].map((m) => m[1].toLowerCase());
  return said.length === 1 ? (said[0] === "first" ? "a" : "b") : null;
}
