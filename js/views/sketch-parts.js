// Small pieces the Sketchpad's editor shares: a row of choices, the pager, the tab drawing
// for guitar, chord names and downloads.
import { h, icon, noteText, plainMusic } from "../ui.js";
import { link } from "../keys.js";
import { s, line, rect, size } from "./draw/svg.js";

/** Links in a row, one of them chosen. items: [{ value, name }]. */
export function choice(label, items, value, onPick) {
  const el = h("div", { class: "pick", role: "group", "aria-label": label }, items.map((it) => link(it.name, (e) => {
    for (const b of el.children) b.setAttribute("aria-pressed", String(b === e.currentTarget));
    onPick(it.value);
  }, { "aria-pressed": String(it.value === value) })));
  return el;
}

/** Which bars are on the stage, and the ones before and after. */
export function pager(turn) {
  const out = h("output"), side = (name, label, by) => h("button", { type: "button", class: "icon", "data-turn": name, "aria-label": label, on: { click: () => turn(by) } }, icon("down"));
  const back = side("back", "Earlier bars", -1), on = side("on", "Later bars", 1), el = h("div", { class: "sk-pager" }, back, out, on);
  el.set = (first, count, total) => {
    out.textContent = count > 1 ? `Bars ${first + 1}–${first + count}` : `Bar ${first + 1}`;
    back.disabled = first === 0;
    on.disabled = first + count >= total;
    el.hidden = count >= total;
  };
  return el;
}
export const chordName = (symbol) => noteText(plainMusic(symbol));

/** Fret numbers on six lines, high string on top. notes: from tabOf(), with `at` in beats. */
export function tabDrawing({ notes, start, beats, barBeats, width }) {
  const GUTTER = 48, GAP = 22, TOP = 14, W = Math.max(200, width), step = (W - GUTTER - 2) / beats;
  const x = (beat) => GUTTER + (beat - start) * step, bottom = TOP + 5 * GAP;
  const here = notes.filter((n) => n.at >= start && n.at < start + beats);
  const label = here.length ? `Tab: ${here.map((n) => (n.string ? `string ${n.string} fret ${n.fret}` : "a note the guitar can't reach")).join(", ")}` : "Tab: no notes here";
  const svg = s("svg", { role: "img", "aria-label": label, focusable: "false" });
  ["E", "B", "G", "D", "A", "E"].forEach((name, i) => svg.append(line(GUTTER, TOP + i * GAP, W - 2, TOP + i * GAP, "d-staffline"),
    s("text", { x: GUTTER - 10, y: TOP + i * GAP + 6, "font-size": 17, "text-anchor": "end", class: "d-num" }, name)));
  for (let b = start; b <= start + beats; b += barBeats) svg.append(line(x(b), TOP, x(b), bottom, "d-barline"));
  for (const n of here) {
    const cx = x(n.at) + 11, y = TOP + ((n.string ?? 1) - 1) * GAP, text = n.string ? String(n.fret) : "?";
    svg.append(rect(cx - 10, y - 10, 20, 20, "sk-tabback", 3), s("text", { x: cx, y: y + 6, "font-size": 17, "text-anchor": "middle", class: "d-text" }, text));
  }
  size(svg, W, bottom + 14);
  return h("div", { class: "draw" }, svg);
}

export function download(data, type, name) {
  const url = URL.createObjectURL(new Blob([data], { type })), a = h("a", { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1e4);
}
export const fileName = (title) => title.replace(/[\\/:*?"<>|\x00-\x1f]+/g, " ").trim().slice(0, 60) || "sketch";
