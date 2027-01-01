// A short practice song: melody, bass, chords and drums in one or two sections. The app wrote it,
// so it can mark what the person writes down.
import theory from "../content/theory.js";
import { numeralChord } from "../numeral.js";
import { degreeHalfSteps, degreeNote, noteDegree } from "../theory.js";
import { placeAbove } from "../note.js";
import { chain, chordSound, bassDegree, isOutside } from "./progression.js";
import { degreesOf, stepDegree, placeHome } from "./melody.js";

const mod = (n, m) => ((n % m) + m) % m;
const BAR = 4;
/** What each level may use. More comes with each: chords, then syncopation, then outside notes. */
const LEVELS = {
  1: { major: ["I", "IV", "V", "vi"], minor: ["i", "iv", "V", "bVI"], rhythms: [[1, 1, 1, 1], [1, 1, 2], [1, 1, 0.5, 0.5, 1], [2, 1, 1], [0.5, 0.5, 1, 1, 1]], split: 0 },
  2: { major: ["I", "ii", "iii", "IV", "V", "vi"], minor: ["i", "iv", "v", "V", "bIII", "bVI", "bVII"], rhythms: [[1, 1, 0.5, 0.5, 1], [0.5, 1, 0.5, 1, 1], [1.5, 1.5, 1], [1, 0.5, 1, 0.5, 1], [0.5, 1, 0.5, 2]], split: 0.25 },
  3: { major: ["I", "ii", "iii", "IV", "V", "vi", "I@3", "V@3"], minor: ["i", "iv", "v", "V", "bIII", "bVI", "bVII", "i@3"], rhythms: [[1, 1, 0.5, 0.5, 1], [0.5, 1, 0.5, 1, 1], [1.5, 1.5, 1], [0.5, 0.5, 0.5, 0.5, 1, 1], [1.5, 0.5, 1, 1]], split: 0.25 },
};
const BORROWED = ["V/V", "V/vi", "V/ii", "iv", "bVI", "bVII"];
const LAST = [[1, 1, 2], [2, 2], [1, 0.5, 0.5, 2]];
export const SONG_LEVELS = [1, 2, 3];

/** The scale as it is over one chord: over V in a minor key the 7 is raised, over iv in a major one the 6 is lowered. */
function scaleOver(numeral, degrees) {
  const own = numeralChord("C", numeral).notes.map((n) => noteDegree("C", n));
  return degrees.map((d) => own.find((o) => o.replace(/\D/g, "") === d.replace(/\D/g, "")) ?? d);
}
const chordSteps = (numeral) => numeralChord("C", numeral).notes.map((n) => +noteDegree("C", n).replace(/\D/g, "") - 1);

/** One section's melody. With `like`, it keeps that section's rhythm and first bar. */
function melodyOver(rng, chords, bars, level, like) {
  const out = [], rhythms = like?.rhythms ?? Array.from({ length: bars }, (_, i) => rng.pick(i === bars - 1 ? LAST : LEVELS[level].rhythms));
  const at = (beat) => chords.findLast((c) => c.beat <= beat).numeral, fits = (s) => s >= -2 && s <= 8;
  let beat = 0, step = null, leap = 0;
  rhythms.forEach((bar, b) => bar.forEach((beats, i) => {
    const mine = chordSteps(at(beat)), strong = beat % 2 === 0, inChord = (s) => mine.includes(mod(s, 7));
    if (step === null) step = rng.pick([0, 2, 4].filter(inChord).concat(mine).filter(fits));
    else {
      const from = step, near = [from - 1, from + 1];
      const kind = rng.weighted(["step", "chord", "leap"], level === 1 ? [0.75, 0.25, 0] : [0.7, 0.2, 0.1]), wide = [-4, -3, -2, 2, 3, 4].map((d) => from + d);
      // After a wide leap the line turns back by step.
      let ok = (Math.abs(leap) >= 3 ? [from - Math.sign(leap)] : kind === "step" ? near : kind === "chord" ? wide.filter(inChord) : wide).filter(fits);
      if (strong) { const on = ok.filter(inChord); ok = on.length ? on : [-2, -1, 1, 2].map((d) => from + d).filter((s) => fits(s) && inChord(s)); }
      const last = b === bars - 1 && i === bar.length - 1;
      step = last && mine.includes(0) ? [0, 7].sort((x, y) => Math.abs(x - from) - Math.abs(y - from))[0] : rng.pick(ok.length ? ok : near.filter(fits));
      leap = step - from;
    }
    out.push({ step, beat, beats });
    beat += beats;
  }));
  return { notes: out, rhythms };
}

