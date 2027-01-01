// The drills of weeks 1 to 5.
import test from "node:test";
import assert from "node:assert/strict";
import { holdsUp, paramsUsed, share, near } from "./drill-harness.js";
import { DRILLS, makeQuestion } from "../js/lib/drills/index.js";
import { paramsOf } from "../js/lib/drills/contract.js";
import { createRng } from "../js/lib/rng.js";
import { midi, nameOf, pitchClass, hz } from "../js/lib/note.js";
import { fretsOf } from "../js/lib/guitar.js";
import rhythms from "../js/lib/content/rhythms.js";

const more = (id, ...params) => ({ params: [...paramsUsed(id), ...params] });
holdsUp("home-note", more("home-note", { modes: ["minor"] }));
holdsUp("ends-home", more("ends-home", { modes: ["minor"] }));
holdsUp("degree-id");
holdsUp("degree-seq", { wrong: (q) => q.wanted.map((d, i) => (i ? d : d === "1" ? "2" : "1")) });
holdsUp("sing-degree", { shown: true, correct: (q) => ({ hz: hz(q.note) * 2, ms: 900 }), wrong: (q) => ({ hz: hz(q.note) * 2 ** (1 / 12), ms: 900 }) });
holdsUp("sing-pattern", { shown: true, correct: (q) => ({ notes: q.notes.map((n) => ({ hz: hz(n) / 2, ms: 300 })) }), wrong: (q) => ({ notes: q.notes.map((n, i) => ({ hz: hz(n) * (i ? 1 : 1.1), ms: 300 })) }) });
holdsUp("echo", { ...more("echo", { source: "tunes", keyCount: 2 }), correct: (q) => ({ notes: q.melody.map((e) => midi(e.notes[0])) }), wrong: (q) => ({ notes: q.melody.map((e, i) => midi(e.notes[0]) + (i === 1 ? 1 : 0)) }) });
holdsUp("ref-cold", { shown: true, correct: (q) => ({ hz: hz(q.wanted + "3"), ms: 800 }), wrong: (q) => ({ hz: hz(q.wanted + "3") * 2 ** (51 / 1200), ms: 800 }) });
holdsUp("rhythm-tap", { params: [{ patterns: rhythms.patterns.map((p) => p.id) }, ...paramsUsed("rhythm-tap").filter((p) => p.patterns)], correct: (q) => q.wanted, wrong: (q) => q.wanted.map((t) => t + q.tolerance * 1.2) });
holdsUp("fret-find", { ...more("fret-find", { instrument: "keyboard" }), shown: true, correct: (q) => (q.show.string ? { string: q.show.string, fret: fretsOf(q.wanted, q.show.string, q.maxFret)[0] } : { midi: 60 + pitchClass(q.wanted) }), wrong: (q) => (q.show.string ? { string: q.show.string, fret: fretsOf(q.wanted, q.show.string, 12)[0] + 1 } : { midi: 61 + pitchClass(q.wanted) }) });
holdsUp("staff-read", { correct: (q) => [q.wanted], wrong: (q) => [q.wanted[0] === "A" ? "B" : "A"] });
holdsUp("spell-scale", { ...more("spell-scale", { scales: ["naturalMinor", "harmonicMinor", "dorian"], roots: "drillKeysMinor" }), wrong: (q) => q.wanted.map((n, i) => (i === 3 ? "C##" : n)) });
holdsUp("key-signature", more("key-signature", { modes: ["minor"] }));

