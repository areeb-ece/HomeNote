// A keyboard from one note to another. Marks sit on the keys; with onPick the keys are real
// buttons, named by their place so a name can't give an answer away.
import { midi, pitchClass } from "../../lib/note.js";
import { s, rect, frame, size, fit, needLabel, mark, roving, hit } from "./svg.js";

const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const isBlack = (m) => NAMES[m % 12].length > 1;
const nameAt = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);

/**
 * from, to: note names with octaves. marks: [{ note, text?, kind? }], matched by pitch.
 * onPick({ note, midi }) makes it an input; a black key is given by its sharp name.
 * Returns a <div> with .setMarks(marks).
 */
export function piano({ from = "C4", to = "B4", marks = [], label, onPick = null }) {
  const input = !!onPick;
  const { el, svg, body } = frame("piano", label);
  let lo = midi(from), top = midi(to);
  // a keyboard starts and ends on a white key
  if (isBlack(lo)) lo--;
  if (isBlack(top)) top++;
  const keys = [];
  let whites = 0, blacks = 0;
  for (let m = lo; m <= top; m++) keys.push({ midi: m, black: isBlack(m), at: whites, n: isBlack(m) ? ++blacks : ++whites });
  const count = whites;
  let current = marks, layout = null;
  const back = s("g"), front = s("g");
  body.append(back, front);

  let board = null;
  if (input) {
    svg.removeAttribute("role");
    svg.removeAttribute("aria-label");
    svg.setAttribute("aria-hidden", "true");
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", needLabel(label));
    board = document.createElement("div");
    board.className = "draw-board";
    el.append(board);
    board.append(svg);
    for (const k of keys) {
      k.el = hit(k.black ? "draw-hit draw-black" : "draw-hit", `${k.black ? "black" : "white"} key ${k.n}`, { x: 0, y: 0, w: 0, h: 0 }, 1, 1);
      k.el.addEventListener("click", () => onPick({ note: nameAt(k.midi), midi: k.midi }));
      board.append(k.el);
    }
    roving(keys.map((k, col) => ({ el: k.el, row: 0, col })));
  }

  function drawMarks() {
    const { W, H, box, r } = layout;
    front.replaceChildren();
    for (const k of keys) { k.el?.removeAttribute("data-kind"); k.el?.removeAttribute("aria-description"); }
    for (const m of current) {
      const k = keys.find((k) => k.midi === midi(m.note));
      if (!k) continue;
      const b = box(k);
      front.append(mark(m, b.x + b.w / 2, b.y + b.h - r - (k.black ? 5 : 8), k.black ? r - 2 : r));
      if (!k.el) continue;
      const kind = m.kind ?? "note";
      k.el.dataset.kind = kind;
      k.el.setAttribute("aria-description", kind === "right" || kind === "wrong" ? kind : "marked");
    }
  }

  fit(el, (px) => {
    const min = input ? 40 : 30, pad = 2;
    const w = Math.max(min, Math.min(44, Math.floor((px - pad * 2) / count)));
    const height = input ? 150 : 112, bw = Math.round(w * 0.64), bh = Math.round(height * 0.6);
    const W = count * w + pad * 2, H = height + pad * 2;
    const box = (k) => (k.black ? { x: pad + k.at * w - bw / 2, y: pad, w: bw, h: bh } : { x: pad + k.at * w, y: pad, w, h: height });
    layout = { W, H, box, r: Math.min(14, w / 2 - 1) };
    back.replaceChildren();
    for (const k of [...keys].sort((a, b) => a.black - b.black)) {
      const b = box(k);
      back.append(rect(b.x, b.y, b.w, b.h, k.black ? "d-key-black" : "d-key-white", 2));
    }
    size(svg, W, H);
    if (board) {
      board.style.setProperty("width", `${W}px`);
      board.style.setProperty("height", `${H}px`);
      for (const k of keys) {
        const b = box(k);
        for (const [p, v] of [["left", b.x / W], ["top", b.y / H], ["width", b.w / W], ["height", b.h / H]]) k.el.style.setProperty(p, `${v * 100}%`);
      }
    }
    drawMarks();
  });

  el.setMarks = (next) => { current = next; drawMarks(); };
  return el;
}
