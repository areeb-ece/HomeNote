// Listen, and tap each time you hear it. Nothing on screen says where in the music you are.
import { h, icon } from "../../ui.js";
import { bed } from "../../keys.js";
import { createInput } from "./shared.js";
import { createTaps } from "../../audio/taps.js";
import { numeralFace } from "./numerals.js";
import { EARLY } from "./posts.js";
import { padKey } from "./tap.js";

const PER_ROW = 4;
const at = (el, share) => { el.style.setProperty("--at", `${(Math.min(1, Math.max(0, share)) * 100).toFixed(2)}%`); return el; };

export function listenTap(pub, env) {
  const input = createInput(env, "listenTap"), { from, seconds } = pub.input, pad = padKey("Tap here");
  input.beds.append(bed(1, [pad], "pad1"));
  const taps = createTaps({ target: pad, toAudioTime: env.sound.toAudioTime, latencyMs: env.latencyMs });
  let stopClock = null;
  taps.onTap(() => pad.flash());
  const halt = () => { stopClock?.(); stopClock = null; pad.rest(); };
  input.onLock(() => { halt(); taps.stop(); });
  input.onDestroy(() => { halt(); taps.destroy(); });

  // The bars, four to a row: the chords from outside the key named, your taps above.
  function reveal({ given, result }) {
    if (!result?.regions) return {};
    const { chords = [], regions, wrong = [], each = (seconds - from) / result.bars } = result, bars = result.bars ?? chords.length;
    const barOf = (t) => Math.min(bars - 1, Math.max(0, Math.floor((t - from) / each)));
    const region = (bar) => regions.find((r) => bar >= barOf(r.from + each / 2) && bar <= barOf(r.to - each / 2));
    const rows = [];
    for (let first = 0; first < bars; first += PER_ROW) {
      const start = from + first * each, span = PER_ROW * each;
      const ticks = (given ?? []).filter((t) => barOf(t) >= first && barOf(t) < first + PER_ROW).map((t) => at(h("span", { class: "tap" }), (t - start) / span));
      const cells = Array.from({ length: Math.min(PER_ROW, bars - first) }, (_, i) => {
        const bar = first + i, r = region(bar);
        return h("li", { "data-outside": r ? "" : null, "data-ok": r?.tapped ? "" : null }, h("span", { class: "sr-only", text: `Bar ${bar + 1}: ` }), chords[bar] ? h("b", null, numeralFace(chords[bar])) : h("b", { text: String(bar + 1) }),
          r ? h("span", { class: "small" }, r.tapped ? icon("tick") : null, "outside", h("span", { class: "sr-only", text: r.tapped ? ", heard" : ", missed" })) : null);
      });
      rows.push(h("div", { class: "barline" }, given?.length > 0 && h("div", { class: "ticks", "aria-hidden": "true" }, !first && ticks.length ? h("span", { class: "tapl", text: "yours" }) : null, ticks), h("ol", { "aria-label": "Bars" }, cells)));
    }
    return { under: h("div", { class: "pad" }, rows, wrong.length ? h("p", { class: "sr-only", text: `Taps where nothing was outside: ${wrong.map((t) => `in bar ${barOf(t) + 1}`).join(", ")}` }) : null) };
  }
  return {
    input, taps: true, reveal,
    start(handle) {
      if (!handle || input.locked) return;
      halt();
      const zero = handle.startTime;
      taps.stop();
      taps.start();
      stopClock = input.every(20, () => {
        const t = env.sound.now() - zero;
        // a late tap is reported late by the device's latency, so wait that much longer
        if (t < seconds + EARLY + (env.latencyMs ?? 0) / 1000) return;
        input.done(taps.stop().map((x) => x - zero).filter((x) => x >= from - EARLY && x <= seconds + EARLY));
      });
    },
  };
}
