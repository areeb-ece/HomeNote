// The rhythm drills of the later weeks, and remembering a phrase.
import test from "node:test";
import assert from "node:assert/strict";
import { holdsUp, share, near } from "./drill-harness.js";
import * as rhythmId from "../js/lib/drills/rhythm-id.js";
import * as polyTap from "../js/lib/drills/poly-tap.js";
import * as phraseMemory from "../js/lib/drills/phrase-memory.js";
import { makeQuestion } from "../js/lib/drills/index.js";
import { drillInfo } from "../js/lib/drills/contract.js";
import { patternOf, polyLayers } from "../js/lib/rhythm.js";
import { midi } from "../js/lib/note.js";
import rhythms from "../js/lib/content/rhythms.js";

const all = rhythms.patterns.filter((p) => !p.tempoMap).map((p) => p.id);
const starts = (steps) => Array.from(steps, (c) => (/[Xxg]/.test(c) ? "|" : " ")).join("");
const hitCount = (steps) => starts(steps).replaceAll(" ", "").length;

holdsUp("rhythm-id", { params: [{}, { patterns: ["r02a"] }, { patterns: ["r29a"] }, { patterns: ["r26a"] }, { patterns: ["r01a", "r01b", "r01c"] }] });
holdsUp("poly-tap", { params: [{}], correct: (q) => q.wanted, wrong: (q) => [q.wanted[0], q.wanted[1].map((t) => t + 0.2)] });
holdsUp("phrase-memory", { params: [{}, { mode: "major" }, { mode: "minor" }], wrong: (q) => q.wanted.map((d, i) => (i ? d : d === "1" ? "2" : "1")) });

test("rhythm-id: four that sound different, drawn alike, in the source's characters", () => {
  for (const patterns of [undefined, ["r02a"], ["r29a"], ["r08b"], ["r01a", "r01b", "r01c"]]) for (let seed = 1; seed <= 1500; seed++) {
    const q = makeQuestion("rhythm-id", { patterns }, seed), source = patternOf(q.pattern), options = q.input.options.map((o) => o.rhythm);
    assert.equal(new Set(options.map((o) => starts(o.steps))).size, 4, `${q.pattern} seed ${seed}`);
    for (const o of options) {
      assert.deepEqual([o.meter, o.bars, o.stepsPerBeat, o.steps.length], [source.meter, source.bars, source.stepsPerBeat, source.steps.length]);
      assert.match(o.steps, /^[Xxg.][Xxg.-]*$/);
      assert.doesNotMatch(o.steps, /\.-/, "nothing rings on out of silence");
    }
    assert.ok(!JSON.stringify(q.input).includes(q.pattern), "no pattern ids");
  }
});

test("rhythm-id: a changed copy keeps the first hit, and counts for no mix-up", () => {
  for (let seed = 1; seed <= 500; seed++) {
    const q = makeQuestion("rhythm-id", { patterns: ["r04b"] }, seed), first = patternOf("r04b").steps.search(/[Xxg]/);
    for (const o of q.input.options) assert.equal(o.rhythm.steps.search(/[Xxg]/), first);
    const other = q.input.options.find((o) => o.id !== q.wanted).id;
    assert.equal(rhythmId.grade(q, other).parts[0].given, null);
    assert.equal(rhythmId.grade(q, q.wanted).parts[0].given, "r04b");
    assert.equal(rhythmId.hear(q, other).given.length, hitCount(q.input.options[other - 1].rhythm.steps));
  }
});

// Ways of guessing from the four drawings alone, ties broken by the toss of a coin.
function best(score) {
  return (q, rng) => {
    const steps = q.input.options.map((o) => o.rhythm.steps), values = steps.map((s) => score(s, steps)), top = Math.max(...values);
    return String(rng.pick(values.flatMap((v, i) => (v === top ? [i + 1] : []))));
  };
}
const apart = (a, b) => [...starts(a)].filter((c, i) => c !== starts(b)[i]).length;
const far = (s, list) => list.reduce((sum, o) => sum + apart(s, o), 0);

