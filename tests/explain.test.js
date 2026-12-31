// Explaining in your own words, and naming home in the last stage of the notes track.
import test from "node:test";
import assert from "node:assert/strict";
import { holdsUp, paramsUsed } from "./drill-harness.js";
import { DRILLS, makeQuestion, drillOf } from "../js/lib/drills/index.js";
import { drillInfo } from "../js/lib/drills/contract.js";
import { createRun } from "../js/lib/session/run.js";
import { testQuestions, unitParts, score } from "../js/lib/session/tests.js";
import { refPlan } from "../js/lib/session/reference.js";
import { weekDrills } from "../js/lib/session/course.js";
import { createPicker } from "../js/lib/session/choose.js";
import { createRng } from "../js/lib/rng.js";
import { newState } from "../js/lib/state/schema.js";
import { pitchClass, midi } from "../js/lib/note.js";
import lessons from "../js/lib/content/lessons.js";
import checklists from "../js/lib/content/checklists.js";

holdsUp("explain", { shown: true, wrong: (q) => q.wanted.map((_, i) => i > 0), count: 50 });
holdsUp("home-note", { params: paramsUsed("home-note").filter((p) => p.nameIt) });

const at = (week, day) => { const s = newState(); s.position = { week, day, part: 1 }; return s; };
test("the lesson's own words stay back until the person has had a go", () => {
  for (const { id, idea, facts, title } of lessons.lessons) {
    const run = createRun(makeQuestion("explain", { lessons: [id] }, 7)), shown = JSON.stringify(run.pub);
    assert.ok(shown.includes(JSON.stringify(title)));
    for (const text of [idea, ...facts]) assert.ok(!shown.includes(JSON.stringify(text)), id);
    assert.deepEqual(run.open(), { idea, points: facts });
  }
});
test("a question played with its answer doesn't talk as if one had been given", () => {
  for (const drill of DRILLS.keys()) for (const params of paramsUsed(drill)) {
    if (drillInfo(drill).family !== "ear") continue;
    const run = createRun(makeQuestion(drill, params, 5));
    assert.doesNotMatch(run.commit(undefined, 1).explain, /\b(you|your)\b.*\b(missed|found|caught|gave|taps?)\b/i, drill);
  }
});
test("a key that stayed ends on the chord it began with, as its answer says", () => {
  for (let seed = 1; seed < 100; seed++) {
    const { voices } = makeQuestion("key-change", { targets: ["stay"] }, seed);
    assert.equal((voices.at(-1).bass - voices[0].bass) % 12 || 0, 0);
  }
});
test("it asks about ideas from lessons that are finished, and only those", () => {
  assert.deepEqual(weekDrills(28, at(28, 1)).filter((d) => d.drill === "explain"), []);
  const ideas = (week, day) => weekDrills(week, at(week, day)).find((d) => d.drill === "explain").params.lessons;
  assert.equal(ideas(28, 2).at(-1), "w28-1");
  assert.ok(ideas(29, 6).includes("w29-1") && ideas(29, 6).every((id) => id < "w30"));
});
test("a checklist is one question a point, each once", () => {
  for (const [unit, id] of [[8, "u8-4"], [10, "u10-3"]]) {
    const list = testQuestions(unitParts(unit), 3, newState().settings).filter((t) => t.test === id), qs = list.map((t) => drillOf("explain").make(t.params, createRng(t.seed)));
    assert.deepEqual(qs.map((q) => q.show.point), checklists.checklists.find((c) => c.id === list[0].params.checklist).points);
    const [r] = score([{ test: id }], qs.map((q, i) => ({ test: id, right: drillOf("explain").grade(q, [i > 0]).right })));
    assert.deepEqual([r.score, r.passed], [2, false]);
  }
});
test("in the last stage, naming notes takes turns with naming a tune's home", () => {
  const s = newState(); s.ref.stage = 5;
  const plan = refPlan(s);
  assert.deepEqual([plan.drill, plan.params.limitSec, plan.then.drill, plan.then.params.nameIt], ["ref-name", 5, "home-note", true]);
  s.ref.stage = 4; assert.equal(refPlan(s).then, undefined);
  for (let seed = 1; seed < 200; seed++) {
    const q = makeQuestion("home-note", plan.then.params, seed);
    assert.equal(pitchClass(q.wanted), pitchClass(q.key.root));
    assert.equal(q.input.options.length, 12);
    assert.equal(q.carry, midi(q.sound.events.at(-1).notes[0]), "the next note keeps clear of the last one heard");
  }
});
test("half of all key-change questions stay", () => {
  const s = at(27, 6), p = createPicker({ saved: () => s, now: Date.now, seed: 4, drills: [{ drill: "key-change", params: {} }], pace: false });
  let stay = 0;
  for (let i = 0; i < 400; i++) { const q = p.next(); stay += q.wanted === "stay"; p.answered(drillOf("key-change").grade(q, q.wanted)); }
  assert.ok(stay > 140 && stay < 240, `${stay} of 400`);
});
test("rhythms to choose between are ones the course has reached", () => {
  const { patterns } = weekDrills(28, at(28, 6)).find((d) => d.drill === "rhythm-id").params;
  assert.ok(patterns.includes("r28a") && !patterns.includes("r29a"));
});
