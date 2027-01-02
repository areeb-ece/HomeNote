// Roman numerals, one for each chord of a loop.
import { h, say } from "../../ui.js";
import { bed, marked, row } from "../../keys.js";
import { createInput, answerKey } from "./shared.js";
import { entry } from "./entry.js";
import { parseNumeral, showNumeral, sayNumeral } from "../../lib/numeral.js";

/** A numeral on one line at one size, and said in words. */
export const numeralFace = (numeral) => h("span", { class: "numeral" }, h("span", { "aria-hidden": "true" }, say(showNumeral(numeral).map((p) => p.text).join(""))), h("span", { class: "sr-only", text: sayNumeral(numeral) }));
/** The same as plain text, for a marked row. */
export const numeralText = (numeral) => showNumeral(numeral).map((p) => p.text).join("");

// Scale order: by number, then flat before plain, then inversion. Borrowed dominants come last.
export function numeralOrder(numeral) {
  const { acc, n, bass, of } = parseNumeral(numeral);
  const at = of == null ? { n, acc } : parseNumeral(of);
  return (of == null ? 0 : 1000) + at.n * 100 + (at.acc + 1) * 10 + bass;
}

export function numerals(pub, env) {
  const input = createInput(env, "numerals"), { count } = pub.input;
  const options = [...pub.input.options].sort((a, b) => numeralOrder(a) - numeralOrder(b));
  const box = entry(input, { count, label: "Your numerals", what: "chords", commit: (list) => input.done(list), draw: numeralFace, head: pub.show.symbols ? (i) => say(pub.show.symbols[i]) : null });
  const keys = options.map((o) => answerKey(input, h("b", null, numeralFace(o)), () => box.push(o), { data: { key: o } }));
  const extra = [env.replayKey?.(), box.undoKey].filter(Boolean);
  input.beds.append(keys.length === 7 ? bed(7, keys, "letters romans") : row(keys), bed(extra.length, extra, "row2"));
  input.stage.append(box.el);
  input.keys((e) => {
    if (/^[1-7]$/.test(e.key)) {
      const at = options.findIndex((o) => parseNumeral(o).n === +e.key);
      keys[at]?.click();
      return at >= 0;
    }
    return box.key(e);
  });
  return {
    input, err: box.err,
    reveal: ({ wanted, given, result }) => ({ under: marked(wanted.map((w, i) => ({ was: numeralText(w), yours: given?.[i] == null ? null : numeralText(given[i]), right: result?.notes?.[i]?.right ?? given?.[i] === w }))) }),
  };
}
