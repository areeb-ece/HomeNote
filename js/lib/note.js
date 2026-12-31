// A note is a letter, an accidental and, when it has a place, an octave. Everywhere in the
// engine it is written as text: "Eb4" sounds, "Eb" is only a name. Spelling is part of the
// answer, so nothing here ever turns a number back into a name without being told the letter.

export const LETTERS = "CDEFGAB";
const HALF = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NOTE = /^([A-G])(##|#|bb|b|)(-?\d+)?$/;
const mod = (n, m) => ((n % m) + m) % m;

/** "Eb4" → { letter: "E", acc: -1, octave: 4 }. octave is null for a bare name. */
export function parseNote(text) {
  const m = NOTE.exec(text);
  if (!m) throw new RangeError(`"${text}" is not a note`);
  return { letter: m[1], acc: m[2].startsWith("b") ? -m[2].length : m[2].length, octave: m[3] == null ? null : +m[3] };
}
/** The same three parts back to text. More than two accidentals has no name here. */
export function formatNote({ letter, acc, octave = null }) {
  if (Math.abs(acc) > 2) throw new RangeError(`${letter} with ${acc} half steps has no spelling`);
  return letter + (acc < 0 ? "b".repeat(-acc) : "#".repeat(acc)) + (octave ?? "");
}
/** The name without its octave. */
export const nameOf = (note) => { const n = parseNote(note); return formatNote({ ...n, octave: null }); };
export const octaveOf = (note) => parseNote(note).octave;

/** Half steps above C, 0 to 11. */
export const pitchClass = (note) => { const { letter, acc } = parseNote(note); return mod(HALF[letter] + acc, 12); };
/** MIDI number. The octave belongs to the letter, so Cb4 is 59, the same as B3. */
export function midi(note) {
  const { letter, acc, octave } = parseNote(note);
  if (octave == null) throw new RangeError(`"${note}" has no octave`);
  return 12 * (octave + 1) + HALF[letter] + acc;
}
export const midiToHz = (m) => 440 * 2 ** ((m - 69) / 12);
export const hz = (note) => midiToHz(midi(note));
/** Distance from one frequency to another in cents, up is positive. */
export const cents = (from, to) => 1200 * Math.log2(to / from);

/**
 * The note `letters` letter names above this one that is `half` half steps away. Going down,
 * both are negative. This is the only way the engine makes one note from another.
 */
export function shift(note, letters, half) {
  const n = parseNote(note), i = LETTERS.indexOf(n.letter) + letters;
  const letter = LETTERS[mod(i, 7)], up = Math.floor(i / 7);
  const acc = HALF[n.letter] + n.acc + half - (HALF[letter] + 12 * up);
  return formatNote({ letter, acc, octave: n.octave == null ? null : n.octave + up });
}
/** A bare name placed at the lowest octave whose MIDI number is at least `low`. */
export function placeAbove(name, low) {
  for (let o = -1; ; o++) if (midi(name + o) >= low) return name + o;
}

const SIGN = { "-2": "𝄫", "-1": "♭", 0: "", 1: "♯", 2: "𝄪" };
const WORD = { "-2": " double flat", "-1": " flat", 0: "", 1: " sharp", 2: " double sharp" };
/** For the screen: "E♭". Octaves are left out unless asked for. */
export const showNote = (note, withOctave = false) => { const n = parseNote(note); return n.letter + SIGN[n.acc] + (withOctave && n.octave != null ? n.octave : ""); };
/** For a screen reader: "E flat". */
export const sayNote = (note, withOctave = false) => { const n = parseNote(note); return n.letter + WORD[n.acc] + (withOctave && n.octave != null ? " " + n.octave : ""); };
