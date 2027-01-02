// Shared SVG helpers for the drawings: elements, the labelled frame, redrawing to width,
// drawn accidentals (the site's fonts lack them) and the marks used on necks and keys.
import { musicParts, plainMusic } from "../../lib/music-text.js";

const NS = "http://www.w3.org/2000/svg";

/** s("circle", { cx, class }, child…). Plain attributes only: never a style attribute. */
export function s(tag, attrs, ...children) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) el.setAttribute(k, v === true ? "" : v);
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c);
  return el;
}
export const path = (d, cls) => s("path", { d, class: cls });
export const line = (x1, y1, x2, y2, cls, width) => s("line", { x1, y1, x2, y2, class: cls, "stroke-width": width });
export const rect = (x, y, width, height, cls, rx) => s("rect", { x, y, width, height, class: cls, rx });
export const circle = (cx, cy, r, cls) => s("circle", { cx, cy, r, class: cls });

export function needLabel(label) {
  if (typeof label !== "string" || !label.trim()) throw new TypeError("a drawing needs a label");
  return label;
}
/**
 * A scrolling <div> holding one <svg role="img">. Its content sits in a hidden group, so a
 * screen reader hears only the caller's label.
 */
export function frame(kind, label) {
  const el = document.createElement("div");
  el.className = `draw draw-${kind}`;
  const body = s("g", { "aria-hidden": "true" });
  const svg = s("svg", { role: "img", "aria-label": needLabel(label), focusable: "false" }, body);
  el.append(svg);
  return { el, svg, body };
}
/** One unit is one CSS pixel (times k), so text never shrinks: a wide drawing scrolls instead. */
export function size(svg, width, height, k = 1) {
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("width", Math.round(width * k));
  svg.setAttribute("height", Math.round(height * k));
}
/** Draws for 320px at once, then again whenever the space it has changes. */
export function fit(el, draw) {
  let last = 320;
  draw(last);
  new ResizeObserver(() => {
    const w = Math.floor(el.clientWidth);
    if (w && w !== last) { last = w; draw(w); }
  }).observe(el);
}

// Accidentals around a notehead at 0,0 on a staff whose spaces are 10. Thin strokes and
// thick bars, as engraved. left/right: how far the ink reaches.
const FLAT = "M-3 -15V5.5M-3 -1.5C0 -5 4.6 -5 4.4 -1.6C4.2 1.4 0.6 3.4 -3 5.5";
export const ACCIDENTALS = {
  "-2": { w: 15, parts: [[FLAT, -3.8], [FLAT, 3.8]] },
  "-1": { w: 8, parts: [[FLAT, 0]] },
  0: { w: 7, parts: [["M-2.6 -13V6M2.6 -6V13", 0], ["M-2.6 -2.6L2.6 -4.6M-2.6 4.6L2.6 2.6", 0, "d-bar"]] },
  1: { w: 10, parts: [["M-2 -11.5V14M2.2 -14V11.5", 0], ["M-4.8 -2.8L4.8 -6M-4.8 6L4.8 2.8", 0, "d-bar"]] },
  2: { w: 10, parts: [["M-3.6 -3.6L3.6 3.6M-3.6 3.6L3.6 -3.6", 0], ["M-4 -4h.01M4 -4h.01M-4 4h.01M4 4h.01", 0, "d-bar"]] },
};
export function accidental(acc, x, y, k = 1) {
  return s("g", { class: "d-acc", transform: `translate(${x} ${y}) scale(${k})` },
    ACCIDENTALS[acc].parts.map(([d, dx, cls]) => s("path", { d, class: cls, transform: dx ? `translate(${dx} 0)` : null })));
}

