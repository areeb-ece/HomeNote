// One question from asking to the reveal. It alone holds the whole question: a view gets
// publicPart() until the answer is in, and the sound only to hand to the player.
import { publicPart } from "../drills/contract.js";
import { drillOf } from "../drills/index.js";

/**
 * @param {object} question
 * @param {{ limitSec?: number|null }} [o] limitSec: a test's time limit, counted from the clock's start
 */
export function createRun(question, { limitSec = null } = {}) {
  const drill = drillOf(question.drillId);
  let started = null, result = null, given, plays = 0;
  return {
    pub: publicPart(question),
    /** What to play now. Null for silent questions. */
    sound: () => (plays > 0 && question.again) || question.sound,
    canReplay: () => question.sound !== null && result === null && (question.replays === null || plays <= question.replays),
    /** Call when the question starts sounding, or is shown, with the time on one steady clock in ms. */
    begin(at) { plays++; started ??= at + question.clock * 1000; },
    /** Milliseconds left of the limit, or null. */
    left: (at) => (limitSec === null || started === null || result ? null : Math.max(0, started + limitSec * 1000 - at)),
    /** Marks the answer. Later calls change nothing. */
    commit(answer, at) {
      if (result) return result;
      given = answer;
      const ms = Math.max(0, Math.round(at - (started ?? at)));
      result = { ...drill.grade(question, answer), ms };
      if (limitSec !== null && ms > limitSec * 1000 + 250) Object.assign(result, { right: false, late: true });
      return result;
    },
    get result() { return result; },
    /** Only after the answer is in, or for a self-marked question once the person has sung. */
    reveal: () => ({ wanted: question.wanted, given, question, sounds: drill.hear?.(question, given) ?? { right: null, given: null } }),
    /** What a self-marked question is compared with, once the person has had a go. */
    open: () => drill.open?.(question) ?? null,
    hear: () => drill.hear?.(question, undefined)?.right ?? null,
  };
}
