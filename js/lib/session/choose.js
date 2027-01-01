// Picks the next question of a block: from which week, which drill, which item, and how it is
// changed to keep it from getting stale. What it learns lasts for the block; what the person
// learned is in the saved document.
import rules from "../content/rules.js";
import { createRng, hashSeed } from "../rng.js";
import { dayOf } from "../date.js";
import { SOUNDS } from "../synth/render.js";
import { DRILLS, drillOf } from "../drills/index.js";
import { paramsOf, keysFor, swapped, drillInfo } from "../drills/contract.js";
import { weekDrills, lockedDrills, isEarOrPlayed, withInstrument } from "./course.js";
import { practiceOf } from "./tests.js";
import { currentMixups, mixupItems } from "./items.js";
import { dueItems } from "./review.js";

const { weights, order, levelUp, earlyUnlock, rescue, bassBoost } = rules;
const NOT_FOR_TUNES = new Set(["driven", "bass"]); // too thick, or too low for a phone, to carry a melody
const FEW = 4; // fewer items than this and a repeat has to be possible
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** "one-per-day" and "two-per-day" mean the same keys all day, and other ones tomorrow. */
export function dayKeys(params, drillId, today) {
  const n = { "one-per-day": 1, "two-per-day": 2 }[params.keys];
  return n ? { ...params, keys: createRng(hashSeed(`${today} ${drillId} keys`)).shuffle(keysFor({ keys: "random" }, params.mode ?? "major")).slice(0, n) } : params;
}

/**
 * @param {{ saved: () => object, now: () => number, seed: number, parts?: string[], plan?: string[],
 *   shares?: object, drills?: object[], pace?: boolean }} o
 *   parts: which of the week's lists to use. plan: the pool of each question in turn, when fixed.
 *   shares: how often to use each pool. drills: only these, for Practice. pace: change things
 *   as it gets easy, and cut down when it gets hard.
 */
