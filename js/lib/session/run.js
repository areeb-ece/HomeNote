// One question from asking to the reveal. It alone holds the whole question: a view gets
// publicPart() until the answer is in, and the sound only to hand to the player.
import { publicPart } from "../drills/contract.js";
import { drillOf } from "../drills/index.js";
import { CUE_SECONDS } from "../gen/cue.js";

/**
 * Seconds into the sound when answering may begin: at the start of the note being asked about,
 * or of the first one in a row of them, and not during the chords before it. 0 when the whole
 * sound is the question.
 */
export function liveAt({ sound, clock, input }) {
  if (!sound) return 0;
  if (input.waitSec) return input.waitSec;
  if (input.count) return Math.min(clock, CUE_SECONDS);
  return clock < sound.seconds ? clock : 0;
}

/**
 * @param {object} question
 * @param {{ limitSec?: number|null }} [o] limitSec: a test's time limit, counted from the clock's start
 */
export function createRun(question, { limitSec = null } = {}) {
  const drill = drillOf(question.drillId);
  let started = null, result = null, given, plays = 0;
  return {
    pub: publicPart(question),
    liveAt: liveAt(question),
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
    /** How another answer would have sounded, for pressing the keys once it is over. */
    hearAs: (answer) => (result ? (answer === question.wanted ? drill.hear?.(question, given)?.right : drill.hear?.(question, answer)?.given) ?? null : null),
    hear: () => drill.hear?.(question, undefined)?.right ?? null,
  };
}
