// Roman numerals on a keypad, one for each chord of a loop.
import { h } from "../../ui.js";
import { createInput, button, srOnly } from "./shared.js";
import { entry, show } from "./slots.js";
import { parseNumeral, showNumeral, sayNumeral } from "../../lib/numeral.js";

/** A numeral as it is written, with its raised figures, and said in words. */
export function numeralFace(numeral) {
  return h("span", { class: "input-numeral" },
    h("span", { "aria-hidden": "true" }, showNumeral(numeral).map((p) => (p.sup ? h("sup", null, show(p.text)) : show(p.text)))),
    srOnly(sayNumeral(numeral)));
}

// Scale order: by number, then flat before plain, then inversion. Borrowed dominants come last.
function order(numeral) {
  const { acc, n, bass, of } = parseNumeral(numeral);
  const at = of == null ? { n, acc } : parseNumeral(of);
  return (of == null ? 0 : 1000) + at.n * 100 + (at.acc + 1) * 10 + bass;
}

export function numerals(pub, env) {
  const input = createInput(env, "numerals"), { count } = pub.input;
  const options = [...pub.input.options].sort((a, b) => order(a) - order(b));
  const box = entry(input, count, "Your numerals", (list) => input.done(list), { draw: numeralFace, wrap: true });
  const keys = options.map((o) => button(numeralFace(o), () => box.push(o), { cls: "answer-key" }));
  input.el.append(box.row, h("div", { class: "input-keypad", role: "group", "aria-label": "Numerals" }, keys), box.actions);
  input.keys((e) => {
    if (/^[1-7]$/.test(e.key)) {
      const at = options.findIndex((o) => parseNumeral(o).n === +e.key);
      keys[at]?.click();
      return at >= 0;
    }
    return box.key(e);
  });
  return {
    input,
    reveal({ wanted, given, result }) {
      input.lock();
      box.row.mark(wanted.map((w, i) => ({ wanted: w, given: given?.[i] ?? null, right: result?.notes?.[i]?.right ?? given?.[i] === w })));
    },
  };
}
