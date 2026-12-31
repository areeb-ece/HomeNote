// A student who goes through the whole course with a fake clock, and is right `skill` of the time.
import assert from "node:assert/strict";
import { newState, problemWith } from "../js/lib/state/schema.js";
import { buildSession, finishSession, settled, dayKind } from "../js/lib/session/build.js";
import { createPicker } from "../js/lib/session/choose.js";
import { recordAnswer, addCard, dueCards, gradeCard } from "../js/lib/session/review.js";
import { testQuestions, unitParts, keptParts, score, finishUnitTest, checkpointParts, keepScores, practiceOf } from "../js/lib/session/tests.js";
import { lessonOf } from "../js/lib/session/course.js";
import { drillOf } from "../js/lib/drills/index.js";
import { drillInfo } from "../js/lib/drills/contract.js";
import { createRng } from "../js/lib/rng.js";
import { dayOf } from "../js/lib/date.js";
import course from "../js/lib/content/course.js";

const DAY = 864e5, T0 = new Date(2026, 11, 1, 9).getTime();
export const WEEKS = course.weeksTotal, UNITS = course.units.filter((u) => typeof u.unit === "number").map((u) => u.unit);
const CORRECT = { "sing-degree": () => ({ self: "matched" }), "sing-pattern": () => ({ self: "matched" }), echo: () => ({ self: "matched" }), "fret-find": () => ({ self: "matched" }), "staff-read": (q) => [q.wanted],
  "outside-detect": (q) => q.wanted.map((r) => r.from + 0.4) };
export function student({ skill, minutes, gapAfter = null }) {
  let s = newState(), now = T0, sessions = 0;
  s.settings.minutes = minutes;
  const rng = createRng(Math.round(skill * 100) + minutes);
  const reply = (q) => (rng.chance(skill) ? (CORRECT[q.drillId]?.(q) ?? q.wanted) : undefined);
  const take = (parts) => testQuestions(parts, sessions, s.settings).map((t) => { const q = drillOf(t.drillId).make(t.params, createRng(t.seed)); return { test: t.test, right: drillOf(t.drillId).grade(q, reply(q)).right }; });
  while (dayKind(s, dayOf(now)) !== "done") {
    assert.ok(++sessions < 700, `stuck at week ${s.position.week}, day ${s.position.day}`);
    s.position = settled(s, dayOf(now));
    const plan = buildSession(s, now);
    if (!plan) { now += DAY; continue; }
    const status = {};
    let next = null;
    for (const b of plan.blocks) {
      status[b.id] = "done";
      if (b.id === "recall") for (const c of dueCards(s, dayOf(now)).slice(0, 12)) s = { ...s, ...gradeCard(s, c.id, rng.chance(skill) ? "fast" : "missed", dayOf(now)) };
      if (b.id === "ear" || (b.id === "main" && ["mixed", "selfTest", "repair"].includes(b.type))) {
        const p = createPicker({ saved: () => s, now: () => now, seed: rng.int(1, 1e9), parts: b.id === "ear" ? ["ear"] : ["ear", "written"], plan: b.plan, ...(b.type === "repair" && { drills: [practiceOf(b.test)] }) });
        for (let i = 0; i < Math.max(3, b.minutes); i++) {
          const q = p.next(), result = drillOf(q.drillId).grade(q, reply(q));
          s = { ...s, ...recordAnswer(s, { drillId: q.drillId, seed: q.seed, result, ms: 2000, targetMs: drillInfo(q.drillId).targetMs, at: now }) };
          const { unlock } = p.answered(result);
          if (unlock) s = { ...s, unlocked: [...new Set([...s.unlocked, unlock])] };
        }
      }
      if (b.type === "lesson") s = { ...s, ...addCard(s, { ...lessonOf(b.lesson).card, from: b.lesson }, dayOf(now)) };
      for (const [unit, retest] of [[b.retest, true], [b.type === "unitRetest" ? b.unit : null, true], [b.type === "passTest" ? b.unit : null, false]]) if (unit) {
        const done = take(unitParts(unit));
        const r = finishUnitTest(s, unit, [...score(unitParts(unit), done), ...keptParts(s, unit)], { at: now, retest });
        s = { ...s, ...r.patch };
        next = r.next ?? next;
      }
      if (b.type === "checkpoint") { const parts = b.which === "again" ? b.tests.map((test) => ({ test })) : checkpointParts(s.position, b.which); s = { ...s, ...keepScores(s, score(parts, take(parts)), now, { extra: b.which === "again" }) }; }
    }
    s = { ...s, ...finishSession(s, plan, status, now, next) };
    assert.equal(problemWith(s), "");
    now += (sessions === gapAfter ? 21 : 1) * DAY;
  }
  return { s, sessions };
}
