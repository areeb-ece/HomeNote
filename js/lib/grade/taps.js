// Marks taps against the times they should have fallen on.
import rules from "../content/rules.js";

const { passShare, extraTapsPerBar } = rules.rhythm;

/**
 * Seconds in. Pairs are made closest first, each tap and each step used once, so one early tap
 * can't push every later one onto the wrong step.
 * @returns {{ right: boolean, hits: number, missed: number[], extra: number[], steps: (number|null)[], averageMs: number|null }}
 *   steps: how late each step was tapped in ms, null when missed. averageMs: late is positive.
 */
export function gradeTaps(wanted, taps, { tolerance, bars }) {
  const pairs = [];
  wanted.forEach((w, i) => taps.forEach((t, j) => { if (Math.abs(t - w) <= tolerance) pairs.push({ i, j, off: t - w }); }));
  pairs.sort((a, b) => Math.abs(a.off) - Math.abs(b.off));
  const steps = wanted.map(() => null), used = new Set();
  for (const { i, j, off } of pairs) if (steps[i] === null && !used.has(j)) { steps[i] = Math.round(off * 1000); used.add(j); }
  const on = steps.filter((s) => s !== null), extra = taps.filter((_, j) => !used.has(j));
  return {
    right: on.length >= passShare * wanted.length - 1e-9 && extra.length <= extraTapsPerBar * bars,
    hits: on.length, missed: steps.flatMap((s, i) => (s === null ? [i] : [])), extra, steps,
    averageMs: on.length ? on.reduce((a, b) => a + b, 0) / on.length : null,
  };
}