test("home-note can't be guessed from position, the first note, the last note, or height", () => {
  const cls = (n) => pitchClass(n), first = (q) => cls(q.melody[0].notes[0]), last = (q) => cls(q.melody[q.melody.length - 1].notes[0]);
  const pick = (test) => (q, rng) => { const i = q.options.findIndex((o) => test(o, q)); return String(i < 0 ? rng.int(0, 2) : i); };
  const ways = {
    "always the first choice": () => "0", "always the last choice": () => "2",
    "the note it started on": pick((o, q) => cls(o.note) === first(q)),
    "the note it ended on": pick((o, q) => cls(o.note) === last(q)),
    "neither the first nor the last": pick((o, q) => cls(o.note) !== first(q) && cls(o.note) !== last(q)),
    "the lowest choice": (q) => String(q.options.map((o) => midi(o.note)).reduce((b, m, i, a) => (m < a[b] ? i : b), 0)),
    "the highest choice": (q) => String(q.options.map((o) => midi(o.note)).reduce((b, m, i, a) => (m > a[b] ? i : b), 0)),
    "the middle choice": (q) => { const s = q.options.map((o, i) => [midi(o.note), i]).sort((a, b) => a[0] - b[0]); return String(s[1][1]); },
  };
  for (const [name, guess] of Object.entries(ways)) near(share("home-note", {}, guess), 1 / 3, name);
  let away = 0;
  for (let seed = 1; seed <= 3000; seed++) { const q = makeQuestion("home-note", {}, seed); if (last(q) !== cls(q.key.root)) away++; }
  assert.ok(Math.abs(away / 3000 - 0.67) < 0.04, "it usually ends away from home");
});
test("ends-home can't be guessed from a repeated note, the direction it ends in, or how high", () => {
  const m = (q) => q.melody.map((e) => midi(e.notes[0]));
  const ways = {
    "always home": () => "home",
    "it ends where it began": (q) => (m(q)[0] % 12 === m(q).at(-1) % 12 ? "home" : "away"),
    "it ends going down": (q) => (m(q).at(-1) < m(q).at(-2) ? "home" : "away"),
    "it ends going up": (q) => (m(q).at(-1) > m(q).at(-2) ? "home" : "away"),
    "it ends low": (q) => (m(q).at(-1) <= Math.min(...m(q)) + 1 ? "home" : "away"),
  };
  const slack = { "it ends going down": 0.06, "it ends going up": 0.06, "it ends low": 0.12 };
  for (const [name, guess] of Object.entries(ways)) near(share("ends-home", {}, guess), 0.5, name, slack[name] ?? 0.035);
});
test("degree-id can't be guessed from how high the note is, and home is as often above it as below", () => {
  const all = { degrees: ["1", "2", "3", "4", "5", "6", "7"], keys: "random", octaves: 1 };
  near(share("degree-id", all, () => "1"), 1 / 7, "always 1");
  // Knowing the pitch without the key shouldn't help: the best single answer for each pitch.
  const seen = {};
  for (let s = 1; s <= 6000; s++) { const q = makeQuestion("degree-id", all, s), note = nameOf(q.sound.events.at(-1).notes[0]); ((seen[pitchClass(note)] ??= {})[q.wanted] ??= 0, seen[pitchClass(note)][q.wanted]++); }
  const best = Object.values(seen).reduce((sum, by) => sum + Math.max(...Object.values(by)), 0) / 6000;
  assert.ok(best < 0.26, `knowing the pitch alone gets ${best}`);
});
test("choices are never in a telling place", () => {
  for (const i of [0, 1, 2, 3]) near(share("key-signature", {}, (q) => q.input.options[i].id), 1 / 4, `choice ${i + 1}`);
  const by = (sort) => (q) => { const n = q.input.options.map((o) => [Math.abs(o.notes?.length ?? 0), o.id]).sort((a, b) => a[0] - b[0]); return n[sort][1]; };
  for (const i of [0, 1, 2, 3]) near(share("key-signature", {}, by(i)), 1 / 4, `count rank ${i + 1}`);
});
test("rhythms: a steady early or late hand still passes inside the window, extra taps don't", () => {
  const p = { patterns: ["r02c"], toleranceMs: 80, repeats: 2 }, q = makeQuestion("rhythm-tap", p, 3), { grade } = DRILLS.get("rhythm-tap");
  const late = grade(q, q.wanted.map((t) => t + 0.05));
  assert.equal(late.right, true);
  assert.match(late.explain, /50 ms late/);
  const spam = grade(q, Array.from({ length: 200 }, (_, i) => q.clock + i * 0.05));
  assert.equal(spam.right, false, "tapping all the time fails");
});
test("a wrong name for the right sound is its own kind of miss", () => {
  const r = DRILLS.get("spell-scale").grade(makeQuestion("spell-scale", { item: "scale:major:D" }, 1), ["D", "E", "Gb", "G", "A", "B", "Db"]);
  assert.deepEqual([r.right, r.spelling], [false, true]);
  assert.match(r.explain, /Right sound, wrong name/);
});
test("a tune in a test comes back in different keys", () => {
  const list = DRILLS.get("echo").series(paramsOf("echo", { source: "tunes", keyCount: 2 }), createRng(5), 2);
  const [a, b] = list.map((p, i) => makeQuestion("echo", p, i + 1));
  assert.equal(a.itemKey, b.itemKey);
  assert.notEqual(a.key.root, b.key.root);
});
test("what it says about taps is true of the taps", () => {
  const q = makeQuestion("rhythm-tap", { patterns: ["r02c"], toleranceMs: 80, repeats: 2 }, 3), { grade } = DRILLS.get("rhythm-tap");
  const say = (given) => grade(q, given).explain;
  assert.match(say(q.wanted), /right on the click/);
  for (const given of [undefined, [], q.wanted.map((t) => t + q.tolerance * 1.2), q.wanted.slice(0, 1)]) assert.doesNotMatch(say(given), /right on the click/, JSON.stringify(given));
  assert.match(say([]), /No taps came through/); assert.match(say([q.wanted[0] - 1]), /None of your taps/);
  assert.match(say(q.wanted.slice(0, 1)), /that landed were in time/); assert.match(say(q.wanted.map((t) => t + 0.04)), /40 ms late/);
});
