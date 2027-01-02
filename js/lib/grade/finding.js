// The one thing most worth hearing again in a marked chart. Never a list, and never a total.
import { showNumeral } from "../numeral.js";

const WORDS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"];
const ROWS = ["chords", "bass", "melody"];
const OPEN = 0.25; // with less than this written, there is nothing to compare yet
/** [2, 3] → "bars 2 and 3" */
export const barsText = (bars) => (bars.length === 1 ? `bar ${bars[0] + 1}` : `bars ${bars.slice(0, -1).map((b) => b + 1).join(", ")} and ${bars.at(-1) + 1}`);
const name = (part, v) => (part === "chords" ? showNumeral(v).map((p) => p.text).join("") : v);

/**
 * @param {Record<string, { wanted, given, right }[]>[]} bars as gradeChart() marks them
 * @param {string[]} parts the rows that were asked for
 * @returns {{ kind: "right"|"open"|"swap"|"taken"|"row"|"bar", text: string, more?: string, bar: number, part?: string, pair?: [string, string] }}
 *   bar: where to start reading, from 0. pair: what it was, then what was written
 */
export function findingOf(bars, parts) {
  const rows = ROWS.filter((p) => parts.includes(p)), all = bars.flatMap((bar, i) => rows.flatMap((part) => bar[part].map((m) => ({ ...m, part, bar: i }))));
  const wrong = all.filter((m) => !m.right);
  if (!wrong.length) return { kind: "right", text: bars.length === 1 ? "The bar, as played." : `All ${WORDS[bars.length] ?? bars.length} bars, as played.`, bar: 0 };
  const asked = all.filter((m) => m.wanted !== null), written = asked.filter((m) => m.given !== null);
  if (written.length < asked.length * OPEN) return { kind: "open", text: "Most of it is still open.", more: `Start with the ${rows.includes("bass") ? "bass" : "melody"} of bar 1.`, bar: 0 };

  const taken = new Map();
  for (const m of wrong) {
    if (m.wanted === null || m.given === null) continue;
    const id = `${m.part}|${m.wanted}|${m.given}`, had = taken.get(id) ?? { part: m.part, pair: [m.wanted, m.given], at: [], n: 0 };
    had.n++;
    if (!had.at.includes(m.bar)) had.at.push(m.bar);
    taken.set(id, had);
  }
  const list = [...taken.values()];
  for (const x of list) {
    if (x.part !== "chords") continue;
    const back = taken.get(`chords|${x.pair[1]}|${x.pair[0]}`);
    if (!back) continue;
    const at = [...new Set([...x.at, ...back.at])].sort((a, b) => a - b), pair = at[0] === x.at[0] ? x.pair : back.pair;
    return { kind: "swap", part: "chords", pair, bar: at[0], text: `You swapped ${name("chords", pair[0])} and ${name("chords", pair[1])} in ${barsText(at)}` };
  }
  const often = list.filter((x) => x.n >= 2).sort((a, b) => b.n - a.n || ROWS.indexOf(a.part) - ROWS.indexOf(b.part))[0];
  if (often) return { kind: "taken", part: often.part, pair: often.pair, bar: often.at[0], text: `You wrote ${name(often.part, often.pair[1])} for ${name(often.part, often.pair[0])} in ${often.part === "chords" ? "" : `the ${often.part}, `}${barsText(often.at)}` };
  for (const part of rows) {
    const at = bars.flatMap((bar, i) => (bar[part].length && bar[part].every((m) => m.given === null) ? [i] : []));
    if (at.length) return { kind: "row", part, bar: at[0], text: `The ${part === "chords" ? "chord" : part} is still empty in ${barsText(at)}` };
  }
  return { kind: "bar", bar: wrong.reduce((n, m) => Math.min(n, m.bar), Infinity), text: `Hear ${barsText([Math.min(...wrong.map((m) => m.bar))])} again` };
}
