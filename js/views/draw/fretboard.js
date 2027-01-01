// The neck as the player sees it in a chord chart: low E at the bottom, frets left to right
// (right to left when left-handed). One unit is one pixel. With onPick it is an input made
// of real buttons, one per string and fret.
import { s, line, circle, rect, frame, size, fit, needLabel, mark, roving, hit } from "./svg.js";

const DOTS = [3, 5, 7, 9, 12, 15, 17, 19, 21];
const STRINGS = [1, 2, 3, 4, 5, 6]; // top row to bottom row

/**
 * marks: [{ string, fret, text?, kind? }]. onPick({ string, fret }) makes it an input.
 * strings: the ones that can be pressed; the others are drawn closer, dashed, with no buttons.
 * Returns a <div> with .setMarks(marks).
 */
export function fretboard({ marks = [], from = 0, to = 5, leftHanded = false, label, onPick = null, strings = STRINGS }) {
  const input = !!onPick;
  const { el, svg, body } = frame("fret", label);
  const gap = input ? 44 : 28;
  const first = from === 0 ? 1 : from, frets = to - first + 1;
  const open = from === 0 ? (input ? 44 : 30) : 8;
  const tall = STRINGS.map((string) => (strings.includes(string) ? gap : gap / 2));
  let current = marks, layout = null;
  const back = s("g"), front = s("g");
  body.append(back, front);

  let grid = null;
  const buttons = [];
  if (input) {
    // an input is a group of buttons, not a picture
    svg.removeAttribute("role");
    svg.removeAttribute("aria-label");
    svg.setAttribute("aria-hidden", "true");
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", needLabel(label));
    const board = document.createElement("div");
    board.className = "draw-board";
    grid = document.createElement("div");
    el.append(board);
    board.append(svg, grid);
    STRINGS.forEach((string, row) => {
      if (!strings.includes(string)) return;
      for (let fret = from; fret <= to; fret++) {
        const b = hit("draw-hit", `string ${string}, ${fret ? `fret ${fret}` : "open"}`, { x: 0, y: 0, w: 0, h: 0 }, 1, 1);
        b.addEventListener("click", () => onPick({ string, fret }));
        buttons.push({ el: b, string, fret, row, col: 0 });
      }
    });
    // in the order they are seen, so reading order and arrow keys agree
    for (const b of buttons) b.col = leftHanded ? to - b.fret : b.fret - from;
    grid.append(...[...buttons].sort((a, b) => a.row - b.row || a.col - b.col).map((b) => b.el));
    // start on the lowest string's lowest fret, whichever way the neck faces
    roving(buttons, buttons.find((b) => b.string === Math.max(...strings) && b.fret === from).el);
  }

  function drawMarks() {
    const { x, y, r, W } = layout;
    front.replaceChildren();
    for (const b of buttons) { b.el.removeAttribute("data-kind"); b.el.removeAttribute("aria-description"); }
    for (const m of current) {
      if (m.fret < from || m.fret > to || m.string < 1 || m.string > 6) continue;
      front.append(mark(m, x(m.fret), y(m.string), r));
      const b = buttons.find((b) => b.string === m.string && b.fret === m.fret);
      if (!b) continue;
      const kind = m.kind ?? "note";
      b.el.dataset.kind = kind;
      b.el.setAttribute("aria-description", kind === "right" || kind === "wrong" ? kind : "marked");
    }
  }

  fit(el, (px) => {
    const pad = 6, top = 4;
    const cell = Math.max(input ? 46 : 32, Math.min(64, Math.floor((px - open - pad * 2) / frets)));
    const W = pad * 2 + open + cell * frets, H = top + tall.reduce((a, b) => a + b) + 20;
    const flip = (v) => (leftHanded ? W - v : v);
    const nut = pad + open;
    // the middle of a fret's cell; fret 0 sits left of the nut
    const x = (fret) => flip(fret === 0 ? pad + open / 2 : nut + (fret - first + 0.5) * cell);
    const y = (string) => tall.slice(0, string - 1).reduce((a, b) => a + b, top) + tall[string - 1] / 2;
    layout = { x, y, r: input ? 13 : 11, W };
    back.replaceChildren();
    for (let f = first; f <= to; f++) {
      // between two strings: the middle pair, or the pairs either side of it at 12
      if (DOTS.includes(f)) for (const a of f === 12 ? [2, 4] : [3]) back.append(circle(x(f), (y(a) + y(a + 1)) / 2, 4.5, "d-inlay"));
      back.append(s("text", { x: x(f), y: H - 5, class: "d-num", "text-anchor": "middle", "font-size": 13 }, f));
    }
    for (let i = 0; i <= frets; i++) {
      const at = flip(nut + i * cell), isNut = i === 0 && from === 0;
      back.append(line(at, y(1), at, y(6), isNut ? "d-nut" : "d-fret", isNut ? 5 : 1.4));
    }
    for (const string of STRINGS) back.append(line(flip(pad + (from === 0 ? open : 0)), y(string), flip(W - pad), y(string), strings.includes(string) ? "d-string" : "d-string d-off", 0.8 + (string - 1) * 0.35));
    size(svg, W, H);
    for (const b of buttons) {
      const w = b.fret === 0 ? open : cell, mid = x(b.fret);
      for (const [p, v] of [["left", (mid - w / 2) / W], ["top", (y(b.string) - gap / 2) / H], ["width", w / W], ["height", gap / H]]) b.el.style.setProperty(p, `${v * 100}%`);
    }
    if (grid) { el.firstChild.style.setProperty("width", `${W}px`); el.firstChild.style.setProperty("height", `${H}px`); }
    drawMarks();
  });

  el.setMarks = (next) => { current = next; drawMarks(); };
  return el;
}
