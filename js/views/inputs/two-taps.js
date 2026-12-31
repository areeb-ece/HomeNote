// Two rhythms at once: a pad and a key for each hand, under the two-row grid.
import { h, icon } from "../../ui.js";
import { createInput, status, srOnly } from "./shared.js";
import { rhythmGrid } from "../draw/rhythm-grid.js";
import { createTaps } from "../../audio/taps.js";
import { patternOf } from "../../lib/rhythm.js";

const EARLY = 0.15; // as tap.js
const ON_TIME = 30; // ms
const LONG = 8; // beats: a longer pattern gets a summary for each hand, not a chip a note
const HANDS = [{ name: "Left hand", key: "f" }, { name: "Right hand", key: "j" }];

const how = (ms) => (ms === null ? "missed" : Math.abs(ms) < ON_TIME ? "on time" : ms < 0 ? "early" : "late");

function summary({ steps, extra }) {
  const count = (word) => steps.filter((ms) => how(ms) === word).length;
  return [`${count("on time")} of ${steps.length} on time`, ...["early", "late", "missed"].map((w) => count(w) && `${count(w)} ${w}`), extra.length && `${extra.length} extra`].filter(Boolean).join(", ");
}

export function twoTaps(pub, env) {
  const input = createInput(env, "twoTaps"), { from, seconds, model, rounds } = pub.input;
  const entry = patternOf(pub.show.pattern), long = entry.beats > LONG;
  const grid = rhythmGrid({ pattern: entry, label: "Both rhythms on one grid: squares for the left hand, circles for the right", counts: entry.grid <= 16 });
  const said = status("Listen");
  const pads = HANDS.map(({ name, key }) => {
    const pad = h("button", { type: "button", class: "input-pad" }, h("span", { text: name }), h("span", { class: "input-hint", text: `or ${key.toUpperCase()}` }));
    pad.style.setProperty("--pad-h", `${Math.round(innerHeight * (long ? 0.2 : 0.3))}px`);
    return pad;
  });
  const hands = h("div", { class: "input-hands" }, pads), marks = h("div", { class: "input-taps" });
  input.el.append(said, grid, hands, marks);

  const flashes = [0, 0];
  const taps = HANDS.map(({ key }, i) => {
    const t = createTaps({ target: pads[i], toAudioTime: env.sound.toAudioTime, latencyMs: env.latencyMs, keys: [key, key.toUpperCase()] });
    t.onTap(() => {
      pads[i].setAttribute("data-flash", "");
      clearTimeout(flashes[i]);
      flashes[i] = setTimeout(() => pads[i].removeAttribute("data-flash"), 100);
    });
    return t;
  });
  let stopClock = null, frame = 0, running = false;
  // Space and Enter are tap keys elsewhere: here they mustn't start the sound again.
  input.keys((e) => running && e.key === " ");

  function halt() {
    running = false;
    stopClock?.();
    cancelAnimationFrame(frame);
    stopClock = null;
    grid.setStep(null);
    pads.forEach((pad, i) => { pad.removeAttribute("data-flash"); clearTimeout(flashes[i]); });
  }
  input.onLock(() => { halt(); taps.forEach((t) => t.stop()); });
  input.onDestroy(() => { halt(); taps.forEach((t) => t.destroy()); });

  const round = (entry.beats * 60) / entry.bpm;
  const stepAt = (t) => Math.floor(((t % round) / round) * entry.grid + 1e-6);

  function start(handle) {
    if (!handle || input.locked) return;
    halt();
    running = true;
    const zero = handle.startTime;
    for (const t of taps) { t.stop(); t.start(); }
    said.say("Listen");
    function move() {
      const t = env.sound.now() - zero;
      grid.setStep(t >= model[0] && t < seconds ? stepAt(t - (t < model[1] ? model[0] : from)) : null);
      frame = requestAnimationFrame(move);
    }
    move();
    stopClock = input.every(20, () => {
      const t = env.sound.now() - zero;
      said.say(t >= from - EARLY ? "Your turn" : "Listen");
      if (t < seconds + EARLY + (env.latencyMs ?? 0) / 1000) return;
      const given = taps.map((tap) => tap.stop().map((at) => at - zero).filter((at) => at >= from - EARLY && at <= seconds + EARLY));
      said.say("");
      input.done(given);
    });
  }

  function reveal({ result }) {
    input.lock();
    hands.hidden = true;
    said.say("");
    if (!result?.layers) return;
    marks.replaceChildren(...result.layers.flatMap((layer, l) => {
      const name = h("p", { class: "input-ask" }, HANDS[l].name);
      if (long) return [name, h("p", { "data-hand": l, text: summary(layer) })];
      // the grid's own numbers: where in the round each note starts
      const own = [...entry.layers[l]].flatMap((c, i) => (/[Xxg]/.test(c) ? [i + 1] : []));
      const chips = layer.steps.map((ms, i) => {
        const word = how(ms);
        return h("li", { class: "input-chip", "data-mark": ms === null ? "wrong" : "right", "data-timing": word },
          h("b", null, srOnly(`time ${Math.floor(i / (layer.steps.length / rounds)) + 1}, step `), String(own[i % own.length])),
          icon(ms === null ? "close" : "check"), h("span", { text: word }));
      });
      const extra = layer.extra.length;
      return [name, h("ol", { class: "input-chips", "data-hand": l, "aria-label": HANDS[l].name }, chips), extra ? h("p", { text: `${extra} extra ${extra === 1 ? "tap" : "taps"}` }) : null].filter(Boolean);
    }));
  }
  return { input, start, reveal };
}
