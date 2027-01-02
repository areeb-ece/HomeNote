// Practice, free of the schedule: what each drill is set to now, when the course reaches it,
// and a drill on just the two things someone mixes up.
import drills from "../content/drills.js";
import theory from "../content/theory.js";
import { DRILLS, drillOf } from "../drills/index.js";
import { capital, paramsOf } from "../drills/contract.js";
import { degreeHalfSteps } from "../theory.js";
import { isPoly, patternOf } from "../rhythm.js";
import { firstWeek, weekDrills, weekRhythms, withInstrument } from "./course.js";
import { currentMixups, mixupItems } from "./items.js";

/** The five groups, by what the person does. */
export const GROUPS = [["listen", "Listen", "ear"], ["sing", "Sing", "sing"], ["tap", "Tap", "rhythm"], ["play", "Play", "instrument"], ["write", "Write", "written"]];
export const groupOf = (id) => { const family = drills.drills.find((d) => d.id === id && DRILLS.has(id))?.family; return GROUPS.find((g) => g[2] === family)?.[0] ?? null; };
export const drillsIn = (group) => drills.drills.filter((d) => DRILLS.has(d.id) && groupOf(d.id) === group);

/** These have no list of their own in the weeks: they come with the patterns of the rhythm part. */
const BY_RHYTHM = new Set(["rhythm-tap", "poly-tap"]);
const opens = (id) => (id === "rhythm-tap" ? 1 : firstWeek(id));
const weeksSoFar = (saved) => Array.from({ length: saved.position.week }, (_, i) => saved.position.week - i);
export const reached = (id, saved) => (BY_RHYTHM.has(id) && opens(id) <= saved.position.week) || saved.unlocked.includes(id) || weeksSoFar(saved).some((w) => weekDrills(w, saved).some((d) => d.drill === id));
/** When the course gets to a drill it hasn't reached: a week, or null for later this week. */
export const opensIn = (id, saved) => (opens(id) > saved.position.week ? opens(id) : null);

/** The newest version of a drill the person has reached, or the first one there is. */
export function paramsNow(id, saved) {
  if (id === "rhythm-tap") return { patterns: [...new Set(weeksSoFar(saved).reverse().flatMap((w) => weekRhythms(w, saved)))].filter((r) => !isPoly(patternOf(r))) };
  for (const w of weeksSoFar(saved)) { const d = weekDrills(w, saved).find((x) => x.drill === id); if (d) return d.params; }
  return withInstrument(id, {}, saved.settings);
}

