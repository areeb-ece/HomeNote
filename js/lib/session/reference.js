// The reference-pitch track. First rule: nothing pitched sounds before the day's cold check,
// because any recent note gives the answer away.
import rules from "../content/rules.js";
import { dayOf } from "../date.js";

/**
 * Where today's cold check stands.
 * "due": offer it before any pitched sound. "open": it is done or skipped, sound may play.
 */
export function coldStatus(saved, now) {
  const today = dayOf(now), { checks, skippedOn } = saved.ref;
  return skippedOn === today || checks.some((c) => c.firstOfDay && dayOf(c.at) === today) ? "open" : "due";
}
/** Minutes still to wait until a check would count, 0 when it counts now. */
export const quietLeft = (saved, now) => Math.max(0, Math.ceil(rules.coldCheck.quietMinutes - (now - saved.lastPitchedAt) / 6e4));
