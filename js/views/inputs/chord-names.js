// Chord symbols written one at a time under their numerals: letter, flat or sharp, type.
import { h, say } from "../../ui.js";
import { bed, big, marked } from "../../keys.js";
import { createInput, answerKey } from "./shared.js";
import { entry } from "./entry.js";
import { numeralFace } from "./numerals.js";
import { LETTERS } from "../../lib/note.js";

const WORDS = { m: "minor", "°": "diminished", "+": "augmented", 7: "seventh", maj7: "major seventh", m7: "minor seventh" };
const SIGNS = { "": "", b: " flat", bb: " double flat", "#": " sharp", "##": " double sharp" };
const parts = (symbol) => /^([A-G])(bb|##|b|#|)(.*)$/.exec(symbol).slice(1);

// "C#m" shown with its sign, and said as "C sharp minor".
function symbolFace(symbol) {
  const [letter, acc, quality] = parts(symbol);
  return h("span", null, h("span", { "aria-hidden": "true" }, say(symbol)), h("span", { class: "sr-only", text: `${letter}${SIGNS[acc]} ${WORDS[quality] ?? quality}`.trim() }));
}
// One step flatter or sharper, never past a double.
const bend = (step) => (symbol) => {
  const [letter, acc, quality] = parts(symbol);
  const next = Math.max(-2, Math.min(2, (acc[0] === "b" ? -acc.length : acc.length) + step));
  return letter + (next < 0 ? "b" : "#").repeat(Math.abs(next)) + quality;
};
// The same type again takes it off, which leaves a major chord.
const toggle = (q) => (symbol) => {
  const [letter, acc, quality] = parts(symbol);
  return letter + acc + (quality === q ? "" : q);
};

export function chordNames(pub, env) {
  const input = createInput(env, "chordNames"), { count } = pub.input, { numerals } = pub.show;
  const box = entry(input, { count, label: "Your chords", what: "chords", commit: (list) => input.done(list), draw: symbolFace, head: (i) => numeralFace(numerals[i]) });
  const letters = new Map([...LETTERS].map((l) => [l, answerKey(input, big(l), () => box.push(l), { data: { key: l } })]));
  const flat = answerKey(input, big("♭"), () => box.change(bend(-1)), { name: "flat" }), sharp = answerKey(input, big("♯"), () => box.change(bend(1)), { name: "sharp" });
  const types = new Map(pub.input.qualities.filter(Boolean).map((q) => [q, answerKey(input, big(q), () => box.change(toggle(q)), { name: WORDS[q] ?? q, data: { type: q } })]));
  const under = [flat, sharp, ...types.values(), box.undoKey];
  input.beds.append(bed(7, [...letters.values()], "letters"), bed(under.length, under, "row2"));
  input.stage.append(box.el);
  // "b" flattens the last chord when there is one; with nothing entered, or with Shift, it is B.
  input.keys((e) => {
    if (e.key === "b" && box.list.length) { flat.click(); return true; }
    if (e.key === "#") { sharp.click(); return true; }
    const type = types.get(e.key === "o" || e.key === "0" ? "°" : e.key);
    if (type) { type.click(); return true; }
    const letter = e.key.length === 1 && letters.get(e.key.toUpperCase());
    if (letter) { letter.click(); return true; }
    return box.key(e);
  });
  return {
    input, err: box.err,
    reveal: ({ given, result }) => ({ under: marked(result.notes.map((n, i) => ({ was: n.wanted, yours: given?.[i] ?? null, right: n.right }))) }),
  };
}
