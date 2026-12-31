// Pass tests: the questions, the score, and what the score means for the course.
import tests from "../content/tests.js";
import { createRng, hashSeed } from "../rng.js";
import { drillOf } from "../drills/index.js";
import { paramsOf } from "../drills/contract.js";
import { addDays, dayOf } from "../date.js";
import { unitOf, withInstrument } from "./course.js";

const { retestAfterDays, narrowMargin, extraPracticeWeeks, unitRepeats } = tests.rules.numbers;
export const testOf = (unit) => tests.tests.find((t) => t.unit === unit);
const itemOf = (id) => tests.tests.flatMap((t) => t.items).find((i) => i.id === id);

/** Different items for as long as there are any, so a test doesn't ask one thing twice. */
function series(drillId, params, rng, count) {
  const drill = drillOf(drillId);
  if (drill.series) return drill.series(params, rng, count);
  const all = drill.items(params);
  if (all.length < count) return Array.from({ length: count }, () => params);
  return rng.shuffle(all).slice(0, count).map((item) => ({ ...params, item }));
}
/**
 * Every question of a test, from its seed: [{ test, drillId, params, seed, limitSec }].
 * @param {{ test: string, count?: number, params?: object }[]} parts
 */
export function testQuestions(parts, seed, settings) {
  return parts.flatMap(({ test, count, params }) => {
    const item = itemOf(test), rng = createRng(hashSeed(`${seed} ${test}`));
    const all = { ...paramsOf(item.drill, withInstrument(item.drill, { ...item.params, ...params }, settings)), ...(item.drill === "rhythm-tap" && { grid: false }) };
    let before = null;
    return series(item.drill, all, rng, count ?? item.count).map((p) => {
      const t = { test, drillId: item.drill, params: before === null ? p : { ...p, before }, seed: rng.int(1, 2 ** 31 - 1), limitSec: item.limitSec };
      before = drillOf(item.drill).make(t.params, createRng(t.seed)).carry ?? null;
      return t;
    });
  });
}
export const unitParts = (unit) => testOf(unit).items.map((i) => ({ test: i.id }));

/** @param {{ test: string, right: boolean }[]} done */
export function score(parts, done) {
  return parts.map(({ test, count, pass }) => {
    const item = itemOf(test), right = done.filter((d) => d.test === test && d.right).length;
    return { test, label: item.label, score: right, count: count ?? item.count, need: pass ?? item.pass, passed: right >= (pass ?? item.pass) };
  });
}

/**
 * What a finished unit test changes.
 * @returns {{ patch: object, verdict: "passed"|"narrow"|"repeat"|"moveOn", next: { week: number, day: number, part: 1 } | null }}
 *   next: where the course goes on (the project day, or the unit's last week once more), null for a retest, which never moves it
 */
export function finishUnitTest(saved, unit, results, { at, retest = false }) {
  const u = unitOf(unit), kept = { ...saved.tests }, missed = results.filter((r) => !r.passed), was = saved.units[unit] ?? { repeated: false, retestOn: null };
  for (const r of results) kept[r.test] = [...(kept[r.test] ?? []), { at, score: r.score, count: r.count, passed: r.passed, retest }];
  const narrow = missed.length === 1 && missed[0].need - missed[0].score <= narrowMargin;
  const extra = [...saved.extra.filter((e) => !missed.some((m) => m.test === e.test)), ...(narrow ? [{ test: missed[0].test, untilWeek: saved.position.week + extraPracticeWeeks }] : [])];
  if (retest) return { patch: { tests: kept, units: { ...saved.units, [unit]: { ...was, retestOn: null } }, extra }, verdict: missed.length ? (narrow ? "narrow" : "moveOn") : "passed", next: null };
  const again = missed.length > 0 && !narrow && Number(was.repeated) < unitRepeats;
  return {
    patch: { tests: kept, extra, units: { ...saved.units, [unit]: { repeated: was.repeated || again, retestOn: again ? null : addDays(dayOf(at), retestAfterDays) } } },
    verdict: !missed.length ? "passed" : narrow ? "narrow" : again ? "repeat" : "moveOn",
    next: again ? { week: u.toWeek, day: 1, part: 1 } : { week: u.toWeek, day: 6, part: 1 },
  };
}
/** The unit whose retest is due, the oldest first. */
export const retestDue = (saved, today) => { const due = Object.entries(saved.units).filter(([, u]) => u.retestOn && u.retestOn <= today).sort(([, a], [, b]) => (a.retestOn < b.retestOn ? -1 : 1)); return due.length ? +due[0][0] : null; };

/** Placement: the units that can be tried now, in order. */
export const placementSteps = (toUnit) => tests.placement.filter((p) => p.items && p.ifNot <= toUnit);
/** @param {number[]} passed units passed, in order */
export function finishPlacement(passed, failed, at) {
  const startUnit = failed ?? Math.max(0, ...passed) + 1;
  return { placement: { at, startUnit, passed }, position: { week: unitOf(startUnit).fromWeek, day: 1, part: 1 } };
}
