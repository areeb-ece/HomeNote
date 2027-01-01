import test from "node:test";
import assert from "node:assert/strict";
import { newState, problemWith } from "../js/lib/state/schema.js";
import { recordAnswer, dueItems, addCard, gradeCard, dueCards, wantsReword } from "../js/lib/session/review.js";
import { mixupKey, mixupItems, currentMixups } from "../js/lib/session/items.js";
import { recordCold, coldStatus, extraCheck, coldNote, quietLeft } from "../js/lib/session/reference.js";
import { readState } from "../js/lib/state/migrate.js";
import { createRun } from "../js/lib/session/run.js";
import { makeQuestion } from "../js/lib/drills/index.js";
import { addDays, dayOf } from "../js/lib/date.js";

const DAY = 864e5, T0 = new Date(2026, 11, 1, 9).getTime();
const part = (right, given = right ? "3" : "4") => ({ itemKey: "deg:major:3", wanted: "3", given, right });
const answer = (s, right, { at = T0, ms = 1000 } = {}) => ({ ...s, ...recordAnswer(s, { drillId: "degree-id", seed: 1, result: { right, parts: [part(right)] }, ms, targetMs: 4000, at }) });
const box = (s) => s.items["deg:major:3"].box;

test("an item goes up a box a day at most: right and fast up, slow stays, wrong goes back", () => {
  let s = answer(newState(), true);
  assert.deepEqual([box(s), s.items["deg:major:3"].due], [1, "2026-12-02"]);
  s = answer(s, true);
  assert.equal(box(s), 1, "asked twice in a day, moved once");
  s = answer(s, true, { at: T0 + DAY });
  assert.deepEqual([box(s), s.items["deg:major:3"].due], [2, "2026-12-05"]);
  s = answer(s, true, { at: T0 + 4 * DAY, ms: 9000 });
  assert.deepEqual([box(s), s.items["deg:major:3"].due], [2, "2026-12-08"], "right but slow keeps its box");
  s = answer(s, false, { at: T0 + 5 * DAY });
  assert.equal(box(s), 1);
  s = answer(s, true, { at: T0 + 5 * DAY });
  assert.equal(box(s), 1, "a second try the same day doesn't move it up again");
  for (let i = 0, at = T0 + 6 * DAY; i < 8; i++, at += 40 * DAY) s = answer(s, true, { at });
  assert.deepEqual([box(s), s.items["deg:major:3"].last10.length], [5, 10]);
  assert.equal(problemWith(s), "");
});
test("mix-ups are kept as pairs that name both items", () => {
  let s = answer(newState(), false);
  assert.deepEqual(Object.keys(s.mixups), ["deg:major:3>4"]);
  assert.deepEqual(mixupItems("deg:major:3>4"), ["deg:major:3", "deg:major:4"]);
  assert.equal(mixupKey({ itemKey: "ends:home", wanted: "home", given: "away", right: false }), "ends:home>away");
  assert.equal(mixupKey({ itemKey: "home:major", wanted: "1", given: "5", right: false }), "home:major:1>5");
  assert.equal(mixupKey({ itemKey: "rhy:r01a", wanted: 8, given: 5, right: false }), null);
  assert.equal(currentMixups(s, T0 + 31 * DAY).length, 0, "a month later it isn't current");
});
test("a line of numbers reviews as one item and records which notes were mixed up", () => {
  const notes = [{ itemKey: "deg:major:1", wanted: "1", given: "1", right: true }, { itemKey: "deg:major:4", wanted: "4", given: "3", right: false }];
  const s = recordAnswer(newState(), { drillId: "degree-seq", seed: 1, result: { right: false, notes, parts: [{ itemKey: "seq:major:2", wanted: ["1", "4"], given: ["1", "3"], right: false }] }, ms: 1, targetMs: 0, at: T0 });
  assert.deepEqual([Object.keys(s.items), Object.keys(s.mixups)], [["seq:major:2"], ["deg:major:4>3"]]);
});
test("due items come oldest first", () => {
  const s = newState();
  const item = (due) => ({ box: 1, due, seen: 1, right: 1, last10: "1", medianMs: 1, movedOn: null });
  s.items = { a: item("2026-12-03"), b: item("2026-12-01"), c: item("2026-12-09") };
  assert.deepEqual(dueItems(s, "2026-12-03"), ["b", "a"]);
});
test("cards: five new ones a day, twice fast at the top retires one, six misses ask for new words", () => {
  let s = newState();
  for (let i = 0; i < 7; i++) s = { ...s, ...addCard(s, { front: `q${i}`, back: "a", from: "w01-1" }, "2026-12-01") };
  assert.deepEqual([s.cards.filter((c) => c.due === "2026-12-02").length, s.cards.filter((c) => c.due === "2026-12-03").length], [5, 2]);
  assert.deepEqual(addCard(s, { front: "q1", back: "a", from: "w01-1" }, "2026-12-01"), {}, "the same card isn't added twice");
  let day = "2026-12-02";
  for (let i = 0; i < 6; i++) { s = { ...s, ...gradeCard(s, "c1", "fast", day) }; day = addDays(day, 40); }
  assert.equal(dueCards(s, "2030-01-01").some((c) => c.id === "c1"), false, "retired");
  for (let i = 0; i < 6; i++) s = { ...s, ...gradeCard(s, "c2", "missed", day) };
  assert.equal(wantsReword(s.cards[1]), true);
  assert.equal(problemWith(s), "");
});
test("the cold check: once a day, only after an hour's quiet, and eight good days of ten move it on", () => {
  let s = newState();
  assert.equal(coldNote(s, T0), "E");
  const check = (at, cents, quiet = true) => { s = { ...s, ...recordCold(s, { note: "E", cents, how: "mic", quiet }, at) }; };
  check(T0, 20);
  assert.equal(coldStatus(s, T0 + 1), "open");
  assert.equal(extraCheck(s, T0 + 2 * 36e5), true);
  check(T0 + 2 * 36e5, 90);
  assert.deepEqual(s.ref.checks.map((c) => c.firstOfDay), [true, false]);
  s = { ...s, lastPitchedAt: T0 + DAY - 6e5 };
  assert.equal(quietLeft(s, T0 + DAY), 50, "music ten minutes ago");
  check(T0 + DAY, 5, false);
  assert.equal(s.ref.checks[2].valid, false);
  s = { ...s, position: { week: 7, day: 1, part: 1 } };
  for (let i = 2; i < 11; i++) check(T0 + i * DAY, i === 3 ? 200 : 10);
  assert.equal(s.ref.stage, 2);
  assert.equal(problemWith(s), "");
  const early = newState();
  let e = early;
  for (let i = 0; i < 12; i++) e = { ...e, ...recordCold(e, { note: "E", cents: 0, how: "mic", quiet: true }, T0 + i * DAY) };
  assert.equal(e.ref.stage, 1, "the second note waits for its week");
  assert.equal(dayOf(T0), "2026-12-01");
});
test("an answer that ran out of time is saved in a form that loads again", () => {
  for (const drill of ["degree-id", "fret-find", "ref-name", "chord-job"]) {
    const q = makeQuestion(drill, {}, 3), run = createRun(q, { limitSec: 4 });
    run.begin(0);
    const result = run.commit(undefined, 4000), s = { ...newState(), ...recordAnswer(newState(), { drillId: drill, seed: 3, result, ms: 4000, targetMs: 4000, at: T0 }) };
    const back = readState(JSON.stringify(s));
    assert.ok(back.state, `${drill}: ${back.message}`);
    assert.deepEqual(back.state, s);
  }
});
