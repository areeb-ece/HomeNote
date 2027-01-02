// Two rhythms at once: a key for each hand, under the two-row grid.
import { h, icon } from "../../ui.js";
import { bed } from "../../keys.js";
import { createInput } from "./shared.js";
import { rhythmGrid } from "../draw/rhythm-grid.js";
import { createTaps } from "../../audio/taps.js";
import { patternOf } from "../../lib/rhythm.js";
import { EARLY, timing } from "./posts.js";
import { padKey } from "./tap.js";

const LONG = 8; // beats: a longer pattern gets a summary for each hand, not a mark a note
const HANDS = [{ name: "Left hand", key: "f" }, { name: "Right hand", key: "j" }];

function summary({ steps, extra }) {
  const count = (word) => steps.filter((ms) => timing(ms) === word).length;
  return [`${count("on time")} of ${steps.length} on time`, ...["early", "late", "missed"].map((w) => count(w) && `${count(w)} ${w}`), extra.length && `${extra.length} extra`].filter(Boolean).join(", ");
}

export function twoTaps(pub, env) {
  const input = createInput(env, "twoTaps"), { from, seconds, model, rounds } = pub.input;
  const entry = patternOf(pub.show.pattern), long = entry.beats > LONG;
  const grid = rhythmGrid({ pattern: entry, label: "Both rhythms on one grid: squares for the left hand, circles for the right", counts: entry.grid <= 16 });
  const pads = HANDS.map(({ name, key }) => { const k = padKey([name]); k.append(h("small", { class: "only-wide", text: key.toUpperCase() })); return k; });
  input.stage.append(h("div", { class: "pad" }, grid));
  input.beds.append(bed(2, pads, "pad1"));
  const taps = HANDS.map(({ key }, i) => {
    const t = createTaps({ target: pads[i], toAudioTime: env.sound.toAudioTime, latencyMs: env.latencyMs, keys: [key, key.toUpperCase()] });
    t.onTap(() => pads[i].flash());
    return t;
  });
  let stopClock = null, frame = 0, running = false;
  // Space is a tap elsewhere: here it mustn't start the sound again.
  input.keys((e) => running && e.key === " ");
  function halt() { running = false; stopClock?.(); cancelAnimationFrame(frame); stopClock = null; grid.setStep(null); for (const p of pads) p.rest(); }
  input.onLock(() => { halt(); taps.forEach((t) => t.stop()); });
  input.onDestroy(() => { halt(); taps.forEach((t) => t.destroy()); });
  const round = (entry.beats * 60) / entry.bpm, stepAt = (t) => Math.floor(((t % round) / round) * entry.grid + 1e-6);

  return {
    input, taps: true,
    // Two rhythms at once need the grid in sight while they are played.
    listenTo: 0,
    start(handle) {
      if (!handle || input.locked) return;
      halt();
      running = true;
      const zero = handle.startTime;
      for (const t of taps) { t.stop(); t.start(); }
      const move = () => {
        const t = env.sound.now() - zero;
        grid.setStep(t >= model[0] && t < seconds ? stepAt(t - (t < model[1] ? model[0] : from)) : null);
        frame = requestAnimationFrame(move);
      };
      move();
      let told = false;
      stopClock = input.every(20, () => {
        const t = env.sound.now() - zero;
        if (!told && t >= from - EARLY) { told = true; env.say("Your turn"); }
        if (t < seconds + EARLY + (env.latencyMs ?? 0) / 1000) return;
        input.done(taps.map((tap) => tap.stop().map((at) => at - zero).filter((at) => at >= from - EARLY && at <= seconds + EARLY)));
      });
    },
    reveal({ result }) {
      if (!result?.layers) return {};
      return { under: h("div", { class: "pad" }, result.layers.map((layer, l) => {
        const own = [...entry.layers[l]].flatMap((c, i) => (/[Xxg]/.test(c) ? [i + 1] : [])), extra = layer.extra.length;
        // the grid's own numbers: where in the round each note starts
        return h("div", { class: "hand", "data-hand": l }, h("p", { class: "cap", text: HANDS[l].name }), long ? h("p", { class: "p", text: summary(layer) })
          : h("ol", { class: "hits" }, layer.steps.map((ms, i) => h("li", { "data-ok": ms === null ? null : "" }, h("b", null, h("span", { class: "sr-only", text: `time ${Math.floor(i / (layer.steps.length / rounds)) + 1}, step ` }), String(own[i % own.length])), ms === null ? null : icon("tick"), h("span", { text: timing(ms) })))),
        !long && extra ? h("p", { class: "small", text: `${extra} extra ${extra === 1 ? "tap" : "taps"}` }) : null);
      })) };
    },
  };
}
