// Small pieces the Sketchpad's editor shares: a row of choices, the pager, the tab drawing
// for guitar, chord names and downloads.
import { h, icon, noteText, plainMusic, rovingRadios } from "../ui.js";
import { showNumeral, sayNumeral } from "../lib/numeral.js";
import { s, line, rect, size } from "./draw/svg.js";

export const button = (text, run, cls = "sd-btn", more = {}) => h("button", { type: "button", class: cls, text, on: { click: run }, ...more });

/** A radio group of buttons. items: [{ value, name }]. */
export function choice(label, items, value, onPick) {
  const el = h("div", { class: "sd-seg", role: "radiogroup", "aria-label": label }, items.map((it) => {
    const b = h("button", { type: "button", role: "radio", "aria-checked": String(it.value === value), text: it.name });
    b.addEventListener("click", () => {
      for (const other of el.children) other.setAttribute("aria-checked", String(other === b));
      onPick(it.value);
    });
    return b;
  }));
  rovingRadios(el);
  return el;
}

export function pager(turn) {
  const out = h("output", { class: "sd-num" });
  const side = (name, label, by) => h("button", { type: "button", class: "sd-btn sd-icon", "aria-label": label, on: { click: () => turn(by) } }, icon(name));
  const back = side("prev", "Earlier bars", -1), on = side("next", "Later bars", 1);
  const el = h("div", { class: "sk-pager" }, back, out, on);
  el.set = (first, count, total) => {
    out.textContent = count > 1 ? `Bars ${first + 1}–${first + count}` : `Bar ${first + 1}`;
    back.disabled = first === 0;
    on.disabled = first + count >= total;
    el.hidden = count >= total;
  };
  return el;
}

/** The numeral as written, hidden from a screen reader, which hears it in words. */
export const numeral = (text) => [
  h("span", { "aria-hidden": "true" }, showNumeral(text).map((p) => (p.sup ? h("sup", { text: p.text }) : noteText(p.text)))),
  h("span", { class: "sr-only", text: sayNumeral(text) }),
];
export const chordName = (symbol) => noteText(plainMusic(symbol));

/** Fret numbers on six lines, high string on top. notes: from tabOf(), with `at` in beats. */
export function tabDrawing({ notes, start, beats, barBeats, width }) {
  const GUTTER = 48, GAP = 18, TOP = 12, W = Math.max(200, width), step = (W - GUTTER - 2) / beats;
  const x = (beat) => GUTTER + (beat - start) * step, bottom = TOP + 5 * GAP;
  const here = notes.filter((n) => n.at >= start && n.at < start + beats);
  const label = here.length ? `Tab: ${here.map((n) => (n.string ? `string ${n.string} fret ${n.fret}` : "a note the guitar can't reach")).join(", ")}` : "Tab: no notes here";
  const svg = s("svg", { role: "img", "aria-label": label, focusable: "false" });
  ["E", "B", "G", "D", "A", "E"].forEach((name, i) => svg.append(line(GUTTER, TOP + i * GAP, W - 2, TOP + i * GAP, "d-staffline"),
    s("text", { x: GUTTER - 10, y: TOP + i * GAP + 4, "font-size": 12, "text-anchor": "end", class: "d-num" }, name)));
  for (let b = start; b <= start + beats; b += barBeats) svg.append(line(x(b), TOP, x(b), bottom, "d-barline"));
  for (const n of here) {
    const cx = x(n.at) + 11, y = TOP + ((n.string ?? 1) - 1) * GAP, text = n.string ? String(n.fret) : "?";
    svg.append(rect(cx - 8, y - 8, 16, 16, "sk-tabback", 3), s("text", { x: cx, y: y + 5, "font-size": 14, "text-anchor": "middle", class: "d-text" }, text));
  }
  size(svg, W, bottom + 12);
  return h("div", { class: "draw" }, svg);
}

export function download(data, type, name) {
  const url = URL.createObjectURL(new Blob([data], { type })), a = h("a", { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1e4);
}
export const fileName = (title) => title.replace(/[\\/:*?"<>|\x00-\x1f]+/g, " ").trim().slice(0, 60) || "sketch";