/* ── two things mixed up ── */
const byId = (list) => (id) => list.find((x) => x.id === id)?.name ?? id;
const interval = byId(theory.intervals), chord = byId(theory.chords), scale = byId(theory.scales), same = (x) => x;
/** What an item key starts with → the drill that asks it, what limits it to some answers, and what those are called. */
const KINDS = {
  deg: { drill: "degree-id", say: same, limit: (p, both) => ({ mode: p[1], degrees: both }) },
  sing: { drill: "sing-degree", say: same, verb: "sing", limit: (p, both) => ({ mode: p[1], degrees: both }) },
  intk: { drill: "interval-key", say: interval, limit: (p, both) => ({ set: both, directions: [p[2]] }) },
  int: { drill: "interval-free", say: interval, limit: (p, both) => ({ set: both, ...(p[2] === "together" ? { play: "harmonic", directions: ["up"] } : { play: "melodic", directions: [p[2]] }) }) },
  chord: { drill: "chord-quality", say: chord, limit: (p, both) => ({ set: both }) },
  inv: { drill: "inversion-id", say: (x) => ["the root", "the third", "the fifth", "the seventh"][x] ?? x, limit: (p, both) => ({ set: [p[1]], inversions: both.map(Number) }) },
  mode: { drill: "mode-id", say: scale, limit: (p, both) => ({ set: both }) },
  outd: { drill: "outside-detect", say: same, limit: (p, both) => ({ labels: both }) },
  outn: { drill: "outside-name", say: same, limit: (p, both) => ({ degrees: both }) },
  kc: { drill: "key-change", say: (x) => (x === "stay" ? "the same key" : x), limit: (p, both) => ({ targets: both }) },
  prog: { drill: "progression-id", say: same },
  intw: { drill: "interval-name", say: interval, verb: "write", limit: (p, both) => ({ set: both }) },
  intb: { drill: "interval-build", say: interval, verb: "write", limit: (p, both) => ({ set: both }) },
  tell: { drill: "telling-note", say: scale, limit: (p, both) => ({ set: both }) },
};
/** "deg:major:4>3" → { key, wanted: "4", given: "3", text, pair: "3 and 4", drill }. Null for one there are no words for. */
export function readPair(key) {
  const parts = key.split(":"), at = parts.findLastIndex((p) => p.includes(">")), kind = KINDS[parts[0]];
  if (!kind || at < 1) return null;
  const [wanted, given] = parts[at].split(">");
  const low = (x) => { try { return degreeHalfSteps(x); } catch { return 0; } }, [first, second] = [wanted, given].sort((a, b) => low(a) - low(b) || (a < b ? -1 : 1));
  return { key, wanted, given, drill: kind.drill, text: `You often ${kind.verb ?? "say"} ${kind.say(given)} when it’s ${kind.say(wanted)}`, was: kind.say(wanted), said: kind.say(given), pair: `${kind.say(first)} and ${kind.say(second)}` };
}
/** A drill held to those two things: { drill, params }, or null when it can't be. */
export function pairDrill(key, saved) {
  const pair = readPair(key), parts = key.split(":"), limit = pair && KINDS[parts[0]].limit;
  if (!limit) return null;
  const both = pair.wanted === pair.given ? [pair.wanted] : pair.pair && [pair.wanted, pair.given].sort((a, b) => place(a) - place(b)), base = paramsNow(pair.drill, saved);
  // Scale numbers go up; the rest keep the order the course lists them in.
  function place(x) { const list = { intk: theory.intervals, int: theory.intervals, intw: theory.intervals, intb: theory.intervals, chord: theory.chords, mode: theory.scales, tell: theory.scales }[parts[0]]; if (list) return list.findIndex((e) => e.id === x); try { return degreeHalfSteps(x); } catch { return 0; } }
  const params = { ...base, ...limit(parts, both) };
  try { const items = drillOf(pair.drill).items(paramsOf(pair.drill, params)); return mixupItems(key).every((i) => items.includes(i)) ? { drill: pair.drill, params } : null; } catch { return null; }
}
const TWICE = 2;
/** Mix-ups worth showing: those that have a name, the most frequent first. */
export const mixedUp = (saved, now) => currentMixups(saved, now).map((m) => ({ ...m, ...(readPair(m.key) ?? { text: null }) })).filter((m) => m.text);
/** The pair mixed up most, once it has happened twice. */
export const worstPair = (saved, now) => mixedUp(saved, now).find((m) => m.n >= TWICE) ?? null;

/**
 * What Practice offers first: the worst pair, or else the last drill used.
 * @returns {{ label: string, id: string }|null} id: what goes in the address
 */
export function offer(saved, now) {
  const pair = worstPair(saved, now);
  if (pair) {
    if (!pairDrill(pair.key, saved)) return { label: drills.drills.find((d) => d.id === pair.drill).name, id: pair.drill };
    return { label: `Practise ${pair.pair.length > 16 ? "these two" : pair.pair}`, id: pair.key };
  }
  const last = saved.answers.findLast((a) => groupOf(a.drillId));
  return last ? { label: drills.drills.find((d) => d.id === last.drillId).name, id: last.drillId } : null;
}
export const pairTitle = (key) => { const p = readPair(key); return p && capital(p.pair); };
