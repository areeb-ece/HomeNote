// Tap a rhythm back over the click.
import { h } from "../../ui.js";
import { bed, key } from "../../keys.js";
import { createInput } from "./shared.js";
import { posts, spot, swing, timing, EARLY } from "./posts.js";
import { createTaps } from "../../audio/taps.js";
import { patternOf, hits } from "../../lib/rhythm.js";

/** A key as wide as the felt that goes down with every tap. */
export function padKey(label) {
  const el = key(label);
  let timer = 0;
  el.flash = () => { el.setAttribute("data-down", ""); clearTimeout(timer); timer = setTimeout(() => el.removeAttribute("data-down"), 90); };
  el.rest = () => { clearTimeout(timer); el.removeAttribute("data-down"); };
  return el;
}
/** What happened, naming the beat: the first thing worth hearing again. */
function headline(pattern, own, t) {
  if (!t.hits && t.steps.every((ms) => ms === null)) return "No taps came through.";
  const missed = t.steps.findIndex((ms) => ms === null);
  if (missed >= 0) return `Nothing on ${spot(pattern, own[missed % own.length].step)}.`;
  const worst = t.steps.reduce((a, ms, i) => (Math.abs(ms) > Math.abs(t.steps[a]) ? i : a), 0), how = timing(t.steps[worst]);
  if (!t.right && t.extra.length) return t.extra.length === 1 ? "One tap too many." : `${t.extra.length} taps too many.`;
  return how === "on time" ? "In time." : `${how === "early" ? "Early" : "Late"} on ${spot(pattern, own[worst % own.length].step)}.`;
}

export function tap(pub, env) {
  const input = createInput(env, "tap"), { from, seconds, model } = pub.input;
  const pattern = pub.show.pattern ? patternOf(pub.show.pattern) : null, pad = padKey("Tap the rhythm here");
  input.beds.append(bed(1, [pad], "pad1"));
  if (pattern) input.stage.append(...posts(pattern));
  const taps = createTaps({ target: pad, toAudioTime: env.sound.toAudioTime, latencyMs: env.latencyMs });
  let stopClock = null, stopSwing = null;
  taps.onTap(() => pad.flash());
  function halt() { stopClock?.(); stopSwing?.(); stopClock = stopSwing = null; pad.rest(); }
  input.onLock(() => { halt(); taps.stop(); });
  input.onDestroy(() => { halt(); taps.destroy(); });
  return {
    input, taps: true,
    /** The felt is up while the pattern is played, and down when it is the person's turn. */
    listenTo: model[1] > model[0] ? from - 0.02 : 0,
    start(handle) {
      if (!handle || input.locked) return;
      halt();
      const zero = handle.startTime;
      taps.stop();
      taps.start();
      if (pattern) stopSwing = swing(env.beat, env.sound.now, { start: zero, beatSec: 60 / pattern.bpm });
      stopClock = input.every(20, () => {
        const t = env.sound.now() - zero;
        // a late tap is reported late by the device's latency, so wait that much longer
        if (t < seconds + EARLY + (env.latencyMs ?? 0) / 1000) return;
        input.done(taps.stop().map((at) => at - zero).filter((at) => at >= from - EARLY && at <= seconds + EARLY));
      });
    },
    reveal({ result }) {
      const t = result?.taps;
      if (!t || !pattern) return {};
      const own = hits(pattern), rounds = Math.round(t.steps.length / own.length), by = own.map((_, i) => Array.from({ length: rounds }, (_, r) => t.steps[r * own.length + i]));
      const words = own.map((x, i) => `${spot(pattern, x.step)}: ${by[i].map(timing).join(", ")}`).join(". ");
      const line = headline(pattern, own, t), none = line.startsWith("No taps");
      return { title: line, small: !none && t.extra.length && t.right ? `${t.extra.length} extra ${t.extra.length === 1 ? "tap" : "taps"}.` : null, explain: none ? result.explain.replace(/^No taps came through\. /, "") : undefined, under: [h("p", { class: "sr-only", text: `Your taps. ${words}.` }), posts(pattern, { taps: by })] };
    },
  };
}
