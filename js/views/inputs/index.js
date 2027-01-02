// The answer inputs: one for each question.input.kind. The session player mounts el, calls
// start() when the question's sound starts, reveal() once it has been graded, and destroy().
import { choices } from "./choices.js";
import { degrees } from "./degrees.js";
import { notes } from "./notes.js";
import { fretboardInput, pianoInput } from "./fretboard.js";
import { play } from "./play.js";
import { tap } from "./tap.js";
import { listenTap } from "./listen-tap.js";
import { twoTaps } from "./two-taps.js";
import { sing } from "./sing.js";
import { singAlong } from "./sing-along.js";
import { numerals } from "./numerals.js";
import { chordNames } from "./chord-names.js";
import { shape } from "./shape.js";
import { sections } from "./sections.js";
import { explain } from "./explain.js";

const KINDS = { choices, degrees, notes, fretboard: fretboardInput, piano: pianoInput, play, tap, listenTap, twoTaps, sing, singAlong, numerals, chordNames, shape, sections, explain };

/**
 * @param {{ drillId: string, input: { kind: string }, show: object }} pub publicPart(question)
 * @param {object} env what the player lends it: settings, sound, mic, latencyMs, commit(answer), which is
 *   called at most once, and the rest listed in question.js
 * @returns {{ input: object, start(handle?): void, reveal(o: { wanted, given, result }): { under?, keys?, title?, line?, small? }, destroy(): void }}
 */
export function inputFor(pub, env) {
  const make = KINDS[pub.input.kind];
  if (!make) throw new RangeError(`There is no input "${pub.input.kind}"`);
  const made = make(pub, env);
  return {
    ...made,
    start: (handle = null) => made.start?.(handle),
    reveal(answer) { made.input.lock(); return made.reveal(answer) ?? {}; },
    destroy: () => made.input.destroy(),
  };
}
