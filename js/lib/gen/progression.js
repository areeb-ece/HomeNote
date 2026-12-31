// Chains of chords as numerals, and how they sound. A chain is one of the known loops, or a walk
// from chord to chord by the jobs the chords do.
import known from "../content/progressions.js";
import theory from "../content/theory.js";
import { jobOf, numeralChord } from "../numeral.js";
import { degreeHalfSteps } from "../theory.js";
import { midi, nameOf, pitchClass } from "../note.js";
import { positions, voice } from "./voicing.js";

const borrowed = new Map(theory.borrowed.map((b) => [b.label, b.goesTo.split(" or ")]));
const plain = (numeral) => numeral.replace(/@\d$/, "");
/** Whether a chord brings in a note from outside the key. */
export const isOutside = (numeral, mode = "major") => numeral.includes("/") || (mode === "major" && borrowed.has(plain(numeral)));

/** The chords that may follow, out of `chords`. */
export function following(from, chords, mode) {
  const others = chords.filter((c) => c !== from && plain(c) !== plain(from)), goesTo = borrowed.get(plain(from)) ?? (from.includes("/") ? [from.slice(from.indexOf("/") + 1)] : null);
  if (goesTo && isOutside(from, mode)) { const on = others.filter((c) => goesTo.includes(plain(c))); if (on.length) return on; }
  const job = (c) => (isOutside(c, mode) ? ["away"] : jobOf(c, mode)), mine = job(from);
  if (mine.includes("home") || isOutside(from, mode)) return others;
  const fits = others.filter((c) => (mine.includes("tension") ? job(c).includes("home") : true));
  return fits.length ? fits : others;
}
const four = (chords) => chords.find((c) => c === "IV" || c === "iv");

/**
 * A chain of chords in which no chord comes twice running.
 * @param {{ mode?: string, chords: string[], length?: number, has?: string[], walkOnly?: boolean }} o
 *   chords: the ones allowed. has: one chord, or two in a row, that must be in it.
 */
export function chain(rng, { mode = "major", chords, length = 4, has = [], walkOnly = false }) {
  const inside = (list) => list.some((_, i) => has.every((h, k) => list[i + k] === h));
  if (!walkOnly) {
    const loops = known.progressions.filter((p) => p.mode === mode && p.chords.length === length && p.chords.every((c) => chords.includes(c)) && (!has.length || inside(p.chords)));
    if (loops.length && rng.chance(0.4)) return [...rng.pick(loops).chords];
  }
  const home = chords.find((c) => c === "I" || c === "i"), out = [...has];
  const before = out.length ? rng.int(0, length - out.length) : 0;
  for (let i = 0; i < before; i++) {
    const to = out[0], from = chords.filter((c) => c !== to && following(c, chords, mode).includes(to)), any = chords.filter((c) => c !== to);
    // The chain opens at home most of the time.
    out.unshift(i === before - 1 && home && from.includes(home) && rng.chance(0.7) ? home : rng.pick(from.length ? from : any));
  }
  if (!out.length) out.push(home && rng.chance(0.7) ? home : rng.pick(chords.filter((c) => !isOutside(c, mode))));
  while (out.length < length) {
    const from = out[out.length - 1], next = following(from, chords, mode), rock = four(chords);
    // Tension goes home, and one time in five back to IV, as rock does.
    const toFour = rock && from !== rock && !isOutside(from, mode) && jobOf(from, mode).includes("tension") && rng.chance(0.2);
    out.push(toFour ? rock : rng.pick(next));
  }
  return out;
}

/** Louder by this many decibels. */
export const louder = (gain, db) => gain * 10 ** (db / 20);

/** The upper notes with this one on top, as near as can be to the chord before. */
function under(top, names, before) {
  const list = positions(names).filter((p) => pitchClass(p[p.length - 1]) === pitchClass(top));
  const from = before ? midi(before[before.length - 1]) : 72;
  return list.sort((a, b) => Math.abs(midi(a[a.length - 1]) - from) - Math.abs(midi(b[b.length - 1]) - from))[0];
}
/**
 * Numerals as sound, one chord after another.
 * @param {{ at?: number, each?: number, sound?: string, bassSound?: string, bassDb?: number, gain?: number, tops?: (string|null)[] }} o
 *   each: seconds a chord lasts. bassDb: how much louder the bass is. tops: the note name to put on top of each chord, if any
 * @returns {{ events: object[], seconds: number, voices: { bass: string, upper: string[] }[] }}
 */
export function chordSound(key, numerals, { at = 0, each = 1.2, sound = "keys", bassSound = "bass", bassDb = 0, gain = 0.55, tops = [] } = {}) {
  let before = null;
  const voices = numerals.map((n, i) => {
    const chord = numeralChord(key, n), v = voice(chord, before);
    if (tops[i]) v.upper = under(tops[i], [...new Set(chord.notes.map(nameOf))], before) ?? v.upper;
    before = v.upper;
    return v;
  });
  const events = voices.flatMap(({ bass, upper }, i) => [
    { t: at + i * each, dur: each, notes: [bass], sound: bassSound, gain: louder(gain, bassDb) },
    { t: at + i * each, dur: each, notes: upper, sound, gain },
  ]);
  return { events, seconds: at + numerals.length * each, voices };
}
/** The scale number of a chord's lowest note: V@3 → "7". */
export const bassDegree = (numeral) => ["1", "b2", "2", "b3", "3", "4", "#4", "5", "b6", "6", "b7", "7"][pitchClass(numeralChord("C", numeral).bass)];
/** The same sound in any octave: "#4" and "b5" are. */
export const sameDegree = (a, b) => typeof a === "string" && typeof b === "string" && (degreeHalfSteps(a) - degreeHalfSteps(b)) % 12 === 0;
