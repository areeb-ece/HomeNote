// Writes spec/docs/01-course.md from the course data, so people can read the course.
// Run: node spec/tools/build-course-doc.mjs   (with --print, writes to the screen instead)
// The JSON is the source. Wording that is not in the JSON lives here as fixed text.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = join(here, "..", "data");
const outFile = join(here, "..", "docs", "01-course.md");
const load = (name) => JSON.parse(readFileSync(join(dataDir, name + ".json"), "utf8"));

const course = load("course");
const { lessons } = load("lessons");
const { drills } = load("drills");
const rhythms = load("rhythms");
const tests = load("tests");

const EN = "\u2013"; // en dash: ranges and empty cells
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

const drillName = Object.fromEntries(drills.map((d) => [d.id, d.name]));
const lessonById = Object.fromEntries(lessons.map((l) => [l.id, l]));
const patternById = Object.fromEntries([...rhythms.patterns, ...rhythms.polyrhythms].map((p) => [p.id, p]));

const sum = (obj) => Object.values(obj).reduce((a, b) => a + b, 0);
const listAnd = (items) => items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
const weekRange = (from, to) => (from === to ? `${from}` : `${from}${EN}${to}`);
const weeksOf = (from, to) => course.weeks.filter((w) => w.week >= from && w.week <= to);

// Parameters: null and object values are left out. Arrays read as "6 5".
function paramText(params = {}) {
  return Object.entries(params)
    .filter(([, v]) => v !== null && (Array.isArray(v) || typeof v !== "object"))
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : v}`);
}

function drillText(entry) {
  const name = drillName[entry.drill];
  if (!name) throw new Error(`spec/tools/build-course-doc.mjs: no drill named "${entry.drill}" in drills.json`);
  const params = paramText(entry.params);
  let text = name;
  if (params.length) text += ` (${params.join("; ")})`;
  if (entry.opensAfter) text += ` (after \`${entry.opensAfter}\`)`;
  return text;
}

// Same focus in a row becomes one group: "quarters and eighths (`r01a`, `r01b`)".
function rhythmText(ids) {
  const groups = [];
  for (const id of ids) {
    const pattern = patternById[id];
    if (!pattern) throw new Error(`spec/tools/build-course-doc.mjs: no rhythm "${id}" in rhythms.json`);
    const last = groups[groups.length - 1];
    if (last && last.focus === pattern.focus) last.ids.push(id);
    else groups.push({ focus: pattern.focus, ids: [id] });
  }
  return groups.map((g) => `${g.focus} (${g.ids.map((id) => `\`${id}\``).join(", ")})`).join("; ");
}

function weekBlock(w) {
  const lines = [`### Week ${w.week}`, ""];
  const add = (label, text) => lines.push(`- **${label}:** ${text}`);
  if (w.lessons.length) {
    add("Lessons", w.lessons.map((id) => `${lessonById[id].title} (\`${id}\`)`).join(" · "));
  }
  if (w.sing.length) add("Sing", w.sing.map(drillText).join("; "));
  if (w.ear.length) add("Ear", w.ear.map(drillText).join("; "));
  if (w.written.length) add("Written", w.written.map(drillText).join("; "));
  if (w.main && w.main.length) add("Main", w.main.map(drillText).join("; "));
  if (w.rhythm.length) add("Rhythm", rhythmText(w.rhythm));
  if (w.play) add("Play and write", w.play);
  if (w.song) add("Song lab", w.song);
  if (w.write) add("Project writing", w.write);
  return lines.join("\n");
}

const GRADED = { auto: "app", mic: "app, by mic or on-screen fretboard", self: "you, with a checklist" };

function passTableBlock(unit) {
  const rows = [];
  for (const item of unit.items) {
    const mistakes = item.params?.maxMistakes;
    const pass = mistakes !== undefined
      ? `${mistakes} mistake${mistakes === 1 ? "" : "s"} or fewer`
      : `${item.pass} of ${item.count}`;
    let time = EN;
    if (item.limitSec != null) {
      time = mistakes !== undefined ? `${item.limitSec / 60} min in all` : `${item.limitSec} s each`;
    }
    const graded = GRADED[item.graded];
    if (!graded) throw new Error(`spec/tools/build-course-doc.mjs: unknown graded value "${item.graded}" in ${item.id}`);
    rows.push(`| ${item.label} | ${pass} | ${time} | ${graded} |`);
  }
  return ["| Task | Pass | Time limit | Graded by |", "| --- | --- | --- | --- |", ...rows].join("\n");
}

const KIND_WORDS = {
  unitRetest: (d) => `retest unit ${d.unit}`,
  transcribe: () => "transcribe",
  passTest: () => "pass test",
  project: () => "project",
  off: () => "off",
};
const kindWords = (d) => {
  const f = KIND_WORDS[d.kind];
  if (!f) throw new Error(`spec/tools/build-course-doc.mjs: unknown capstone kind "${d.kind}" in course.json`);
  return f(d);
};

// ---- numbers that come from the data ----
const session = course.session;
const sessionDays = session.days.filter((d) => d.kind !== "project" && d.kind !== "off");
const sessionMinutes = sum(session.minutes[session.default]);
const projectMinutes = sum(session.projectMinutes.full);
const weekMinutes = sessionDays.length * sessionMinutes + projectMinutes;
const teachWeeks = course.weeks.filter((w) => w.kind === "teach").length;
const checkpointWeeks = course.weeks.filter((w) => w.kind === "checkpoint").length;
const capstoneWeeks = course.weeks.filter((w) => w.kind === "capstone").length;
const lessonDays = session.days.filter((d) => d.kind === "lesson").map((d) => d.day);
const maxLessonsPerWeek = Math.max(...course.weeks.map((w) => w.lessons.length));
const stopWeek = course.weeks.find((w) => w.kind === "checkpoint" && w.unit === "B").week;
const capstoneNumbers = Object.keys(session.capstoneDays).map(Number);

