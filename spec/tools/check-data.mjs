// Checks the course data against itself and against music theory worked out here from scratch.
// Run: node spec/tools/check-data.mjs [folder with the JSON files]   Exits 1 if anything is wrong.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const load = (f) => JSON.parse(readFileSync(join(dir, f + ".json"), "utf8"));
const errs = [];
const ok = (cond, msg) => { if (!cond) errs.push(msg); };

const course = load("course"), { lessons } = load("lessons"), { drills } = load("drills"), theory = load("theory"),
  rhythms = load("rhythms"), { tunes } = load("tunes"), { progressions } = load("progressions"),
  { tests, placement, placementAllPassed } = load("tests"), ref = load("reference-answers"),
  rules = load("rules"), { cards: primer } = load("primer"), { terms: glossary } = load("glossary"), { checklists } = load("checklists");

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
const need = ["title", "idea", "background", "facts", "hear", "sing", "play", "write", "card", "trap"];
for (const l of lessons) {
  for (const f of need) ok(l[f] && (f !== "facts" || l.facts.length === 3), `lesson ${l.id}: ${f}`);
  for (const k of ["a", "b"]) for (const t of l.hear[k].split(" ")) ok(TOKEN.test(t), `lesson ${l.id} hear.${k}: "${t}"`);
  ok(l.hear.answer?.length > 10, `lesson ${l.id}: hear.answer`);
  ok(l.drone === null || /^[A-G](#|b)?3$/.test(l.drone), `lesson ${l.id}: drone`);
  if (l.write.check) { const said = l.write.answer.toLowerCase(); for (const w of l.write.check.split(" ")) ok(w.endsWith("?") || w.split("|").some((x) => said.includes(x.toLowerCase())), `lesson ${l.id}: write.check has "${w}", which the answer doesn't`); }
  ok(l.background?.length === 2 && l.background.every((p) => p.length > 80), `lesson ${l.id}: background needs two paragraphs`);
  ok(l.hear.a !== l.hear.b, `lesson ${l.id}: both examples are the same`);
}

for (const c of primer) { ok(!c.hear || c.hear.answer, `primer ${c.id}: hear.answer`); ok(c.id && c.title && c.text?.length, `primer ${c.id}`); for (const k of c.hear ? ["a", "b"] : []) for (const t of c.hear[k].split(" ")) ok(TOKEN.test(t), `primer ${c.id} hear.${k}: "${t}"`); }
ok(new Set(glossary.map((g) => g.term.toLowerCase())).size === glossary.length && glossary.every((g) => g.meaning), "glossary: a term is repeated or has no meaning");
for (const d of drills) ok(d.intro?.length > 80, `drill ${d.id}: intro`);

/* ---- rhythms and tunes add up ---- */
for (const r of [...rhythms.patterns, ...rhythms.polyrhythms]) { ok(r.bpm >= 40 && r.bpm <= 200, `rhythm ${r.id}: bpm`); ok(rhythms.focuses.some((f) => f.name === r.focus && f.about && f.count), `rhythm ${r.id}: no explanation of "${r.focus}"`); }
for (const p of rhythms.polyrhythms) ok(p.beats > 0 && p.grid % p.beats === 0, `polyrhythm ${p.id}: beats`);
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
  for (const part of ["sing", "ear", "written", "main"]) for (const e of w[part] ?? []) {
    use(e, `week ${w.week} ${part}`, w.week);
    if (e.opensAfter) ok(w.lessons.includes(e.opensAfter), `week ${w.week} ${part}: ${e.drill} opens after ${e.opensAfter}, which is not one of its lessons`);
    // a chord, scale or interval drill on something new must wait for a lesson, not just for its week
    const fresh = [...(["chord-quality", "spell-chord"].includes(e.drill) ? (e.params.set ?? []).filter((c) => chordWeek[c] === w.week) : []), ...[...(e.params.scales ?? []), ...(e.drill === "mode-id" ? e.params.set ?? [] : [])].filter((s) => scaleWeek[s] === w.week)];
    ok(!fresh.length || e.opensAfter, `week ${w.week} ${part}: ${e.drill} uses ${fresh} before its lesson`);
  }
  const u = course.units.find((x) => x.unit === w.unit); ok(u && w.week >= u.fromWeek && w.week <= u.toWeek, `week ${w.week}: unit`);
}
ok(used.size === lessons.length && lessons.length === 84, `${used.size} of ${lessons.length} lessons are scheduled`);
for (const r of course.referencePitch) for (const e of r.drills) use(e, `reference stage ${r.stage}`, r.weeks[0]);
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), blockIds = new Set(course.session.blocks.map((b) => b.id));
for (const [m, o] of Object.entries(course.session.minutes)) { ok(sum(o) === +m, `${m}-minute session adds up to ${sum(o)}`); for (const b of Object.keys(o)) ok(blockIds.has(b), `block ${b}`); }
ok(sum(course.session.projectMinutes.full) === 75 && sum(course.session.projectMinutes.short) === 45, "project minutes");
for (const o of Object.values(course.session.rhythmInsideEar)) ok(o.days.every((d) => d >= 1 && d <= 5) && o.minutes > 0, "rhythmInsideEar");
for (const m of course.session.splitLessons.minutes) ok(course.session.minutes[m], `splitLessons: ${m}`);
const KINDS = ["lesson", "mixed", "selfTest", "project", "off", "writtenTest", "earTest", "repair", "retest", "unitRetest", "transcribe", "passTest"];
for (const [name, days] of [["days", course.session.days], ["checkpointDays", course.session.checkpointDays], ...Object.entries(course.session.capstoneDays)]) ok(days.length === 7 && days.every((d, i) => d.day === i + 1 && KINDS.includes(d.kind)), `session ${name}`);
for (const w of course.weeks) if (w.kind === "capstone") ok(course.session.capstoneDays[w.week], `week ${w.week}: no capstone days`);
for (const r of course.referencePitch) if (r.pass) ok(r.pass.hits <= r.pass.of, `reference stage ${r.stage}: pass`);
for (const [m, n] of Object.entries(rules.refPractice.minutes)) ok(n < course.session.minutes[m]?.cold, `refPractice: ${m}`);
ok(rules.checkpoint.share > 0 && rules.checkpoint.share <= 1, "checkpoint share");
ok(rules.review.boxesDays.every((d, i, a) => !i || d > a[i - 1]), "review boxes do not grow");
for (const k of ["firstQuiz", "otherDays"]) { const { listenFirstMinutes, ...s } = rules.pools[k]; ok(Math.abs(sum(s) - 1) < 1e-9, `pool ${k} does not add up to 1`); }
const testIds = new Set();
for (const t of tests) for (const i of t.items) { testIds.add(i.id); ok(i.pass <= i.count, i.id); if (i.drill) use(i, `test ${i.id}`, course.units.find((u) => u.unit === t.unit).toWeek); for (const p of i.params?.patterns ?? []) ok(rhythmIds.has(p), `${i.id}: ${p}`); }
const checklistIds = new Set(checklists.map((c) => c.id));
for (const t of tests) for (const i of t.items) if (i.drill === "explain") ok(checklistIds.has(i.params.checklist), `${i.id}: checklist`);
for (const c of checklists) ok(c.task && c.model && c.points.length === 3, `checklist ${c.id}`);
const items = Object.fromEntries(tests.flatMap((t) => t.items).map((i) => [i.id, i]));
for (const p of placement) {
  ok(p.items.map((i) => i.test).join() === p.use.match(/u\d+-\d/g).join(), `placement ${p.order}: "use" and "items" disagree`);
  for (const i of p.items) { ok(testIds.has(i.test) && i.pass <= i.count && i.count <= Math.max(2, items[i.test].count), `placement ${p.order}: ${i.test}`); use({ drill: items[i.test].drill, params: i.params ?? {} }, `placement ${p.order}`, 32); }
}
ok(course.units.some((u) => u.unit === placementAllPassed), "placementAllPassed");
for (const p of progressions) ok(ref.numerals[p.id], `progression ${p.id} has no reference answer`);

if (errs.length) { console.error(errs.join("\n")); console.error(`\n${errs.length} problem(s)`); process.exit(1); }
console.log(`OK: ${lessons.length} lessons, ${course.weeks.length} weeks, ${drills.length} drills, ${rhythmIds.size} rhythms, ${tunes.length} tunes, ${progressions.length} progressions, ${testIds.size} test items`);
