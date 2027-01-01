// Marks a chart against a song, bar by bar. A note missed early in a bar shouldn't make the rest
// of it wrong, so each bar is lined up first, and what counts is mistakes, not percent.
import { sameDegree } from "../gen/progression.js";
import { parseNumeral } from "../numeral.js";

export const CHART_PARTS = ["melody", "bass", "chords"];
/** The same chord, whichever of its notes is lowest: the bass line has a row of its own. */
export function sameChord(a, b) {
  try { const x = parseNumeral(a), y = parseNumeral(b); return x.acc === y.acc && x.n === y.n && x.chord === y.chord && x.of === y.of; } catch { return false; }
}
/** Pairs two lists with the fewest mistakes: [{ wanted, given, right }], null where one has nothing. */
export function lineUp(wanted, given, same) {
  const w = wanted.length, g = given.length, cost = Array.from({ length: w + 1 }, (_, i) => Array.from({ length: g + 1 }, (_, j) => (i && j ? 0 : i + j)));
  const swap = (i, j) => cost[i - 1][j - 1] + (same(wanted[i - 1], given[j - 1]) ? 0 : 1);
  for (let i = 1; i <= w; i++) for (let j = 1; j <= g; j++) cost[i][j] = Math.min(swap(i, j), cost[i - 1][j] + 1, cost[i][j - 1] + 1);
  const out = [];
  for (let i = w, j = g; i || j;) {
    if (i && j && cost[i][j] === swap(i, j)) { i--; j--; out.unshift({ wanted: wanted[i], given: given[j], right: same(wanted[i], given[j]) }); }
    else if (i && cost[i][j] === cost[i - 1][j] + 1) out.unshift({ wanted: wanted[--i], given: null, right: false });
    else out.unshift({ wanted: null, given: given[--j], right: false });
  }
  return out;
}
/**
 * @param {{ melody: string[], bass: string[], chords: string[] }[]} wanted one for each bar
 * @param {object[]} given the same shape; a bar or a row that is missing counts as empty
 * @returns {{ mistakes: number, bars: Record<string, { wanted, given, right }[]>[], byPart: Record<string, number> }}
 */
export function gradeChart(wanted, given, parts = CHART_PARTS) {
  const byPart = Object.fromEntries(parts.map((p) => [p, 0]));
  const bars = wanted.map((bar, i) => Object.fromEntries(parts.map((p) => {
    const marks = lineUp(bar[p], given?.[i]?.[p] ?? [], p === "chords" ? sameChord : sameDegree);
    byPart[p] += marks.filter((m) => !m.right).length;
    return [p, marks];
  })));
  return { mistakes: parts.reduce((n, p) => n + byPart[p], 0), bars, byPart };
}
