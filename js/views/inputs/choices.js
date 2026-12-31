// A few named answers.
import { h, noteText, plainMusic } from "../../ui.js";
import { createInput, button, markKey } from "./shared.js";

function face(option) {
  if (option.note) return noteText(plainMusic(`${option.note} ${option.mode ?? ""}`.trim()));
  if (option.notes) return noteText(plainMusic(option.notes.join(" ")));
  return noteText(plainMusic(option.label));
}

export function choices(pub, env) {
  const input = createInput(env, "choices"), { options, columns } = pub.input;
  const keys = options.map((o) => button(face(o), () => {
    keys.forEach((k) => k.setAttribute("aria-pressed", String(k === byId.get(o.id))));
    input.done(o.id);
  }, { cls: "answer-key", "aria-pressed": "false" }));
  const byId = new Map(options.map((o, i) => [o.id, keys[i]]));
  input.el.append(h("div", { class: "input-choices", role: "group", "aria-label": "Answers", "data-long": options.some((o) => o.notes), "data-columns": columns === 3 && options.length > 2 ? "3" : null }, keys));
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
