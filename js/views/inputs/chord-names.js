// Chord symbols written one at a time under their numerals: letter, flat or sharp, type.
import { h } from "../../ui.js";
import { createInput, button, srOnly } from "./shared.js";
import { entry, show } from "./slots.js";
import { numeralFace } from "./numerals.js";
import { LETTERS } from "../../lib/note.js";

const WORDS = { m: "minor", "°": "diminished", "+": "augmented", 7: "seventh", maj7: "major seventh", m7: "minor seventh" };
const SIGNS = { "": "", b: " flat", bb: " double flat", "#": " sharp", "##": " double sharp" };
const parts = (symbol) => /^([A-G])(bb|##|b|#|)(.*)$/.exec(symbol).slice(1);

// "C#m" drawn with its sign, and said as "C sharp minor".
function symbolFace(symbol) {
  const [letter, acc, quality] = parts(symbol);
  return h("span", null,
    h("span", { "aria-hidden": "true" }, show(symbol)),
    srOnly(`${letter}${SIGNS[acc]} ${WORDS[quality] ?? quality}`.trim()));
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
  const box = entry(input, count, "Your chords", (list) => input.done(list), {
    draw: symbolFace, wrap: true, head: (i) => h("span", { class: "input-cap" }, numeralFace(numerals[i])),
  });
  const letters = new Map([...LETTERS].map((l) => [l, button(l, () => box.push(l), { cls: "answer-key" })]));
  const [flat, sharp] = [["♭", -1, "Flat"], ["♯", 1, "Sharp"]].map(([sign, step, word]) =>
    button([h("span", { "aria-hidden": "true" }, show(sign)), srOnly(word)], () => box.change(bend(step)), { cls: "answer-key" }));
  const types = new Map(pub.input.qualities.filter(Boolean).map((q) =>
    [q, button([h("span", { "aria-hidden": "true" }, q), h("small", null, WORDS[q] ?? q)], () => box.change(toggle(q)), { cls: "answer-key input-type" })]));
  input.el.append(box.row,
    h("div", { class: "input-letters", role: "group", "aria-label": "Note names" }, [...letters.values()]),
    h("div", { class: "input-signs", role: "group", "aria-label": "Sharp, flat and chord type" }, flat, sharp, [...types.values()]),
    h("p", { class: "input-hint", text: "Typing: b makes the last chord flat, Shift+B is the note B. m is minor, o is diminished." }),
    box.actions);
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
    input,
    reveal({ given, result }) {
      input.lock();
      box.row.mark(result.notes.map((n, i) => ({ wanted: n.wanted, given: given?.[i] ?? null, right: n.right })));
    },
  };
}
