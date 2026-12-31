// The reference-pitch track. First rule: nothing pitched sounds before the day's cold check,
// because any recent note gives the answer away.
import rules from "../content/rules.js";
import course from "../content/course.js";
import { hashSeed } from "../rng.js";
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

const stageOf = (saved) => course.referencePitch.find((s) => s.stage === saved.ref.stage);
/** The note to ask for: the ones of this stage in no set order. */
export const coldNote = (saved, now) => { const { notes } = stageOf(saved); return notes[hashSeed(`${dayOf(now)} ${saved.ref.checks.length} cold`) % notes.length]; };
/** Extra checks later in the day don't count, and are only worth offering after an hour's quiet. */
export function extraCheck(saved, now) {
  const today = dayOf(now), done = saved.ref.checks.filter((c) => dayOf(c.at) === today);
  return done.length > 0 && done.length <= rules.coldCheck.extraChecks && quietLeft(saved, now) === 0;
}
const hit = (check, within) => (check.cents === null ? check.how === "matched" : Math.abs(check.cents) <= within);

/**
 * Keeps a cold check.
 * @param {{ note: string, cents: number|null, how: string, quiet: boolean }} check
 *   how: "mic", "tuner", or what the person said: "matched", "little", "far". quiet: the person and
 *   the app both heard nothing for an hour. It is decided when the check opens, because marking
 *   yourself means hearing the note first.
 */
export function recordCold(saved, { note, cents, how, quiet }, now) {
  const today = dayOf(now), firstOfDay = !saved.ref.checks.some((c) => dayOf(c.at) === today);
  const checks = [...saved.ref.checks, { at: now, note, cents, how, firstOfDay, valid: quiet }];
  const { pass, stage } = stageOf(saved), next = course.referencePitch.find((s) => s.stage === stage + 1);
  let ref = { ...saved.ref, checks };
  // The week matters too: the next note arrives with the week that plans for it.
  if (pass?.kind === "cold" && next && saved.position.week >= next.weeks[0]) {
    const counted = checks.filter((c) => c.firstOfDay && c.valid && c.at >= (saved.ref.since ?? 0)).slice(-pass.of);
    if (counted.length === pass.of && counted.filter((c) => hit(c, pass.withinCents)).length >= pass.hits) ref = { ...ref, stage: stage + 1, since: now };
  }
  return { ref };
}
