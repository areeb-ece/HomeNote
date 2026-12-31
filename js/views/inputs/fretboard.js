// Find a place for a note on one string.
import { h } from "../../ui.js";
import { createInput, holdNote, status } from "./shared.js";
import { necks, stringName } from "./neck.js";
import { midiAt } from "../../lib/guitar.js";

export function fretboardInput(pub, env) {
  const input = createInput(env, "fretboard"), { string, maxFret } = pub.input;
  const board = necks(input, { maxFret, leftHanded: env.settings.leftHanded, asked: string, pick: ({ fret }) => input.done({ string, fret }) });
  const said = status(), name = stringName(string);
  const heard = env.mic ? h("p", { class: "input-hint input-mic", text: "Or play it. I'm listening." }) : null;
  input.el.append(...[h("p", { class: "input-ask", text: name[0].toUpperCase() + name.slice(1) }), board, heard, said].filter(Boolean));
  input.onLock(() => heard?.remove());
  let listening = false;
  return {
    input,
    start() {
      if (!env.mic || listening || input.locked) return;
      listening = true;
      holdNote(input, (midi) => input.done({ midi }));
    },
    reveal({ given, result }) {
      input.lock();
      const frets = result?.frets ?? [], marks = frets.map((fret) => ({ string, fret, kind: "right" }));
      let mine = given?.fret ?? null;
      if (given?.midi != null) mine = given.midi - midiAt(string, 0);
      const missed = mine != null && !result?.right && !frets.includes(mine);
      if (missed && mine >= 0 && mine <= maxFret) marks.push({ string, fret: mine, kind: "wrong" });
      board.setMarks(marks);
      const place = (f) => (f ? `fret ${f}` : "the open string");
      said.classList.add("sr-only");
      said.say([
        result?.right ? "Right." : missed && mine >= 0 && mine <= maxFret ? `You chose ${place(mine)}, wrong.` : given ? "Wrong." : "",
        frets.length ? `It is at ${frets.map(place).join(" and ")}.` : "",
      ].join(" ").trim());
    },
  };
}
