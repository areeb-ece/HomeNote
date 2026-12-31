import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as N from "../js/lib/note.js";
import { createRng, hashSeed } from "../js/lib/rng.js";
import { dayOf, addDays, daysBetween, isDay } from "../js/lib/date.js";
import { modules } from "../scripts/build-data.mjs";

const ref = JSON.parse(fs.readFileSync(new URL("../spec/data/reference-answers.json", import.meta.url), "utf8"));

test("frequencies match the reference answers", () => {
  for (const [note, want] of Object.entries(ref.frequencies)) assert.equal(Math.round(N.hz(note) * 1000) / 1000, want, note);
});
test("octaves change at C and belong to the letter", () => {
  assert.equal(N.midi("C4"), 60); assert.equal(N.midi("A4"), 69); assert.equal(N.midi("B3"), 59);
  assert.equal(N.midi("Cb4"), 59); assert.equal(N.midi("B#3"), 60);
});
test("notes survive a round trip, and nonsense is refused", () => {
  for (const n of ["C", "Eb4", "F##2", "Bbb", "G#-1"]) assert.equal(N.formatNote(N.parseNote(n)), n);
  for (const n of ["H", "c4", "Ebbb", "", "4", "E b"]) assert.throws(() => N.parseNote(n), RangeError, n);
  assert.throws(() => N.midi("Eb"), RangeError);
});
test("shift keeps the letter it is told to", () => {
  assert.equal(N.shift("F", 2, 3), "Ab"); assert.equal(N.shift("F3", 2, 3), "Ab3");
  assert.equal(N.shift("A3", 2, 4), "C#4"); assert.equal(N.shift("C4", -1, -1), "B3");
  assert.equal(N.shift("C4", 7, 12), "C5"); assert.equal(N.shift("D4", -7, -12), "D3");
  assert.equal(N.shift("C", 6, 9), "Bbb"); assert.equal(N.shift("B3", 0, 1), "B#3");
  assert.throws(() => N.shift("C", 1, 5), RangeError);
});
test("shift lands where it says, from every note", () => {
  for (const l of N.LETTERS) for (const a of ["b", "", "#"]) for (let k = -9; k <= 9; k++) for (const extra of [-1, 0, 1]) {
    const from = l + a + 4, white = N.midi(N.LETTERS[((N.LETTERS.indexOf(l) + k) % 7 + 7) % 7] + (4 + Math.floor((N.LETTERS.indexOf(l) + k) / 7)));
    const half = white + extra - N.midi(from);
    assert.equal(N.midi(N.shift(from, k, half)) - N.midi(from), half);
  }
});
test("placing a name finds the lowest octave that fits", () => {
  assert.equal(N.placeAbove("C", 60), "C4"); assert.equal(N.placeAbove("B", 60), "B4"); assert.equal(N.placeAbove("Cb", 59), "Cb4");
});
test("notes are shown with real signs and said in words", () => {
  assert.equal(N.showNote("Eb4"), "E♭"); assert.equal(N.showNote("F#3", true), "F♯3");
  assert.equal(N.sayNote("Bbb"), "B double flat"); assert.equal(N.sayNote("C#4", true), "C sharp 4");
});
test("random numbers repeat from a seed and are fair", () => {
  const a = createRng(7), b = createRng(7);
  for (let i = 0; i < 50; i++) assert.equal(a.next(), b.next());
  assert.notEqual(createRng(1).next(), createRng(2).next());
  const r = createRng(3), n = [0, 0, 0, 0];
  for (let i = 0; i < 8000; i++) n[r.int(0, 3)]++;
  for (const c of n) assert.ok(Math.abs(c - 2000) < 200, String(n));
  assert.deepEqual([...r.shuffle([1, 2, 3])].sort(), [1, 2, 3]);
  for (let i = 0; i < 200; i++) assert.equal(r.weighted(["a", "b", "c"], [0, 1, 0]), "b");
  assert.throws(() => r.pick([]), RangeError);
  assert.equal(hashSeed("x"), hashSeed("x")); assert.notEqual(hashSeed("x"), hashSeed("y"));
});
test("days ignore the clock", () => {
  assert.equal(dayOf(new Date(2026, 11, 31, 23, 59).getTime()), "2026-12-31");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01"); assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(daysBetween("2026-12-31", "2027-02-04"), 35); assert.equal(daysBetween("2026-03-07", "2026-03-09"), 2);
  assert.ok(isDay("2026-12-31")); assert.ok(!isDay("2026-02-30")); assert.ok(!isDay(5));
});
test("the generated content matches the data files", () => {
  const dir = new URL("../js/lib/content/", import.meta.url), all = modules();
  assert.deepEqual(fs.readdirSync(dir).sort(), Object.keys(all).sort(), "run npm run build:data");
  for (const [f, text] of Object.entries(all)) assert.equal(fs.readFileSync(new URL(f, dir), "utf8"), text, `${f} is out of date: run npm run build:data`);
});
test("the readable course matches the data files", () => {
  const root = new URL("../", import.meta.url);
  const text = execFileSync(process.execPath, [fileURLToPath(new URL("spec/tools/build-course-doc.mjs", root)), "--print"], { encoding: "utf8" });
  assert.ok(fs.readFileSync(new URL("spec/docs/01-course.md", root), "utf8") === text, "out of date: run node spec/tools/build-course-doc.mjs");
});