/** The bass under a run of chords: the root, then with each level more of a line of its own. */
function bassUnder(rng, chords, level) {
  return chords.flatMap(({ numeral, beat, beats }, i) => {
    const low = bassDegree(numeral);
    if (level === 1 || beats < 4 || rng.chance(0.35)) return [{ degree: low, beat, beats }];
    const next = chords[i + 1], fifth = noteDegree("C", numeralChord("C", numeral).notes[2]);
    const gap = next && degreeHalfSteps(bassDegree(next.numeral)) - degreeHalfSteps(low);
    const between = gap === 4 || gap === 3 ? 2 : gap === -3 || gap === -4 ? -2 : null;
    const passing = between === null ? null : ["1", null, "2", null, null, "4", null, "5", null, "6", null, null][mod(degreeHalfSteps(low) + between, 12)];
    return [{ degree: low, beat, beats: 2 }, { degree: passing && rng.chance(0.5) ? passing : fifth, beat: beat + 2, beats: 2 }];
  });
}
function drumsFor(rng, bars, level) {
  const kick = level === 1 ? [0, 2] : rng.pick([[0, 1.5, 2], [0, 2.5], [0, 1.5, 2.5], [0, 2, 3.5]]), out = [];
  for (let b = 0; b < bars; b++) {
    const fill = level === 3 && b === bars - 1;
    for (let i = 0; i < 8; i++) if (!fill || i < 6) out.push({ beat: b * BAR + i / 2, sound: "hat", hit: i % 2 ? "g" : "x" });
    for (const k of kick) if (!fill || k < 3) out.push({ beat: b * BAR + k, sound: "kick", hit: "X" });
    for (const s of fill ? [1, 3, 3.25, 3.5, 3.75] : [1, 3]) out.push({ beat: b * BAR + s, sound: "snare", hit: s % 1 ? "x" : "X" });
  }
  return out;
}

/**
 * @param {{ mode?: "major"|"minor", bars?: number, level?: 1|2|3, keys?: string[], bpm?: number }} o
 * @returns {{ key, mode, bpm, level, bars, sections: { name, bars }[], chords: { numeral, beat, beats }[],
 *   melody: { degree, beat, beats }[], bass: { degree, beat, beats }[], drums: { beat, sound, hit }[], lead: string }}
 */
