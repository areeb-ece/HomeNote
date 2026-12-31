// Tap along with 16 clicks, so the app knows how late this device's sound arrives.
import { h, clear } from "../ui.js";
import rules from "../lib/content/rules.js";
import { estimateLatency } from "../lib/listen/latency.js";
import { createTaps } from "../audio/taps.js";

const { clicks, bpm } = rules.calibration, BEAT = 60 / bpm;

/** @param {{ onDone?(): void }} o @returns clean-up */
export function calibration(el, ctx, { onDone } = {}) {
  const { store, sound } = ctx, pad = h("button", { type: "button", class: "answer-key pad", text: "Tap here" }), out = h("div", { class: "stack", role: "status" }), box = h("div", { class: "stack" });
  let taps = null, handle = null;
  const button = (text, run, primary) => h("button", { type: "button", class: primary ? "sd-btn sd-primary" : "sd-btn", text, on: { click: run } });
  const settings = () => store.state.saved.settings;
  const known = () => (settings().latency ? `Taps are corrected by ${Math.round(settings().latency.ms)} ms on this device.` : "Not measured yet.");

  async function go() {
    clear(box).append(h("p", { class: "lead", text: `Tap with each of the ${clicks} clicks, on the pad or with the space bar.` }), pad);
    out.textContent = "";
    taps = createTaps({ target: pad, toAudioTime: sound.toAudioTime, latencyMs: 0 });
    handle = await sound.play(Array.from({ length: clicks }, (_, i) => ({ t: i * BEAT, dur: BEAT, hit: i % 4 ? "x" : "X", sound: "click" })), { delay: 0.8, seconds: clicks * BEAT + 0.3, onEnd: finish });
    if (handle) taps.start(); else { taps.destroy(); ready(); }
  }
  function finish() {
    const got = taps.stop(), r = estimateLatency(Array.from({ length: clicks }, (_, i) => handle.startTime + i * BEAT), got);
    taps.destroy(); taps = null;
    if (r.ok) store.patch("saved", { settings: { ...settings(), latency: { ms: Math.round(r.ms), device: "", at: Date.now() } } });
    ready(r.ok ? "" : r.why === "few" ? "Too few taps came through to measure. Try again, tapping every click." : "The taps were too uneven to measure. Listen to a few clicks first, then join in.");
    if (r.ok) onDone?.();
  }
  function ready(problem = "") {
    clear(box).append(h("p", { text: known() }), h("div", { class: "actions" }, button(settings().latency ? "Measure again" : "Start", go, true)));
    out.textContent = problem;
  }
  el.append(box, out);
  ready();
  return () => { taps?.destroy(); handle?.stop(); };
}
