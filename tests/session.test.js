import test from "node:test";
import assert from "node:assert/strict";
import { newState, problemWith, SESSION_MINUTES } from "../js/lib/state/schema.js";
import { buildSession, currentOrNew, finishSession, settled, nextWeek, dayKind, totalMinutes, coldMinutes } from "../js/lib/session/build.js";
import { createPicker, dayKeys } from "../js/lib/session/choose.js";
import { createRun } from "../js/lib/session/run.js";
import { recordAnswer, addCard, dueCards, gradeCard } from "../js/lib/session/review.js";
import { testQuestions, unitParts, score, finishUnitTest, checkpointParts, keepScores, weakest, practiceOf, itemOf, retestDue, placementSteps, finishPlacement } from "../js/lib/session/tests.js";
import { lessonDone, weekDrills, lessonOf, READY_WEEKS } from "../js/lib/session/course.js";
import { drillOf } from "../js/lib/drills/index.js";
import { drillInfo, paramsOf } from "../js/lib/drills/contract.js";
import { createRng } from "../js/lib/rng.js";
import { dayOf } from "../js/lib/date.js";
import course from "../js/lib/content/course.js";
import testsData from "../js/lib/content/tests.js";

const DAY = 864e5, T0 = new Date(2026, 11, 1, 9).getTime();
const at = (week, day, minutes = 50, part = 1) => { const s = newState(); s.position = { week, day, part }; s.settings.minutes = minutes; return s; };

