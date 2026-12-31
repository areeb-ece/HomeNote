import test from "node:test";
import assert from "node:assert/strict";
import { coldStatus, quietLeft } from "../js/lib/session/reference.js";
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
