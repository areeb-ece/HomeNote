// Find a note on one octave of keys.
import { h } from "../../ui.js";
import { createInput, holdNote, status } from "./shared.js";
import { keyboards } from "./neck.js";
import { pitchClass } from "../../lib/note.js";

// the drawn keys are named with sharps
const KEYS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const keyFor = (midi) => `${KEYS[midi % 12]}4`;

export function pianoInput(pub, env) {
  const input = createInput(env, "piano");
  const board = keyboards(input, { octaves: 1, pick: ({ midi }) => input.done({ midi }) });
  const said = status();
  const heard = env.mic ? h("p", { class: "input-hint input-mic", text: "Or play it. I'm listening." }) : null;
  input.el.append(...[board, heard, said].filter(Boolean));
  input.onLock(() => heard?.remove());
  let listening = false;
  return {
    input,
    start() {
      if (!env.mic || listening || input.locked) return;
      listening = true;
      holdNote(input, (midi) => input.done({ midi }));
    },
    reveal({ wanted, given, result }) {
      input.lock();
      const right = keyFor(pitchClass(wanted));
      const marks = [{ note: right, kind: "right" }];
      if (given?.midi != null && !result?.right) marks.push({ note: keyFor(given.midi), kind: "wrong" });
      board.setMarks(marks);
      said.classList.add("sr-only");
      said.say(result?.right ? "Right." : given ? "Wrong. The right key is marked." : "The right key is marked.");
    },
  };
}
