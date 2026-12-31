// An arrangement of a few different sections, some of which come back. The app wrote it, so it
// knows where each one starts.
import theory from "../content/theory.js";
import { numeralChord } from "../numeral.js";
import { scaleNotes } from "../theory.js";
import { midi, nameOf, pitchClass, placeAbove } from "../note.js";
import { following, chordSound } from "./progression.js";

const BAR = 4;
/** Orders that songs really use, by how many different letters they have. */
export const PATTERNS = {
  2: ["AABA", "ABAB", "ABBA"],
  3: ["ABAC", "ABCB", "AABC", "ABCA", "ABABC", "ABABCB", "ABACAB"],
  4: ["ABCD", "ABABCD", "ABCABD", "ABCBDB", "AABCBD"],
};
export const LENGTHS = [4, 8, 12];
const CHORDS = ["I", "ii", "iii", "IV", "V", "vi"], OPENINGS = ["IV", "vi", "ii", "iii", "V"];
const FEEL = { drums: ["none", "light", "full"], range: ["low", "high", "none"], rhythm: ["long", "steady", "synco"] };
/** The bottom of each melody window: an octave apart. */
const FLOOR = { low: 55, high: 67 };
const eighths = Array.from({ length: 8 }, (_, i) => [i / 2, 0.5]);
/** [beat, beats] for one bar, by rhythm feel. */
const PLAY = {
  keys: { long: [[0, 4]], steady: eighths, synco: [[0, 1], [1.5, 1], [3, 1]] },
  bass: { long: [[0, 4]], steady: eighths, synco: [[0, 1.5], [1.5, 1], [3, 1]] },
  melody: { long: [[0, 2], [2, 2]], steady: eighths, synco: [[0, 0.5], [0.5, 1], [1.5, 1], [2.5, 1], [3.5, 0.5]] },
};
const DRUMS = {
  none: [],
  light: [["kick", 0, "X"], ...[0, 1, 2, 3].map((b) => ["hat", b, b ? "g" : "x"])],
  full: [["kick", 0, "X"], ["kick", 2, "X"], ["kick", 2.5, "x"], ["snare", 1, "X"], ["snare", 3, "X"], ...eighths.map(([b]) => ["hat", b, b % 1 ? "g" : "x"])],
};

/** Every way to give the letters of a pattern a length so that the whole is `bars`. */
function lengthsFor(pattern, bars) {
  const letters = [...new Set(pattern)];
  const all = letters.reduce((list, l) => list.flatMap((o) => LENGTHS.map((n) => ({ ...o, [l]: n }))), [{}]);
  return all.filter((o) => [...pattern].reduce((sum, l) => sum + o[l], 0) === bars);
}
const uneven = (lengths) => new Set(Object.values(lengths)).size > 1;

/** An order and its lengths. Mostly uneven, so "every 8 bars" isn't the answer. */
function plan(rng, sections, bars) {
  const all = PATTERNS[sections].map((pattern) => ({ pattern, ways: lengthsFor(pattern, bars) })).filter((p) => p.ways.length);
  if (!all.length) throw new RangeError(`${sections} sections can't fill ${bars} bars`);
  const mixed = all.map((p) => ({ ...p, ways: p.ways.filter(uneven) })).filter((p) => p.ways.length);
  const even = all.map((p) => ({ ...p, ways: p.ways.filter((w) => !uneven(w)) })).filter((p) => p.ways.length);
  const { pattern, ways } = rng.pick(mixed.length && (!even.length || rng.chance(0.8)) ? mixed : even);
  return { pattern, lengths: rng.pick(ways) };
}

function loopFrom(rng, open) {
  for (;;) {
    const loop = [open];
    while (loop.length < 4) loop.push(rng.pick(following(loop.at(-1), CHORDS, "major").filter((c) => c !== loop.at(-1))));
    if (loop[3] !== open) return loop;
  }
}
const apart = (a, b) => Object.keys(FEEL).filter((k) => a[k] !== b[k]).length;
/** A chord loop and a feel for each letter: loops open differently, and two more things differ. */
function profiles(rng, letters) {
  const opens = ["I", ...rng.shuffle(OPENINGS)];
  for (;;) {
    const made = letters.map(() => Object.fromEntries(Object.entries(FEEL).map(([k, v]) => [k, rng.pick(v)])));
    if (made.every((a, i) => made.every((b, j) => i >= j || apart(a, b) >= 2))) return made.map((p, i) => ({ ...p, loop: loopFrom(rng, opens[i]) }));
  }
}

