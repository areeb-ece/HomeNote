// The only door to pitched sound: nothing pitched plays until today's cold note check is done
// or skipped, because any recent note gives its answer away. Asked afresh every time, so the
// check falls due again at midnight.

import { coldStatus } from "../lib/session/reference.js";
import { dayOf } from "../lib/date.js";

/**
 * @param {{ store: object, now?: () => number, ask: () => Promise<"done"|"skip"|"cancel"> }} opts
 * @returns {{ allow(): Promise<boolean>, note(): void }} note() records that a pitch has just sounded.
 */
export function createGate({ store, now = Date.now, ask }) {
  let asking = null;
  const open = () => coldStatus(store.state.saved, now()) === "open";

  async function question() {
    const answer = await ask();
    if (answer === "skip") store.patch("saved", { ref: { ...store.state.saved.ref, skippedOn: dayOf(now()) } });
    return answer;
  }

  return {
    async allow() {
      if (open()) return true;
      // Several presses share one question.
      asking ??= question().finally(() => { asking = null; });
      const answer = await asking;
      return answer !== "cancel" && open();
    },
    note() { store.patch("saved", { lastPitchedAt: now() }); },
  };
}
