// Finds glossary terms in lesson text, so the first use in a lesson can explain itself.
import glossary from "./content/glossary.js";
import content from "./content/lessons.js";

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Longest first, so "circle of fifths" wins over "fifth".
const byLength = [...glossary.terms].sort((a, b) => b.term.length - a.term.length);
const FIND = new RegExp(`(?<![\\p{L}\\p{N}#])(${byLength.map((t) => escape(t.term)).join("|")})(?:s|es)?(?![\\p{L}\\p{N}])`, "giu");
const of = new Map(glossary.terms.map((t) => [t.term.toLowerCase(), t]));

const textOf = (l) => [l.idea, ...l.background, ...l.facts, l.trap].join("\n");
let firstUse = null;
/** The first lesson that uses each term. */
function firsts() {
  if (firstUse) return firstUse;
  firstUse = new Map();
  for (const l of content.lessons) for (const m of textOf(l).matchAll(FIND)) if (!firstUse.has(m[1].toLowerCase())) firstUse.set(m[1].toLowerCase(), l.id);
  return firstUse;
}

/**
 * Splits text at the terms worth explaining in this lesson: basic ones in weeks 1 and 2 or
 * where they first appear, the others always. A term is only marked once per `seen` set.
 * @returns {({ text: string } | { text: string, term: string, meaning: string })[]}
 */
export function markTerms(text, lesson, seen) {
  const out = [];
  let at = 0;
  for (const m of text.matchAll(FIND)) {
    const key = m[1].toLowerCase(), t = of.get(key);
    if (seen.has(key) || (t.basic && lesson.week > 2 && firsts().get(key) !== lesson.id)) continue;
    seen.add(key);
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    out.push({ text: m[0], term: t.term, meaning: t.meaning });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}
export const terms = glossary.terms;
