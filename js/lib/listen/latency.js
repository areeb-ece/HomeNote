// How late this person's taps land behind the clicks, from the calibration run. Bluetooth and
// a slow screen both show up here, and rhythm scoring takes it off again.

import rules from "../content/rules.js";
import { median } from "./track.js";

// The middle half of the offsets, so a few wild taps don't count. Linear interpolation.
function iqr(sorted) {
  const at = (q) => { const i = (sorted.length - 1) * q, lo = Math.floor(i); return sorted[lo] + (sorted[Math.ceil(i)] - sorted[lo]) * (i - lo); };
  return at(0.75) - at(0.25);
}

/**
 * Click and tap times in seconds, on the same clock. The first `drop` clicks are for finding
 * the beat. `ms` is positive for late taps. `why` is "few" (under half the clicks answered) or
 * "spread" (too uneven to trust), else null.
 */
export function estimateLatency(clickTimes, tapTimes, { drop = rules.calibration.drop, maxSpreadMs = rules.calibration.maxSpreadMs } = {}) {
  const gaps = clickTimes.slice(1).map((c, i) => c - clickTimes[i]);
  const half = (gaps.length ? median(gaps) : 60 / rules.calibration.bpm) / 2;
  const free = [...tapTimes], offsets = [];
  clickTimes.forEach((click, i) => {
    let near = -1;
    free.forEach((tap, k) => { if (near < 0 || Math.abs(tap - click) < Math.abs(free[near] - click)) near = k; });
    if (near < 0 || Math.abs(free[near] - click) > half) return;
    const [tap] = free.splice(near, 1);
    if (i >= drop) offsets.push((tap - click) * 1000);
  });
  offsets.sort((a, b) => a - b);
  const used = offsets.length;
  const ms = used ? Math.round(median(offsets)) : 0;
  const spreadMs = used ? Math.round(iqr(offsets)) : 0;
  const why = used < Math.max(4, Math.ceil((clickTimes.length - drop) / 2)) ? "few" : spreadMs > maxSpreadMs ? "spread" : null;
  return { ok: why === null, ms, spreadMs, used, why };
}
