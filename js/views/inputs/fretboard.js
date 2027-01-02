// Find a note: on one string of the guitar, or on an octave of keys.
import { createInput, holdNote } from "./shared.js";
import { neck, keyboard } from "./neck.js";
import { midiAt } from "../../lib/guitar.js";
import { pitchClass } from "../../lib/note.js";
import { small } from "../../keys.js";

/** With the mic open, playing it on the real thing is an answer too. */
function orPlay(input, env) {
  let listening = false;
  const line = env.mic ? small("Or play it. I'm listening.") : null;
  return { line, start() { if (env.mic && !listening && !input.locked) { listening = true; holdNote(input, (midi) => input.done({ midi })); } } };
}

export function fretboardInput(pub, env) {
  const input = createInput(env, "fretboard"), { string, maxFret } = pub.input, live = orPlay(input, env);
  const make = (pick, locked) => neck({ maxFret, leftHanded: env.settings.leftHanded, asked: string, pick, locked });
  input.beds.append(make(({ fret }) => input.done({ string, fret }), () => !input.live));
  return {
    input, line: live.line, start: live.start,
    reveal({ given, result }) {
      const frets = result?.frets ?? [], marks = frets.map((fret) => ({ string, fret, kind: "right", text: "it" }));
      const mine = given?.midi != null ? given.midi - midiAt(string, 0) : given?.fret ?? null;
      if (mine != null && !result.right && !frets.includes(mine) && mine >= 0 && mine <= maxFret) marks.push({ string, fret: mine, kind: "wrong", text: "yours" });
      const board = make(({ note }) => env.sing?.(note), () => false);
      board.setMarks(marks);
      return { keys: (under) => [board, under] };
    },
  };
}

export function pianoInput(pub, env) {
  const input = createInput(env, "piano"), live = orPlay(input, env);
  input.beds.append(keyboard({ pick: ({ midi }) => input.done({ midi }), locked: () => !input.live }));
  return {
    input, line: live.line, start: live.start,
    reveal({ wanted, given, result }) {
      const marks = [{ midi: 60 + pitchClass(wanted), kind: "right", text: "it" }];
      if (given?.midi != null && !result.right) marks.push({ midi: 60 + (given.midi % 12), kind: "wrong", text: "yours" });
      const board = keyboard({ pick: ({ note }) => env.sing?.(note) });
      board.setMarks(marks);
      return { keys: (under) => [board, under] };
    },
  };
}
