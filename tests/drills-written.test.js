// The written drills of weeks 6 to 21 (intervals, chords, numerals, jobs, modes) and voice leading.
import test from "node:test";
import assert from "node:assert/strict";
import { holdsUp } from "./drill-harness.js";
import { DRILLS, makeQuestion } from "../js/lib/drills/index.js";
import { drillInfo, publicPart } from "../js/lib/drills/contract.js";
import { midiAt, movement } from "../js/lib/guitar.js";
import { midi } from "../js/lib/note.js";
import * as intervalName from "../js/lib/drills/interval-name.js";
import * as intervalBuild from "../js/lib/drills/interval-build.js";
import * as spellChord from "../js/lib/drills/spell-chord.js";
import * as chordsOfKey from "../js/lib/drills/chords-of-key.js";
import * as romanLabel from "../js/lib/drills/roman-label.js";
import * as chordJob from "../js/lib/drills/chord-job.js";
import * as tellingNote from "../js/lib/drills/telling-note.js";
import * as voiceLead from "../js/lib/drills/voice-lead.js";

// Stand-ins until drills.json has the lines.
const TEXTS = {
  "interval-name": { right: "{low} to {high}: {count} letters and {size}, a {name}.", wrong: "{low} to {high} is {count} letters and {size}: a {name}." },
  "interval-build": { right: "{answer} is a {name} {direction} {note}.", spelling: "Right sound, wrong name. Count {count} letters from {note}: it's {answer}.", wrong: "A {name} {direction} {note} is {answer}: {count} letters, {size}." },
  "spell-chord": { right: "{root} {chord}: {notes}.", spelling: "Right sounds, wrong names. {root} {chord} is {notes}.", wrong: "{root} {chord} is {notes}." },
  "chords-of-key": { right: "All of {key} {mode}.", spelling: "Right sounds, wrong names. {key} {mode} is {chords}.", wrong: "{key} {mode} is {chords}." },
  "roman-label": { right: "That's the loop in {key} {mode}.", wrong: "Count each root up from {key}." },
  "chord-job": { home: "{numeral} is a {job} chord.", away: "{numeral} is an {job} chord.", tension: "{numeral} makes {job}.", both: "{numeral} can be {job} or {other}." },
  "telling-note": { right: "{name} is {base} with {note}.", wrong: "{name} is {base} with {note}." },
  "voice-lead": { right: "{to}, close by.", notes: "Those frets don't make {to}.", span: "Keep the shape within {span} frets.", far: "That moves {moved}. It can be done in {best}." },
};
for (const m of [intervalName, intervalBuild, spellChord, chordsOfKey, romanLabel, chordJob, tellingNote, voiceLead]) {
  if (!DRILLS.has(m.id)) DRILLS.set(m.id, m);
  drillInfo(m.id).explain ??= TEXTS[m.id];
}
const drill = (id) => DRILLS.get(id);
const off = (n) => (n === "C" ? "D" : "C");

holdsUp("interval-name");
holdsUp("interval-build", { correct: (q) => [q.wanted], wrong: (q) => [off(q.wanted)] });
holdsUp("spell-chord", { wrong: (q) => [...q.wanted.slice(1), off(q.wanted[0])] });
holdsUp("chords-of-key", { wrong: (q) => [...q.wanted].reverse() });
holdsUp("roman-label", { wrong: (q) => q.wanted.map((w, i) => (i ? w : q.input.options.find((o) => o !== w))) });
holdsUp("chord-job", { wrong: (q) => ["home", "away", "tension"].find((j) => !q.jobs.includes(j)) });
holdsUp("telling-note");
holdsUp("voice-lead", { wrong: (q) => ({ frets: q.input.start.frets }) });

const each = (id, params, count, check) => { for (let s = 1; s <= count; s++) check(makeQuestion(id, params, s), s); };
const inRange = (id) => (q) => {
  for (const events of Object.values(drill(id).hear(q, id === "voice-lead" ? { frets: [0, 0, 0] } : q.wanted))) for (const e of events ?? []) for (const n of e.notes) assert.ok(40 <= midi(n) && midi(n) <= 84, `${id} ${n}`);
};

