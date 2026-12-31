// Numbers sung along with a marker, over the held home note.
import { h } from "../../ui.js";
import { createInput, status, srOnly, micLevel, markOn } from "./shared.js";
import { byEar, selfKeys, revealSelf } from "./sing.js";
import { show } from "./slots.js";
import { median } from "../../lib/listen/track.js";

const LAG = 0.043, AFTER = 0.3;

export function singAlong(pub, env) {
  const input = createInput(env, "singAlong"), { steps } = pub.input;
  // Without headphones the drone reaches the mic. It is the home note, which is often one of
  // the numbers asked for, so ignoring its pitch would throw away right notes too: the person
  // marks themselves instead.
  const heard = env.mic && env.settings.headphones !== false ? env.mic : null;
  const cells = steps.map((s) => h("li", { class: "input-slot", "data-filled": true }, show(s.degree)));
  const row = h("ol", { class: "input-slots input-along", "aria-label": "Numbers to sing", vars: { "--n": String(steps.length) } }, cells);
  const said = status(), box = h("div", { class: "input-body" });
  const level = heard ? micLevel(heard) : null;
  input.el.append(...[row, level, said, box].filter(Boolean));
  selfKeys(input);
  let stopClock = null, stopMic = null, frames = [];

  function quit() {
    stopClock?.();
    stopMic?.();
    stopClock = stopMic = null;
    for (const c of cells) c.removeAttribute("aria-current");
  }
  const dropLevel = () => { level?.destroy(); level?.remove(); };
  input.onLock(() => { quit(); dropLevel(); });
  input.onDestroy(() => { quit(); dropLevel(); });

  function finish(zero) {
    quit();
    if (!heard) return byEar(input, env, box, true);
    const notes = steps.map((s) => {
      const from = zero + s.t + s.dur * 0.2, to = zero + s.t + s.dur * 0.8;
      const clear = frames.filter((f) => f.t - LAG >= from && f.t - LAG <= to);
      return clear.length < 3 ? null : { hz: median(clear.map((f) => f.hz)), ms: Math.round((clear.at(-1).t - clear[0].t) * 1000) };
    });
    // a note that couldn't be heard is never marked as a wrong one
    if (notes.some((n) => !n)) {
      dropLevel();
      said.say("I couldn't hear every note. Mark yourself instead.");
      return byEar(input, env, box, true);
    }
    input.done({ notes });
  }

  return {
    input,
    start(handle) {
      if (!handle || input.locked) return;
      quit();
      box.replaceChildren();
      said.say("");
      frames = [];
      const zero = handle.startTime, end = steps.at(-1).t + steps.at(-1).dur;
      if (heard) stopMic = input.listen((f) => { if (f.hz > 0 && f.clarity >= 0.9 && !(f.db < -50)) frames.push({ t: f.t, hz: f.hz }); });
      stopClock = input.every(30, () => {
        const t = env.sound.now() - zero;
        cells.forEach((c, i) => {
          if (t >= steps[i].t && t < steps[i].t + steps[i].dur) c.setAttribute("aria-current", "step");
          else c.removeAttribute("aria-current");
        });
        if (t >= end + AFTER) finish(zero);
      });
    },
    reveal({ given, result }) {
      input.lock();
      if (given?.self) return revealSelf(input, given, result);
      result?.notes?.forEach((n, i) => {
        markOn(cells[i], n.right);
        if (!n.right && n.cents != null) cells[i].append(h("span", { class: "input-was", text: n.cents > 0 ? "high" : "low" }));
      });
    },
  };
}