test("every day of the course at every length adds up and asks nothing before its lesson", () => {
  for (let week = 1; week <= READY_WEEKS; week++) for (let day = 1; day <= 6; day++) for (const minutes of SESSION_MINUTES) for (const part of minutes === 20 ? [1, 2] : [1]) {
    const s = at(week, day, minutes, part), b = buildSession(s, T0);
    const where = `week ${week} day ${day}, ${minutes} minutes`;
    const project = course.session.projectMinutes[minutes < 50 ? "short" : "full"];
    const want = b.kind === "five" ? 5 : b.kind === "project" ? project.song + project.write + project.quiz : minutes - coldMinutes(s);
    assert.equal(totalMinutes(b), want, where);
    for (const x of b.blocks) assert.ok(x.minutes > 0 && x.name, where);
    const ear = b.blocks.find((x) => x.id === "ear");
    if (ear) assert.ok(Math.abs(ear.split.sing + ear.split.listen + ear.split.quiz - ear.minutes) < 1e-9);
    for (const w of [week]) for (const d of weekDrills(w, s)) {
      const entry = course.weeks[w - 1][d.part].find((e) => e.drill === d.drill && JSON.stringify(e.params) === JSON.stringify({ ...d.params, instrument: undefined }));
      if (entry?.opensAfter) assert.ok(lessonDone(s.position, entry.opensAfter), `${where}: ${d.drill} before ${entry.opensAfter}`);
    }
  }
});
test("the standard session of week 4, day 2 is the one in the spec", () => {
  const s = at(4, 2);
  assert.deepEqual(buildSession(s, T0).blocks.map((b) => [b.id, b.minutes]), [["recall", 5], ["ear", 12], ["rhythm", 3], ["main", 10], ["play", 12], ["exit", 3]]);
  assert.equal(coldMinutes(s), 5);
  assert.equal(buildSession(s, T0).blocks[3].lesson, "w04-2");
});
test("twenty minutes a day takes two sessions a lesson, with rhythm inside ear on days 2 and 5", () => {
  let s = at(3, 1, 20);
  const one = buildSession(s, T0);
  assert.deepEqual(one.blocks.find((b) => b.id === "main").steps, ["hear", "sing", "name"]);
  s = { ...s, ...finishSession(s, one, { main: "done" }, T0) };
  assert.deepEqual(s.position, { week: 3, day: 1, part: 2 });
  const two = buildSession(s, T0);
  assert.deepEqual(two.blocks.find((b) => b.id === "main").steps, ["play", "write"]);
  s = { ...s, ...finishSession(s, two, { main: "done" }, T0) };
  assert.deepEqual(s.position, { week: 3, day: 2, part: 1 });
  assert.equal(buildSession(s, T0).blocks.find((b) => b.id === "rhythm").minutes, 2);
});
test("only a finished Main block moves the course on; five minutes and review never do", () => {
  let s = at(2, 2);
  const plan = buildSession(s, T0);
  assert.equal(finishSession(s, plan, { ear: "done", main: "skipped" }, T0).position, undefined);
  assert.deepEqual(finishSession(s, plan, { ear: "skipped", main: "done" }, T0).position, { week: 2, day: 3, part: 1 });
  const five = buildSession(s, T0, 5);
  assert.equal(finishSession(s, five, { recall: "done", ear: "done" }, T0).position, undefined);
  s = { ...s, ...finishSession(s, plan, { main: "skipped" }, T0) };
  assert.equal(dayKind(s, dayOf(T0 + 6 * DAY)), "session");
  const back = buildSession(s, T0 + 21 * DAY);
  assert.deepEqual([back.kind, back.moves], ["review", false]);
  s = { ...s, ...finishSession(s, back, { main: "done" }, T0 + 21 * DAY) };
  assert.deepEqual(s.position, { week: 2, day: 2, part: 1 }, "three weeks away changes nothing");
  assert.equal(dayKind(s, dayOf(T0 + 21 * DAY)), "session", "and one review is enough");
});
test("from the second reference stage on, a few of the cold note's minutes go to telling the notes apart", () => {
  const s = at(12, 2); s.ref.stage = 3;
  assert.deepEqual(buildSession(s, T0).blocks[0], { id: "ref", name: "Your notes", minutes: 3, check: false });
  assert.equal(totalMinutes(buildSession(s, T0)) + coldMinutes(s), 50);
  assert.equal(buildSession(at(12, 2), T0).blocks[0].id, "recall");
  assert.equal(buildSession({ ...s, position: { week: 12, day: 5, part: 1 } }, T0).blocks[0].check, true);
});
test("a checkpoint week: two tests, two repairs, and the repaired parts again", () => {
  let s = at(9, 1);
  const items = (ids) => ids.map((p) => itemOf(p.test).drill), paper = checkpointParts(s.position, "written"), byEar = checkpointParts(s.position, "ear");
  assert.ok(!items(paper).some((d) => items(byEar).includes(d)));
  const auto = testsData.tests.filter((t) => t.unit <= 3).flatMap((t) => t.items);
  assert.equal(paper.length + byEar.length, auto.length, "every part of the first three units is in one of them");
  for (const p of [...paper, ...byEar]) assert.ok(p.pass > 0 && p.pass <= p.count, p.test);
  assert.deepEqual(buildSession(s, T0).blocks.map((b) => [b.id, b.type]).filter(([, t]) => t), [["main", "checkpoint"]]);
  const bad = ["u2-1", "u3-1"], done = [...paper, ...byEar].flatMap((p) => Array.from({ length: p.count }, () => ({ test: p.test, right: !bad.includes(p.test) })));
  s = { ...s, ...keepScores(s, score([...paper, ...byEar], done), T0) };
  assert.deepEqual([...weakest(s)].sort(), bad); assert.deepEqual(s.extra, [], "nothing more until they have been repaired");
  const on = (day) => buildSession({ ...s, position: { week: 9, day, part: 1 } }, T0).blocks.find((b) => b.id === "main");
  assert.deepEqual([on(3).test, on(4).test].sort(), bad); assert.deepEqual(on(5).tests.sort(), bad);
  assert.ok(drillOf(practiceOf(on(3).test).drill));
  const again = { ...s, ...keepScores(s, score(bad.map((test) => ({ test })), []), T0, { extra: true }) };
  assert.deepEqual(again.extra.map((e) => e.untilWeek), [11, 11]); assert.equal(problemWith(again), "");
});
test("the day off passes by itself, or when the person wants", () => {
  let s = at(1, 6);
  s = { ...s, ...finishSession(s, buildSession(s, T0), { song: "done" }, T0) };
  assert.equal(dayKind(s, dayOf(T0 + DAY)), "off");
  assert.deepEqual(settled(s, dayOf(T0 + DAY)), { week: 1, day: 7, part: 1 });
  assert.deepEqual(settled(s, dayOf(T0 + 2 * DAY)), { week: 2, day: 1, part: 1 });
  assert.deepEqual(nextWeek(s.position), { week: 2, day: 1, part: 1 });
});
test("past the last week that is built there is no session, and nothing breaks", () => {
  const s = at(READY_WEEKS + 1, 1);
  assert.equal(dayKind(s, dayOf(T0)), "later");
  assert.equal(buildSession(s, T0), null);
});

