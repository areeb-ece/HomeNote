// Turns a place in the course, a length and what is due into the blocks of a session, and moves
// the place on when one is finished. The day types are in course.json, the numbers in rules.json.
import course from "../content/course.js";
import lessons from "../content/lessons.js";
import rules from "../content/rules.js";
import { dayOf, daysBetween } from "../date.js";
import { createRng, hashSeed } from "../rng.js";
import { weekOf, unitAt, weekDrills, weekRhythms, finishedUnits } from "./course.js";
import { dueCards } from "./review.js";
import { retestDue, weakest } from "./tests.js";
import { refPlan } from "./reference.js";

const S = course.session, NAME = Object.fromEntries(S.blocks.map((b) => [b.id, b.name]));
const LAST_DAY = 7, LAST_WEEK = course.weeksTotal;
const sum = (list) => list.reduce((a, b) => a + b.minutes, 0);

const dayInfo = (week, day) => {
  const w = weekOf(week);
  const days = w.kind === "teach" ? S.days : w.kind === "checkpoint" ? S.checkpointDays : S.capstoneDays[week];
  return days.find((d) => d.day === day);
};
const lastSessionDay = (saved) => (saved.sessions.length ? dayOf(saved.sessions[saved.sessions.length - 1].at) : null);
/** Whether this is a split lesson: on 20 minutes a day each lesson takes two sessions. */
const splits = (minutes, info) => S.splitLessons.minutes.includes(String(minutes)) && info.kind === "lesson";

/** The day off passes by itself: once a full day has gone by, the next week is up. */
export function settled(saved, today) {
  const { position } = saved, last = lastSessionDay(saved);
  if (position.day !== LAST_DAY || position.week === LAST_WEEK || (last && daysBetween(last, today) < 2)) return position;
  return nextWeek(position);
}
export const nextWeek = ({ week }) => ({ week: Math.min(LAST_WEEK, week + 1), day: 1, part: 1 });

/** What today is: "session", "project", "off", "review" after a week away, or "done" once the course is behind the person. */
export function dayKind(saved, today) {
  const { week, day } = saved.position;
  if (week === LAST_WEEK && day === LAST_DAY) return "done";
  const last = lastSessionDay(saved);
  if (last && daysBetween(last, today) >= rules.session.gapDaysForReview) return "review";
  const { kind } = dayInfo(week, day);
  return kind === "off" ? "off" : kind === "project" ? "project" : "session";
}
/** Something written from memory, from a unit that is finished: one of its lessons' tasks. */
export function memoryTask(saved, today) {
  const units = finishedUnits(saved.position).map((u) => u.unit);
  const list = lessons.lessons.filter((l) => l.write.check && units.includes(unitAt(l.week).unit));
  return list.length ? createRng(hashSeed(`${today} memory`)).pick(list).id : null;
}

/** Splits the ear block as rules.json does, in the same proportion for any length. */
function earSplit(minutes, saved) {
  const { sing, listen, quiz } = rules.session.earSplit, all = sing + listen + quiz;
  const has = weekDrills(saved.position.week, saved, ["sing"]).length > 0, s = has ? (minutes * sing) / all : 0;
  return { sing: s, listen: (minutes * listen) / all, quiz: minutes - s - (minutes * listen) / all };
}

function mainFor(info, position, minutes, saved, today) {
  const { week, part } = position, w = weekOf(week), u = unitAt(week), retest = retestDue(saved, today);
  if (info.kind === "lesson") {
    const lesson = w.lessons[info.lesson - 1], parts = splits(minutes, info) ? S.splitLessons.parts[part - 1] : S.splitLessons.parts.flat();
    // Hear, sing, play, name, write: the order on the page, whichever of them this session holds.
    return { type: "lesson", lesson, steps: ["hear", "sing", "play", "name", "write"].filter((s) => parts.includes(s)) };
  }
  if (info.kind === "mixed") return { type: "mixed" };
  if (info.kind === "writtenTest" || info.kind === "earTest") return { type: "checkpoint", unit: u.unit, which: info.kind === "earTest" ? "ear" : "written" };
  if (info.kind === "repair") return { type: "repair", test: weakest(saved)[info.rank - 1] };
  if (info.kind === "retest") return { type: "checkpoint", unit: u.unit, which: "again", tests: weakest(saved), retest: retest };
  if (info.kind === "unitRetest") return { type: "unitRetest", unit: info.unit };
  if (info.kind === "transcribe") return { type: "transcribe", week };
  const kept = retest && retest !== u.unit ? retest : null;
  if (week === u.toWeek) return { type: "passTest", unit: u.unit, retest: kept };
  return { type: "selfTest", plan: selfTestPlan(info, saved), retest: kept };
}
/** The pool of each of the ten questions, mixed up. */
function selfTestPlan(info, saved) {
  const { thisWeek, previousUnit, older } = info.mix;
  return createRng(hashSeed(`self ${saved.position.week}`)).shuffle([...Array(thisWeek).fill("thisWeek"), ...Array(previousUnit).fill("lastTwoWeeks"), ...Array(older).fill("older")]);
}

