// Numbers sung along with a marker, over the held home note.
import { marked, words } from "../../keys.js";
import { createInput, micLevel } from "./shared.js";
import { byEar, numberMarks } from "./sing.js";
import { median } from "../../lib/listen/track.js";

const LAG = 0.043, AFTER = 0.3;

export function singAlong(pub, env) {
  const input = createInput(env, "singAlong"), { steps } = pub.input;
  // Without headphones the drone reaches the mic. It is the home note, which is often one of
  // the numbers asked for, so ignoring its pitch would throw away right notes too: the person
  // marks themselves instead.
  const heard = env.mic && env.settings.headphones !== false ? env.mic : null;
  const row = words(steps.map((s) => s.degree)), cells = [...row.children], level = heard ? micLevel(heard) : null;
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Numbers to sing");
  input.stage.append(...[level, row].filter(Boolean));
  numberMarks(input);
  let stopClock = null, stopMic = null, frames = [];
  const quit = () => { stopClock?.(); stopMic?.(); stopClock = stopMic = null; for (const c of cells) c.removeAttribute("aria-current"); };
  const dropLevel = () => { level?.destroy(); level?.remove(); };
  input.onLock(() => { quit(); dropLevel(); });
  input.onDestroy(() => { quit(); dropLevel(); });

  function finish(zero) {
    quit();
    if (!heard) { byEar(input, env, { played: true }); return; }
    const notes = steps.map((s) => {
      const from = zero + s.t + s.dur * 0.2, to = zero + s.t + s.dur * 0.8;
      const clear = frames.filter((f) => f.t - LAG >= from && f.t - LAG <= to);
      return clear.length < 3 ? null : { hz: median(clear.map((f) => f.hz)), ms: Math.round((clear.at(-1).t - clear[0].t) * 1000) };
    });
    // a note that couldn't be heard is never marked as a wrong one
    if (notes.some((n) => !n)) { env.mute(frames.length ? "unclear" : "silent", { again: () => env.replay(), self: () => byEar(input, env, { played: true }) }); return; }
    input.done({ notes });
  }
  return {
    input,
    // The marker has to be seen while it sounds.
    listenTo: 0,
    start(handle) {
      if (!handle || input.locked) return;
      quit();
      input.beds.replaceChildren();
      frames = [];
      const zero = handle.startTime, end = steps.at(-1).t + steps.at(-1).dur;
      if (heard) stopMic = input.listen((f) => { if (f.hz > 0 && f.clarity >= 0.9 && !(f.db < -50)) frames.push({ t: f.t, hz: f.hz }); });
      stopClock = input.every(30, () => {
        const t = env.sound.now() - zero;
        cells.forEach((c, i) => { if (t >= steps[i].t && t < steps[i].t + steps[i].dur) c.setAttribute("aria-current", "step"); else c.removeAttribute("aria-current"); });
        if (t >= end + AFTER) finish(zero);
      });
    },
    reveal({ given, result }) {
      if (given?.self || !result?.notes) return {};
      return { under: marked(steps.map((s, i) => { const n = result.notes[i]; return { was: s.degree, yours: n.right ? s.degree : n.cents == null ? null : n.cents > 0 ? "high" : "low", right: n.right }; }), { size: "words" }) };
    },
  };
}