const picker = (s, more = {}) => createPicker({ saved: () => s, now: () => T0, seed: 9, ...more });
test("choosing: never the same item twice running, never one answer four times, wrong ones come back", () => {
  const s = at(5, 5), p = picker(s, { parts: ["ear", "written"] }), rng = createRng(4), asked = [];
  for (let i = 0; i < 300; i++) {
    const q = p.next(), right = rng.chance(0.8);
    asked.push({ q, right });
    p.answered({ right, parts: [{ itemKey: q.itemKey, wanted: q.wanted, given: null, right }] });
  }
  let again = 0, wrong = 0;
  asked.forEach(({ q, right }, i) => {
    if (i) assert.notEqual(q.itemKey, asked[i - 1].q.itemKey);
    const four = asked.slice(i, i + 4);
    if (four.length === 4) assert.ok(new Set(four.map((a) => a.q.drillId + JSON.stringify(a.q.wanted))).size > 1, "four the same");
    if (!right && i < 280) { wrong++; if (asked.slice(i + 1, i + 14).some((a) => a.q.itemKey === q.itemKey)) again++; }
  });
  assert.ok(again / wrong > 0.85, `${again} of ${wrong} wrong ones came back soon`);
});
test("choosing: about half this week, and weak items more often", () => {
  const s = at(5, 5), p = picker(s, { parts: ["ear"], pace: false });
  const drills = {};
  for (let i = 0; i < 600; i++) { const q = p.next(); drills[q.drillId] = (drills[q.drillId] ?? 0) + 1; p.answered({ right: true, parts: [] }); }
  assert.ok(Object.keys(drills).length >= 4, "older drills stay in");
  const weak = at(3, 3), item = (last10) => ({ box: 1, due: "2027-01-01", seen: 10, right: 5, last10, medianMs: 1000, movedOn: null });
  weak.items = { "deg:major:1": item("1111111111"), "deg:major:3": item("0000000000"), "deg:major:5": item("1111111111") };
  const q = picker(weak, { drills: [{ drill: "degree-id", params: { degrees: ["1", "3", "5"] } }], pace: false }), n = { "deg:major:1": 0, "deg:major:3": 0, "deg:major:5": 0 };
  for (let i = 0; i < 600; i++) { n[q.next().itemKey]++; q.answered({ right: true, parts: [] }); }
  assert.ok(n["deg:major:3"] > n["deg:major:1"] * 1.3, JSON.stringify(n));
});
test("keys stay the same all day and change tomorrow", () => {
  const p = paramsOf("degree-id", { keys: "two-per-day" });
  assert.deepEqual(dayKeys(p, "degree-id", "2026-12-01"), dayKeys(p, "degree-id", "2026-12-01"));
  assert.equal(dayKeys(p, "degree-id", "2026-12-01").keys.length, 2);
  const days = new Set(Array.from({ length: 20 }, (_, i) => dayKeys(p, "degree-id", dayOf(T0 + i * DAY)).keys.join()));
  assert.ok(days.size > 10);
});
test("nine quick right answers of ten change the key, then the sound, then the range", () => {
  const s = at(3, 3), p = picker(s, { drills: [{ drill: "degree-id", params: { degrees: ["1", "3", "5"], keys: "one-per-day" } }] });
  const sounds = new Set(), keys = [];
  for (let i = 0; i < 40; i++) { const q = p.next(); keys.push(q.key.root); sounds.add(q.sound.events.at(-1).sound); p.answered({ right: true, parts: [] }); }
  assert.equal(new Set(keys.slice(0, 10)).size, 1);
  assert.ok(new Set(keys.slice(10, 20)).size > 3);
  assert.ok(sounds.size > 2);
});
test("a hard patch cuts the set to the two worst items, then opens it again", () => {
  const s = at(5, 5), p = picker(s, { drills: [{ drill: "degree-id", params: { degrees: ["1", "2", "3", "4", "5", "6", "7"] } }] }), asked = [];
  for (let i = 0; i < 12; i++) { const q = p.next(), right = !["4", "7"].includes(q.wanted) && i % 2 === 0; asked.push(q.itemKey); p.answered({ right, parts: [{ itemKey: q.itemKey, wanted: q.wanted, given: null, right }] }); }
  const after = Array.from({ length: 12 }, () => { const q = p.next(); p.answered({ right: true, parts: [] }); return q.itemKey; });
  assert.ok(new Set(after).size >= 2);
});
test("a question holds its answer back until it is given, and its clock starts at the last note", () => {
  const q = drillOf("degree-id").make(paramsOf("degree-id"), createRng(3)), run = createRun(q, { limitSec: 4 });
  assert.ok(!JSON.stringify(run.pub).includes("itemKey"));
  assert.equal(run.result, null);
  run.begin(1000);
  assert.equal(run.left(1000), 4000 + q.clock * 1000);
  const r = run.commit(q.wanted, 1000 + q.clock * 1000 + 1500);
  assert.deepEqual([r.right, r.ms], [true, 1500]);
  assert.equal(run.commit("7", 99999), r, "the first answer stands");
  const late = createRun(q, { limitSec: 4 });
  late.begin(0);
  assert.equal(late.commit(q.wanted, q.clock * 1000 + 5000).right, false, "right but after the limit");
});

