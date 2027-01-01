// Listen, and tap each time you hear it. Nothing on screen says where in the music you are.
import { h, icon } from "../../ui.js";
import { say } from "../bits.js";
import { createInput, status, srOnly } from "./shared.js";
import { createTaps } from "../../audio/taps.js";
import { showNumeral, sayNumeral } from "../../lib/numeral.js";

const EARLY = 0.15; // as tap.js: a tap this close to either end still counts
const PER_ROW = 4;

const at = (el, share) => { el.style.setProperty("--at", `${(Math.min(1, Math.max(0, share)) * 100).toFixed(2)}%`); return el; };
const numeral = (text) => h("span", { class: "numeral" }, h("span", { "aria-hidden": "true" }, showNumeral(text).map((p) => (p.sup ? h("sup", { text: p.text }) : say(p.text)))), srOnly(sayNumeral(text)));

export function listenTap(pub, env) {
  const input = createInput(env, "listenTap"), { from, seconds } = pub.input;
  const said = status("Listen");
  const pad = h("button", { type: "button", class: "input-pad" }, h("span", { text: "Tap here" }), h("span", { class: "input-hint", text: "or Space or Enter" }));
  pad.style.setProperty("--pad-h", `${Math.round(innerHeight * 0.42)}px`);
  const dots = h("div", { class: "input-strip-dots", "aria-hidden": "true" }), count = srOnly("No taps yet");
  const strip = h("div", { class: "input-strip" }, dots, count);
  const verdict = h("div", { class: "input-taps" });
  input.el.append(said, pad, strip, verdict);

  const taps = createTaps({ target: pad, toAudioTime: env.sound.toAudioTime, latencyMs: env.latencyMs });
  let flash = 0, stopClock = null, zero = null, n = 0;
  taps.onTap((t) => {
    pad.setAttribute("data-flash", "");
    clearTimeout(flash);
    flash = setTimeout(() => pad.removeAttribute("data-flash"), 100);
    const when = t - zero;
    if (when < from - EARLY || when > seconds + EARLY) return;
    dots.append(at(h("span", { class: "input-dot" }), (when - from) / (seconds - from)));
    count.textContent = `${++n} ${n === 1 ? "tap" : "taps"}`;
  });
  function halt() {
    stopClock?.();
    stopClock = null;
    pad.removeAttribute("data-flash");
    clearTimeout(flash);
  }
  input.onLock(() => { halt(); taps.stop(); });
  input.onDestroy(() => { halt(); taps.destroy(); });

  function start(handle) {
    if (!handle || input.locked) return;
    halt();
    zero = handle.startTime;
    n = 0;
    dots.replaceChildren();
    count.textContent = "No taps yet";
    taps.stop();
    taps.start();
    said.say("Listen");
    stopClock = input.every(20, () => {
      const t = env.sound.now() - zero;
      said.say(t >= from - EARLY ? "Tap when you hear it" : "Listen");
      // a late tap is reported late by the device's latency, so wait that much longer
      if (t < seconds + EARLY + (env.latencyMs ?? 0) / 1000) return;
      const given = taps.stop().map((x) => x - zero).filter((x) => x >= from - EARLY && x <= seconds + EARLY);
      said.say("");
      input.done(given);
    });
  }

  // The bars, four to a row: the chords from outside the key outlined and named, your taps above.
  function reveal({ given, result }) {
    input.lock();
    pad.hidden = true;
    strip.hidden = true;
    said.say("");
    if (!result?.regions) return;
    const { chords = [], regions, wrong = [], each = (seconds - from) / result.bars } = result, bars = result.bars ?? chords.length;
    const barOf = (t) => Math.min(bars - 1, Math.max(0, Math.floor((t - from) / each)));
    const region = (bar) => regions.find((r) => bar >= barOf(r.from + each / 2) && bar <= barOf(r.to - each / 2));
    const rows = [];
    for (let first = 0; first < bars; first += PER_ROW) {
      const start = from + first * each, span = PER_ROW * each;
      const marks = (given ?? []).filter((t) => barOf(t) >= first && barOf(t) < first + PER_ROW).map((t) => {
        const bad = wrong.some((w) => Math.abs(w - t) < 1e-3);
        return at(h("span", { class: "input-tick", "data-mark": bad ? "wrong" : "right", "aria-hidden": "true" }, bad ? icon("close") : null), (t - start) / span);
      });
      const cells = Array.from({ length: Math.min(PER_ROW, bars - first) }, (_, i) => {
        const bar = first + i, r = region(bar), words = r ? (r.tapped ? "heard" : "missed") : null;
        return h("li", { class: "input-bar", "data-outside": !!r, "data-mark": r ? (r.tapped ? "right" : "wrong") : null },
          srOnly(`Bar ${bar + 1}: `), chords[bar] ? numeral(chords[bar]) : null,
          r ? h("span", { class: "input-outside" }, icon(r.tapped ? "check" : "close"), srOnly(", "), "outside", srOnly(`, ${words}`)) : null);
      });
      rows.push(h("div", { class: "input-row" }, h("div", { class: "input-ticks" }, marks), h("ol", { class: "input-bars", "aria-label": "Bars" }, cells)));
    }
    const lost = wrong.length ? h("p", { class: "sr-only", text: `Wrong taps: ${wrong.map((t) => `in bar ${barOf(t) + 1}`).join(", ")}` }) : null;
    verdict.replaceChildren(...[...rows, lost].filter(Boolean));
  }
  return { input, start, reveal };
}
