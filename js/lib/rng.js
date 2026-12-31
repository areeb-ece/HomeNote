// Seeded random numbers. Every question comes from one of these, so it can be made again
// from its drill, its parameters and its seed.

/** Any text → a 32-bit seed. */
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * @param {number} seed a whole number
 * @returns {{ seed: number, next(): number, int(lo: number, hi: number): number,
 *   chance(p: number): boolean, pick<T>(list: T[]): T, weighted<T>(list: T[], weights: number[]): T,
 *   shuffle<T>(list: T[]): T[] }} next() is 0 up to 1; int() includes both ends; shuffle() copies.
 */
export function createRng(seed) {
  let s = seed >>> 0;
  // mulberry32
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  return {
    seed, next, int,
    chance: (p) => next() < p,
    pick(list) { if (!list.length) throw new RangeError("nothing to pick from"); return list[int(0, list.length - 1)]; },
    weighted(list, weights) {
      const total = weights.reduce((a, b) => a + b, 0);
      if (!list.length || !(total > 0)) throw new RangeError("nothing to pick from");
      let x = next() * total;
      for (let i = 0; i < list.length; i++) if ((x -= weights[i]) < 0) return list[i];
      return list[weights.findLastIndex((w) => w > 0)];
    },
    shuffle(list) {
      const a = [...list];
      for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
  };
}
