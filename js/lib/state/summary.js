// Answers are kept in full for the last 500 and as weekly totals before that, so the
// charts stay long while the saved document stays small.
import { KEEP_ANSWERS } from "./schema.js";
import { addDays, dayOf } from "../date.js";

/** The Monday of the week a time falls in. */
export function mondayOf(ms) {
  const day = dayOf(ms), [y, m, d] = day.split("-").map(Number);
  return addDays(day, -((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7));
}

/** Adds an answer and folds the oldest ones into the weekly totals. Returns the two changed parts. */
export function addAnswer({ answers, history }, answer) {
  const all = [...answers, answer], extra = all.splice(0, Math.max(0, all.length - KEEP_ANSWERS));
  return { answers: all, history: extra.reduce(fold, history) };
}
function fold(history, a) {
  const week = mondayOf(a.at), of = history[week]?.[a.drillId] ?? { n: 0, right: 0, ms: 0 };
  return { ...history, [week]: { ...history[week], [a.drillId]: { n: of.n + 1, right: of.right + (a.right ? 1 : 0), ms: of.ms + a.ms } } };
}

/** Totals per week for a set of drills, oldest first: [{ week, n, right, ms }], ms being the average. */
export function weekly({ answers, history }, drillIds) {
  const wanted = new Set(drillIds), all = answers.reduce(fold, history);
  return Object.keys(all).sort().map((week) => {
    const sum = { week, n: 0, right: 0, ms: 0 };
    for (const [id, t] of Object.entries(all[week])) if (wanted.has(id)) { sum.n += t.n; sum.right += t.right; sum.ms += t.ms; }
    return { ...sum, ms: sum.n ? Math.round(sum.ms / sum.n) : 0 };
  }).filter((w) => w.n);
}
