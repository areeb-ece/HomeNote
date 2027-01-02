// The saved document: what is in it, what a new one looks like, and a check strict enough
// that a damaged backup is refused with a reason instead of half loaded.
import { isDay } from "../date.js";

export const SCHEMA = 3;
export const SESSION_MINUTES = [5, 20, 30, 50, 70];
export const KEEP_ANSWERS = 500;

/** A new person's document. */
export const newState = () => ({
  schema: SCHEMA,
  settings: {
    instrument: "guitar", leftHanded: false, minutes: 50, mic: false, headphones: true,
    latency: null,              // { ms, device, at } once calibrated
    sounds: [],                 // sounds the person turned off; empty = all in use
    goOn: true,                 // drills and parts go on by themselves
  },
  setUp: false,                 // first run finished or skipped
  position: { week: 1, day: 1, part: 1 }, // counted in finished sessions; part 2 only in split lessons
  current: null,                // the half-finished session: { on, kind, week, day, part, minutes, at, blocks, held?, aside? }
  sessions: [],                 // { at, week, day, minutes, blocks: { ear: "done" } }
  items: {},                    // itemKey → { box, due, seen, right, last10, medianMs, movedOn }
  mixups: {},                   // "deg:major:4>3" → { n, lastAt }, wanted > given
  cards: [],                    // { id, front, back, from, box, due, misses, fast, made }
  answers: [],                  // the last 500, newest last
  history: {},                  // older answers: Monday → drill → { n, right, ms }
  tests: {},                    // test item → [{ at, score, count, passed, retest }]
  units: {},                    // unit → { repeated, retestOn }
  extra: [],                    // skills to practise more: { test, untilWeek }
  unlocked: [],                 // drills opened early
  placement: null,              // { at, startUnit, passed: [units] }
  ref: { stage: 1, checks: [], skippedOn: null, named: [], cues: [] }, // checks: { at, note, cents, how, firstOfDay, valid }; named: { at, right }; cues: { title, note }
  charts: [],                   // Song lab: { id, title, at, week, key, mode, sections, bars, routine, file, grid, song }
  pieces: [],                   // Sketchpad: { id, kind: "sketch", … } and project notes: { id, kind: "notes", week, at, text }
  lastPitchedAt: 0,             // when the app last made a pitched sound, for the cold check
  lastBackupAt: 0,
});

/* ── a very small checker: each rule returns "" or what is wrong ── */
const is = (test, words) => (x) => (test(x) ? "" : `should be ${words}`);
const num = is((x) => typeof x === "number" && Number.isFinite(x), "a number");
const count = is((x) => Number.isInteger(x) && x >= 0, "a whole number");
const int = (lo, hi) => is((x) => Number.isInteger(x) && x >= lo && x <= hi, `a whole number from ${lo} to ${hi}`);
const bool = is((x) => typeof x === "boolean", "true or false");
const text = is((x) => typeof x === "string", "text");
const day = is(isDay, "a day like 2026-12-31");
const oneOf = (...list) => is((x) => list.includes(x), `one of ${list.join(", ")}`);
const maybe = (rule) => (x) => (x === null ? "" : rule(x));
const plain = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const list = (rule) => (x) => {
  if (!Array.isArray(x)) return "should be a list";
  for (let i = 0; i < x.length; i++) { const p = rule(x[i]); if (p) return `[${i}] ${p}`; }
  return "";
};
const map = (rule) => (x) => {
  if (!plain(x)) return "should be a group of values";
  for (const [k, v] of Object.entries(x)) { const p = rule(v); if (p) return `"${k}" ${p}`; }
  return "";
};
/** Every named field must be there. Extra ones are allowed, so parts can carry notes of their own. */
const shape = (fields) => (x) => {
  if (!plain(x)) return "should be a group of values";
  for (const [k, rule] of Object.entries(fields)) { const p = k in x ? rule(x[k]) : "is missing"; if (p) return `${k} ${p}`; }
  return "";
};

/** A rule for each value of one field. */
const either = (field, rules) => (x) => (!plain(x) ? "should be a group of values" : Object.hasOwn(rules, x[field]) ? rules[x[field]](x) : `${field} should be one of ${Object.keys(rules).join(", ")}`);

const tone = shape({ at: num, len: num, note: text });
// `given` and `wanted` may be missing: answers that ran out of time were once saved without them.
const answer = shape({ itemKey: text, drillId: text, right: bool, ms: num, seed: num, at: num });
const document_ = shape({
  schema: int(SCHEMA, SCHEMA),
  settings: shape({
    instrument: oneOf("guitar", "keyboard"), leftHanded: bool, minutes: oneOf(...SESSION_MINUTES), mic: bool, headphones: bool,
    latency: maybe(shape({ ms: num, device: text, at: num })), sounds: list(text), goOn: bool,
  }),
  setUp: bool,
  position: shape({ week: int(1, 32), day: int(1, 7), part: int(1, 2) }),
  current: maybe(shape({ on: day, kind: text, week: int(1, 32), day: int(1, 7), part: int(1, 2), minutes: num, at: count, blocks: list(shape({ id: text, status: text })) })),
  sessions: list(shape({ at: num, week: int(1, 32), day: int(1, 7), minutes: num, blocks: map(oneOf("done", "skipped", "partial")) })),
  items: map(shape({ box: int(1, 5), due: day, seen: count, right: count, last10: is((x) => typeof x === "string" && /^[01]{0,10}$/.test(x), "up to ten 0s and 1s"), medianMs: maybe(num), movedOn: maybe(day) })),
  mixups: map(shape({ n: count, lastAt: num })),
  cards: list(shape({ id: text, front: text, back: text, from: text, box: int(1, 6), due: day, misses: count, fast: count, made: day })),
  answers: list(answer),
  history: map(map(shape({ n: count, right: count, ms: num }))),
  tests: map(list(shape({ at: num, score: num, count: num, passed: bool, retest: bool }))),
  units: map(shape({ repeated: bool, retestOn: maybe(day) })),
  extra: list(shape({ test: text, untilWeek: num })),
  unlocked: list(text),
  placement: maybe(shape({ at: num, startUnit: int(1, 10), passed: list(int(1, 10)) })),
  ref: shape({ stage: int(1, 5), skippedOn: maybe(day), named: list(shape({ at: num, right: bool })), cues: list(shape({ title: text, note: text })), checks: list(shape({ at: num, note: text, cents: maybe(num), how: text, firstOfDay: bool, valid: bool })) }),
  charts: list(shape({
    id: text, title: text, at: num, week: int(1, 32), key: text, mode: text, routine: list(text), sections: list(shape({ name: text, bars: int(1, 64) })),
    bars: list(shape({ melody: list(text), bass: list(text), chords: list(text) })),
    file: maybe(shape({ name: text, length: num, size: num })), grid: maybe(shape({ first: num, bar: num })), song: maybe(shape({ params: plain_, seed: num })),
  })),
  pieces: list(either("kind", {
    notes: shape({ id: text, week: int(1, 32), at: num, text }),
    sketch: shape({
      id: text, week: int(1, 32), at: num, title: text, meter: text, bars: int(1, 64), bpm: num, key: text, mode: text,
      melody: list(tone), bass: list(tone), chords: list(shape({ at: num, len: num, numeral: text })), drums: list(shape({ at: num, sound: text })),
    }),
  })),
  lastPitchedAt: num, lastBackupAt: num,
});
function plain_(x) { return plain(x) ? "" : "should be a group of values"; }

/** "" when the document is sound, otherwise what is wrong and where. */
export const problemWith = (state) => document_(state);
