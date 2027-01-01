import test from "node:test";
import assert from "node:assert/strict";
import { coldStatus, quietLeft, refPlan, recordNamed, needsNoise } from "../js/lib/session/reference.js";
import { newState } from "../js/lib/state/schema.js";

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const check = (t, more) => ({ at: t, note: "E3", cents: 10, how: "mic", firstOfDay: true, valid: true, ...more });

test("the check is due until it is done or skipped that day", () => {
  const s = newState();
  assert.equal(coldStatus(s, at(30, 9)), "due");
  s.ref.skippedOn = "2026-12-30";
  assert.equal(coldStatus(s, at(30, 23, 59)), "open"); assert.equal(coldStatus(s, at(31, 0, 1)), "due");
  s.ref.checks.push(check(at(31, 8), { firstOfDay: false }));
  assert.equal(coldStatus(s, at(31, 9)), "due");
  s.ref.checks.push(check(at(31, 8)));
  assert.equal(coldStatus(s, at(31, 9)), "open");
});
test("a check needs an hour without pitched sound", () => {
  const s = newState();
  assert.equal(quietLeft(s, at(30, 9)), 0);
  s.lastPitchedAt = at(30, 9);
  assert.equal(quietLeft(s, at(30, 9, 1)), 59); assert.equal(quietLeft(s, at(30, 10)), 0);
});
test("telling the notes apart starts in the second stage", () => {
  const s = newState(); assert.equal(refPlan(s), null);
  s.ref.stage = 2; assert.equal(refPlan(s).drill, "ref-detect");
  s.ref.stage = 4; assert.deepEqual([refPlan(s).drill, refPlan(s).check, refPlan(s, { check: true }).count], ["ref-name", false, 8]);
});
test("the last stage needs 18 of the last 24 from three days, and its week", () => {
  const run = (week, days, right) => {
    let s = newState(); s.position.week = week; s.ref.stage = 4;
    for (let i = 0; i < 24; i++) s = { ...s, ...recordNamed(s, i % 4 < right, at(1 + (i % days), 9, i)) };
    return s.ref.stage;
  };
  assert.deepEqual([run(25, 3, 3), run(25, 2, 3), run(24, 3, 3), run(25, 3, 2)], [5, 4, 4, 4]);
});
test("noise comes first when something was heard just before", () => {
  const s = newState(); s.lastPitchedAt = at(30, 9);
  assert.deepEqual([needsNoise(s, at(30, 9, 1)), needsNoise(s, at(30, 9, 6))], [true, false]);
});
