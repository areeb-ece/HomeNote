// Scale numbers on a keypad.
import { h } from "../../ui.js";
import { createInput, button, markKey, status } from "./shared.js";
import { entry, show } from "./slots.js";

const order = (d) => Number(d.replace(/\D/g, "")) * 3 + (d.startsWith("b") ? -1 : d.startsWith("#") ? 1 : 0);
const SIGN = { b: "b", "-": "b", "#": "#", "=": "#" };

// Answering opens waitSec into the sound: until then the keys are shut, and a bar runs down
// through the last gapSec of it, which are silent.
function waiting(input, env, { waitSec, gapSec = waitSec }, pad) {
  const keys = [...pad.children];
  const line = status("Hold it in your head"), bar = h("div", { class: "time-bar", "aria-hidden": "true", hidden: true });
  for (const k of keys) k.setAttribute("aria-disabled", "true");
  pad.setAttribute("data-waiting", "");
  let stop = null;
  const wait = {
    line, bar, on: true,
    end(words) {
      stop?.();
      bar.hidden = true;
      line.say(words);
      wait.on = false;
    },
    start(handle) {
      // a second start, or none, must not shut what is already open
      if (!handle || !wait.on || input.locked) return;
      stop?.();
      stop = input.every(100, () => {
        const left = handle.startTime + waitSec - env.sound.now();
        if (left <= 0) {
          for (const k of keys) k.removeAttribute("aria-disabled");
          pad.removeAttribute("data-waiting");
          wait.end("Your turn");
          return;
        }
        bar.hidden = left > gapSec;
        bar.style.setProperty("--time", `${Math.round((left / gapSec) * 100)}%`);
      });
    },
  };
  return wait;
}

export function degrees(pub, env) {
  const input = createInput(env, "degrees"), { count } = pub.input;
  const options = [...pub.input.options].sort((a, b) => order(a) - order(b));
  const box = count ? entry(input, count, "Your numbers", (list) => input.done(list)) : null;
  const keys = new Map(options.map((d) => [d, button(show(d), () => {
    if (box) return box.push(d);
    keys.get(d).setAttribute("aria-pressed", "true");
    input.done(d);
  }, { cls: "answer-key" })]));
  const pad = h("div", { class: "input-keypad", role: "group", "aria-label": "Numbers" }, [...keys.values()]);
  const wait = pub.input.waitSec ? waiting(input, env, pub.input, pad) : null;
  input.el.append(...[wait?.line, wait?.bar, box?.row, pad, box?.actions].filter(Boolean));
  let sign = "";
  input.keys((e) => {
    if (wait?.on && (SIGN[e.key] || /^[0-9]$/.test(e.key))) return true;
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
    start: wait?.start,
    reveal({ wanted, given }) {
      input.lock();
      wait?.end("");
      if (box) return box.row.mark(wanted.map((w, i) => ({ wanted: w, given: given?.[i] ?? null, right: given?.[i] === w })));
      const right = keys.get(wanted), mine = keys.get(given);
      if (mine && mine !== right) markKey(mine, false, "your answer, wrong");
      if (right) markKey(right, true, mine === right ? "your answer, right" : "right answer");
    },
  };
}