export function makeSong(rng, { mode = "major", bars = 8, level = 1, keys, bpm } = {}) {
  const L = LEVELS[level], degrees = degreesOf(mode), key = rng.pick(keys ?? theory.naming[mode === "major" ? "drillKeysMajor" : "drillKeysMinor"]);
  const two = bars >= 8, size = two ? bars / 2 : bars, count = two ? 2 : 1, home = mode === "major" ? "I" : "i";
  // At level 3 one chord comes from outside. In minor the raised V already does that.
  const guest = level === 3 && mode === "major" ? rng.pick(BORROWED) : null, guestIn = guest ? count - 1 : -1;
  const loops = Array.from({ length: count }, (_, s) => {
    const allowed = [...L[mode]], has = s === guestIn ? [guest] : [];
    for (;;) {
      const c = chain(rng, { mode, chords: has.length ? [...allowed, guest] : allowed, length: 4, has });
      if (c.filter((x) => isOutside(x, mode)).length !== has.length || c.some((x, i) => x === c[(i + 1) % 4] && size > 4)) continue;
      if (s === count - 1 && isOutside(c[3], mode)) continue;
      return c;
    }
  });
  const song = { key, mode, level, bars, bpm: bpm ?? rng.pick([76, 84, 92]), sections: loops.map((_, i) => ({ name: "AB"[i], bars: size })), chords: [], melody: [], bass: [], drums: [], lead: rng.pick(["flute", "guitar"]) };
  let like = null;
  loops.forEach((loop, s) => {
    const from = s * size * BAR, chords = [];
    for (let b = 0; b < size; b++) {
      const ending = s === count - 1 && b === size - 1, numeral = ending ? home : loop[b % 4], next = loop[(b + 1) % 4];
      // Sometimes the next chord arrives early, two beats before the bar line.
      const early = !ending && b < size - 1 && !isOutside(numeral, mode) && !isOutside(next, mode) && b % 4 !== 3 && rng.chance(L.split);
      chords.push(...(early ? [{ numeral, beat: b * BAR, beats: 2 }, { numeral: next, beat: b * BAR + 2, beats: 2 }] : [{ numeral, beat: b * BAR, beats: BAR }]));
    }
    const made = melodyOver(rng, chords, size, level, like);
    like ??= made;
    const at = (beat) => scaleOver(chords.findLast((c) => c.beat <= beat).numeral, degrees), move = (n) => ({ ...n, beat: n.beat + from });
    song.chords.push(...chords.map(move));
    song.melody.push(...made.notes.map(({ step, beat, beats }) => move({ degree: stepDegree(step, at(beat)), beat, beats })));
    song.bass.push(...bassUnder(rng, chords, level).map(move));
    song.drums.push(...drumsFor(rng, size, level).map(move));
  });
  return song;
}

/** A song as sound. tracks: which of its parts to play. */
export function songEvents(song, { tracks = ["melody", "bass", "chords", "drums"] } = {}) {
  const beat = 60 / song.bpm, timed = (n) => ({ t: n.beat * beat, dur: n.beats * beat }), on = (t) => tracks.includes(t);
  const home = placeHome(song.key, song.melody.map((n) => degreeHalfSteps(n.degree)), 54, 84), events = [];
  if (on("melody")) events.push(...song.melody.map((n) => ({ ...timed(n), notes: [degreeNote(home, n.degree)], sound: song.lead, gain: 0.8 })));
  if (on("bass")) events.push(...song.bass.map((n) => ({ ...timed(n), notes: [placeAbove(degreeNote(song.key, n.degree), 40)], sound: "bass", gain: 0.8 })));
  if (on("chords")) {
    const { voices } = chordSound(song.key, song.chords.map((c) => c.numeral));
    events.push(...song.chords.map((c, i) => ({ ...timed(c), notes: voices[i].upper, sound: "keys", gain: 0.35 })));
  }
  if (on("drums")) events.push(...song.drums.map((d) => ({ t: d.beat * beat, dur: 0.1, hit: d.hit, sound: d.sound, gain: 0.5 })));
  return { events: events.sort((a, b) => a.t - b.t), seconds: song.bars * BAR * beat, barSeconds: BAR * beat };
}
const bare = (degree) => degree.replace(/[,']/g, "");
/** What the chart of a song should say, bar by bar: scale numbers without octaves, and numerals. */
export function chartOf(song) {
  return Array.from({ length: song.bars }, (_, b) => {
    const inBar = (list) => list.filter((n) => n.beat >= b * BAR && n.beat < (b + 1) * BAR);
    return { melody: inBar(song.melody).map((n) => bare(n.degree)), bass: inBar(song.bass).map((n) => bare(n.degree)), chords: inBar(song.chords).map((c) => c.numeral) };
  });
}
