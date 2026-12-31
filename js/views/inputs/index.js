// The answer inputs: one for each question.input.kind. The session player mounts el, calls
// start() when the question's sound starts, reveal() once it has been graded, and destroy().
import { choices } from "./choices.js";
import { degrees } from "./degrees.js";
import { notes } from "./notes.js";
import { fretboardInput } from "./fretboard.js";
import { pianoInput } from "./piano.js";
import { play } from "./play.js";
import { tap } from "./tap.js";
import { sing } from "./sing.js";
import { singAlong } from "./sing-along.js";

export { selfMark, micLevel } from "./shared.js";

const KINDS = { choices, degrees, notes, fretboard: fretboardInput, piano: pianoInput, play, tap, sing, singAlong };

/**
 * @param {{ drillId: string, input: { kind: string }, show: object }} pub publicPart(question)
 * @param {{ settings: object, sound: object, mic: object|null, latencyMs?: number,
 *   commit(answer: any): void, hearAnswer(): Promise<any> }} env commit is called at most once
 * @returns {{ el: HTMLElement, start(handle?: { startTime: number, seconds: number }|null): void,
 *   reveal(o: { wanted: any, given: any, result: object }): void, destroy(): void }}
 */
export function inputFor(pub, env) {
  const make = KINDS[pub.input.kind];
  if (!make) throw new RangeError(`There is no input "${pub.input.kind}"`);
  const made = make(pub, env);
  let revealed = false;
  return {
    el: made.input.el,
    start: (handle = null) => made.start?.(handle),
    reveal(answer) {
      if (revealed) return;
      revealed = true;
      made.reveal(answer);
    },
    destroy: () => made.input.destroy(),
  };
}