/**
 * The session for now, or null when there is nothing to do.
 * @param {object} saved with its position settled
 * @returns {{ kind: string, week: number, day: number, part: number, minutes: number, moves: boolean,
 *   blocks: { id: string, name: string, minutes: number }[] } | null}
 */
export function buildSession(saved, now, minutes = saved.settings.minutes) {
  const today = dayOf(now), { position } = saved, { week, day, part } = position, kind = dayKind(saved, today);
  const base = { week, day, part, minutes, moves: false }, refMin = refMinutes(saved, minutes);
  const block = (id, min, more = {}) => ({ id, name: NAME[id], minutes: min, ...more });
  const cards = dueCards(saved, today).length, memory = memoryTask(saved, today), recalls = cards > 0 || memory !== null;
  const ear = (min, more = {}) => block("ear", min, { split: earSplit(min, saved), ...more });

  if (minutes === 5) {
    const t = S.minutes[5];
    return { ...base, kind: "five", blocks: recalls ? [block("recall", t.recall, { memory: null }), ear(t.ear)] : [ear(t.recall + t.ear)] };
  }
  // After the course, any session is a mix of all of it.
  if (kind === "review" || kind === "done") {
    const t = S.minutes[minutes], own = kind === "done" ? refMin : 0, left = minutes - own - (recalls ? t.recall * 2 : 0);
    const half = Math.round(left / 2);
    return { ...base, kind, blocks: [...(own ? [block("ref", own)] : []), ...(recalls ? [block("recall", t.recall * 2, { memory })] : []), ear(half, { review: true }), block("main", left - half, { type: "mixed", review: true })] };
  }
  if (kind === "off") return null;
  if (kind === "project") {
    const t = S.projectMinutes[minutes < 50 ? "short" : "full"], all = dayInfo(week, day).songTakesAll;
    const parts = all ? [{ id: "song", name: "Song", minutes: t.song + t.write, all }, { id: "quiz", name: "Quiz", minutes: t.quiz }] : [["song", "Song"], ["write", "Write"], ["quiz", "Quiz"]].map(([id, name]) => ({ id, name, minutes: t[id] }));
    return { ...base, kind, moves: true, blocks: [...(refMin ? [block("ref", refMin)] : []), ...parts] };
  }

  const info = dayInfo(week, day), t = { ...S.minutes[minutes] }, blocks = [];
  // Nothing to recall yet in the first days: the time goes to the new idea.
  if (!recalls) { t.main += t.recall; t.recall = 0; }
  const inside = S.rhythmInsideEar[minutes], patterns = weekRhythms(week, saved), pattern = patterns[(day - 1) % patterns.length];
  // Straight after the cold check, while no key is in the ear.
  if (refMin) blocks.push(block("ref", refMin, { check: day === rules.refPractice.checkDay }));
  if (t.recall) blocks.push(block("recall", t.recall, { memory }));
  const rhythmMin = inside?.days.includes(day) ? inside.minutes : 0;
  if (rhythmMin) blocks.push(block("rhythm", rhythmMin, { pattern }));
  blocks.push(ear(t.ear - rhythmMin, { firstQuiz: info.kind === "lesson" }));
  if (t.rhythm) blocks.push(block("rhythm", t.rhythm, { pattern }));
  const main = mainFor(info, position, minutes, saved, today);
  if (["passTest", "unitRetest", "checkpoint"].includes(main.type)) blocks.push(block("main", t.main + t.play, main));
  else {
    blocks.push(block("main", t.main, main));
    blocks.push(block("play", t.play, { lesson: main.type === "lesson" ? main.lesson : null }));
  }
  if (t.exit) blocks.push(block("exit", t.exit));
  return { ...base, kind: "session", moves: true, blocks };
}
/** From the second stage on, part of the cold note's time goes to telling the notes apart. */
const refMinutes = (saved, minutes) => (refPlan(saved) ? rules.refPractice.minutes[minutes] ?? 0 : 0);
/** The cold note is a block of its own on the day's first session; its minutes are listed on top. */
export const coldMinutes = (saved, minutes = saved.settings.minutes) => (S.minutes[minutes]?.cold ?? 2) - refMinutes(saved, minutes);
export const totalMinutes = (session) => sum(session.blocks);