export function createPicker({ saved, now, seed, parts = ["ear"], plan = null, shares = rules.pools.otherDays, drills = null, pace = true }) {
  const rng = createRng(seed), today = dayOf(now());
  const seen = [];                       // { itemKey, wanted, drillId, right, slow }
  const later = [];                      // { itemKey, at }: asked again at that count
  const level = new Map();               // drillId → how many changes have been made
  const since = new Map();               // drillId → answers since the last change
  const carried = new Map();             // drillId → what its next question stays clear of
  let rescued = null, last = null;

  /* Everything that can be asked, the newest week first. The params of an entry decide which
   * answers are offered, so an entry comes whole or not at all: were only its new items used, a
   * choice of five would always have one of the two new ones for its answer. An older entry with
   * nothing of its own left is dropped. */
  function catalogue() {
    const { position } = saved(), out = [], known = new Set(), lists = drills ? [drills] : Array.from({ length: position.week }, (_, i) => weekDrills(position.week - i, saved(), parts));
    if (!drills) lists.unshift(extraDrills(saved(), parts));
    for (const list of lists) for (const d of list) {
      const params = paramsOf(d.drill, d.params), age = position.week - (d.week ?? position.week);
      const items = drillOf(d.drill).items(params);
      // A drill without items, such as singing along, is one thing per set of params.
      const own = items.length ? items : [null], ids = own.map((itemKey) => `${d.drill} ${itemKey ?? JSON.stringify(d.params)}`);
      if (ids.every((id) => known.has(id))) continue;
      for (const id of ids) known.add(id);
      for (const itemKey of own) out.push({ drillId: d.drill, itemKey, params, pool: age === 0 ? "thisWeek" : age <= 2 ? "lastTwoWeeks" : "older" });
    }
    return out;
  }
  const recent = (drillId, n) => seen.filter((s) => s.drillId === drillId).slice(-n);

  function weigh(entry, mixed) {
    const item = saved().items[entry.itemKey], runs = item?.last10 ?? "";
    const wrong = runs ? [...runs].filter((c) => c === "0").length / runs.length : 0;
    return weights.base + weights.errorRate * wrong + (mixed.has(entry.itemKey) ? weights.inMixup : 0);
  }
  function pick(all) {
    const n = seen.length, before = seen[n - 1]?.itemKey;
    // Never the same item twice running, except where that would be a clue: with two items, "not
    // that one again" is the answer. The same goes for a drill that sets its own odds.
    const few = (e) => new Set(all.filter((o) => o.drillId === e.drillId).map((o) => o.itemKey)).size < FEW;
    const fresh = all.filter((e) => e.itemKey === null || e.itemKey !== before || drillOf(e.drillId).weight || few(e));
    const back = later.findIndex((l) => l.at <= n && fresh.some((e) => e.itemKey === l.itemKey));
    if (back >= 0) { const [l] = later.splice(back, 1); return rng.pick(fresh.filter((e) => e.itemKey === l.itemKey)); }
    if (rescued?.left > 0) { const missed = fresh.filter((e) => e.drillId === rescued.drillId && rescued.items.includes(e.itemKey)); rescued.left--; if (missed.length) return rng.pick(missed); }
    let list = fresh;
    if (pace) { const going = fresh.filter((e) => !finished(e.drillId)); if (going.length) list = going; }
    const mixed = new Set(currentMixups(saved(), now()).slice(0, 10).flatMap((m) => mixupItems(m.key)));
    const pools = ["thisWeek", "lastTwoWeeks", "older"].filter((p) => list.some((e) => e.pool === p));
    const wanted = plan?.[n], pool = pools.includes(wanted) ? wanted : rng.weighted(pools, pools.map((p) => shares[p] || 0.01));
    list = list.filter((e) => e.pool === pool);
    const due = new Set(dueItems(saved(), today)), waiting = list.filter((e) => due.has(e.itemKey) && saved().items[e.itemKey].movedOn !== today);
    if (waiting.length && rng.chance(0.5)) list = waiting;
    // A drill with a hundred items shouldn't crowd out one with two.
    const drillId = rng.pick([...new Set(list.map((e) => e.drillId))]);
    list = list.filter((e) => e.drillId === drillId);
    return rng.weighted(list, list.map((e) => weigh(e, mixed) * (drillOf(e.drillId).weight?.(e.itemKey, e.params) ?? 1)));
  }

  const finished = (drillId) => (level.get(drillId) ?? 0) > levelUp.change.length;
  // Harder in one way at a time: any key, then another sound, then a wider range.
  function changed(entry) {
    const n = level.get(entry.drillId) ?? 0, params = { ...dayKeys(entry.params, entry.drillId, today), ...(entry.itemKey && { item: entry.itemKey }) };
    if (n >= 1 && params.keys) params.keys = "random";
    if (n >= 2) params.sound = rng.pick(soundsFor(saved().settings));
    if (n >= 3 && params.octaves) params.octaves = 2;
    if (carried.has(entry.drillId)) params.before = carried.get(entry.drillId);
    if (params.bassDb && bassHeard(saved(), entry.drillId)) params.bassDb = 0;
    return params;
  }

  return {
    /** The next question, or null when there is nothing to ask. */
    next() {
      const all = catalogue();
      if (!all.length) return null;
      let q;
      for (let tries = 0; tries < 30; tries++) {
        const entry = pick(all);
        q = drillOf(entry.drillId).make(paramsOf(entry.drillId, changed(entry)), createRng(rng.int(1, 2 ** 31 - 1)));
        // Never the same answer four times running.
        const run = seen.slice(-order.maxSameAnswerInRow);
        if (run.length < order.maxSameAnswerInRow || !run.every((s) => s.drillId === q.drillId && same(s.wanted, q.wanted))) break;
      }
      last = q;
      if (q.carry != null) carried.set(q.drillId, q.carry);
      return q;
    },
    /**
     * Learns from an answer to the last question.
     * @returns {{ unlock: string|null }} unlock: a drill good enough results have opened early
     */
    answered(result, slow = false) {
      const q = last, n = seen.push({ itemKey: q.itemKey, wanted: q.wanted, drillId: q.drillId, right: result.right, slow });
      if (!pace) return { unlock: null };
      if (!result.right) {
        const [from, to] = order.wrongComesBackAfter;
        later.push({ itemKey: q.itemKey, at: n + rng.int(from, to) });
        const part = result.parts[0], other = q.itemKey && typeof part?.given === "string" && typeof part.wanted === "string" ? swapped(q.itemKey, part.wanted, part.given) : null;
        if (other && other !== q.itemKey) later.push({ itemKey: other, at: n + rng.int(1, order.mixupPartnerWithin - 2) });
      }
      const count = (since.get(q.drillId) ?? 0) + 1, lately = recent(q.drillId, levelUp.of);
      since.set(q.drillId, count);
      if (count >= levelUp.of && lately.filter((s) => s.right).length >= levelUp.right && lately.filter((s) => s.slow).length <= levelUp.of / 2) {
        level.set(q.drillId, (level.get(q.drillId) ?? 0) + 1);
        since.set(q.drillId, 0);
      }
      const hard = recent(q.drillId, rescue.answers);
      if (hard.length === rescue.answers && !(rescued?.until > n) && hard.filter((s) => s.right).length < rescue.share * rescue.answers) {
        const misses = new Map();
        for (const s of hard) if (!s.right) misses.set(s.itemKey, (misses.get(s.itemKey) ?? 0) + 1);
        rescued = { drillId: q.drillId, items: [...misses].sort((a, b) => b[1] - a[1]).slice(0, rescue.items).map(([k]) => k), left: rescue.questions, until: n + rescue.questions + rescue.answers };
      }
      const long = saved().answers.filter((a) => a.drillId === q.drillId).slice(-earlyUnlock.answers);
      const good = !drills && isEarOrPlayed(q.drillId) && long.length === earlyUnlock.answers && long.filter((a) => a.right).length >= earlyUnlock.share * earlyUnlock.answers;
      return { unlock: good ? lockedDrills(saved())[0] ?? null : null };
    },
    get count() { return seen.length; },
  };
}
/** Skills a test found just short, asked as if they were this week's. */
function extraDrills(saved, parts) {
  const part = (drill) => (drillInfo(drill).family === "ear" ? "ear" : "written");
  return saved.extra.filter((e) => e.untilWeek > saved.position.week).map((e) => practiceOf(e.test)).filter((d) => DRILLS.has(d.drill) && ["ear", "written", "instrument"].includes(drillInfo(d.drill).family) && parts.includes(part(d.drill)))
    .map((d) => ({ drill: d.drill, params: withInstrument(d.drill, d.params, saved.settings), week: saved.position.week }));
}
/** The bass is played louder until the person hears it well without. */
export function bassHeard(saved, drillId) {
  const last = saved.answers.filter((a) => a.drillId === drillId).slice(-bassBoost.answers);
  return last.length === bassBoost.answers && last.filter((a) => a.right).length >= bassBoost.removeAtShare * bassBoost.answers;
}
/** The sounds a tune may use, less the ones the person turned off. */
export function soundsFor(settings) {
  const all = SOUNDS.map((s) => s.id).filter((s) => !NOT_FOR_TUNES.has(s) && !settings.sounds.includes(s));
  return all.length ? all : ["keys"];
}
