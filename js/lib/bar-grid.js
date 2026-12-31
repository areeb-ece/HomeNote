// The bar grid laid over a person's own song: from taps on each beat to bar lines. Pure.
// A grid is { first: seconds of beat 1 of bar 1, bar: seconds in a bar, beats: beats in a bar }.

export const MIN_TAPS = 8;
const median = (list) => { const s = [...list].sort((a, b) => a - b); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };

/**
 * Taps are times in the song, one on each beat, the first on beat 1. A missed or late tap must
 * not bend the grid, so beats are counted from the typical gap and fitted by medians (Theil-Sen).
 * @returns {{ beat: number, first: number }|null} null until there are enough taps
 */
export function fitTaps(taps, { min = MIN_TAPS } = {}) {
  const t = [...taps].sort((a, b) => a - b).filter((x, i, all) => i === 0 || x - all[i - 1] > 0.12);
  if (t.length < min) return null;
  const gap = median(t.slice(1).map((x, i) => x - t[i]));
  const index = [0];
  for (let i = 1; i < t.length; i++) index.push(index[i - 1] + Math.max(1, Math.round((t[i] - t[i - 1]) / gap)));
  const slopes = [];
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) slopes.push((t[j] - t[i]) / (index[j] - index[i]));
  const beat = median(slopes);
  return { beat, first: median(t.map((x, i) => x - index[i] * beat)) };
}

export const gridFrom = ({ beat, first }, beats = 4) => ({ first, bar: beat * beats, beats });
export const beatOf = (grid) => grid.bar / (grid.beats || 4);
export const nudge = (grid, seconds) => ({ ...grid, first: grid.first + seconds });
export const setBeats = (grid, beats) => ({ ...grid, bar: beatOf(grid) * beats, beats });
/** Bar 1 starts on the beat nearest to this time. */
export const beatOne = (grid, time) => ({ ...grid, first: grid.first + Math.round((time - grid.first) / beatOf(grid)) * beatOf(grid) });

/** The bar (from 0) playing at a time; -1 before the first. */
export const barAt = (grid, time) => Math.max(-1, Math.floor((time - grid.first) / grid.bar + 1e-6));
export const barSpan = (grid, i) => ({ from: grid.first + i * grid.bar, to: grid.first + (i + 1) * grid.bar });
/** Every bar that starts before the song ends. */
export function barsOf(grid, seconds) {
  const n = Math.max(0, Math.ceil((seconds - grid.first) / grid.bar - 1e-6));
  return Array.from({ length: n }, (_, i) => barSpan(grid, i));
}
/** A loop opened out to the bar lines around it: never less than one bar, never outside the song. */
export function snapToBars(grid, from, to, seconds) {
  const line = (i) => grid.first + i * grid.bar;
  const a = Math.floor((from - grid.first) / grid.bar + 1e-3);
  const b = Math.max(a + 1, Math.ceil((to - grid.first) / grid.bar - 1e-3));
  return [Math.max(0, line(a)), Math.min(seconds, line(b))];
}
