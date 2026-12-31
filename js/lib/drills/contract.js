// What a drill is. Each one is a module with
//
//   id
//   items(params)            every itemKey it can ask with these params
//   make(params, rng)        a question. params.item asks for one item by its key
//   grade(question, answer)  { right, spelling, parts: [{ itemKey, wanted, given, right }], explain }
//   hear(question, answer)   optional: { right, given } events, played after the answer
//
// A question is { seed, drillId, itemKey, wanted, key, sound, clock, replays, input, show }.
// Only publicPart() of it may reach a view before the answer is in: the item's key names the
// answer, and so can anything in sound.
import drills from "../content/drills.js";
import theory from "../content/theory.js";

export const drillInfo = (id) => {
  const found = drills.drills.find((d) => d.id === id);
  if (!found) throw new RangeError(`There is no drill "${id}"`);
  return found;
};
/** Defaults from drills.json under whatever the week, the test or the person sets. */
export const paramsOf = (id, params = {}) => ({ ...drillInfo(id).params, ...params });

/**
 * @param {string} drillId
 * @param {{ seed: number }} rng
 * @param {object} q
 *   sound: { events, seconds } or null. clock: seconds into the sound when the answer clock starts.
 *   replays: how often it may be heard again, null for as often as wanted.
 *   input: { kind, … } what the person answers with. show: what may be seen before answering.
 *   again: { events, seconds } to play from the second listen on, when that differs.
 *   carry: what the next question of this drill gets as params.before, so it can stay clear of it.
 */
export function question(drillId, rng, { itemKey, wanted, sound = null, clock = sound?.seconds ?? 0, replays = null, input, show = {}, key = null, ...own }) {
  return { drillId, seed: rng.seed, itemKey, wanted, key, sound, clock, replays, input, show, ...own };
}
export const publicPart = (q) => ({ drillId: q.drillId, input: q.input, show: q.show, replays: q.replays, sounds: q.sound !== null });

/** A line of explanation from drills.json, with {names} filled in. "" when there is none. */
export function explain(drillId, key, values = {}) {
  const text = drillInfo(drillId).explain?.[key] ?? drillInfo(drillId).explain?.other ?? "";
  // "a octave" and "A augmented fourth" need an "an". A capital A can also be a note.
  return text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "").replace(/\ba (?=[aeio])/g, "an ").replace(/\bA (?=octave|augmented)/g, "An ");
}
/** One thing asked, one thing answered. */
export function single(q, given, right, { spelling = false, explain: line = "" } = {}) {
  return { right, spelling, parts: [{ itemKey: q.itemKey, wanted: q.wanted, given, right }], explain: line };
}

/** The keys a question may be in: named ones, or all the usual ones. */
export const keysFor = (params, mode = "major") => (Array.isArray(params.keys) ? params.keys : mode === "major" ? theory.naming.drillKeysMajor : theory.naming.drillKeysMinor);
/** The last part of an item key: "deg:major:3" → "3". */
export const lastPart = (itemKey) => itemKey.slice(itemKey.lastIndexOf(":") + 1);
export const capital = (text) => text[0].toUpperCase() + text.slice(1);
/** An item key with one of its parts swapped: ("intk:M3:up", "M3", "m3") → "intk:m3:up". Null when it isn't there. */
export function swapped(itemKey, wanted, given) {
  const parts = itemKey.split(":"), at = parts.lastIndexOf(wanted);
  return at < 1 ? null : parts.with(at, given).join(":");
}
/** A line of scale numbers, one mark for each. Mix-ups between them count with the single-note drills. */
export function markLine(q, given, { same = (a, b) => a === b, keyOf = (d) => `deg:${q.key.mode}:${d}` } = {}) {
  const list = Array.isArray(given) ? given : [];
  const notes = q.wanted.map((wanted, i) => ({ itemKey: keyOf(wanted, i), wanted, given: list[i] ?? null, right: list[i] != null && same(list[i], wanted) }));
  return { notes, right: list.length === q.wanted.length && notes.every((n) => n.right) };
}
