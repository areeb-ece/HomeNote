// One harness for every drill: the same seed makes the same question, the right answer passes,
// wrong ones fail, nothing gives the answer away, and no lazy way of guessing beats chance.
import test from "node:test";
import assert from "node:assert/strict";
import { DRILLS, makeQuestion } from "../js/lib/drills/index.js";
import { paramsOf, publicPart, drillInfo } from "../js/lib/drills/contract.js";
import { createRng } from "../js/lib/rng.js";
import { midi, nameOf, pitchClass } from "../js/lib/note.js";
import { hz } from "../js/lib/note.js";
import { fretsOf } from "../js/lib/guitar.js";
import course from "../js/lib/content/course.js";
import rhythms from "../js/lib/content/rhythms.js";

/** Every set of params the first five weeks and the tests use, plus the defaults. */
const weeks = course.weeks.filter((w) => w.week <= 5);
const PARAMS = {};
for (const id of DRILLS.keys()) PARAMS[id] = [id === "rhythm-tap" ? { patterns: rhythms.patterns.map((p) => p.id) } : {}];
for (const w of weeks) for (const d of [...w.sing, ...w.ear, ...w.written]) PARAMS[d.drill].push(d.params);
PARAMS.echo.push({ source: "tunes", keyCount: 2 });
PARAMS["home-note"].push({ modes: ["minor"] });
PARAMS["ends-home"].push({ modes: ["minor"] });
PARAMS["fret-find"].push({ instrument: "keyboard" });
PARAMS["key-signature"].push({ modes: ["minor"] });
PARAMS["spell-scale"].push({ scales: ["naturalMinor", "harmonicMinor", "dorian"], roots: "drillKeysMinor" });

const CORRECT = {
  "sing-degree": (q) => ({ hz: hz(q.note) * 2, ms: 900 }),
  "sing-pattern": (q) => ({ notes: q.notes.map((n) => ({ hz: hz(n) / 2, ms: 300 })) }),
  echo: (q) => ({ notes: q.melody.map((e) => midi(e.notes[0])) }),
  "ref-cold": (q) => ({ hz: hz(q.wanted + "3"), ms: 800 }),
  "rhythm-tap": (q) => q.wanted,
  "fret-find": (q) => (q.show.string ? { string: q.show.string, fret: fretsOf(q.wanted, q.show.string, q.maxFret)[0] } : { midi: 60 + pitchClass(q.wanted) }),
  "staff-read": (q) => [q.wanted],
};
const WRONG = {
  "sing-degree": (q) => ({ hz: hz(q.note) * 2 ** (1 / 12), ms: 900 }),
  "sing-pattern": (q) => ({ notes: q.notes.map((n, i) => (i ? { hz: hz(n), ms: 300 } : { hz: hz(n) * 1.1, ms: 300 })) }),
  echo: (q) => ({ notes: q.melody.map((e, i) => midi(e.notes[0]) + (i === 1 ? 1 : 0)) }),
  "ref-cold": (q) => ({ hz: hz(q.wanted + "3") * 2 ** (51 / 1200), ms: 800 }),
  "rhythm-tap": (q) => q.wanted.map((t) => t + q.tolerance * 1.2),
  "fret-find": (q) => (q.show.string ? { string: q.show.string, fret: fretsOf(q.wanted, q.show.string, 12)[0] + 1 } : { midi: 61 + pitchClass(q.wanted) }),
  "staff-read": (q) => [q.wanted[0] === "A" ? "B" : "A"],
  "degree-seq": (q) => q.wanted.map((d, i) => (i ? d : d === "1" ? "2" : "1")),
  "spell-scale": (q) => q.wanted.map((n, i) => (i === 3 ? "C##" : n)),
};
const correct = (q) => (CORRECT[q.drillId] ?? ((x) => x.wanted))(q);
const wrong = (q) => (WRONG[q.drillId] ?? ((x) => x.input.options.map((o) => o.id ?? o).find((o) => o !== x.wanted)))(q);

for (const [id, drill] of DRILLS) for (const [n, params] of PARAMS[id].entries()) test(`${id} (${n}): 500 questions hold up`, () => {
  const p = paramsOf(id, params), keys = new Set(drill.items(p));
  const seconds = new Set();
  for (let seed = 1; seed <= 500; seed++) {
    const q = makeQuestion(id, params, seed);
    assert.deepEqual(makeQuestion(id, params, seed), q, "the same seed gives the same question");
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
    if (!NAMED.has(id)) assert.ok(!JSON.stringify(pub).includes(JSON.stringify(q.itemKey)), "the item key stays back");
    for (const line of Object.values(drill.hear?.(q, wrong(q)) ?? {})) if (line) for (const e of line) assert.ok(e.t >= -1e-9 && e.dur > 0);
  }
  if (drillInfo(id).family === "ear") assert.equal(seconds.size, 1, "every question sounds for the same time");
  // asked for by name, an item comes back
  for (const item of keys) assert.equal(makeQuestion(id, { ...params, item }, 7).itemKey, item);
});
// These show what to do, so what they ask for is on screen by design.
const NAMED = new Set(["sing-degree", "sing-pattern", "ref-cold", "fret-find"]);

/** The share of `count` questions that a way of guessing gets right. */
function share(id, params, guess, count = 4000) {
  let right = 0;
  for (let seed = 1; seed <= count; seed++) {
    const q = makeQuestion(id, params, seed * 7919), rng = createRng(seed);
    if (DRILLS.get(id).grade(q, guess(q, rng)).right) right++;
  }
  return right / count;
}
const near = (value, chance, what, slack = 0.035) => assert.ok(value <= chance + slack, `${what} gets ${(value * 100).toFixed(1)}%, chance is ${(chance * 100).toFixed(1)}%`);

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