const blocks = [];

blocks.push([
  "# The course",
  "",
  "This file is generated from `data/course.json`, `data/lessons.json`, `data/tests.json`, `data/drills.json` and `data/rhythms.json` so people can read it. **If they ever differ, the JSON is right.** Run `node spec/tools/build-course-doc.mjs` after changing the data.",
].join("\n"));

blocks.push([
  "## Shape",
  "",
  `- ${course.weeksTotal} weeks: ${teachWeeks} teaching weeks, ${checkpointWeeks} checkpoints and a ${capstoneWeeks}-week capstone.`,
  `- Each teaching week has ${WORDS[sessionDays.length]} ${sessionMinutes}-minute sessions, one ${projectMinutes}-minute project and a day off: ${Math.floor(weekMinutes / 60)} h ${weekMinutes % 60} min a week, about ${Math.round((course.weeksTotal * weekMinutes) / 60)} hours in all.`,
  `- ${lessons.length} lessons, ${WORDS[maxLessonsPerWeek]} a week, on days ${listAnd(lessonDays)}. Days 3 and 5 only mix and test.`,
  `- Week ${stopWeek} is a planned stopping point, after about ${Math.round((stopWeek * weekMinutes) / 60)} hours.`,
  "",
  "| Unit | Weeks | Goal |",
  "| --- | --- | --- |",
  ...course.units.map((u) => {
    const unitCell = typeof u.unit === "number" ? `${u.unit}. ${u.name}` : u.name;
    return `| ${unitCell} | ${weekRange(u.fromWeek, u.toWeek)} | ${u.goal} |`;
  }),
].join("\n"));

const minuteKeys = Object.keys(session.minutes);
const sessionRows = session.blocks.map((b) => {
  const cells = minuteKeys.map((k) => session.minutes[k][b.id] ?? EN);
  return `| ${b.name} | ${cells.join(" | ")} | ${b.what} |`;
});
const headerCells = minuteKeys.map((k) => (k === session.default ? `${k} (standard)` : k));
const fp = session.projectMinutes.full;
const sp = session.projectMinutes.short;
blocks.push([
  "## The session",
  "",
  `| Block | ${headerCells.join(" | ")} | What happens |`,
  `| --- | ${minuteKeys.map(() => "---").join(" | ")} | --- |`,
  ...sessionRows,
  "",
  `Project day: cold note ${fp.cold}, song lab ${fp.song}, writing ${fp.write}, mixed quiz ${fp.quiz}. The short version (for 20- and 30-minute users) is ${sp.cold}, ${sp.song}, ${sp.write} and ${sp.quiz}.`,
  "",
  `${session.thirtyMinuteRule} ${session.twentyMinuteRule}`,
].join("\n"));

blocks.push([
  "## The week",
  "",
  ...session.days.map((d) => `- **Day ${d.day}:** ${d.main}`),
  "",
  `Checkpoint weeks run: ${session.checkpointDays.map((d) => d.main).join(", ")}.`,
  "",
  `Capstone weeks ${capstoneNumbers.join(" and ")} run: ${capstoneNumbers.map((n) => `week ${n} (${session.capstoneDays[n].map(kindWords).join(", ")})`).join("; ")}.`,
].join("\n"));

blocks.push([
  "## Reference pitch track",
  "",
  "Runs beside the units at its own pace. The weeks are a guide; a stage opens when the one before it is passed.",
  "",
  "| Stage | Weeks | Notes | Drills | To move on |",
  "| --- | --- | --- | --- | --- |",
  ...course.referencePitch.map((s) => {
    const drillsText = s.drills.map((d) => drillName[d.drill]).join(", ");
    return `| ${s.stage}. ${s.name} | ${weekRange(s.weeks[0], s.weeks[1])} | ${s.notes.join(", ")} | ${drillsText} | ${s.advance} |`;
  }),
].join("\n"));

for (const u of course.units) {
  const heading = typeof u.unit === "number"
    ? `## Unit ${u.unit}: ${u.name} (weeks ${weekRange(u.fromWeek, u.toWeek)})`
    : `## ${u.name} (week ${u.fromWeek})`;
  blocks.push([heading, "", u.goal].join("\n"));
  for (const w of weeksOf(u.fromWeek, u.toWeek)) blocks.push(weekBlock(w));
  const unitTests = typeof u.unit === "number" ? tests.tests.find((t) => t.unit === u.unit) : undefined;
  if (unitTests) blocks.push([`### Pass test, unit ${u.unit}`, "", passTableBlock(unitTests)].join("\n"));
}

blocks.push([
  "## Moving on",
  "",
  ...Object.values(tests.rules).filter((v) => typeof v === "string").map((v) => `- ${v}`),
].join("\n"));

blocks.push([
  "## Placement",
  "",
  "Run in order and stop at the first task not done comfortably. Start at the unit it names.",
  "",
  "| Task | Built from | If not, start at |",
  "| --- | --- | --- |",
  ...tests.placement.map((p) => `| ${p.task} | ${p.use} | Unit ${p.ifNot} |`),
  "",
  `Passing everything starts you at Unit ${tests.placementAllPassed}.`,
].join("\n"));

const text = blocks.join("\n\n") + "\n";
if (process.argv[2] === "--print") process.stdout.write(text);
else { writeFileSync(outFile, text, "utf8"); console.log("Wrote spec/docs/01-course.md"); }