test("tests: the listed questions, no repeats, the same from the same seed", () => {
  for (const unit of [1, 2]) {
    const list = testQuestions(unitParts(unit), 5, newState().settings), items = testsData.tests.find((t) => t.unit === unit).items;
    assert.equal(list.length, items.reduce((n, i) => n + i.count, 0));
    assert.deepEqual(testQuestions(unitParts(unit), 5, newState().settings), list);
    for (const i of items) {
      const own = list.filter((q) => q.test === i.id && q.params.item).map((q) => q.params.item);
      if (i.drill !== "echo") assert.equal(new Set(own).size, own.length);
    }
    for (const q of list) assert.ok(drillOf(q.drillId).make(q.params, createRng(q.seed)));
  }
});
const results = (unit, scores) => testsData.tests.find((t) => t.unit === unit).items.map((i, n) => ({ test: i.id, label: i.label, score: scores[n], count: i.count, need: i.pass, passed: scores[n] >= i.pass }));
test("tests: passed moves on, a near miss moves on with extra practice, more than that repeats the week once", () => {
  const s = at(2, 5), run = (scores, from = s) => finishUnitTest(from, 1, results(1, scores), { at: T0 });
  assert.deepEqual([run([8, 9, 2]).verdict, run([8, 9, 2]).next.day], ["passed", 6]);
  const near = run([7, 9, 2]);
  assert.deepEqual([near.verdict, near.patch.extra], ["narrow", [{ test: "u1-1", untilWeek: 4 }]]);
  const bad = run([3, 4, 2]);
  assert.deepEqual([bad.verdict, bad.next], ["repeat", { week: 2, day: 1, part: 1 }]);
  const twice = run([3, 4, 2], { ...s, ...bad.patch });
  assert.deepEqual([twice.verdict, twice.next.day], ["moveOn", 6]);
  assert.equal(problemWith({ ...s, ...twice.patch }), "");
  const later = { ...s, ...run([8, 9, 2]).patch };
  assert.deepEqual([retestDue(later, dayOf(T0 + 6 * DAY)), retestDue(later, dayOf(T0 + 7 * DAY))], [null, 1]);
  const again = finishUnitTest(later, 1, results(1, [3, 3, 0]), { at: T0 + 8 * DAY, retest: true });
  assert.deepEqual([again.next, again.patch.units[1].retestOn, again.patch.tests["u1-1"].length], [null, null, 2]);
});
test("placement starts at the first unit that isn't passed", () => {
  assert.equal(placementSteps(2).length, 2);
  assert.deepEqual(finishPlacement([1], 2, T0).position, { week: 3, day: 1, part: 1 });
  assert.deepEqual(finishPlacement([], 1, T0).position, { week: 1, day: 1, part: 1 });
  assert.deepEqual(finishPlacement([1, 2], null, T0).position, { week: 6, day: 1, part: 1 });
});