test("rhythm-id can't be guessed from the drawings", () => {
  const ways = {
    "the most hits": best(hitCount), "the fewest hits": best((s) => -hitCount(s)),
    "the one most like the rest": best((s, l) => -far(s, l)), "the odd one out": best(far),
    "the one with a near twin": best((s, l) => -Math.min(...l.filter((o) => o !== s).map((o) => apart(s, o)))),
    "the one with no rests": best((s) => -s.split(".").length), "always the first": () => "1",
  };
  const lists = { "the whole course": undefined, "week 1": ["r01a", "r01b", "r01c"], "one pattern": ["r04a"], "two alike": ["r02a", "r02b"] };
  for (const [list, patterns] of Object.entries(lists)) for (const [name, guess] of Object.entries(ways)) near(share("rhythm-id", { patterns }, guess), 0.4, `${name}, ${list}`, 0);
});

test("poly-tap: a count-in, the model for at least 3 s, then the click for as many rounds", () => {
  for (const entry of rhythms.polyrhythms) {
    const q = makeQuestion("poly-tap", { patterns: [entry.id] }, 1), round = (entry.beats * 60) / entry.bpm;
    const { model, from, seconds, rounds } = q.input;
    assert.ok(model[1] - model[0] >= 3 - 1e-9 && from === model[1]);
    assert.ok(Math.abs(seconds - from - rounds * round) < 1e-9);
    const countIn = q.sound.events.filter((e) => e.t < model[0] - 1e-9);
    assert.equal(countIn.length, Math.min(4, Math.max(2, entry.beats)));
    assert.ok(countIn.every((e) => e.sound === "click"));
    assert.equal(new Set(q.sound.events.filter((e) => e.t >= model[0] && e.t < from).map((e) => e.sound)).size, 2);
    assert.ok(q.sound.events.filter((e) => e.t >= from - 1e-9).every((e) => e.sound === "click"), "no hits while tapping");
    polyLayers(entry).forEach((layer, l) => {
      assert.equal(q.wanted[l].length, rounds * layer.hits.length);
      q.wanted[l].forEach((t, i) => assert.ok(Math.abs(t - from - (Math.floor(i / layer.hits.length) * round + layer.hits[i % layer.hits.length].t)) < 1e-9));
      assert.ok(q.tolerance[l] <= 0.07);
    });
    assert.equal(polyTap.grade(q, [q.wanted[0], []]).explain, drillInfo("poly-tap").explain.second);
    assert.equal(polyTap.grade(q, [[], q.wanted[1]]).explain, drillInfo("poly-tap").explain.first);
  }
});

test("phrase-memory: n notes in two bars, played twice, then silence", () => {
  for (let seed = 1; seed <= 3000; seed++) {
    const q = makeQuestion("phrase-memory", {}, seed), n = q.input.count;
    assert.equal(q.itemKey, `mem:${n}`);
    assert.equal(q.wanted.length, n);
    assert.equal(q.melody.length, n);
    assert.ok(["1", "3", "5", "b3"].includes(q.wanted[0]));
    const last = q.melody[n - 1], first = q.melody[0];
    assert.ok(Math.abs(last.t + last.dur - first.t - 8 * 0.75) < 1e-9, "two bars");
    const heights = q.melody.map((e) => midi(e.notes[0]));
    assert.ok(Math.min(...heights) >= 55 && Math.max(...heights) <= 79);
    assert.ok(Math.max(...heights) - Math.min(...heights) <= 15);
    assert.ok(heights.filter((h, i) => h === heights[i + 1]).length <= 1, "one repeated note at most");
    const twice = q.sound.events.filter((e) => e.sound === "keys" && e.gain === undefined);
    assert.equal(twice.length, 2 * n);
    assert.ok(Math.abs(q.sound.seconds - Math.max(...twice.map((e) => e.t + e.dur)) - 8) < 1e-9, "eight seconds of silence");
    assert.equal(q.input.waitSec, q.sound.seconds);
    assert.equal(q.replays, 0);
  }
});