const SIGNS = { "♭": -1, "♯": 1, "♮": 0, "𝄫": -2, "𝄪": 2 };
// Rough advances in em for the text face: enough to centre the short labels used here.
const advance = (c) => (/[0-9]/.test(c) ? 0.58 : /[A-HNOQUV]/.test(c) ? 0.68 : /[MW]/.test(c) ? 0.85 : /[ilI.,'|: ]/.test(c) ? 0.28 : 0.54);
/**
 * A short label such as "B♭", "♭3" or "F#" as text and drawn signs. anchor: start, middle
 * or end. Returns a <g>; its .width is the estimated width.
 */
export function musicText(text, { x = 0, y = 0, size: fs = 17, anchor = "middle", cls = "d-text" } = {}) {
  const k = fs / 25;
  const bits = musicParts(plainMusic(text)).map((p) => (p.sign
    ? { acc: SIGNS[p.sign], w: (ACCIDENTALS[SIGNS[p.sign]].w + 1.5) * k }
    : { text: p.text, w: [...p.text].reduce((a, c) => a + advance(c), 0) * fs }));
  const width = bits.reduce((a, b) => a + b.w, 0);
  const g = s("g", { class: cls });
  let at = x - (anchor === "middle" ? width / 2 : anchor === "end" ? width : 0);
  for (const b of bits) {
    if (b.text != null) g.append(s("text", { x: at, y, "font-size": fs }, b.text));
    // a flat's bowl sits on the baseline; the others are centred on a digit
    else g.append(accidental(b.acc, at + b.w / 2, b.acc === -1 || b.acc === -2 ? y - 5.5 * k : y - fs * 0.36, k));
    at += b.w;
  }
  g.width = width;
  return g;
}

export const KINDS = ["home", "note", "chord", "outside", "ghost", "right", "wrong"];
const TICK = "M-4.5 0.5L-1.5 3.5L4.5 -3.5", CROSS = "M-4 -4L4 4M-4 4L4 -4";
/**
 * A mark of radius r at x,y. Each kind has its own shape, so colour is never the only cue:
 * home a square, chord a hexagon, outside a diamond, ghost dashed, right a tick, wrong a cross.
 */
export function mark({ kind = "note", text = null }, x, y, r = 11) {
  if (!KINDS.includes(kind)) throw new RangeError(`"${kind}" is not a kind of mark`);
  const g = s("g", { class: "d-mark", "data-kind": kind, transform: `translate(${x} ${y})` });
  const q = r * 0.92, label = text != null && text !== "" ? musicText(String(text), { y: 6, cls: "d-marktext" }) : null;
  // A name too wide for the dot makes it longer.
  const half = Math.max(r, label ? label.width / 2 + 5 : 0);
  if (kind === "home") g.append(rect(-q, -q, q * 2, q * 2, "d-shape", 2));
  else if (kind === "chord") g.append(path(`M${-r * 1.08} 0L${-r * 0.54} ${-r * 0.94}H${r * 0.54}L${r * 1.08} 0L${r * 0.54} ${r * 0.94}H${-r * 0.54}Z`, "d-shape"));
  else if (kind === "outside") g.append(path(`M0 ${-r * 1.22}L${r * 1.22} 0L0 ${r * 1.22}L${-r * 1.22} 0Z`, "d-shape"));
  // the dashes sit on their own patch of sheet, so they show on a black key too
  else if (kind === "ghost") g.append(circle(0, 0, r, "d-back"), circle(0, 0, r - 2.5, "d-shape"));
  else g.append(half > r ? rect(-half, -r, half * 2, r * 2, "d-shape", r) : circle(0, 0, r, "d-shape"));
  const symbol = kind === "right" ? TICK : kind === "wrong" ? CROSS : null;
  if (label) {
    g.append(label);
    if (symbol) g.append(s("g", { class: "d-badge", transform: `translate(${half * 0.9} ${-r * 0.85})` }, circle(0, 0, 6, "d-badgeback"), s("path", { d: symbol, transform: "scale(.8)", class: "d-symbol" })));
  } else if (symbol) g.append(path(symbol, "d-symbol"));
  return g;
}

/**
 * One tab stop for a set of buttons laid out in rows and columns: arrows move to the next
 * one in that direction, Home and End to the ends of the row.
 */
export function roving(buttons, start = buttons[0]?.el) {
  // buttons: [{ el, row, col }], row 0 at the top and col 0 at the left
  const at = (b) => buttons.find((x) => x.el === b);
  const stop = (el) => { for (const b of buttons) b.el.tabIndex = b.el === el ? 0 : -1; };
  stop(start);
  for (const { el } of buttons) {
    el.addEventListener("focus", () => stop(el));
    el.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const me = at(el), row = buttons.filter((b) => b.row === me.row).sort((a, b) => a.col - b.col);
      let to;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") to = row[row.indexOf(me) + (e.key === "ArrowRight" ? 1 : -1)];
      else if (e.key === "ArrowUp" || e.key === "ArrowDown") to = buttons.find((b) => b.col === me.col && b.row === me.row + (e.key === "ArrowDown" ? 1 : -1));
      else if (e.key === "Home") to = row[0];
      else if (e.key === "End") to = row[row.length - 1];
      else return;
      e.preventDefault();
      to?.el.focus();
    });
  }
}

/** An invisible button over part of a drawing, placed in the drawing's own units. */
export function hit(cls, name, box, width, height) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.setAttribute("aria-label", name);
  const pc = (v, of) => `${(v / of) * 100}%`;
  b.style.setProperty("left", pc(box.x, width));
  b.style.setProperty("top", pc(box.y, height));
  b.style.setProperty("width", pc(box.w, width));
  b.style.setProperty("height", pc(box.h, height));
  return b;
}
