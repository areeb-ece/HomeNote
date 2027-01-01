// Four students from the first day to the last, at 20 minutes a day.
import test from "node:test";
import assert from "node:assert/strict";
import { student, WEEKS, UNITS } from "./student.js";

const minutes = 20, DAYS = 10 * WEEKS;
test("always right: every unit passed, tested again a week later, and nothing left to repair", () => {
  const { s, sessions } = student({ skill: 1, minutes });
  assert.ok(sessions <= DAYS + 1, `${sessions} sessions and days off`);
  for (const u of UNITS) assert.ok(s.tests[`u${u}-1`].length >= (u === UNITS.at(-1) ? 1 : 2), `unit ${u}`);
  assert.deepEqual([s.extra, s.tests["u10-2"].at(-1).score, s.position], [[], 5, { week: 32, day: 7, part: 1 }]);
});
test("always wrong: gets through too, with each unit's last week once more", () => {
  const { s, sessions } = student({ skill: 0, minutes });
  for (const u of UNITS) assert.equal(s.units[u].repeated, true, `unit ${u}`);
  assert.ok(sessions < DAYS * 1.4, `${sessions}`);
});
test("right seven times of ten gets there", () => { assert.equal(student({ skill: 0.7, minutes }).s.position.week, 32); });
test("three weeks away loses nothing", () => { assert.ok(student({ skill: 0.9, minutes, gapAfter: 9 }).s.sessions.length > 6 * WEEKS); });
