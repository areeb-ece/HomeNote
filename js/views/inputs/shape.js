// A chord shape on the top three strings: one dot on each, starting from the shape you're on.
import { h } from "../../ui.js";
import { createInput } from "./shared.js";
import { neck } from "./neck.js";

const STRINGS = [3, 2, 1]; // the order frets are given in
const NAMES = { 3: "G string", 2: "B string", 1: "high E string" };
const place = (fret) => (fret ? `fret ${fret}` : "open");

export function shape(pub, env) {
  const input = createInput(env, "shape"), { maxFret, start } = pub.input, chosen = [null, null, null];
  const err = h("p", { class: "err", role: "alert" }), said = h("p", { class: "sr-only", role: "status" });
  const from = Object.fromEntries(STRINGS.map((s, i) => [s, start.frets[i]]));
  const make = (pick, locked) => neck({ maxFret, strings: [1, 2, 3], leftHanded: env.settings.leftHanded, from, pick, locked });
  const board = make(({ string, fret }) => {
    chosen[STRINGS.indexOf(string)] = fret;
    err.textContent = "";
    said.textContent = `${NAMES[string]}, ${place(fret)}`;
    board.setMarks(chosen.flatMap((f, i) => (f == null ? [] : [{ string: STRINGS[i], fret: f, kind: "note" }])));
    input.changed();
  }, () => !input.live);
  input.beds.append(board);
  input.stage.append(said);
  requestAnimationFrame(() => { const b = board.button(3, start.frets[0]); if (b) board.scrollLeft = b.offsetLeft - board.clientWidth / 2; });
  input.pedal = { label: "Check", go: true, run() {
    if (chosen.some((f) => f == null)) { err.textContent = "Put a dot on all three strings first, even one that stays."; return; }
    input.done({ frets: [...chosen] });
  } };
  return {
    input, err,
    reveal({ given, result }) {
      const best = result?.frets, mine = given?.frets, marks = [];
      STRINGS.forEach((string, i) => {
        // any shape that is near enough is right all over; otherwise string by string
        const right = result?.right || (mine && best && mine[i] === best[i]);
        if (mine) marks.push({ string, fret: mine[i], kind: right ? "right" : "wrong", text: right ? "" : "yours" });
        if (best && !result.right && (!mine || mine[i] !== best[i])) marks.push({ string, fret: best[i], kind: "right" });
      });
      const after = make(({ note }) => env.sing?.(note), () => false);
      after.setMarks(marks);
      const line = !result.right && best ? `A nearest shape: ${STRINGS.map((s, i) => `${NAMES[s]} ${place(best[i])}`).join(", ")}.` : null;
      return { line, keys: (under) => [after, under] };
    },
  };
}
