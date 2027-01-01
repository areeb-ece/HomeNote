// A few named answers, or a few drawn rhythms.
import { h, noteText, plainMusic } from "../../ui.js";
import { rhythmGrid } from "../draw/rhythm-grid.js";
import { countWords } from "../../lib/rhythm.js";
import { createInput, button, markKey } from "./shared.js";

// What a drawn rhythm sounds like in words, so it can be chosen without seeing it.
function counts(pattern) {
  const words = countWords(pattern), perBar = pattern.beatsPerBar * pattern.stepsPerBeat;
  return Array.from({ length: pattern.bars }, (_, b) => {
    const hits = [...pattern.steps].flatMap((c, i) => (Math.floor(i / perBar) === b && /[Xxg]/.test(c) ? [words[i] + (c === "X" ? " accented" : c === "g" ? " soft" : "")] : []));
    return `${pattern.bars > 1 ? `bar ${b + 1}: ` : ""}${hits.join(", ") || "nothing"}`;
  }).join("; ");
}

function face(option, i) {
  if (option.rhythm) return [h("span", { class: "input-hint", "aria-hidden": "true", text: String(i + 1) }), rhythmGrid({ pattern: option.rhythm, label: `Choice ${i + 1}: hits on ${counts(option.rhythm)}` })];
  if (option.note) return noteText(plainMusic(`${option.note} ${option.mode ?? ""}`.trim()));
  if (option.notes) return noteText(plainMusic(option.notes.join(" ")));
  return noteText(plainMusic(option.label));
}

export function choices(pub, env) {
  const input = createInput(env, "choices"), { options, columns } = pub.input;
  const keys = options.map((o, i) => button(face(o, i), () => {
    keys.forEach((k) => k.setAttribute("aria-pressed", String(k === byId.get(o.id))));
    input.done(o.id);
  }, { cls: "answer-key", "aria-pressed": "false" }));
  const byId = new Map(options.map((o, i) => [o.id, keys[i]]));
  input.el.append(h("div", { class: "input-choices", role: "group", "aria-label": "Answers", "data-long": options.some((o) => o.notes), "data-rhythm": options.some((o) => o.rhythm), "data-columns": columns === 3 && options.length > 2 ? "3" : null }, keys));
  input.keys((e) => {
    const b = /^[1-9]$/.test(e.key) && keys[+e.key - 1];
    if (b) b.click();
    return !!b;
  });
  return {
    reveal({ wanted, given }) {
      input.lock();
      const right = byId.get(wanted), mine = byId.get(given);
      if (mine && mine !== right) markKey(mine, false, "your answer, wrong");
      if (right) markKey(right, true, mine === right ? "your answer, right" : "right answer");
    },
    input,
  };
}
