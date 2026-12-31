// What an item key says. The last part of a key is usually the answer: "deg:major:3".
import { lastPart } from "../drills/contract.js";

const RECENT_DAYS = 30;
/** "deg:major:4" and "3" → "deg:major:4>3": heard 3 where it was 4. Null when a pair makes no sense. */
export function mixupKey({ itemKey, wanted, given, right }) {
  if (right || typeof wanted !== "string" || typeof given !== "string" || !itemKey) return null;
  const stem = lastPart(itemKey) === wanted ? itemKey.slice(0, -wanted.length) : itemKey + ":";
  return `${stem}${wanted}>${given}`;
}
/** The two items a mix-up is about, or null when it isn't about items. */
export function mixupItems(key) {
  const stem = key.slice(0, key.lastIndexOf(":") + 1), [wanted, given] = lastPart(key).split(">");
  return [stem + wanted, stem + given];
}
/** Mix-ups from the last 30 days, the most frequent first. */
export const currentMixups = (saved, now) => Object.entries(saved.mixups).filter(([, m]) => now - m.lastAt < RECENT_DAYS * 864e5)
  .sort(([, a], [, b]) => b.n - a.n || b.lastAt - a.lastAt).map(([key, m]) => ({ key, ...m }));
