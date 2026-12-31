// The course data writes accidentals in ascii ("Bb", "F#m", "bVI"). These turn them into
// signs for the screen, and split a sentence so the signs can be drawn and spoken. Pure.

const SIGN = { b: "♭", bb: "𝄫", "#": "♯", "##": "𝄪" };
/** Each sign and the word a screen reader says for it. */
export const SIGN_WORDS = { "♭": "flat", "♯": "sharp", "♮": "natural", "𝄫": "double flat", "𝄪": "double sharp" };

// What may follow a chord name or numeral: quality words, extensions, altered notes,
// an octave. Anything else means the letters were an ordinary word.
const SUFFIX = String.raw`(?:maj|min|dim|aug|sus|add|m|M|°|º|ø|Δ|\+|\d|(?:bb|##|b|#)(?=\d))*`;
const END = String.raw`(?![\p{L}\p{N}#])`;

// A note name: a capital A to G and its accidental, standing on its own.
const NOTE = new RegExp(String.raw`(?<![\p{L}\p{N}#])([A-G])(bb|##|b|#)(?=(${SUFFIX})${END})`, "gu");
// An accidental before a degree (3, 4, 13) or a Roman numeral (VI, ii). A lone lower-case
// i or v is left alone, so "bi" never changes.
const NUMERAL = String.raw`(?:VII|VI|V|IV|III|II|I|vii|vi|iv|iii|ii|1[13]|[1-79])`;
const DEGREE = new RegExp(String.raw`(?<![\p{L}\p{N}#])(bb|##|b|#)(?=${NUMERAL}${SUFFIX}${END})`, "gu");
// Altered notes inside a chord name, such as the b5 of "Bm7b5" or the #9 of "C7#9".
const CHORD = new RegExp(String.raw`(?<![\p{L}\p{N}])([A-G](?:bb|##|b|#)?${SUFFIX})${END}`, "gu");
const ALTERED = /(bb|##|b|#)(?=\d)/g;
// The same suffix written without a root: "often written m7b5".
const BARE = /(?<![\p{L}\p{N}])(m7|7)(b|#)(?=(?:5|9|11|13)(?![\p{L}\p{N}]))/gu;

/** The same text with ♭ ♯ 𝄫 𝄪 where ascii accidentals were. Ordinary words are untouched. */
export function plainMusic(text) {
  return String(text)
    .replace(CHORD, (chord) => chord.replace(ALTERED, (acc, _, at) => (at > 1 ? SIGN[acc] : acc)))
    .replace(BARE, (_, head, acc) => head + SIGN[acc])
    .replace(NOTE, (_, letter, acc) => letter + SIGN[acc])
    .replace(DEGREE, (acc) => SIGN[acc]);
}

/**
 * A sentence in pieces: { text } as written, or { sign, word } for an accidental. The word
 * carries the spaces it needs to read well: "E♭ major" → "E flat major", "♭3" → "flat 3".
 */
export function musicParts(text) {
  const bits = String(text).split(/([♭♯♮𝄫𝄪])/u);
  const out = [];
  bits.forEach((bit, i) => {
    if (i % 2 === 0) { if (bit) out.push({ text: bit }); return; }
    const before = bits.slice(0, i).join("");
    const lead = /[^\s([{\/-]$/u.test(before) ? " " : "";
    const trail = /^[\p{L}\p{N}]/u.test(bits[i + 1]) ? " " : "";
    out.push({ sign: bit, word: lead + SIGN_WORDS[bit] + trail });
  });
  return out;
}

/** The sentence as a screen reader should hear it. */
export const spokenMusic = (text) => musicParts(text).map((p) => p.text ?? p.word).join("");
