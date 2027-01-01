// What an answer changes: the item's review box, the mix-ups and the list of answers. And the
// deck of cards. Every function returns the parts of the saved document that changed.
import rules from "../content/rules.js";
import { dayOf, addDays } from "../date.js";
import { addAnswer } from "../state/summary.js";
import { mixupKey } from "./items.js";

const { boxesDays, newCardsPerDay, missesBeforeReword, retireCardAfterFastRights } = rules.review;
const TOP = boxesDays.length;
const RETIRED = TOP + 1;
const median = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? Math.round((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2) : null; };

/**
 * One box a day at most, whatever happens in between: right and fast goes up, right but slow
 * stays, wrong goes back to the first.
 */
function moved(item, { right, slow }, today) {
  if (!item) return { box: 1, due: addDays(today, boxesDays[0]), movedOn: today };
  if (!right) return { box: 1, due: addDays(today, boxesDays[0]), movedOn: today };
  if (item.movedOn === today) return {};
  if (slow) return { due: addDays(today, boxesDays[item.box - 1]) };
  const box = Math.min(TOP, item.box + 1);
  return { box, due: addDays(today, boxesDays[box - 1]), movedOn: today };
}

/**
 * @param {object} saved
 * @param {{ drillId: string, seed: number, result: object, ms: number, targetMs: number, at: number }} a
 *   targetMs 0: this drill isn't about speed
 */
export function recordAnswer(saved, { drillId, seed, result, ms, targetMs, at }) {
  const today = dayOf(at), slow = targetMs > 0 && ms > targetMs;
  let { answers, history } = saved;
  const items = { ...saved.items }, mixups = { ...saved.mixups };
  for (const part of result.parts) {
    ({ answers, history } = addAnswer({ answers, history }, { itemKey: part.itemKey, drillId, right: part.right, ms, given: part.given ?? null, wanted: part.wanted ?? null, seed, at }));
    const was = items[part.itemKey], times = answers.filter((a) => a.itemKey === part.itemKey).slice(-10).map((a) => a.ms);
    items[part.itemKey] = {
      box: 1, due: today, movedOn: null, ...was, seen: (was?.seen ?? 0) + 1, right: (was?.right ?? 0) + (part.right ? 1 : 0),
      last10: ((was?.last10 ?? "") + (part.right ? "1" : "0")).slice(-10), medianMs: median(times), ...moved(was, { right: part.right, slow }, today),
    };
  }
  // A line of notes is one item, and its mix-ups are about the notes in it.
  for (const p of result.notes?.some((n) => n.itemKey) ? result.notes : result.parts) {
    const key = mixupKey(p);
    if (key) mixups[key] = { n: (mixups[key]?.n ?? 0) + 1, lastAt: at };
  }
  return { answers, history, items, mixups };
}
/** Items due today or before, the longest waiting first. */
export const dueItems = (saved, today) => Object.entries(saved.items).filter(([, i]) => i.due <= today).sort(([, a], [, b]) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.box - b.box)).map(([key]) => key);

/** At most five cards start on one day; the rest start on the days after. */
export function addCard(saved, { front, back, from }, today) {
  if (saved.cards.some((c) => c.from === from && c.front === front)) return {};
  let made = today;
  while (saved.cards.filter((c) => c.made === made).length >= newCardsPerDay) made = addDays(made, 1);
  const id = `c${1 + saved.cards.reduce((n, c) => Math.max(n, +c.id.slice(1) || 0), 0)}`;
  return { cards: [...saved.cards, { id, front, back, from, box: 1, due: addDays(made, boxesDays[0]), misses: 0, fast: 0, made }] };
}
export const dueCards = (saved, today) => saved.cards.filter((c) => c.box < RETIRED && c.due <= today).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.box - b.box));
/** @param {"fast"|"slow"|"missed"} how */
export function gradeCard(saved, id, how, today) {
  return { cards: saved.cards.map((c) => {
    if (c.id !== id) return c;
    if (how === "missed") return { ...c, box: 1, due: addDays(today, boxesDays[0]), misses: c.misses + 1, fast: 0 };
    if (how === "slow") return { ...c, due: addDays(today, boxesDays[c.box - 1]), fast: 0 };
    const fast = c.box === TOP ? c.fast + 1 : 0, box = fast >= retireCardAfterFastRights ? RETIRED : Math.min(TOP, c.box + 1);
    return { ...c, box, fast, due: addDays(today, boxesDays[Math.min(box, TOP) - 1]) };
  }) };
}
/** Missed often enough that the card itself may be the problem. */
export const wantsReword = (card) => card.misses >= missesBeforeReword;
export const rewordCard = (saved, id, { front, back }) => ({ cards: saved.cards.map((c) => (c.id === id ? { ...c, front, back, misses: 0 } : c)) });
export const dropCard = (saved, id) => ({ cards: saved.cards.filter((c) => c.id !== id) });