/** One bar of tune over one chord: chord notes on the beat, steps between them. */
function tuneBar(rng, { key, scale, numeral, feel, from }) {
  const chord = numeralChord(key, numeral).notes.map(pitchClass), on = (i) => chord.includes(pitchClass(scale[i]));
  let at = from;
  return PLAY.melody[feel].map(([beat, beats]) => {
    const near = scale.map((_, i) => i).filter((i) => i !== at && Math.abs(i - at) <= (beat % 1 ? 1 : 3));
    const good = beat % 1 ? near : near.filter(on);
    at = rng.pick(good.length ? good : near);
    return { note: scale[at], step: at, beat, beats };
  });
}
/** A four-bar tune, or none. */
function tune(rng, key, p) {
  if (p.range === "none") return null;
  const scale = scaleNotes(key, "major").map((n) => placeAbove(n, FLOOR[p.range])).sort((a, b) => midi(a) - midi(b));
  let from = rng.int(1, 4);
  const bars = p.loop.map((numeral) => {
    const bar = tuneBar(rng, { key, scale, numeral, feel: p.rhythm, from });
    from = bar.at(-1).step;
    return bar;
  });
  return { scale, bars };
}

/**
 * @param {ReturnType<import("../rng.js").createRng>} rng
 * @param {{ sections?: 2|3|4, bars?: number, key?: string }} o sections: how many different letters.
 * @returns {{ key: string, mode: "major", bpm: number, bars: number, lead: string,
 *   map: { start: number, bars: number, letter: string, ending: object[]|null }[],
 *   letters: Record<string, { loop: string[], drums: string, range: string, rhythm: string, bars: number,
 *   voices: object[], tune: object|null }> }} start counts bars from 0. ending: another last bar of tune.
 */
export function makeForm(rng, { sections = 3, bars = 32, key } = {}) {
  const root = key ?? rng.pick(theory.naming.drillKeysMajor), bpm = rng.int(112, 126), lead = rng.pick(["flute", "guitar"]);
  const { pattern, lengths } = plan(rng, sections, bars), names = [...new Set(pattern)];
  const letters = Object.fromEntries(profiles(rng, names).map((p, i) => [names[i], { ...p, bars: lengths[names[i]], voices: chordSound(root, p.loop).voices, tune: tune(rng, root, p) }]));
  let start = 0;
  const seen = new Set();
  const map = [...pattern].map((letter) => {
    const part = letters[letter], again = seen.has(letter);
    seen.add(letter);
    // A section that comes back may end its tune another way, and changes nothing else.
    const last = part.tune?.bars[3], ending = again && last && rng.chance(0.5)
      ? tuneBar(rng, { key: root, scale: part.tune.scale, numeral: part.loop[3], feel: part.rhythm, from: part.tune.bars[2].at(-1).step }) : null;
    const entry = { start, bars: part.bars, letter, ending };
    start += part.bars;
    return entry;
  });
  return { key: root, mode: "major", bpm, bars, lead, map, letters };
}

/** A form as sound. */
export function formEvents(form) {
  const beat = 60 / form.bpm, events = [];
  for (const { start, bars, letter, ending } of form.map) {
    const part = form.letters[letter];
    for (let b = 0; b < bars; b++) {
      const at = (start + b) * BAR, i = b % 4, voice = part.voices[i];
      const add = (from, beats, rest) => events.push({ t: (at + from) * beat, dur: beats * beat, ...rest });
      for (const [from, beats] of PLAY.keys[part.rhythm]) add(from, beats, { notes: voice.upper, sound: "keys", gain: 0.3 });
      for (const [from, beats] of PLAY.bass[part.rhythm]) add(from, beats, { notes: [placeAbove(nameOf(voice.bass), 40)], sound: "bass", gain: 0.7 });
      const bar = b === bars - 1 && ending ? ending : part.tune?.bars[i];
      for (const n of bar ?? []) add(n.beat, n.beats, { notes: [n.note], sound: form.lead, gain: 0.7 });
      for (const [sound, from, hit] of DRUMS[part.drums]) events.push({ t: (at + from) * beat, dur: 0.1, hit, sound, gain: 0.5 });
    }
  }
  return { events: events.sort((a, b) => a.t - b.t), seconds: form.bars * BAR * beat, barSeconds: BAR * beat };
}
