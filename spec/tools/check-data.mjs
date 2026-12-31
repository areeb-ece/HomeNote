// Checks the course data against itself and against music theory worked out here from scratch.
// Run: node tools/check-data.mjs [folder with the JSON files]   Exits 1 if anything is wrong.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const load = (f) => JSON.parse(readFileSync(join(dir, f + ".json"), "utf8"));
const errs = [];
const ok = (cond, msg) => { if (!cond) errs.push(msg); };

const course = load("course"), { lessons } = load("lessons"), { drills } = load("drills"), theory = load("theory"),
  rhythms = load("rhythms"), { tunes } = load("tunes"), { progressions } = load("progressions"),
  { tests, placement } = load("tests"), ref = load("reference-answers");

/* ---- music theory, done by counting letters and half steps ---- */
const LET = "CDEFGAB", BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pc = (n) => { let v = BASE[n[0]]; for (const c of n.slice(1)) v += c === "#" ? 1 : -1; return ((v % 12) + 12) % 12; };
const DEG = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 9: 14, 11: 17, 13: 21 };
const parseDeg = (d) => { const m = /^([b#]*)(\d+)$/.exec(d); return m && { shift: [...m[1]].reduce((s, c) => s + (c === "#" ? 1 : -1), 0), n: +m[2] }; };
const semis = (d) => { const p = parseDeg(d); return DEG[p.n] + p.shift; };
const spelledOk = (root, d, note) => {
  const p = parseDeg(d), letter = LET[(LET.indexOf(root[0]) + p.n - 1) % 7];
  return note[0] === letter && pc(note) === (pc(root) + semis(d)) % 12;
};
for (const s of theory.scales) for (const [root, notes] of Object.entries(ref.scales[s.id])) {
  ok(notes.length === s.degrees.length, `scale ${s.id} ${root}: wrong length`);
  s.degrees.forEach((d, i) => ok(spelledOk(root, d, notes[i]), `scale ${s.id} ${root}: ${d} is not ${notes[i]}`));
}
for (const c of theory.chords) for (const [root, notes] of Object.entries(ref.chords[c.id]))
  c.formula.forEach((d, i) => ok(spelledOk(root, d, notes[i]), `chord ${c.id} ${root}: ${d} is not ${notes[i]}`));
const byId = Object.fromEntries(theory.intervals.map((i) => [i.id, i]));
for (const { low, high, id } of ref.intervals) {
  const size = ((LET.indexOf(high[0]) - LET.indexOf(low[0]) + 7) % 7) + 1, half = (pc(high) - pc(low) + 12) % 12;
  ok(byId[id].letters === size && byId[id].semitones === half, `interval ${low}-${high} is not ${id}`);
}
const open = [40, 45, 50, 55, 59, 64];
for (const i of theory.intervals) if (i.guitar) // measured from the low E string, before the G-to-B shift matters
  ok(open[i.guitar.stringsOver] - open[0] + i.guitar.fretShift === i.semitones, `guitar shape for ${i.id}`);
for (const [key, n] of theory.naming.majorKeys) ok(((n * 7) % 12 + 12) % 12 === pc(key), `major key signature ${key}`);
for (const [key, n] of theory.naming.minorKeys) ok(((n * 7 + 9) % 12 + 12) % 12 === pc(key), `minor key signature ${key}`);
for (const [note, hz] of Object.entries(ref.frequencies)) {
  const [, n, o] = /^(.+?)(-?\d)$/.exec(note), midi = pc(n) + 12 * (+o + 1);
  ok(Math.abs(hz - 440 * 2 ** ((midi - 69) / 12)) < 0.001, `frequency ${note}`);
}
{ // every note is at most two half steps from a reference note, on the row that says so
  const seen = new Set();
  for (const [a, rows] of Object.entries(theory.referenceNotes.coverage)) for (const [d, ns] of Object.entries(rows)) for (const n of ns) {
    const diff = (pc(n) - pc(a) + 12) % 12; ok(Math.min(diff, 12 - diff) === +d, `reference ${a} to ${n}`); seen.add(pc(n));
  }
  ok(seen.size === 12, "reference notes do not cover all 12 notes");
}

/* ---- the sound notation in lessons ---- */
const PITCH = "[A-G](?:##|#|bb|b)?\\d", TOKEN = new RegExp(`^(?:r|[Xxg]|${PITCH}(?:\\+${PITCH})*)(?::(\\d*\\.?\\d+))?$`);
const need = ["title", "idea", "facts", "hear", "sing", "play", "write", "card", "trap"];
for (const l of lessons) {
  for (const f of need) ok(l[f] && (f !== "facts" || l.facts.length === 3), `lesson ${l.id}: ${f}`);
  for (const k of ["a", "b"]) for (const t of l.hear[k].split(" ")) ok(TOKEN.test(t), `lesson ${l.id} hear.${k}: "${t}"`);
  ok(l.hear.a !== l.hear.b, `lesson ${l.id}: both examples are the same`);
}

/* ---- rhythms and tunes add up ---- */
for (const r of rhythms.patterns) {
  ok(r.steps.length === r.bars * r.beatsPerBar * r.stepsPerBeat, `rhythm ${r.id}: ${r.steps.length} steps`);
  ok(/^[Xxg.-]+$/.test(r.steps) && !/(^|\.)-/.test(r.steps), `rhythm ${r.id}: a hold with nothing to hold`);
  if (r.grouping) ok(r.grouping.reduce((a, b) => a + b) === r.beatsPerBar, `rhythm ${r.id}: grouping`);
}
for (const p of rhythms.polyrhythms) p.layers.forEach((l, i) => ok(l.length === p.grid, `polyrhythm ${p.id} layer ${i}`));
for (const t of tunes) {
  const beats = t.notes.split(" ").reduce((s, x) => { const m = /^[b#]?[1-7][,']?:(\d*\.?\d+)$/.exec(x); ok(m, `tune ${t.id}: "${x}"`); return s + (m ? +m[1] : 0); }, 0);
  ok(beats % +t.meter[0] === 0, `tune ${t.id}: ${beats} beats do not fill whole bars`);
}

/* ---- ids, weeks and minutes ---- */
const drill = Object.fromEntries(drills.map((d) => [d.id, d])), rhythmIds = new Set([...rhythms.patterns, ...rhythms.polyrhythms].map((r) => r.id));
const chordWeek = Object.fromEntries(theory.chords.map((c) => [c.id, c.fromWeek])), scaleWeek = Object.fromEntries(theory.scales.map((s) => [s.id, s.fromWeek]));
const use = (e, where, week) => {
  const d = drill[e.drill]; ok(d, `${where}: no drill "${e.drill}"`); if (!d) return;
  for (const k of Object.keys(e.params)) ok(k in d.params, `${where}: ${e.drill} has no parameter "${k}"`);
  const set = e.params.set ?? [], scales = e.params.scales ?? [];
  if (["chord-quality", "spell-chord"].includes(e.drill)) for (const c of set) ok(chordWeek[c] <= week, `${where}: ${c} is used before it is taught`);
  if (e.drill === "mode-id" || scales.length) for (const s of [...scales, ...(e.drill === "mode-id" ? set : [])]) ok(scaleWeek[s] <= week, `${where}: ${s} is used before it is taught`);
  if (/^interval/.test(e.drill)) for (const i of set) ok(byId[i], `${where}: interval ${i}`);
};
ok(course.weeks.length === 32 && course.weeks.every((w, i) => w.week === i + 1), "weeks are not 1 to 32");
const used = new Set();
for (const w of course.weeks) {
  ok(w.lessons.length === (w.kind === "teach" ? 3 : 0), `week ${w.week}: ${w.lessons.length} lessons`);
  ok(w.rhythm.length && w.rhythm.every((r) => rhythmIds.has(r)), `week ${w.week}: rhythm`);
  w.lessons.forEach((l) => used.add(l));
  for (const part of ["sing", "ear", "written"]) for (const e of w[part]) use(e, `week ${w.week} ${part}`, w.week);
  const u = course.units.find((x) => x.unit === w.unit); ok(u && w.week >= u.fromWeek && w.week <= u.toWeek, `week ${w.week}: unit`);
}
ok(used.size === lessons.length && lessons.length === 84, `${used.size} of ${lessons.length} lessons are scheduled`);
for (const r of course.referencePitch) for (const e of r.drills) use(e, `reference stage ${r.stage}`, r.weeks[0]);
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), blockIds = new Set(course.session.blocks.map((b) => b.id));
for (const [m, o] of Object.entries(course.session.minutes)) { ok(sum(o) === +m, `${m}-minute session adds up to ${sum(o)}`); for (const b of Object.keys(o)) ok(blockIds.has(b), `block ${b}`); }
ok(sum(course.session.projectMinutes.full) === 75 && sum(course.session.projectMinutes.short) === 45, "project minutes");
const testIds = new Set();
for (const t of tests) for (const i of t.items) { testIds.add(i.id); ok(i.pass <= i.count, i.id); if (i.drill) use(i, `test ${i.id}`, course.units.find((u) => u.unit === t.unit).toWeek); for (const p of i.params?.patterns ?? []) ok(rhythmIds.has(p), `${i.id}: ${p}`); }
for (const p of placement) for (const id of p.use.match(/u\d+-\d/g)) ok(testIds.has(id), `placement: ${id}`);
for (const p of progressions) ok(ref.numerals[p.id], `progression ${p.id} has no reference answer`);

if (errs.length) { console.error(errs.join("\n")); console.error(`\n${errs.length} problem(s)`); process.exit(1); }
console.log(`OK: ${lessons.length} lessons, ${course.weeks.length} weeks, ${drills.length} drills, ${rhythmIds.size} rhythms, ${tunes.length} tunes, ${progressions.length} progressions, ${testIds.size} test items`);
