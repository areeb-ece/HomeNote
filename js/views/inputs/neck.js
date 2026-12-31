// The drawn fretboard and piano as answer inputs: necks short enough not to scroll on a phone,
// and the marks put on them afterwards.
import { h } from "../../ui.js";
import { fretboard } from "../draw/fretboard.js";
import { piano } from "../draw/piano.js";
import { openNote, noteAt } from "../../lib/guitar.js";

const WIDE = "(min-width: 1000px)";
const ORDINAL = ["", "1st", "2nd", "3rd", "4th", "5th", "6th"];
export const stringName = (string) => `${string === 6 ? "low " : string === 1 ? "high " : ""}${openNote(string)[0]} string (${ORDINAL[string]})`;

/**
 * Necks of frets 0 to maxFret: two stacked on a narrow screen, one on a wide one, or just the
 * first when it is all there is. pick({ string, fret, note }). With asked, every press counts
 * as that string, which is highlighted.
 */
export function necks(input, { maxFret, leftHanded, asked = null, pick }) {
  const el = h("div", { class: "input-necks" });
  const wide = matchMedia(WIDE);
  let boards = [], marks = [];
  function neck(from, to) {
    const label = `${asked ? stringName(asked) : "Fretboard"}, frets ${from} to ${to}`;
    const board = fretboard({ from, to, leftHanded, label, onPick: ({ string, fret }) => {
      if (input.locked) return;
      const on = asked ?? string;
      pick({ string: on, fret, note: noteAt(on, fret) });
    } });
    board.classList.add("input-neck");
    if (asked) {
      let first = null;
      for (const b of board.querySelectorAll(".draw-hit")) {
        const [, string, place] = /string (\d), (.*)/.exec(b.getAttribute("aria-label"));
        b.tabIndex = -1;
        if (+string === asked) {
          b.dataset.asked = "";
          if (place === (from ? `fret ${from}` : "open")) first = b;
        }
        // whichever row is pressed, it is the asked string that answers
        b.setAttribute("aria-label", `string ${asked}, ${place}`);
        b.dataset.place = place === "open" ? "0" : place.slice(5);
      }
      first.tabIndex = 0;
    }
    return board;
  }
  function build() {
    const ranges = wide.matches || maxFret <= 6 ? [[0, maxFret]] : [[0, 6], [7, maxFret]];
    boards = ranges.map(([from, to]) => neck(from, to));
    el.replaceChildren(...boards);
    paint();
    if (input.locked) for (const b of el.querySelectorAll("button")) b.setAttribute("aria-disabled", "true");
  }
  function paint() {
    for (const board of boards) {
      board.setMarks(marks);
      for (const m of marks) {
        const b = board.querySelector(`[data-asked][data-place="${m.fret}"]`);
        if (b && m.string === asked) b.dataset.mark = m.kind;
      }
    }
  }
  build();
  wide.addEventListener("change", build);
  input.onDestroy(() => wide.removeEventListener("change", build));
  el.setMarks = (next) => { marks = next; paint(); };
  return el;
}

/**
 * Keyboards from C4 up. octaves 2 is one long keyboard where it fits and two short ones,
 * lower first, where it doesn't. pick({ note, midi }).
 */
export function keyboards(input, { octaves, pick }) {
  const el = h("div", { class: "input-keys" });
  const wide = matchMedia(WIDE);
  let boards = [], marks = [];
  function build() {
    const ranges = octaves === 1 ? [["C4", "B4", "Piano"]] : wide.matches ? [["C4", "B5", "Piano"]] : [["C4", "B4", "Piano, lower octave"], ["C5", "B5", "Piano, higher octave"]];
    boards = ranges.map(([from, to, label]) => piano({ from, to, label, onPick: (p) => { if (!input.locked) pick(p); } }));
    el.replaceChildren(...boards);
    paint();
    if (input.locked) for (const b of el.querySelectorAll("button")) b.setAttribute("aria-disabled", "true");
  }
  function paint() {
    for (const board of boards) {
      board.setMarks(marks);
      for (const key of board.querySelectorAll(".draw-hit")) {
        const kind = key.dataset.kind;
        if (kind === "right" || kind === "wrong") key.dataset.mark = kind;
      }
    }
  }
  build();
  if (octaves > 1) {
    wide.addEventListener("change", build);
    input.onDestroy(() => wide.removeEventListener("change", build));
  }
  el.setMarks = (next) => { marks = next; paint(); };
  return el;
}
