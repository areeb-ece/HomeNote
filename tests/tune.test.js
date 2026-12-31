import test from "node:test";
import assert from "node:assert/strict";
import tunes from "../js/lib/content/tunes.js";
import { lineOf, tuneEvents, tunesBy } from "../js/lib/gen/tune.js";

test("a tune plays in any key, a whole bar at a time", () => {
  const twinkle = tunes.tunes.find((t) => t.id === "twinkle");
  assert.deepEqual(tuneEvents(twinkle, { key: "G" }).slice(0, 7).map((e) => e.notes[0].slice(0, -1)), ["G", "G", "D", "D", "E", "E", "D"]);
  assert.equal(lineOf(twinkle, 16).length, 14);
  for (const t of tunes.tunes) { const l = lineOf(t).at(-1); assert.equal((l.beat + l.beats) % +t.meter[0], 0, t.id); }
});
test("only tunes the course has reached are offered", () => {
  assert.equal(tunesBy(3).length, 0);
  assert.ok(tunesBy(5).length > 3 && tunesBy(5).every((t) => t.mode === "major"));
});
