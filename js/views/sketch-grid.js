// The Sketchpad's grid, used by the piano roll and the drum steps: one SVG, one cursor, one tab
// stop. It draws what the model says and reports where it was pressed; it knows no music.
import { h } from "../ui.js";
import { s, rect, line, musicText, size } from "./draw/svg.js";

const GUTTER = 64, HEAD = 24, ROW = 32, EPS = 1e-6;

/**
 * model(width) → { rows: [{ label, quiet?, home? }], start, beats, cell, barBeats, firstBar,
 *   blocks: [{ row, at, len, kind, selected? }], cursor: { row, beat } }
 * @returns {{ el: HTMLElement, draw(): void, playhead(beat: number|null): void, showCursor(): void }}
 */
export function createGrid({ label, model, onPick, onKey }) {
  const svg = s("svg", { "aria-hidden": "true", focusable: "false" });
  const el = h("div", { class: "draw sk-grid", "data-solid": "", tabindex: "0", role: "application", "aria-label": label }, svg);
  let m = null, width = 0, step = 1, head = null, cursor = null, at = null;
  const x = (beat) => GUTTER + (beat - m.start) * step;

  function place() {
    if (!head) return;
    const on = at != null && at >= m.start - EPS && at < m.start + m.beats;
    head.toggleAttribute("data-off", !on);
    if (on) head.style.setProperty("transform", `translate(${x(at)}px, 0px)`);
  }

  function draw() {
    width = Math.floor(el.clientWidth) || width || 300;
    m = model(width - GUTTER - 2);
    step = (width - GUTTER - 2) / m.beats;
    const W = width, H = HEAD + m.rows.length * ROW + 2, bottom = H - 2;
    svg.replaceChildren();
    m.rows.forEach((row, i) => {
      const y = HEAD + i * ROW;
      if (row.quiet) svg.append(rect(GUTTER, y, W - GUTTER - 2, ROW, "sk-quiet"));
      if (row.home) svg.append(rect(0, y + 1, GUTTER - 2, ROW - 2, "sk-home", 3));
      svg.append(line(GUTTER, y + ROW, W - 2, y + ROW, "sk-line"));
      svg.append(musicText(row.label, { x: GUTTER - 6, y: y + ROW / 2 + 6, size: 17, anchor: "end", cls: row.quiet ? "d-num" : "sk-name" }));
    });
    for (let k = 0; k <= Math.round(m.beats / m.cell); k++) {
      const beat = m.start + k * m.cell, bar = Math.abs(beat / m.barBeats - Math.round(beat / m.barBeats)) < EPS;
      const whole = Math.abs(beat - Math.round(beat)) < EPS;
      svg.append(line(x(beat), HEAD, x(beat), bottom, bar ? "sk-bar" : whole ? "sk-beat" : "sk-step"));
      if (bar && k * m.cell < m.beats - EPS) svg.append(s("text", { x: x(beat) + 4, y: 17, "font-size": 17, class: "d-num" }, String(Math.round(beat / m.barBeats) + 1)));
    }
    for (const b of m.blocks) {
      const from = Math.max(b.at, m.start), to = Math.min(b.at + b.len, m.start + m.beats);
      if (to - from < EPS) continue;
      const g = s("g", { class: "sk-block", "data-kind": b.kind, "data-selected": !!b.selected },
        rect(x(from) + 1.5, HEAD + b.row * ROW + 4, Math.max(5, (to - from) * step - 3), ROW - 8, "sk-shape", 3));
      svg.append(g);
    }
    cursor = rect(x(m.cursor.beat) + 0.5, HEAD + m.cursor.row * ROW + 1, Math.max(8, m.cell * step - 1), ROW - 2, "sk-cursor", 3);
    head = s("g", { class: "d-playhead" }, line(0, HEAD, 0, bottom, "d-playline", 2));
    svg.append(cursor, head);
    size(svg, W, H);
    place();
  }

  svg.addEventListener("click", (e) => {
    const box = svg.getBoundingClientRect(), px = e.clientX - box.left, row = Math.floor((e.clientY - box.top - HEAD) / ROW);
    if (px < GUTTER || row < 0 || row >= m.rows.length) return;
    onPick(row, m.start + Math.min(m.beats - EPS, (px - GUTTER) / step));
    el.focus({ preventScroll: true });
  });
  el.addEventListener("keydown", onKey);
  new ResizeObserver(() => { const w = Math.floor(el.clientWidth); if (w && w !== width) draw(); }).observe(el);
  return { el, draw, playhead(beat) { at = beat; place(); }, showCursor: () => cursor?.scrollIntoView({ block: "nearest" }) };
}
