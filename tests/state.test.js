import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { newState, problemWith, SCHEMA, KEEP_ANSWERS } from "../js/lib/state/schema.js";
import { readState, STEPS, outline } from "../js/lib/state/migrate.js";
import { addAnswer, mondayOf, weekly } from "../js/lib/state/summary.js";

const used = () => Object.assign(newState(), {
  setUp: true, position: { week: 4, day: 2, part: 1 }, lastPitchedAt: 5,
  current: { on: "2026-12-31", kind: "lesson", week: 4, day: 2, part: 1, minutes: 50, at: 1, blocks: [{ id: "recall", status: "done" }, { id: "ear", status: "open" }] },
  sessions: [{ at: 9, week: 4, day: 1, minutes: 50, blocks: { ear: "done", rhythm: "skipped" } }],
  items: { "deg:major:3": { box: 2, due: "2027-01-03", seen: 12, right: 9, last10: "1101111011", medianMs: 2100, movedOn: null } },
  mixups: { "deg:major:4>3": { n: 2, lastAt: 7 } },
  cards: [{ id: "w04-1", front: "a", back: "b", from: "w04-1", box: 1, due: "2027-01-01", misses: 0, fast: 0, made: "2026-12-31" }],
  answers: [{ itemKey: "deg:major:3", drillId: "degree-id", right: true, ms: 1800, given: "3", wanted: "3", seed: 4, at: 8 }],
  tests: { "u1-1": [{ at: 3, score: 9, count: 10, passed: true, retest: false }] }, units: { 1: { repeated: false, retestOn: "2027-01-06" } },
  ref: { stage: 1, skippedOn: null, checks: [{ at: 1, note: "E3", cents: -20, how: "mic", firstOfDay: true, valid: true }], named: [{ at: 4, right: true }], cues: [{ title: "A song", note: "E" }] },
  pieces: [{ id: "project-w3", kind: "notes", week: 3, at: 5, text: "Two bars." }],
});

test("a new document and a used one are both sound", () => {
  assert.equal(problemWith(newState()), ""); assert.equal(problemWith(used()), "");
  assert.deepEqual(readState(JSON.stringify(used())).state, used());
});
test("the first version of the document still loads", () => {
  const got = readState(fs.readFileSync(new URL("fixtures/state-1.json", import.meta.url), "utf8"));
  assert.ok(got.state, got.message); assert.equal(got.state.schema, SCHEMA); assert.equal(got.state.position.week, 4);
  assert.deepEqual([got.state.ref.named, got.state.ref.cues, got.state.ref.checks.length > 0], [[], [], true]);
  const doc = JSON.parse(fs.readFileSync(new URL("fixtures/state-1.json", import.meta.url), "utf8")), note = { id: "project-w4", kind: "notes", week: 4, at: 1, text: "Home is D." };
  assert.deepEqual(readState(JSON.stringify({ ...doc, pieces: [note] })).state.pieces, [note], "project notes are kept");
});
test("progress saved when unanswered questions left a gap still loads", () => {
  const doc = JSON.parse(JSON.stringify(used())); delete doc.answers[0].given;
  assert.deepEqual(readState(JSON.stringify(doc)).state, doc);
});
test("damage is refused and says where", () => {
  const bad = (change) => { const s = used(); change(s); return readState(JSON.stringify(s)); };
  for (const [change, words] of [
    [(s) => { delete s.items; }, "items is missing"], [(s) => { s.position.week = 40; }, "position week"],
    [(s) => { s.items["deg:major:3"].due = "soon"; }, 'items "deg:major:3" due'], [(s) => { s.cards = {}; }, "cards should be a list"],
    [(s) => { s.pieces = [{ id: "x", kind: "tune" }]; }, "pieces [0] kind should be one of"], [(s) => { s.settings.minutes = 17; }, "settings minutes"], [(s) => { s.answers[0].right = "yes"; }, "answers [0] right"],
  ]) { const r = bad(change); assert.equal(r.error, "broken"); assert.ok(r.message.includes(words), r.message); }
  for (const text of ["", "{", "null", "[]", "5", "{}", '{"schema":0}', '{"schema":"1"}']) assert.equal(readState(text).error, "broken", text);
});
test("a newer version is refused, never guessed at", () => {
  assert.equal(readState(JSON.stringify({ ...used(), schema: SCHEMA + 1 })).error, "newer");
});
test("migrations run in order, and a missing one is refused", () => {
  const steps = { 1: (d) => ({ ...d, a: 1 }), 2: (d) => ({ ...d, b: d.a + 1 }) };
  assert.deepEqual(readState('{"schema":1}', steps, 3).state, { schema: 3, a: 1, b: 2 });
  assert.equal(readState('{"schema":1}', { 2: steps[2] }, 3).error, "broken");
  assert.equal(readState('{"schema":1}', { 1: () => { throw new Error(); } }, 2).error, "broken");
  for (let v = 1; v < SCHEMA; v++) { assert.ok(STEPS[v], `no step from ${v}`); assert.ok(fs.existsSync(new URL(`fixtures/state-${v}.json`, import.meta.url)), `no fixture for ${v}`); }
});
test("old answers become weekly totals and nothing is lost", () => {
  let s = { answers: [], history: {} };
  const start = new Date(2026, 0, 5, 12).getTime();
  for (let i = 0; i < KEEP_ANSWERS + 130; i++) s = addAnswer(s, { drillId: i % 2 ? "degree-id" : "echo", right: i % 4 === 0, ms: 1000, at: start + i * 36e5 });
  assert.equal(s.answers.length, KEEP_ANSWERS);
  assert.equal(Object.values(s.history).flatMap((w) => Object.values(w)).reduce((n, t) => n + t.n, 0), 130);
  const all = weekly(s, ["echo", "degree-id"]);
  assert.equal(all.reduce((n, w) => n + w.n, 0), KEEP_ANSWERS + 130); assert.equal(all[0].ms, 1000);
  assert.equal(weekly(s, ["echo"]).reduce((n, w) => n + w.right, 0), Math.ceil((KEEP_ANSWERS + 130) / 4));
  assert.equal(problemWith({ ...newState(), history: s.history }), "");
});
test("weeks start on Monday", () => {
  assert.equal(mondayOf(new Date(2026, 11, 31).getTime()), "2026-12-28"); assert.equal(mondayOf(new Date(2027, 0, 3, 23).getTime()), "2026-12-28");
  assert.equal(mondayOf(new Date(2027, 0, 4, 0, 1).getTime()), "2027-01-04");
});
test("the outline has what a person compares", () => {
  assert.deepEqual(outline(used()), { week: 4, day: 2, sessions: 1, cards: 1, items: 1, charts: 0, pieces: 1, lastAt: 9 });
});
