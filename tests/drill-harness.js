// One harness for every drill: the same seed makes the same question, the right answer passes,
// wrong ones fail, and nothing gives the answer away. Each family's test file runs it for its own
// drills, so the files can run at the same time.
import test from "node:test";
import assert from "node:assert/strict";
import { DRILLS, makeQuestion } from "../js/lib/drills/index.js";
import { paramsOf, publicPart, drillInfo } from "../js/lib/drills/contract.js";
import { createRng } from "../js/lib/rng.js";
import { midi } from "../js/lib/note.js";
import course from "../js/lib/content/course.js";
import tests from "../js/lib/content/tests.js";

/** Every set of params the weeks and the tests use for a drill, plus the defaults. */
export function paramsUsed(id) {
  const all = [{}, ...course.weeks.flatMap((w) => [...w.sing, ...w.ear, ...w.written, ...(w.main ?? [])]).filter((d) => d.drill === id).map((d) => d.params),
    ...tests.tests.flatMap((t) => t.items).filter((i) => i.drill === id).map((i) => i.params), ...course.referencePitch.flatMap((s) => s.drills).filter((d) => d.drill === id).map((d) => d.params)];
  return [...new Map(all.map((p) => [JSON.stringify(p), p])).values()];
}
const firstOther = (q) => q.input.options.map((o) => o.id ?? o).find((o) => o !== q.wanted);

/**
 * Makes 500 questions with each set of params and checks the contract.
 * @param {{ params?: object[], correct?(q): any, wrong?(q): any, shown?: boolean, sameLength?: boolean }} o
 *   correct and wrong: answers, when they aren't simply q.wanted and another option.
 *   shown: the drill says on screen what it asks for. sameLength: every question sounds for the same time.
 */
export function holdsUp(id, { params = paramsUsed(id), correct = (q) => q.wanted, wrong = firstOther, shown = false, sameLength = drillInfo(id).family === "ear", count = 500 } = {}) {
  const drill = DRILLS.get(id);
  for (const [n, own] of params.entries()) test(`${id} (${n}): ${count} questions hold up`, () => {
    const p = paramsOf(id, own), keys = new Set(drill.items(p));
    const seconds = new Set();
    for (let seed = 1; seed <= count; seed++) {
      const q = makeQuestion(id, own, seed);
      assert.deepEqual(makeQuestion(id, own, seed), q, "the same seed gives the same question");
      if (q.itemKey) assert.ok(keys.has(q.itemKey), `${q.itemKey} is one of items()`);
      if (q.sound) {
        let last = 0;
        for (const e of q.sound.events) {
          assert.ok(e.t >= 0 && e.dur > 0 && e.t + e.dur <= q.sound.seconds + 1e-6, `event inside the sound, seed ${seed}`);
          for (const note of e.notes ?? []) assert.ok(midi(note) >= 40 && midi(note) <= 84, `${note} is in range`);
          last = Math.max(last, e.t);
        }
        assert.ok(q.clock <= q.sound.seconds, "the clock starts by the end of the sound");
        seconds.add(q.sound.seconds.toFixed(3));
      }
      const good = drill.grade(q, correct(q)), bad = drill.grade(q, wrong(q));
      assert.equal(good.right, true, `the right answer passes, seed ${seed}`);
      assert.equal(bad.right, false, `a wrong answer fails, seed ${seed}`);
      for (const r of [good, bad]) {
        assert.equal(typeof r.explain, "string");
        assert.doesNotMatch(r.explain, /undefined|null|\{/);
        for (const part of r.parts) assert.deepEqual(Object.keys(part).sort(), ["given", "itemKey", "right", "wanted"]);
      }
      const none = drill.grade(q, undefined);
      assert.equal(none.right, false, "no answer is not right");
      // nothing but these may reach the screen
      const pub = publicPart(q);
      assert.deepEqual(Object.keys(pub).sort(), ["drillId", "input", "replays", "show", "sounds"]);
      if (!shown && q.itemKey) assert.ok(!JSON.stringify(pub).includes(JSON.stringify(q.itemKey)), "the item key stays back");
      for (const line of Object.values(drill.hear?.(q, wrong(q)) ?? {})) if (line) for (const e of line) assert.ok(e.t >= -1e-9 && e.dur > 0);
    }
    if (sameLength) assert.equal(seconds.size, 1, "every question sounds for the same time");
    // asked for by name, an item comes back
    for (const item of keys) assert.equal(makeQuestion(id, { ...own, item }, 7).itemKey, item);
  });
}

/** The share of `count` questions that a way of guessing gets right. */
export function share(id, params, guess, count = 4000) {
  let right = 0;
  for (let seed = 1; seed <= count; seed++) {
    const q = makeQuestion(id, params, seed * 7919), rng = createRng(seed);
    if (DRILLS.get(id).grade(q, guess(q, rng)).right) right++;
  }
  return right / count;
}
export const near = (value, chance, what, slack = 0.035) => assert.ok(value <= chance + slack, `${what} gets ${(value * 100).toFixed(1)}%, chance is ${(chance * 100).toFixed(1)}%`);
