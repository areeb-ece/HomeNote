// Tap along with 16 clicks, so the app knows how late this device's sound arrives.
import { h } from "../ui.js";
import { ask, bed, p } from "../keys.js";
import rules from "../lib/content/rules.js";
import { estimateLatency } from "../lib/listen/latency.js";
import { createTaps } from "../audio/taps.js";
import { padKey } from "./inputs/tap.js";

const { clicks, bpm } = rules.calibration, BEAT = 60 / bpm;

/**
 * @param {{ top?, done: { label: string, run(): void }, keys?: Node[] }} o
 *   done: the way on once it is measured. keys: what else can be done instead
 * @returns clean-up
 */
export function calibration(screen, ctx, { top, done, keys = [] }) {
  const { store, sound } = ctx, settings = () => store.state.saved.settings;
  let taps = null, handle = null, alive = true;

  async function go() {
    const pad = padKey("Tap with the clicks");
    screen.show({ top, stage: ask(`Tap with each of the ${clicks} clicks.`), keys: bed(1, [pad], "pad1"), pedal: { label: "Stop", run: () => { taps?.destroy(); taps = null; handle?.stop(); handle = null; ready(); } }, focus: pad });
    pad.addEventListener("pointerdown", () => pad.flash());
    taps = createTaps({ target: pad, toAudioTime: sound.toAudioTime, latencyMs: 0 });
    const mine = taps, got = await sound.play(Array.from({ length: clicks }, (_, i) => ({ t: i * BEAT, dur: BEAT, hit: i % 4 ? "x" : "X", sound: "click" })), { delay: 0.8, seconds: clicks * BEAT + 0.3, onEnd: () => { if (taps === mine) finish(); } });
    if (!alive || taps !== mine) { got?.stop(); return; }
    handle = got;
    if (handle) taps.start(); else { taps.destroy(); taps = null; ready(); }
  }
  function finish() {
    const got = taps.stop(), r = estimateLatency(Array.from({ length: clicks }, (_, i) => handle.startTime + i * BEAT), got);
    taps.destroy(); taps = null;
    if (r.ok) store.patch("saved", { settings: { ...settings(), latency: { ms: Math.round(r.ms), device: "", at: Date.now() } } });
    ready(r.ok ? "" : r.why === "few" ? "Too few taps came through. Tap every click." : "The taps were too uneven to measure. Listen to a few clicks first, then join in.");
  }
  function ready(problem = "") {
    const known = settings().latency, again = { label: known ? "Measure again" : "Start", go: true, run: go };
    screen.show({
      top, stage: ask(problem ? "Try that again." : known ? "Your taps are corrected." : "How late does sound reach you?", p(problem || (known ? `By ${Math.round(known.ms)} ms on this device. Measure it again for other headphones or speakers.` : "It is always a little late, most of all over Bluetooth. This measures it, so your rhythm is marked fairly."))),
      keys: known && !problem ? bed(keys.length + 1, [...keys, keyOf(again)], "low") : keys.length ? bed(keys.length, keys, "low") : bed(1, [keyOf(done)], "low"),
      pedal: known && !problem ? { ...done, go: true } : again, say: problem,
    });
  }
  const keyOf = ({ label, run }) => h("button", { type: "button", class: "key", text: label, on: { click: run } });
  ready();
  return () => { alive = false; taps?.destroy(); taps = null; handle?.stop(); };
}
