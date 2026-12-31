// Note names, letter by letter.
import { h } from "../../ui.js";
import { createInput, button, markKey, srOnly } from "./shared.js";
import { entry, slotRow, show } from "./slots.js";
import { LETTERS } from "../../lib/note.js";

// One step flatter or sharper, never past a double.
const bend = (step) => (name) => {
  const acc = name.length - 1, now = name[1] === "b" ? -acc : acc;
  const next = Math.max(-2, Math.min(2, now + step));
  return name[0] + (next < 0 ? "b" : "#").repeat(Math.abs(next));
};

export function notes(pub, env) {
  const input = createInput(env, "notes"), { count, accidentals } = pub.input;
  const oneTap = count === 1 && !accidentals;
  const box = oneTap ? null : entry(input, count, "Your notes", (list) => input.done(list));
  const letters = new Map([...LETTERS].map((l) => [l, button(l, () => {
    if (box) return box.push(l);
    letters.get(l).setAttribute("aria-pressed", "true");
    input.done([l]);
  }, { cls: "answer-key" })]));
  const signs = accidentals ? [["b", -1, "Flat"], ["#", 1, "Sharp"]].map(([sign, step, word]) =>
    button([h("span", { "aria-hidden": "true" }, show(sign === "b" ? "♭" : "♯")), srOnly(word)], () => box.change(bend(step)), { cls: "answer-key" })) : [];
  input.el.append(...[
    box?.row,
    h("div", { class: "input-letters", role: "group", "aria-label": "Note names" }, [...letters.values()]),
    signs.length ? h("div", { class: "keys-two" }, signs) : null,
    // the one typing rule that can't be guessed; only shown where there is a keyboard
    accidentals ? h("p", { class: "input-hint", text: "Typing: b makes the last note flat. Shift+B is the note B." }) : null,
    box?.actions,
  ].filter(Boolean));
  // "b" flattens the last note when there is one; with nothing entered, or with Shift, it is B.
  input.keys((e) => {
    if (accidentals && e.key === "b" && box.list.length) { signs[0].click(); return true; }
    if (accidentals && e.key === "#") { signs[1].click(); return true; }
    const letter = e.key.length === 1 && letters.get(e.key.toUpperCase());
    if (letter) { letter.click(); return true; }
    return box ? box.key(e) : false;
  });
  return {
    input,
    reveal({ wanted, given, result }) {
      input.lock();
      if (oneTap || count === 1) {
        const mine = Array.isArray(given) ? given[0] : given;
        if (box) return box.row.mark([{ wanted: [wanted].flat()[0], given: mine ?? null, right: mine === [wanted].flat()[0] }]);
        const right = letters.get(wanted), key = letters.get(mine);
        if (key && key !== right) markKey(key, false, "your answer, wrong");
        if (right) markKey(right, true, key === right ? "your answer, right" : "right answer");
        return;
      }
      box.row.mark(wanted.map((w, i) => ({ wanted: w, given: given?.[i] ?? null, right: result?.notes?.[i]?.right ?? given?.[i] === w })));
    },
  };
}
