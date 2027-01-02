// Pass tests: the questions, the score, and what the score means for the course.
import course from "../content/course.js";
import tests from "../content/tests.js";
import { createRng, hashSeed } from "../rng.js";
import { drillOf } from "../drills/index.js";
import { paramsOf, drillInfo } from "../drills/contract.js";
import { addDays, dayOf } from "../date.js";
import { unitOf, withInstrument, finishedUnits } from "./course.js";
import rules from "../content/rules.js";

const LAST_WEEK = course.weeksTotal;
const { retestAfterDays, narrowMargin, extraPracticeWeeks, unitRepeats } = tests.rules.numbers;
export const testOf = (unit) => tests.tests.find((t) => t.unit === unit);
/** The unit a test item belongs to. */
export const unitOfTest = (id) => tests.tests.find((t) => t.items.some((i) => i.id === id))?.unit ?? null;
export const itemOf = (id) => tests.tests.flatMap((t) => t.items).find((i) => i.id === id);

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
/** The parts with questions of their own. */
export const unitParts = (unit) => testOf(unit).items.filter((i) => i.drill).map((i) => ({ test: i.id }));

const slipped = (saved, unit) => testOf(unit).items.filter((i) => i.drill && i.graded === "auto" && !saved.tests[i.id]?.at(-1)?.passed).map((i) => i.id);
/** The part that is scored from earlier units' retests: a unit is kept when every one of its parts met its mark. */
export const keptParts = (saved, unit) => testOf(unit).items.filter((i) => i.retestUnits).map((i) => {
  const kept = i.retestUnits.filter((u) => !slipped(saved, u).length).length;
  return { test: i.id, label: i.label, score: kept, count: i.count, need: i.pass, passed: kept >= i.pass };
});
/** What to practise after missing a part: its drill, or for units not kept, whatever slipped in them. */
const toPractise = (saved, test) => { const { drill, retestUnits } = itemOf(test); return drill ? [test] : retestUnits.flatMap((u) => slipped(saved, u)); };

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
  // A part scored from earlier retests can't be put right by doing the week again, only by practice.
  const own = missed.filter((m) => itemOf(m.test).drill);
  const narrow = missed.length > 0 && own.length <= 1 && own.every((m) => m.need - m.score <= narrowMargin);
  const due = narrow ? missed.flatMap((m) => toPractise(saved, m.test)) : missed.map((m) => m.test);
  const extra = [...saved.extra.filter((e) => !due.includes(e.test)), ...(narrow ? due.map((test) => ({ test, untilWeek: saved.position.week + extraPracticeWeeks })) : [])];
  if (retest) return { patch: { tests: kept, units: { ...saved.units, [unit]: { ...was, retestOn: null } }, extra }, verdict: missed.length ? (narrow ? "narrow" : "moveOn") : "passed", next: null };
  const again = missed.length > 0 && !narrow && Number(was.repeated) < unitRepeats;
  return {
    patch: { tests: kept, extra, units: { ...saved.units, [unit]: { repeated: was.repeated || again, retestOn: again || u.toWeek === LAST_WEEK ? null : addDays(dayOf(at), retestAfterDays) } } },
    verdict: !missed.length ? "passed" : narrow ? "narrow" : again ? "repeat" : "moveOn",
    next: again ? { week: u.toWeek, day: 1, part: 1 } : { week: u.toWeek, day: 6, part: 1 },
  };
}
/** Keeps scores that move nothing on by themselves, and gives what is still short extra practice. */
export function keepScores(saved, results, at, { extra = false } = {}) {
  const kept = { ...saved.tests };
  for (const r of results) kept[r.test] = [...(kept[r.test] ?? []), { at, score: r.score, count: r.count, passed: r.passed, retest: true }];
  const short = extra ? results.filter((r) => !r.passed) : [], rest = saved.extra.filter((e) => !short.some((r) => r.test === e.test));
  return { tests: kept, extra: [...rest, ...short.map((r) => ({ test: r.test, untilWeek: saved.position.week + extraPracticeWeeks }))] };
}
/* ── checkpoints: everything so far, in half the questions ── */
const HEARD = new Set(["ear", "sing", "rhythm", "song"]), WRITTEN = new Set(["written", "instrument"]);
/** How a drill is asked: "ear", "written", or null for one that has a test of its own. Playing a phrase back is by ear. */
const askedBy = (drill) => { const { family } = drillInfo(drill); return HEARD.has(family) || drill === "echo" ? "ear" : WRITTEN.has(family) ? "written" : null; };
const checked = (position) => finishedUnits(position).flatMap((u) => testOf(u.unit).items).filter((i) => i.drill && !i.retestUnits);
/** @param {"written"|"ear"} which */
export function checkpointParts(position, which) {
  const { share } = rules.checkpoint;
  return checked(position).filter((i) => askedBy(i.drill) === which).map((i) => { const count = Math.ceil(i.count * share); return { test: i.id, count, pass: Math.floor((count * i.pass) / i.count) }; });
}
/** The test items that went worst last time, furthest from their mark first. */
export function weakest(saved, n = rules.checkpoint.repairs) {
  const far = (i) => { const last = saved.tests[i.id]?.at(-1); return last ? last.score / last.count - i.pass / i.count : -1; };
  return checked(saved.position).filter((i) => askedBy(i.drill)).map((i) => [far(i), i.id]).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, id]) => id);
}
/** What a test item practises, as a picker wants it. */
export const practiceOf = (test) => { const { drill, params } = itemOf(test); return { drill, params }; };

/** The unit whose retest is due, the oldest first. */
export const retestDue = (saved, today) => { const due = Object.entries(saved.units).filter(([, u]) => u.retestOn && u.retestOn <= today).sort(([, a], [, b]) => (a.retestOn < b.retestOn ? -1 : 1)); return due.length ? +due[0][0] : null; };

/* ── placement ── */
/** One step for each unit, in order. */
export const placementSteps = () => tests.placement.filter((p) => p.items);
/**
 * What a step's score means. From Unit 2 on, someone whose paper work is there and whose ear
 * isn't goes on: "ear" says so, and those ear drills come along later.
 * @returns {"passed"|"ear"|"failed"}
 */
export function placed(step, results) {
  const missed = results.filter((r) => !r.passed).map((r) => askedBy(itemOf(r.test).drill)), written = step.items.some((i) => askedBy(itemOf(i.test).drill) === "written");
  return !missed.length ? "passed" : step.ifNot > 1 && written && !missed.includes("written") ? "ear" : "failed";
}
/**
 * @param {number[]} passed units passed, in order, by ear or not
 * @param {number|null} failed the unit that wasn't, null when all were
 * @param {number[]} byEar the passed units whose ear drills are still to do
 */
export function finishPlacement(passed, failed, at, byEar = []) {
  const startUnit = failed ?? (passed.length ? tests.placementAllPassed : 1), untilWeek = unitOf(startUnit).toWeek;
  const extra = byEar.flatMap((u) => testOf(u).items.filter((i) => i.drill && askedBy(i.drill) === "ear").map((i) => ({ test: i.id, untilWeek })));
  return { placement: { at, startUnit, passed }, extra, position: { week: unitOf(startUnit).fromWeek, day: 1, part: 1 } };
}
