// Pieces several screens share: course text, terms that explain themselves, and buttons
// that play something.
import { h, icon, noteText, plainMusic } from "../ui.js";
import { markTerms } from "../lib/glossary.js";

/** A sentence from the course data, with its accidentals drawn. */
export const say = (text) => noteText(plainMusic(text));

// One explanation popover for the page, like the menu: Escape and a click elsewhere close it.
let tip = null, owner = null;
function explain(button, term, meaning) {
  if (!tip) {
    tip = h("div", { class: "menu term-tip", popover: "auto", role: "note" });
    document.body.append(tip);
    tip.addEventListener("toggle", (e) => owner?.setAttribute("aria-expanded", String(e.newState === "open")));
  }
  if (owner === button && tip.matches(":popover-open")) { tip.hidePopover(); return; }
  if (tip.matches(":popover-open")) tip.hidePopover();
  owner = button;
  tip.replaceChildren(h("b", null, say(term[0].toUpperCase() + term.slice(1))), h("p", null, say(meaning)));
  // Right after the button in the page, so a screen reader meets it next.
  button.after(tip);
  tip.showPopover();
  const r = button.getBoundingClientRect(), w = tip.offsetWidth, ph = tip.offsetHeight;
  tip.style.setProperty("left", Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px");
  tip.style.setProperty("top", (r.bottom + ph + 12 > innerHeight && r.top - ph - 4 > 0 ? r.top - ph - 4 : r.bottom + 4) + "px");
}
/** Course text whose new words can be tapped for a plain meaning. */
export const sayWithTerms = (text, lesson, seen) => markTerms(text, lesson, seen).map((p) => {
  if (!p.term) return say(p.text);
  const b = h("button", { type: "button", class: "term", "aria-expanded": "false" }, say(p.text));
  b.addEventListener("click", () => explain(b, p.term, p.meaning));
  return b;
});

/**
 * A button that plays, and stops when pressed again. start() returns a promise of a handle
 * with stop(), or null when the sound was refused.
 * @param {{ label: string, start(done: () => void): Promise<object|null>, big?: boolean, toggle?: boolean, onHeard?(): void }} o
 *   toggle: for drones and metronomes, which never end by themselves
 */
export function playButton({ label, start, big = false, toggle = false, onHeard }) {
  let handle = null, turn = 0;
  const pic = h("span", { class: "slot" }, icon("play"));
  const el = h("button", { type: "button", class: big ? "answer-key" : "sd-btn", "aria-pressed": "false" }, pic, h("span", { text: label }));
  const show = (on) => { el.setAttribute("aria-pressed", String(on)); pic.replaceChildren(icon(on ? "pause" : "play")); };
  const off = () => { handle = null; show(false); };
  el.addEventListener("click", async () => {
    const mine = ++turn;
    if (handle) { const was = handle; off(); was.stop(); return; }
    show(true);
    const got = await start(() => { if (mine === turn) { off(); onHeard?.(); } });
    if (mine !== turn) { got?.stop(); return; }
    if (got) handle = got; else off();
    if (got && toggle) onHeard?.();
  });
  /** Called when something else took over the sound. */
  el.quiet = () => { turn++; if (handle) off(); else show(false); };
  return el;
}

/** Practice sounds that run until stopped: a drone on a note, a click at a tempo. */
export function droneButton(sound, note, label = "Drone") {
  return playButton({ label, toggle: true, start: () => sound.drone([note]) });
}
export function clickButton(sound, { bpm = 80, beatsPerBar = 4 } = {}) {
  let running = null;
  const out = h("output", { class: "sd-num", text: `${bpm} BPM` });
  const range = h("input", { type: "range", class: "sd-range", min: "40", max: "180", step: "2", value: String(bpm), "aria-label": "Metronome speed" });
  range.addEventListener("input", () => { bpm = +range.value; out.textContent = `${bpm} BPM`; running?.setBpm(bpm); });
  const button = playButton({ label: "Metronome", toggle: true, start: async () => {
    const m = await sound.metronome({ bpm, beatsPerBar });
    running = m;
    return m && { stop() { running = null; m.stop(); } };
  } });
  return h("div", { class: "clicker" }, button, out, range);
}