test("what is played afterwards stays in range, and every line of explanation is filled", () => {
  for (const id of Object.keys(TEXTS)) each(id, id === "spell-chord" ? { set: ["13", "m11", "dim7"] } : {}, 300, (q) => {
    inRange(id)(q);
    const { explain } = drill(id).grade(q, undefined);
    assert.ok(explain && !/\{| {2}| [.,:]/.test(explain), `${id}: ${explain}`);
  });
});
test("A4 and d5 are different answers", () => {
  const q = makeQuestion("interval-name", { set: ["A4", "d5"], item: "intw:A4" }, 3);
  assert.equal(drill("interval-name").grade(q, "d5").right, false);
  assert.equal(drill("interval-name").grade(q, "A4").right, true);
});
test("fixed pairs give M6 and d5, and both are among the buttons", () => {
  const p = { set: ["M2"], pairs: [["F", "D"], ["B", "F"]] }, seen = new Set();
  each("interval-name", p, 100, (q) => {
    seen.add(q.wanted);
    assert.equal(q.show.low.slice(0, -1) + q.show.high.slice(0, -1), q.wanted === "M6" ? "FD" : "BF");
    assert.deepEqual(q.input.options.map((o) => o.id), ["M2", "d5", "M6"]);
  });
  assert.deepEqual([...seen].sort(), ["M6", "d5"]);
});
test("a right pitch under the wrong name is a spelling miss, and the mic takes either", () => {
  let q;
  for (let s = 1; q?.wanted !== "Ab"; s++) q = makeQuestion("interval-build", {}, s);
  const r = drill("interval-build").grade(q, ["G#"]);
  assert.deepEqual([r.right, r.spelling], [false, true]);
  assert.equal(drill("interval-build").grade(q, "Ab").right, true);
  assert.equal(drill("interval-build").grade(q, { midi: 68 }).right, true);
  assert.equal(drill("interval-build").grade(q, { midi: 69 }).right, false);
});
test("a chord may be spelled in any order, and marks follow the slots", () => {
  const q = makeQuestion("spell-chord", { item: "spell:min:C" }, 1), d = drill("spell-chord");
  assert.equal(d.grade(q, ["G", "C", "Eb"]).right, true);
  const r = d.grade(q, ["G", "D#", "B"]);
  assert.deepEqual(r.notes, [{ wanted: "G", given: "G", right: true }, { wanted: "Eb", given: "D#", right: false }, { wanted: "C", given: "B", right: false }]);
  assert.equal(d.grade(q, ["G", "D#", "C"]).spelling, true);
});
test("doubled spellings are left out", () => {
  const keys = drill("spell-chord").items({ set: ["dim7", "aug"], roots: "all12", avoidDoubles: true });
  assert.ok(!keys.includes("spell:dim7:C") && !keys.includes("spell:aug:B") && keys.includes("spell:dim7:B"));
});
test("A major's chords", () => {
  const q = makeQuestion("chords-of-key", { item: "cok:major:A" }, 1), d = drill("chords-of-key");
  assert.deepEqual(q.wanted, ["A", "Bm", "C#m", "D", "E", "F#m", "G#°"]);
  assert.equal(d.grade(q, ["A", "Bm", "Dbm", "D", "E", "F#m", "G#dim"]).spelling, true);
});
test("fixed numerals in C", () => {
  const q = makeQuestion("roman-label", { fixed: ["I", "V/V", "V", "I"], key: "C" }, 5);
  assert.deepEqual(q.show.symbols, ["C", "D", "G", "C"]);
  assert.equal(drill("roman-label").grade(q, q.wanted).right, true);
});
test("either job of iii is right", () => {
  const q = makeQuestion("chord-job", { item: "job:major:iii" }, 2), d = drill("chord-job");
  assert.deepEqual([d.grade(q, "home").right, d.grade(q, "tension").right, d.grade(q, "away").right], [true, true, false]);
  assert.equal(q.show.chain[q.show.at], "iii");
});
test("voice leading: the best is the true minimum and the next one up fails", () => {
  const d = drill("voice-lead"), all = [];
  for (let g = 0; g <= 15; g++) for (let b = 0; b <= 15; b++) for (let e = 0; e <= 15; e++) all.push([g, b, e]);
  let two = 0;
  each("voice-lead", {}, 200, (q) => {
    const fits = all.filter((f) => Math.max(...f) - Math.min(...f) <= 3 && q.classes.every((c) => f.some((x, i) => midiAt(3 - i, x) % 12 === c)));
    const moves = fits.map((frets) => ({ frets, m: movement(q.input.start, { frets }) }));
    assert.equal(q.best, Math.min(...moves.map((x) => x.m)));
    // Three chord tones fix the fret sum modulo 12, so totals differ by even numbers and best+1 never happens.
    assert.ok(moves.every((x) => (x.m - q.best) % 2 === 0));
    const far = moves.find((x) => x.m === q.best + 2);
    if (far) { two++; assert.equal(d.grade(q, far).reason, "far"); }
    for (const x of moves) assert.equal(d.grade(q, x).right, x.m === q.best);
  });
  assert.ok(two > 10, String(two));
});
test("nothing shown holds the answer", () => {
  for (const id of ["spell-chord", "chords-of-key", "voice-lead"]) each(id, {}, 500, (q) => assert.ok(!JSON.stringify(publicPart(q)).includes(JSON.stringify(q.wanted)), id));
});
