// Chords named by their place in a key: "bVII", "V@3", "V7/IV". Capital is major, lowercase
// minor, and a flat or sharp in front counts from the major scale, in minor keys too.

import theory from "./content/theory.js";
import { nameOf } from "./note.js";
import { chordOf, chordNotes, degreeNote, intervalNote } from "./theory.js";

const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii"];
const NUMERAL = /^(sub)?([b#]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(°7|°|ø7|maj7|\+|7|)(?:@([1357]))?(?:\/(.+))?$/;
const QUALITY = {
  upper: { "": "maj", "+": "aug", 7: "7", maj7: "maj7" },
  lower: { "": "min", "°": "dim", "°7": "dim7", "ø7": "m7b5", 7: "m7" },
};
const TRIAD = { maj7: "maj", 7: "maj", m7: "min", m7b5: "dim", dim7: "dim" };

/** The pieces as written, or null. Views of the same text must agree, so all read it from here. */
function read(text) {
  const m = NUMERAL.exec(text);
  if (!m) return null;
  const [, sub = "", sign, roman, mark, inversion, of = null] = m;
  const chord = QUALITY[roman === roman.toUpperCase() ? "upper" : "lower"][mark];
  const n = ROMAN.indexOf(roman.toLowerCase()) + 1, bass = +(inversion ?? 1);
  if (!chord || (bass === 7 && !(chord in TRIAD))) return null;
  // subV7 is only ever the plain dominant seventh on b2.
  if (sub && (sign || roman !== "V" || mark !== "7" || inversion || of)) return null;
  if (of != null) {
    // Only V and V7 borrow another chord's key, and the target is a plain triad.
    const target = read(of);
    if (sign || roman !== "V" || (mark !== "" && mark !== "7") || inversion) return null;
    if (!target || target.of || target.sub || target.bass !== 1 || target.chord in TRIAD) return null;
  }
  return { sub, sign, roman, mark, chord, n, bass, of };
}
function need(text) {
  const p = read(text);
  if (!p) throw new RangeError(`"${text}" is not a numeral`);
  return p;
}

/** "bVI" → { acc: -1, n: 6, chord: "maj", bass: 1, of: null }. subV7 is read as bII with a seventh. */
export function parseNumeral(text) {
  const p = need(text);
  if (p.sub) return { acc: -1, n: 2, chord: "7", bass: 1, of: null };
  return { acc: p.sign === "b" ? -1 : p.sign === "#" ? 1 : 0, n: p.n, chord: p.chord, bass: p.bass, of: p.of };
}

export function numeralChord(key, numeral) {
  const { acc, n, chord, bass, of } = parseNumeral(numeral);
  const root = of == null
    ? degreeNote(key, (acc < 0 ? "b" : acc > 0 ? "#" : "") + n)
    : intervalNote(numeralChord(key, of).root, "P5");
  const notes = chordNotes(root, chord);
  const low = nameOf(notes[(bass - 1) / 2]);
  return { root, chord, notes, bass: low, symbol: nameOf(root) + chordOf(chord).symbol + (bass === 1 ? "" : "/" + low) };
}

export function chordsInKey(key, mode = "major", sevenths = false) {
  const minor = mode === "minor" || mode === "naturalMinor";
  if (!minor && mode !== "major") throw new RangeError(`no chord list for "${mode}"`);
  if (minor && sevenths) throw new RangeError("no list of seventh chords for minor keys");
  const list = theory.chordsInKey[minor ? "naturalMinor" : sevenths ? "majorSevenths" : "major"];
  return list.map((numeral) => ({ numeral, ...numeralChord(key, numeral) }));
}

/** What the chord does, whichever note is lowest and with or without its seventh. */
export function jobOf(numeral, mode) {
  const table = theory.functions[mode === "naturalMinor" ? "minor" : mode];
  if (!table) throw new RangeError(`no chord jobs for "${mode}"`);
  const want = parseNumeral(numeral), triad = TRIAD[want.chord] ?? want.chord;
  const hit = Object.keys(table).find((k) => {
    const p = parseNumeral(k);
    return !want.of && p.acc === want.acc && p.n === want.n && p.chord === triad;
  });
  if (!hit) throw new RangeError(`no job is given for "${numeral}" in ${mode}`);
  return table[hit].split(" ").filter((w) => w === "home" || w === "away" || w === "tension");
}

/** For show and say: the course never writes an inverted seventh chord. */
function needShown(text) {
  const p = need(text);
  if (p.bass !== 1 && p.chord in TRIAD) throw new RangeError(`"${text}" is a seventh chord inversion, which isn't used`);
  return p;
}
const signs = (text) => text.replace(/^b/, "♭").replace(/^#/, "♯");

/** For the screen, as parts so views can raise the superscripts. */
export function showNumeral(text) {
  const p = needShown(text);
  // ° and + sit on the line with a triad; with a seventh the whole mark is raised.
  const base = p.sub + signs(p.sign) + p.roman + (p.mark === "°" || p.mark === "+" ? p.mark : "");
  const sup = p.chord in TRIAD ? p.mark : p.bass === 3 ? "6" : p.bass === 5 ? "6/4" : "";
  const tail = p.of == null ? "" : "/" + signs(p.of);
  if (!sup) return [{ text: base + tail }];
  return [{ text: base }, { text: sup, sup: true }, ...(tail ? [{ text: tail }] : [])];
}

const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven"];
const SAID = {
  maj: "", min: " minor", dim: " diminished", aug: " augmented", 7: " seventh", maj7: " major seventh",
  m7: " minor seventh", m7b5: " half-diminished seventh", dim7: " diminished seventh",
};
/** For a screen reader. */
export function sayNumeral(text) {
  const p = needShown(text);
  const name = (p.sub ? "substitute " : "") + (p.sign === "b" ? "flat " : p.sign === "#" ? "sharp " : "") + NUMBERS[p.n - 1] + SAID[p.chord];
  const bass = p.bass === 3 ? ", third in the bass" : p.bass === 5 ? ", fifth in the bass" : "";
  return name + bass + (p.of == null ? "" : " of " + sayNumeral(p.of));
}

// Borrowed chords and dominants of other chords, kept out of the way until asked for.
const REST = { major: ["iv", "bVI", "bVII", "bIII", "V/V", "V/vi", "V/ii", "V7"], minor: ["V7", "IV", "bII"] };
/** The chords to offer when a song is written down. Minor keys use a major V so often that it stands with the usual ones. */
export const chordKeys = (mode) => ({
  usual: chordsInKey("C", mode).flatMap(({ numeral }) => (mode === "minor" && numeral === "v" ? ["v", "V"] : [numeral])), rest: REST[mode] ?? REST.major,
});
