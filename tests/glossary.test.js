import test from "node:test";
import assert from "node:assert/strict";
import { markTerms, terms } from "../js/lib/glossary.js";
import content from "../js/lib/content/lessons.js";

test("marking terms never changes the text and marks each once", () => {
  for (const l of content.lessons) {
    const seen = new Set(), found = [];
    for (const p of [l.idea, ...l.background]) {
      const parts = markTerms(p, l, seen);
      assert.equal(parts.map((x) => x.text).join(""), p, l.id);
      found.push(...parts.filter((x) => x.term).map((x) => x.term));
    }
    assert.equal(new Set(found).size, found.length, l.id);
    assert.ok(found.length <= 16, `${l.id} links ${found.length} terms: ${found}`);
  }
});
test("the longest term wins, and basic ones stop being linked", () => {
  const late = { id: "x", week: 20 };
  assert.deepEqual(markTerms("the circle of fifths and a chord", late, new Set()).filter((p) => p.term).map((p) => p.term), ["circle of fifths"]);
  assert.deepEqual(markTerms("Two bars", { id: "x", week: 1 }, new Set()).filter((p) => p.term).map((p) => p.text), ["bars"]);
});
test("no meaning uses a sign the course doesn't", () => { for (const t of terms) assert.ok(!/semitones? /.test(t.meaning) || t.term === "half step", t.term); });
