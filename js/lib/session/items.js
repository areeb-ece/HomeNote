// What an item key says. The last part of a key is usually the answer: "deg:major:3".
import { swapped } from "../drills/contract.js";

const RECENT_DAYS = 30;
/** "deg:major:4" and "3" → "deg:major:4>3": heard 3 where it was 4. Null when a pair makes no sense. */
export function mixupKey({ itemKey, wanted, given, right }) {
  if (right || typeof wanted !== "string" || typeof given !== "string" || !itemKey) return null;
  return swapped(itemKey, wanted, `${wanted}>${given}`) ?? `${itemKey}:${wanted}>${given}`;
}
/** The two items a mix-up is about: "intk:M3>m3:up" → "intk:M3:up" and "intk:m3:up". */
export function mixupItems(key) {
  const parts = key.split(":"), at = parts.findLastIndex((p) => p.includes(">"));
  return parts[at].split(">").map((one) => parts.with(at, one).join(":"));
}
/** Mix-ups from the last 30 days, the most frequent first. */
export const currentMixups = (saved, now) => Object.entries(saved.mixups).filter(([, m]) => now - m.lastAt < RECENT_DAYS * 864e5)
  .sort(([, a], [, b]) => b.n - a.n || b.lastAt - a.lastAt).map(([key, m]) => ({ key, ...m }));
