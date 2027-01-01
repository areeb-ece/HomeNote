// The Song lab's pure parts: the bar grid laid from taps, and cutting a song into pieces.
import test from "node:test";
import assert from "node:assert/strict";
import { fitTaps, gridFrom, nudge, setBeats, beatOne, barAt, barSpan, barsOf, snapToBars, beatOf } from "../js/lib/bar-grid.js";
import { makeQuestion } from "../js/lib/drills/index.js";
import { chordKeys } from "../js/lib/numeral.js";
import { createRng } from "../js/lib/rng.js";

const near = (got, want, by = 0.02) => assert.ok(Math.abs(got - want) <= by, `${got} is not within ${by} of ${want}`);
const taps = (first, beat, n, jitter = 0, seed = 5) => {
  const rng = createRng(seed);
  return Array.from({ length: n }, (_, i) => first + i * beat + (rng.chance(0.5) ? jitter : -jitter) * (rng.int(0, 100) / 100));
};

test("too few taps make no grid", () => {
  assert.equal(fitTaps(taps(1, 0.5, 7)), null);
  assert.ok(fitTaps(taps(1, 0.5, 8)));
});
test("jittered taps give the tempo and beat one", () => {
  for (const seed of [1, 2, 3, 4]) {
    const fit = fitTaps(taps(2.4, 0.652, 16, 0.04, seed));
    near(fit.beat, 0.652, 0.01);
    near(fit.first, 2.4, 0.04);
  }
});
test("a missed tap and a late one don't bend the grid", () => {
  const list = taps(1, 0.5, 14);
  list.splice(5, 1);
  list[9] += 0.18;
  const fit = fitTaps(list);
  near(fit.beat, 0.5);
  near(fit.first, 1);
});
test("nudge, beats to a bar and choosing beat one", () => {
  const grid = gridFrom({ beat: 0.5, first: 1 });
  assert.deepEqual(grid, { first: 1, bar: 2, beats: 4 });
  near(nudge(grid, 0.01).first, 1.01, 1e-9);
  assert.equal(setBeats(grid, 3).bar, 1.5);
  assert.equal(beatOf(setBeats(grid, 3)), 0.5);
  near(beatOne(grid, 2.55).first, 2.5, 1e-9);
  near(beatOne(grid, 0.4).first, 0.5, 1e-9);
});
test("which bar is playing, and the bars of a song", () => {
  const grid = gridFrom({ beat: 0.5, first: 1 });
  assert.equal(barAt(grid, 0.2), -1);
  assert.equal(barAt(grid, 1), 0);
  assert.equal(barAt(grid, 2.99), 0);
  assert.equal(barAt(grid, 3), 1);
  assert.deepEqual(barSpan(grid, 2), { from: 5, to: 7 });
  assert.equal(barsOf(grid, 7).length, 3);
  assert.equal(barsOf(grid, 7.5).length, 4);
});
test("a loop opens out to the bar lines and stays in the song", () => {
  const grid = gridFrom({ beat: 0.5, first: 1 });
  assert.deepEqual(snapToBars(grid, 3.4, 4.1, 20), [3, 5]);
  assert.deepEqual(snapToBars(grid, 3, 7, 20), [3, 7]);
  assert.deepEqual(snapToBars(grid, 3.2, 3.2, 20), [3, 5]);
  assert.deepEqual(snapToBars(grid, 0.2, 30, 20), [0, 20]);
});
test("every chord a practice song uses has a key on the chart's keypad", () => {
  for (const mode of ["major", "minor"]) for (const level of [1, 2, 3]) {
    const { usual, rest } = chordKeys(mode), keys = [...usual, ...rest];
    for (let s = 1; s <= 200; s++) for (const bar of makeQuestion("dictation", { mode, level, bars: 8 }, s).wanted) for (const c of bar.chords) assert.ok(keys.includes(c.replace(/@\d$/, "")), `${mode} ${level}: ${c}`);
  }
});
