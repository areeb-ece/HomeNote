// Pieces several screens share: words that explain themselves, and keys that hold a sound.
import { h, say } from "../ui.js";
import { bed, key, q, tell } from "../keys.js";
import { markTerms } from "../lib/glossary.js";

export { say };

/** Course text whose new words can be tapped for a plain meaning. It opens on the stage; Close or Escape brings the text back. */
export const sayWithTerms = (screen, text, lesson, seen) => markTerms(text, lesson, seen).map((part) => (part.term
  ? h("button", { type: "button", class: "term", on: { click: () => screen.cover([tell(part.term[0].toUpperCase() + part.term.slice(1), q(part.meaning))]) } }, say(part.text))
  : say(part.text)));

/**
 * A key that holds a sound until it is pressed again. start() gives a promise of a handle with
 * stop(), or null when the sound was refused. el.quiet() is for when something else took over.
 */
export function holdKey(label, start, { onChange } = {}) {
  let handle = null, turn = 0;
  const show = (on) => { el.setAttribute("aria-pressed", String(on)); onChange?.(on, handle); };
  const el = key(label, { pressed: false, run: async () => {
    const mine = ++turn;
    if (handle) { handle.stop(); handle = null; show(false); return; }
    el.setAttribute("aria-pressed", "true");
    const got = await start(() => { if (mine === turn) { handle = null; show(false); } });
    if (mine !== turn) { got?.stop(); return; }
    handle = got ?? null;
    show(!!got);
  } });
  el.quiet = () => { turn++; handle?.stop(); handle = null; if (el.getAttribute("aria-pressed") === "true") show(false); };
  return el;
}
export const droneKey = (ctx, note, label = "Hold the home note") => holdKey(label, () => ctx.sound.drone([note]));

/**
 * Metronome, with its speed in a row of its own while it is on: a slider, slower and faster.
 * @returns { key, row } the row goes right after the keys it belongs to
 */
export function clickKey(ctx, { bpm = 80, beatsPerBar = 4 } = {}) {
  let running = null;
  const words = h("span", { text: `${bpm} BPM` }), range = h("input", { type: "range", min: "40", max: "200", step: "1", value: String(bpm), "aria-label": "Speed in beats a minute" });
  const set = (to) => { bpm = Math.max(40, Math.min(200, to)); range.value = String(bpm); words.textContent = `${bpm} BPM`; running?.setBpm(bpm); };
  range.addEventListener("input", () => set(+range.value));
  const step = (name, sign, by) => h("button", { type: "button", "aria-label": name, text: sign, on: { click: () => set(bpm + by) } });
  const row = h("div", { class: "bpm", hidden: true }, step("Slower", "−", -5), h("label", null, words, range), step("Faster", "+", 5));
  const el = holdKey("Metronome", () => ctx.sound.metronome({ bpm, beatsPerBar }), { onChange(on, handle) { running = on ? handle : null; row.hidden = !on; row.parentNode?.toggleAttribute("data-low", !on); } });
  return { key: el, row, set, get bpm() { return bpm; } };
}

/**
 * What helps while playing or singing: the home note to hold, the metronome, and anything else.
 * @returns {HTMLElement & { quiet(): void }}
 */
export function tools(ctx, { home = null, bpm, beatsPerBar, first = [], more = [] } = {}) {
  const click = clickKey(ctx, { bpm, beatsPerBar }), drone = home ? droneKey(ctx, home) : null, keys = [...first, drone, click.key, ...more].filter(Boolean);
  const el = bed(keys.length === 1 ? 1 : 2, [...keys, click.row], "low");
  el.quiet = () => { drone?.quiet(); click.key.quiet(); };
  return el;
}
