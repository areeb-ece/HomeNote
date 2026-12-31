// Scale numbers on a keypad.
import { h } from "../../ui.js";
import { createInput, button, markKey } from "./shared.js";
import { entry, show } from "./slots.js";

const order = (d) => Number(d.replace(/\D/g, "")) * 3 + (d.startsWith("b") ? -1 : d.startsWith("#") ? 1 : 0);
const SIGN = { b: "b", "-": "b", "#": "#", "=": "#" };

export function degrees(pub, env) {
  const input = createInput(env, "degrees"), { count } = pub.input;
  const options = [...pub.input.options].sort((a, b) => order(a) - order(b));
  const box = count ? entry(input, count, "Your numbers", (list) => input.done(list)) : null;
  const keys = new Map(options.map((d) => [d, button(show(d), () => {
    if (box) return box.push(d);
    keys.get(d).setAttribute("aria-pressed", "true");
    input.done(d);
  }, { cls: "answer-key" })]));
  input.el.append(...[box?.row, h("div", { class: "input-keypad", role: "group", "aria-label": "Numbers" }, [...keys.values()]), box?.actions].filter(Boolean));
  let sign = "";
  input.keys((e) => {
    if (SIGN[e.key]) { sign = SIGN[e.key]; return true; }
    if (/^[0-9]$/.test(e.key)) {
      const b = keys.get(sign + e.key);
      sign = "";
      b?.click();
      return !!b;
    }
    if (e.key !== "Shift") sign = "";
    return box ? box.key(e) : false;
  });
  return {
    input,
    reveal({ wanted, given }) {
      input.lock();
      if (box) return box.row.mark(wanted.map((w, i) => ({ wanted: w, given: given?.[i] ?? null, right: given?.[i] === w })));
      const right = keys.get(wanted), mine = keys.get(given);
      if (mine && mine !== right) markKey(mine, false, "your answer, wrong");
      if (right) markKey(right, true, mine === right ? "your answer, right" : "right answer");
    },
  };
}
