// A chord shape on the top three strings: one dot on each, starting from the shape you're on.
import { h, block } from "../../ui.js";
import { createInput, button, status } from "./shared.js";
import { fretboard } from "../draw/fretboard.js";

const STRINGS = [3, 2, 1]; // the order frets are given in
const NAMES = { 3: "G string", 2: "B string", 1: "high E string" };
const WIDE = "(min-width: 760px)";
const place = (fret) => (fret ? `fret ${fret}` : "open");
const listed = (frets) => STRINGS.map((s, i) => `${NAMES[s]} ${place(frets[i])}`).join(", ");

export function shape(pub, env) {
  const input = createInput(env, "shape"), { maxFret, start } = pub.input;
  const el = h("div", { class: "input-necks" }), wide = matchMedia(WIDE), said = status();
  said.classList.add("sr-only");
  const chosen = [null, null, null];
  let boards = [], marks = null;

  // Short enough never to scroll: three necks on a phone, two on a wide screen.
  function build() {
    const per = wide.matches ? 8 : 5;
    boards = [];
    for (let from = 0, to = per; from <= maxFret; from = to + 1, to += per) {
      const last = Math.min(to, maxFret);
      const board = fretboard({ from, to: last, strings: STRINGS, leftHanded: env.settings.leftHanded, label: `Top three strings, frets ${from} to ${last}`, onPick: pick });
      board.classList.add("input-neck");
      // buttons come out in the order they are seen, so each is read from its own label
      for (const b of board.querySelectorAll(".draw-hit")) {
        const [, string, where] = /string (\d), (.*)/.exec(b.getAttribute("aria-label"));
        b.dataset.string = string;
        b.dataset.place = where === "open" ? "0" : where.slice(5);
        const starts = start.frets[STRINGS.indexOf(+string)] === +b.dataset.place;
        b.toggleAttribute("data-from", starts);
        b.setAttribute("aria-label", `${NAMES[string]}, ${where}${starts ? ", where you start" : ""}`);
      }
      boards.push(board);
    }
    el.replaceChildren(...boards);
    paint();
    if (input.locked) for (const b of el.querySelectorAll("button")) b.setAttribute("aria-disabled", "true");
  }
  function paint() {
    const now = marks ?? chosen.flatMap((fret, i) => (fret == null ? [] : [{ string: STRINGS[i], fret, kind: "note" }]));
    for (const board of boards) board.setMarks(now);
    for (const b of el.querySelectorAll(".draw-hit")) {
      const i = STRINGS.indexOf(+b.dataset.string);
      if (!marks) b.setAttribute("aria-pressed", String(chosen[i] === +b.dataset.place));
      const kind = marks && b.dataset.kind;
      if (kind) b.dataset.mark = kind;
    }
  }
  function pick({ string, fret }) {
    if (input.locked) return;
    chosen[STRINGS.indexOf(string)] = fret;
    said.say(`${NAMES[string]}, ${place(fret)}`);
    paint();
    ready();
  }
  const full = () => chosen.every((f) => f != null);
  const check = button("Check", () => { if (full()) input.done({ frets: [...chosen] }); }, { cls: "sd-btn sd-primary" });
  const ready = () => block(check, full() ? "" : "Put a dot on all three strings first");

  build();
  ready();
  wide.addEventListener("change", build);
  input.onDestroy(() => wide.removeEventListener("change", build));
  const hint = h("p", { class: "input-hint input-key", text: "Dashed boxes are the shape you're on. Put a dot on each of the top three strings, even one that stays." });
  input.el.append(hint, el, said, h("div", { class: "actions input-actions" }, check));
  // Enter on a fret places a dot; anywhere else it checks.
  input.keys((e) => {
    if (e.key !== "Enter" || !full() || e.target.closest?.("button, a[href], summary")) return false;
    check.click();
    return true;
  });
  return {
    input,
    reveal({ given, result }) {
      input.lock();
      const best = result?.frets, mine = given?.frets;
      marks = [];
      STRINGS.forEach((string, i) => {
        // any shape that is near enough is right all over; otherwise string by string
        const right = result?.right || (mine && best && mine[i] === best[i]);
        if (mine) marks.push({ string, fret: mine[i], kind: right ? "right" : "wrong" });
        if (best && !result.right && (!mine || mine[i] !== best[i])) marks.push({ string, fret: best[i], kind: "right" });
      });
      paint();
      hint.textContent = "Dashed boxes are the shape you were on.";
      said.classList.remove("sr-only");
      said.say(result?.right ? "Right." : `${mine ? "Wrong. " : ""}${best ? `A nearest shape: ${listed(best)}.` : ""}`.trim());
    },
  };
}
