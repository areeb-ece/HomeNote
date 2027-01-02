// The fretboard and the piano as keys, edge to edge.
import { h } from "../../ui.js";
import { openNote, noteAt } from "../../lib/guitar.js";
import { midi } from "../../lib/note.js";

const ORDINAL = ["", "1st", "2nd", "3rd", "4th", "5th", "6th"];
export const stringName = (string) => `${string === 6 ? "low " : string === 1 ? "high " : ""}${openNote(string)[0]} string (${ORDINAL[string]})`;
const place = (fret) => (fret ? `fret ${fret}` : "open");
const DOTS = { 3: [3], 5: [3], 7: [3], 9: [3], 12: [2, 4] };
/** Brings every match into sight, as near the middle as it goes. */
const near = (el, sel) => {
  const all = [...el.querySelectorAll(sel)].map((b) => b.getBoundingClientRect()), box = el.getBoundingClientRect();
  if (all.length) el.scrollLeft += (Math.min(...all.map((r) => r.left)) + Math.max(...all.map((r) => r.right))) / 2 - (box.left + box.right) / 2;
};

/**
 * Frets 0 to maxFret. pick({ string, fret, note }). With asked, that string is the one that
 * answers: the others are quiet, and a press on any row counts as a press on it.
 * @returns {HTMLElement & { setMarks(list): void, button(string, fret): HTMLElement }} marks: { string, fret, kind, text }
 */
export function neck({ maxFret, strings = [1, 2, 3, 4, 5, 6], leftHanded = false, asked = null, from = null, pick, locked = () => false }) {
  const el = h("div", { class: "neck", dir: leftHanded ? "rtl" : null, role: "group", "aria-label": asked ? `${stringName(asked)}, frets 0 to ${maxFret}` : `Fretboard, frets 0 to ${maxFret}`, "data-solid": "" });
  const at = new Map(), id = (s, f) => `${s}/${f}`;
  strings.forEach((string, r) => {
    const quiet = asked !== null && string !== asked;
    el.append(h("div", { class: "string", "data-string": string, "data-quiet": quiet ? "" : null, vars: { "--g": `${1 + r * 0.7}px`, "--frets": String(maxFret) } }, Array.from({ length: maxFret + 1 }, (_, fret) => {
      const on = asked ?? string, starts = from?.[string] === fret;
      const b = h("button", { type: "button", "data-answer": "", "data-string": on, "data-place": fret, "data-asked": asked === string ? "" : null, "data-dot": DOTS[fret]?.includes(string) && r < strings.length - 1 ? "" : null, "data-from": starts ? "" : null,
        "aria-hidden": quiet ? "true" : null, "aria-label": `${stringName(on).replace(/ \(.*/, "")}, ${place(fret)}${starts ? ", where you start" : ""}`, on: { click: () => { if (!locked()) pick({ string: on, fret, note: noteAt(on, fret) }); } } }, fret === 0 ? openNote(string)[0] : null);
      b.tabIndex = -1;
      if (starts) b.append(h("span", { class: "mark", "data-start": "" }));
      if (!quiet) at.set(id(string, fret), b);
      return b;
    })));
  });
  let focus = [asked ?? strings[0], 0];
  const first = () => { for (const b of at.values()) b.tabIndex = -1; at.get(id(...focus)).tabIndex = 0; };
  first();
  el.addEventListener("keydown", (e) => {
    const side = leftHanded ? -1 : 1, by = { ArrowRight: [0, side], ArrowLeft: [0, -side], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
    if (!by) return;
    e.preventDefault();
    const row = strings.indexOf(focus[0]) + (asked ? 0 : by[0]);
    focus = [strings[Math.max(0, Math.min(strings.length - 1, row))], Math.max(0, Math.min(maxFret, focus[1] + by[1]))];
    first();
    at.get(id(...focus)).focus();
  });
  el.button = (string, fret) => at.get(id(string, fret));
  el.setMarks = (marks) => {
    for (const b of at.values()) { b.removeAttribute("data-mark"); b.querySelector(".mark:not([data-start])")?.remove(); }
    for (const m of marks) {
      const b = at.get(id(m.string, m.fret));
      if (!b) continue;
      b.dataset.mark = m.kind;
      b.append(h("span", { class: "mark", text: m.text ?? "" }), h("span", { class: "sr-only", text: { right: ", right", wrong: ", yours", note: ", chosen" }[m.kind] ?? "" }));
    }
    requestAnimationFrame(() => near(el, '[data-mark]'));
  };
  return el;
}

const WHITE = "CDEFGAB", BLACK = { 1: "C#", 2: "D#", 4: "F#", 5: "G#", 6: "A#" };
/** Keys from C4 up. One octave fits a phone, and a second is there to swipe to. pick({ note, midi }). */
export function keyboard({ octaves = 1, pick, locked = () => false }) {
  const keys = h("div", { class: "piano", "data-octaves": octaves, vars: { "--keys": String(7 * octaves) } }), el = h("div", { class: "pianow", role: "group", "aria-label": "Piano", "data-solid": "" }, keys);
  const at = new Map();
  const button = (note, props) => {
    const b = h("button", { type: "button", "data-answer": "", "data-midi": midi(note), "aria-label": note.replace(/#/, " sharp ").replace(/4$/, "").replace(/5$/, " higher").trim(), ...props, on: { click: () => { if (!locked()) pick({ note, midi: midi(note) }); } } });
    at.set(midi(note), b);
    return b;
  };
  for (let o = 0; o < octaves; o++) [...WHITE].forEach((l) => keys.append(button(`${l}${4 + o}`, { "data-white": "" })));
  for (let o = 0; o < octaves; o++) for (const [x, name] of Object.entries(BLACK)) keys.append(button(`${name}${4 + o}`, { "data-black": "", vars: { "--x": String(+x + 7 * o) } }));
  el.addEventListener("keydown", (e) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key], now = +e.target.dataset?.midi;
    if (!by || !now || !at.has(now + by)) return;
    e.preventDefault();
    at.get(now + by).focus();
  });
  el.button = (m) => at.get(m);
  el.setMarks = (marks) => {
    for (const b of at.values()) { b.removeAttribute("data-mark"); b.querySelector(".mark")?.remove(); }
    for (const m of marks) {
      const b = at.get(m.midi);
      if (!b) continue;
      b.dataset.mark = m.kind;
      b.append(h("span", { class: "mark", text: m.text ?? "" }), h("span", { class: "sr-only", text: { right: ", right", wrong: ", yours" }[m.kind] ?? "" }));
    }
  };
  return el;
}
