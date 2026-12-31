// Tap a rhythm back over the click.
import { h, icon } from "../../ui.js";
import { createInput, status, srOnly } from "./shared.js";
import { rhythmGrid } from "../draw/rhythm-grid.js";
import { s, path } from "../draw/svg.js";
import { createTaps } from "../../audio/taps.js";
import { patternOf, stepTimes, hits, countWords } from "../../lib/rhythm.js";

const EARLY = 0.15; // a tap this far ahead of the first beat still counts; so does one this far past the end
const ON_TIME = 30; // ms
const ARROWS = { early: "M19 12H5M11 6l-6 6 6 6", late: "M5 12h14M13 6l6 6-6 6" };
const arrow = (how) => s("svg", { class: "ico", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false" }, path(ARROWS[how]));
const ORDINAL = ["First", "Second", "Third", "Fourth"];

export function tap(pub, env) {
  const input = createInput(env, "tap"), { from, seconds, model } = pub.input;
  const pattern = pub.show.pattern ? patternOf(pub.show.pattern) : null;
  const grid = pattern ? rhythmGrid({ pattern, label: "The rhythm, with its count" }) : null;
  const said = status("Listen");
  const pad = h("button", { type: "button", class: "input-pad" }, h("span", { text: "Tap here" }), h("span", { class: "input-hint", text: "or Space or Enter" }));
  pad.style.setProperty("--pad-h", `${Math.round(innerHeight * 0.42)}px`);
  const marks = h("div", { class: "input-taps" });
  input.el.append(...[said, grid, pad, marks].filter(Boolean));

  const taps = createTaps({ target: pad, toAudioTime: env.sound.toAudioTime, latencyMs: env.latencyMs });
  let flash = 0, stopClock = null, frame = 0;
  taps.onTap(() => {
    pad.setAttribute("data-flash", "");
    clearTimeout(flash);
    flash = setTimeout(() => pad.removeAttribute("data-flash"), 100);
  });
  const times = pattern ? stepTimes(pattern) : [];
  const length = times.at(-1);
  const stepAt = (t) => { let i = 0; while (i + 2 < times.length && times[i + 1] <= t + 1e-6) i++; return i; };

  function halt() {
    stopClock?.();
    cancelAnimationFrame(frame);
    stopClock = null;
    grid?.setStep(null);
    pad.removeAttribute("data-flash");
    clearTimeout(flash);
  }
  input.onLock(() => { halt(); taps.stop(); });
  input.onDestroy(() => { halt(); taps.destroy(); });

  function start(handle) {
    if (!handle || input.locked) return;
    halt();
    const zero = handle.startTime;
    taps.stop();
    taps.start();
    said.say("Listen");
    function move() {
      const t = env.sound.now() - zero;
      let step = null;
      if (grid && t >= model[0] && t < model[1]) step = stepAt(t - model[0]);
      else if (grid && t >= from && t < seconds) step = stepAt((t - from) % length);
      grid?.setStep(step);
      frame = requestAnimationFrame(move);
    }
    if (grid) move();
    stopClock = input.every(20, () => {
      const t = env.sound.now() - zero;
      said.say(t >= from - EARLY ? "Your turn" : "Listen");
      // a late tap is reported late by the device's latency, so wait that much longer
      if (t < seconds + EARLY + (env.latencyMs ?? 0) / 1000) return;
      const given = taps.stop().map((at) => at - zero).filter((at) => at >= from - EARLY && at <= seconds + EARLY);
      said.say("");
      input.done(given);
    });
  }

  function reveal({ result }) {
    input.lock();
    pad.hidden = true;
    said.say("");
    const t = result?.taps;
    if (!t) return;
    const own = pattern ? hits(pattern) : null, words = pattern ? countWords(pattern) : null;
    const per = own?.length ?? t.steps.length;
    const rows = [];
    for (let r = 0; r * per < t.steps.length; r++) {
      const chips = t.steps.slice(r * per, (r + 1) * per).map((ms, i) => {
        const how = ms === null ? "missed" : Math.abs(ms) < ON_TIME ? "on time" : ms < 0 ? "early" : "late";
        const bars = own && pattern.bars > 1 ? `bar ${Math.floor(own[i].step / (pattern.beatsPerBar * pattern.stepsPerBeat)) + 1}, ` : "";
        return h("li", { class: "input-chip", "data-mark": ms === null ? "wrong" : "right", "data-timing": how },
          h("b", null, srOnly(`${bars}count `), words ? words[own[i].step] : String(i + 1)),
          ARROWS[how] ? arrow(how) : icon(ms === null ? "close" : "check"),
          h("span", { text: how }));
      });
      const many = t.steps.length > per;
      const name = `${ORDINAL[r] ?? "Next"} time`;
      rows.push(many ? h("p", { class: "input-ask", text: name }) : null, h("ol", { class: "input-chips", "aria-label": many ? name : "Your taps" }, chips));
    }
    const extra = t.extra.length;
    marks.replaceChildren(...[...rows, extra ? h("p", { text: `${extra} extra ${extra === 1 ? "tap" : "taps"}` }) : null].filter(Boolean));
  }
  return { input, start, reveal };
}
