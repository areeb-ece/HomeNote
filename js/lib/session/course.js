// Reading the course: which week, which lessons are finished and which drills are open.
import course from "../content/course.js";
import lessons from "../content/lessons.js";
import rhythms from "../content/rhythms.js";
import { DRILLS } from "../drills/index.js";
import { drillInfo } from "../drills/contract.js";

/** The last week whose drills are built. Sessions stop here until the rest are. */
export const READY_WEEKS = 21;

export const weekOf = (n) => course.weeks.find((w) => w.week === n);
export const unitOf = (id) => course.units.find((u) => u.unit === id);
export const lessonOf = (id) => lessons.lessons.find((l) => l.id === id);
const dayOfLesson = (id) => { const week = weekOf(lessonOf(id).week), n = week.lessons.indexOf(id) + 1; return course.session.days.find((d) => d.lesson === n).day; };

/** Finished means its session's Main block is behind the person. */
export function lessonDone(position, id) {
  const { week } = lessonOf(id);
  return position.week > week || (position.week === week && position.day > dayOfLesson(id));
}
const open = (entry, position, unlocked = []) => !entry.opensAfter || lessonDone(position, entry.opensAfter) || unlocked.includes(entry.drill);

/**
 * The drills a week asks for that can be asked now: [{ drill, params, week, family }].
 * @param {("sing"|"ear"|"written")[]} parts
 */
export function weekDrills(n, saved, parts = ["sing", "ear", "written"]) {
  const w = weekOf(n);
  return parts.flatMap((part) => (w?.[part] ?? []).filter((d) => DRILLS.has(d.drill) && open(d, saved.position, saved.unlocked))
    .map((d) => ({ drill: d.drill, params: withInstrument(d.drill, d.params, saved.settings), week: n, part })));
}
/** Drills this week still keeps for later, in order. */
export const lockedDrills = (saved) => ["ear", "written"].flatMap((part) => weekOf(saved.position.week)[part]).filter((d) => DRILLS.has(d.drill) && !open(d, saved.position, saved.unlocked)).map((d) => d.drill);

/** Finding notes is asked on the keys of someone who plays the keys. */
export const withInstrument = (drill, params, settings) => (drill === "fret-find" ? { ...params, instrument: settings.instrument } : params);

/** The rhythm patterns open now in this week, or the last week that had any. */
export function weekRhythms(n, saved) {
  for (let w = n; w > 0; w--) {
    const ids = (weekOf(w).rhythm ?? []).filter((id) => { const p = rhythms.patterns.find((x) => x.id === id); return p && open(p, saved.position); });
    if (ids.length) return ids;
  }
  return ["r01a"];
}
/** The first week a drill turns up in. */
export const firstWeek = (drill) => course.weeks.find((w) => [...w.sing, ...w.ear, ...w.written].some((d) => d.drill === drill))?.week ?? null;
export const isEarOrPlayed = (drill) => ["ear", "instrument", "sing"].includes(drillInfo(drill).family);
/** Teaching units finished before this position. */
export const finishedUnits = (position) => course.units.filter((u) => typeof u.unit === "number" && u.toWeek < position.week);
export const unitAt = (week) => course.units.find((u) => week >= u.fromWeek && week <= u.toWeek);
