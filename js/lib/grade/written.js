// Marks a written answer against words in order. In the expected text, "|" joins spellings
// that are both right and "?" ends a word that may be left out ("A|A7", "major?").
import { pitchClass } from "../note.js";

const NOISE = new Set(["and", "to", "the", "with", "then", "bar", "bars", "note", "notes", "beat", "beats", "count", "counts", "of", "row", "only"]);
const ORDINAL = { "1st": "first", "2nd": "second", "3rd": "third", "4th": "fourth", "5th": "fifth", "6th": "sixth", "7th": "seventh", "8th": "octave" };
const CHORD = /^([A-G](?:bb|##|b|#)?)([^/]*)(?:\/(.+))?$/;
const ROMAN = /^[b#]?(?:[IV]+|[iv]+)(?:°|ø7|7|maj7)?$/;

/** What was typed, as words: signs to ascii, punctuation gone, "dim" and "°" the same. */
export function words(text) {
  return String(text).replace(/𝄫/g, "bb").replace(/𝄪/g, "##").replace(/♭/g, "b").replace(/♯/g, "#").replace(/º/g, "°")
    .split(/[\s,;.:&]+|(?<=\w)-(?=[A-Ga-g][b#]?)/).filter(Boolean).filter((w) => !NOISE.has(w.toLowerCase()));
}
const chordForm = (w) => w.replace(/(?<=^[A-G](?:bb|##|b|#)?)(?:dim(?!\d)|o(?!\w))/, "°").replace(/(?<=^[A-G](?:bb|##|b|#)?)(?:min|-)/, "m").replace(/M7$/, "maj7");
/** Typed on a phone, "f#m" means "F#m". Numerals keep their case, because there it carries meaning. */
const noteForm = (w) => chordForm(w[0].toUpperCase() + w.slice(1).replace(/\/([a-g])/, (_, l) => "/" + l.toUpperCase()));

function same(want, given) {
  if (ROMAN.test(want)) return want === given.replace(/o$/, "°");
  if (CHORD.test(want) && want.length < 9 && !/^[A-G][a-z]{2,}$/.test(want)) return want === noteForm(given);
  const g = given.toLowerCase();
  return want.toLowerCase() === (ORDINAL[g] ?? g);
}
/** The same sound under another name, such as G# for Ab. */
function sameSound(want, given) {
  const a = CHORD.exec(want), b = CHORD.exec(noteForm(given));
  if (!a || !b || a[2] !== b[2] || !a[3] !== !b[3]) return false;
  try { return pitchClass(a[1]) === pitchClass(b[1]) && (!a[3] || pitchClass(a[3]) === pitchClass(b[3])); } catch { return false; }
}

/**
 * @param {string} check the expected words
 * @param {string} text what was typed
 * @returns {{ right: boolean, spelling: boolean, parts: { wanted: string, given: string|null, right: boolean, spelling: boolean }[], extra: string[] }}
 *   spelling: everything sounds right, and at least one name is wrong
 */
export function gradeWritten(check, text, opts = {}) {
  // The answer as typed first; then without what the person put in brackets ("C major (bVI)")
  // and, where no note is asked for, without the article "a", which otherwise reads as the note A.
  const noNotes = check.split(" ").every((w) => w.replace(/\?$/, "").split("|").every((x) => !CHORD.test(x)));
  const bare = String(text).replace(/\([^)]*\)/g, " ");
  const typed = gradeWords(check, words(String(text).replace(/[()]/g, " ")), opts);
  if (typed.right) return typed;
  const other = gradeWords(check, words(bare).filter((w) => !noNotes || !/^an?$/i.test(w)), opts);
  return other.right ? other : typed;
}
function gradeWords(check, given, { anyOrder = false }) {
  const want = check.split(" ").map((w) => ({ optional: w.endsWith("?"), any: w.replace(/\?$/, "").split("|") }));
  const parts = [];
  if (anyOrder) {
    const left = [...given];
    const take = (test) => { const i = left.findIndex(test); return i < 0 ? null : left.splice(i, 1)[0]; };
    const exact = want.map((w) => take((g) => w.any.some((x) => same(x, g))));
    want.forEach((w, i) => {
      const near = exact[i] == null ? take((g) => w.any.some((x) => sameSound(x, g))) : null;
      if (exact[i] == null && near == null && w.optional) return;
      parts.push({ wanted: w.any[0], given: exact[i] ?? near, right: exact[i] != null, spelling: near != null });
    });
    for (const p of parts) if (p.given == null && left.length) p.given = left.shift();
    return result(parts, left);
  }
  let i = 0;
  for (const w of want) {
    const g = given[i], right = g != null && w.any.some((x) => same(x, g));
    if (w.optional && !right) continue;
    parts.push({ wanted: w.any[0], given: g ?? null, right, spelling: !right && g != null && w.any.some((x) => sameSound(x, g)) });
    i++;
    // "A or A7": both names were asked about in one word, and both are right
    while (right && /^or$/i.test(given[i] ?? "") && given[i + 1] != null && w.any.some((x) => same(x, given[i + 1]))) i += 2;
  }
  return result(parts, given.slice(i));
}
const result = (parts, extra) => {
  const right = !extra.length && parts.every((p) => p.right);
  return { right, spelling: !right && !extra.length && parts.every((p) => p.right || p.spelling), parts, extra };
};
