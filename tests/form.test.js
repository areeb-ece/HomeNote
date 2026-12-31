// The form generator and the "Map the sections" drill.
import test from "node:test";
import assert from "node:assert/strict";
import drills from "../js/lib/content/drills.js";
import { DRILLS, makeQuestion } from "../js/lib/drills/index.js";
import * as formMap from "../js/lib/drills/form-map.js";
import { makeForm, formEvents, PATTERNS, LENGTHS } from "../js/lib/gen/form.js";
import { createRng } from "../js/lib/rng.js";
import { midi } from "../js/lib/note.js";
import { holdsUp } from "./drill-harness.js";

// registered and given its words here until the app and drills.json have them
if (!DRILLS.has(formMap.id)) DRILLS.set(formMap.id, formMap);
drills.drills.find((d) => d.id === "form-map").explain ??= {
  right: "Every section starts where you marked it, and the letters match.",
  boundary: "You found {n} of {of} section starts, with {extra} extra.",
  letters: "The starts are right. A letter comes back only when its section does.",
  wrong: "You found {n} of {of} section starts, with {extra} extra. Hear the sections side by side.",
};
const USED = [{ sections: 3, bars: 32 }, { sections: 4, bars: 48 }];

holdsUp("form-map", { params: USED, wrong: () => [{ start: 0, letter: "A" }], shown: false, sameLength: false });

for (const p of USED) test(`${p.sections} sections in ${p.bars} bars: 500 forms are sound`, () => {
  let mixed = 0, endings = 0;
  const seen = new Set();
  for (let seed = 1; seed <= 500; seed++) {
    const form = makeForm(createRng(seed), p), { events, seconds, barSeconds } = formEvents(form), pattern = form.map.map((s) => s.letter).join("");
    seen.add(pattern);
    assert.ok(PATTERNS[p.sections].includes(pattern), pattern);
    assert.equal(new Set(pattern).size, p.sections);
    assert.ok(form.bpm >= 112 && form.bpm <= 126);
    let at = 0;
    for (const s of form.map) {
      assert.equal(s.start, at, `seed ${seed}`);
      assert.ok(LENGTHS.includes(s.bars));
      assert.equal(s.bars, form.letters[s.letter].bars, "a letter keeps its length");
      at += s.bars;
    }
    assert.equal(at, p.bars);
    if (new Set(form.map.map((s) => s.bars)).size > 1) mixed++;
    const parts = Object.values(form.letters);
    for (const [i, a] of parts.entries()) for (const b of parts.slice(i + 1)) {
      assert.notEqual(a.loop[0], b.loop[0], "no shared opening chord");
      assert.ok(["drums", "range", "rhythm"].filter((k) => a[k] !== b[k]).length >= 2, `seed ${seed}`);
    }
    for (const e of events) {
      assert.ok(e.t + e.dur <= seconds + 1e-6);
      for (const n of e.notes ?? []) assert.ok(midi(n) >= 38 && midi(n) <= 84, n);
    }
    // the same letter sounds the same, except for the tune in its last bar
    const sound = (s, whole) => events.filter((e) => {
      const bar = Math.floor(e.t / barSeconds + 1e-6);
      return bar >= s.start && bar < s.start + s.bars && !(!whole && bar === s.start + s.bars - 1 && e.sound === form.lead);
    }).map((e) => JSON.stringify([(e.t - s.start * barSeconds).toFixed(4), e.dur.toFixed(4), e.notes, e.hit, e.sound])).sort();
    for (const s of form.map) {
      const first = form.map.find((x) => x.letter === s.letter);
      assert.deepEqual(sound(s, false), sound(first, false), `seed ${seed}`);
      if (s !== first && sound(s, true).join() !== sound(first, true).join()) endings++;
    }
  }
  assert.ok(mixed >= 300, `${mixed} of 500 have sections of different lengths`);
  assert.ok(endings > 0, "some repeats end another way");
  assert.ok(seen.size >= (p.sections === 3 ? 6 : 4), [...seen].join(" "));
});

const q = makeQuestion("form-map", { sections: 3, bars: 32 }, 1);
const at = (...list) => list.map(([start, letter]) => ({ start, letter }));
const ask = (wanted) => ({ ...q, wanted: at(...wanted) });
const ABAC = ask([[0, "A"], [8, "B"], [16, "A"], [24, "C"]]);
const grade = (...given) => formMap.grade(ABAC, at(...given));

test("grading: starts within a bar, letters by their pattern", () => {
  assert.equal(grade([0, "A"], [8, "B"], [16, "A"], [24, "C"]).right, true);
  assert.equal(grade([0, "A"], [9, "B"], [15, "A"], [25, "C"]).right, true, "one bar off");
  const two = grade([0, "A"], [10, "B"], [16, "A"], [24, "C"]);
  assert.equal(two.right, false, "two bars off");
  assert.deepEqual(two.extra, [10]);
  assert.equal(two.sections[1].boundary, false);
  assert.match(two.explain, /2 of 3 .* 1 extra/);
  assert.equal(grade([0, "C"], [8, "D"], [16, "C"], [24, "A"]).right, true, "other letters, same pattern");
  assert.equal(formMap.grade(ask([[0, "A"], [8, "B"], [16, "A"]]), at([0, "B"], [8, "A"], [16, "B"])).right, true);
  const letters = grade([0, "A"], [8, "B"], [16, "C"], [24, "D"]);
  assert.equal(letters.right, false);
  assert.match(letters.explain, /letter/);
  assert.equal(grade([0, "A"], [8, "B"], [24, "C"]).right, false, "a missing start");
  const extra = grade([0, "A"], [4, "B"], [8, "C"], [16, "A"], [24, "D"]);
  assert.equal(extra.right, false);
  assert.equal(extra.extra.length, 1);
});

test("grading: neighbouring sections with one letter are one", () => {
  const AABA = ask([[0, "A"], [8, "A"], [16, "B"], [24, "A"]]);
  assert.equal(formMap.grade(AABA, at([0, "A"], [16, "B"], [24, "A"])).right, true);
  assert.equal(formMap.grade(AABA, at([0, "A"], [8, "A"], [16, "B"], [24, "A"])).right, true);
  assert.equal(formMap.grade(AABA, at([0, "A"], [4, "A"], [16, "B"], [24, "A"])).right, true);
  assert.equal(formMap.grade(AABA, undefined).right, false);
});

test("hear: two bars of each section in turn", () => {
  const { right, given } = formMap.hear(q), step = 2 * q.barSeconds + 0.5;
  assert.equal(given, null);
  for (const [i] of q.wanted.entries()) assert.ok(right.some((e) => Math.abs(e.t - i * step) < 1e-6), `section ${i}`);
  assert.ok(right.every((e) => e.t % step <= 2 * q.barSeconds + 1e-6));
});