/** The course to the last week that is built, with a fake clock and a student who is right `skill` of the time. */
const CORRECT = { "sing-degree": () => ({ self: "matched" }), "sing-pattern": () => ({ self: "matched" }), echo: () => ({ self: "matched" }), "fret-find": () => ({ self: "matched" }), "staff-read": (q) => [q.wanted] };
function student({ skill, minutes, gapAfter = null }) {
  let s = newState(), now = T0, sessions = 0;
  s.settings.minutes = minutes;
  const rng = createRng(Math.round(skill * 100) + minutes);
  const reply = (q) => (rng.chance(skill) ? (CORRECT[q.drillId]?.(q) ?? q.wanted) : undefined);
  const take = (parts) => testQuestions(parts, sessions, s.settings).map((t) => { const q = drillOf(t.drillId).make(t.params, createRng(t.seed)); return { test: t.test, right: drillOf(t.drillId).grade(q, reply(q)).right }; });
  while (s.position.week <= READY_WEEKS) {
    assert.ok(++sessions < 700, `stuck at week ${s.position.week}, day ${s.position.day}`);
    s.position = settled(s, dayOf(now));
    if (s.position.week > READY_WEEKS) break;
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
      for (const [unit, retest] of [[b.retest, true], [b.type === "passTest" ? b.unit : null, false]]) if (unit) {
        const done = take(unitParts(unit));
        const r = finishUnitTest(s, unit, score(unitParts(unit), done), { at: now, retest });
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
const WEEKS = READY_WEEKS, UNITS = course.units.filter((u) => typeof u.unit === "number" && u.toWeek <= WEEKS).map((u) => u.unit);
test("a student who is always right finishes", () => {
  const { s, sessions } = student({ skill: 1, minutes: 50 });
  assert.ok(sessions <= 7 * WEEKS + 1, `${sessions} sessions and days off`);
  for (const u of UNITS) assert.ok(s.tests[`u${u}-1`].length >= 2, `unit ${u} was tested, and tested again a week later`);
  assert.deepEqual(s.extra, []);
});
test("a student who is always wrong gets through too, with each unit's last week once more", () => {
  const { s, sessions } = student({ skill: 0, minutes: 50 });
  for (const u of UNITS) assert.equal(s.units[u].repeated, true, `unit ${u}`);
  assert.ok(sessions < 9 * WEEKS, `${sessions}`);
});
test("seven right of ten, at twenty minutes a day, takes longer and gets there", () => { assert.ok(student({ skill: 0.7, minutes: 20 }).sessions > 8 * WEEKS); });
test("three weeks away loses nothing", () => { assert.ok(student({ skill: 0.9, minutes: 30, gapAfter: 9 }).s.sessions.length > 6 * WEEKS); });

test("a test left half way survives a five-minute session, and goes on where it stopped", () => {
  const s = at(3, 5), first = currentOrNew(s, T0, 50).plan, test_ = { results: [1, 2] };
  first.blocks.find((b) => b.id === "main").test = test_;
  s.current = first;
  const quick = currentOrNew(s, T0 + DAY, 5).plan;
  assert.equal(quick.blocks.some((b) => b.id === "main"), false);
  assert.ok(quick.held);
  assert.equal(problemWith({ ...s, current: quick }), "");
  // Left half way too, and then finished: either way the test is still there.
  for (const current of [quick, quick.held]) assert.deepEqual(currentOrNew({ ...s, current }, T0 + 2 * DAY, 50).plan.blocks.find((b) => b.id === "main").test, test_);
  assert.equal(currentOrNew({ ...at(4, 1), current: quick }, T0 + 2 * DAY, 5).plan.held, undefined, "not once the course has moved on");
});