/**
 * Where the course stands after a session. A session counts once its Main block is done; on a
 * project day, once any of it is.
 * @param {{ kind, week, day, part, minutes, moves, blocks }} session
 * @param {Record<string, "done"|"skipped"|"partial">} status by block id
 * @param {object|null} [testNext] where a pass test sends the course
 */
export function finishSession(saved, session, status, at, testNext = null) {
  const sessions = [...saved.sessions, { at, week: session.week, day: session.day, minutes: session.minutes, blocks: status }];
  const done = session.kind === "project" ? Object.values(status).includes("done") : status.main === "done";
  // A longer session left half way today is still there to go on with.
  const [next = null, ...aside] = session.aside ?? [];
  if (!session.moves || !done) return { sessions, current: next && aside.length ? { ...next, aside } : next };
  const { week, day, part } = saved.position;
  const position = testNext ?? (splits(session.minutes, dayInfo(week, day)) && part === 1 ? { week, day, part: 2 } : { week, day: Math.min(LAST_DAY, day + 1), part: 1 });
  return { sessions, current: null, position };
}
const mainOf = (x) => x?.blocks.find((b) => b.id === "main"), begun = (x) => mainOf(x)?.test || mainOf(x)?.again?.test;
/** A test left half way goes on where it stopped, in whichever session asks it next. */
function carryTest(plan, left) {
  const main = mainOf(plan), old = mainOf(left);
  if (old?.test && main?.type === old.type && main.unit === old.unit && main.which === old.which) main.test = old.test;
  if (old?.again?.test && main?.retest === old.retest) main.again = old.again;
}
/**
 * The session to go on with: today's half-finished one of this length, or a new one. Starting
 * another length doesn't lose the one left half way: it waits in `aside` until it is asked for.
 */
export function currentOrNew(saved, now, minutes) {
  const today = dayOf(now), c = saved.current, here = (x) => x.week === saved.position.week && x.day === saved.position.day && x.part === saved.position.part;
  const waits = (x) => x.on === today && here(x) && x.at < x.blocks.length;
  if (c && c.on === today && c.minutes === minutes && here(c)) return { plan: c, resumed: true };
  const { aside: before = [], ...last } = c ?? {};
  const started = c && waits(c) && (c.at > 0 || c.blocks.some((b) => b.spent > 0));
  const others = [...(started ? [last] : []), ...before.filter(waits)], mine = others.find((x) => x.minutes === minutes);
  const aside = others.filter((x) => x.minutes !== minutes), withAside = (x) => (aside.length ? { ...x, aside } : x);
  if (mine) {
    const plan = withAside({ ...mine, blocks: mine.blocks.map((b) => ({ ...b })) });
    carryTest(plan, begun(c) ? c : c.held);
    return { plan, resumed: true };
  }
  const plan = buildSession(saved, now, minutes);
  if (!plan) return { plan: null, resumed: false };
  const left = begun(c) ? last : c?.held;
  carryTest(plan, left);
  // A session without the test holds on to it.
  const held = left && !mainOf(plan) && here(left) ? { ...left, on: LONG_AGO } : null;
  return { plan: withAside({ on: today, at: 0, ...plan, ...(held && { held }), blocks: plan.blocks.map((b) => ({ ...b, status: "waiting", spent: 0 })) }), resumed: false };
}
/** The day given to a session that is kept only for its test. */
export const LONG_AGO = "2000-01-01";
/** After two sessions in a day, stopping is the better plan. Said once. */
export const suggestStop = (saved, today) => saved.sessions.filter((s) => dayOf(s.at) === today).length === rules.session.suggestStopAfter;
