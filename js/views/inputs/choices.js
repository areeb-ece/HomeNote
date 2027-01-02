// A few named answers, or a few drawn rhythms.
import { h } from "../../ui.js";
import { bed, marked, row } from "../../keys.js";
import { rhythmGrid } from "../draw/rhythm-grid.js";
import { countWords } from "../../lib/rhythm.js";
import { createInput, answerKey } from "./shared.js";

// What a drawn rhythm sounds like in words, so it can be chosen without seeing it.
function counts(pattern) {
  const spoken = countWords(pattern), perBar = pattern.beatsPerBar * pattern.stepsPerBeat;
  return Array.from({ length: pattern.bars }, (_, b) => {
    const hits = [...pattern.steps].flatMap((c, i) => (Math.floor(i / perBar) === b && /[Xxg]/.test(c) ? [spoken[i] + (c === "X" ? " accented" : c === "g" ? " soft" : "")] : []));
    return `${pattern.bars > 1 ? `bar ${b + 1}: ` : ""}${hits.join(", ") || "nothing"}`;
  }).join("; ");
}
const nameOf = (o) => (o.note ? `${o.note} ${o.mode ?? ""}`.trim() : o.notes ? o.notes.join(" ") : o.label);

export function choices(pub, env) {
  const input = createInput(env, "choices"), { options } = pub.input, drawn = options.some((o) => o.rhythm);
  const face = (o, i) => (o.rhythm ? rhythmGrid({ pattern: o.rhythm, label: `Choice ${i + 1}: hits on ${counts(o.rhythm)}` }) : nameOf(o));
  const keys = options.map((o, i) => answerKey(input, face(o, i), () => input.done(o.id), { kind: o.rhythm ? "drawn" : undefined, data: { choice: o.id } }));
  // Lists of notes and drawn rhythms need the whole width.
  input.beds.append(drawn || options.some((o) => o.notes) ? bed(1, keys) : row(keys));
  input.keys((e) => {
    const b = /^[1-9]$/.test(e.key) && keys[+e.key - 1];
    if (b) b.click();
    return !!b;
  });
  const of = (id) => options.find((o) => o.id === id);
  return {
    input,
    reveal({ wanted, given, result }) {
      const right = of(wanted), mine = of(given);
      if (drawn) {
        const pic = (o, label) => h("figure", { class: "example" }, label && h("figcaption", { class: "cap", text: label }), rhythmGrid({ pattern: o.rhythm, label: `${label ?? "The rhythm"}: hits on ${counts(o.rhythm)}` }));
        return { under: h("div", { class: "pad" }, pic(right, mine && mine !== right ? "it was" : null), mine && mine !== right ? pic(mine, "yours") : null) };
      }
      if (!right || result.right || !mine) return right && !result.right ? { under: marked([{ was: nameOf(right), yours: null, right: false }], { size: "words", single: true }) } : {};
      return { under: marked([{ was: nameOf(right), yours: nameOf(mine), right: false }], { size: "words" }) };
    },
  };
}
