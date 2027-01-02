// Saved text → a document this version can use. Nothing is guessed: a document from a newer
// version, or one that doesn't check out, comes back as an error and the caller must leave
// the saved copy alone.
import { SCHEMA, problemWith } from "./schema.js";

/**
 * STEPS[n] turns schema n into schema n + 1. Never edit a step that has shipped: add one,
 * and add a file in that older shape to tests/fixtures/.
 */
export const STEPS = {
  // Notes named without help, and songs that start on a reference note.
  1: (doc) => ({ ...doc, ref: { ...doc.ref, named: [], cues: [] } }),
  // Going on without a press can be turned off.
  2: (doc) => ({ ...doc, settings: { ...doc.settings, goOn: true } }),
};

/** @returns {{ state: object } | { error: "broken" | "newer", message: string }} */
export function readState(json, steps = STEPS, target = SCHEMA) {
  let doc;
  try { doc = JSON.parse(json); } catch { return broken("it isn't complete"); }
  if (doc === null || typeof doc !== "object" || !Number.isInteger(doc.schema) || doc.schema < 1) return broken("it isn't a Home Note file");
  if (doc.schema > target) return { error: "newer", message: "This progress was saved by a newer version of Home Note. Reload the page to get that version. Nothing has been changed." };
  while (doc.schema < target) {
    const step = steps[doc.schema];
    if (!step) return broken(`there is no way to read version ${doc.schema}`);
    try { doc = { ...step(doc), schema: doc.schema + 1 }; } catch { return broken(`version ${doc.schema} doesn't look right`); }
  }
  if (target === SCHEMA) { const p = problemWith(doc); if (p) return broken(p); }
  return { state: doc };
}
const broken = (why) => ({ error: "broken", message: `This progress can't be read: ${why}. Nothing has been changed.` });

/** What a restore would replace, in numbers a person can compare. */
export const outline = (s) => ({
  week: s.position.week, day: s.position.day, sessions: s.sessions.length, cards: s.cards.length, items: Object.keys(s.items).length,
  charts: s.charts.length, pieces: s.pieces.length, lastAt: Math.max(0, ...s.sessions.map((x) => x.at), ...s.answers.slice(-1).map((x) => x.at)),
});
