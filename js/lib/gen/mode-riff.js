// Two bars over a held home note that could only come from one mode.
import { scaleOf, degreeHalfSteps, degreeNote } from "../theory.js";
import { stepDegree, placeHome } from "./melody.js";
import { midi, placeAbove } from "../note.js";
import theory from "../content/theory.js";

const BARS = [[1, 0.5, 0.5, 1, 1], [0.5, 0.5, 1, 0.5, 0.5, 1], [1, 1, 0.5, 0.5, 1], [1.5, 0.5, 1, 1]], LAST = [[1, 0.5, 0.5, 2], [0.5, 0.5, 1, 2], [1, 1, 2]];
const BEAT = 0.8, LEAD = 0.8;
export const RIFF_SECONDS = LEAD + 8 * BEAT + 0.8;
const mod = (n, m) => ((n % m) + m) % m;
const number = (d) => +d.replace(/\D/g, "");
const MAJOR = [0, 2, 4, 5, 7, 9, 11].join();

/** The scale notes that matter in telling a scale from the others in `set`. */
export function telling(id, set) {
  const { tellingNote, degrees } = scaleOf(id);
  if (tellingNote) return [tellingNote];
  // Plain major and minor have no note of their own: what tells them is the plain form of the notes the others bend.
  const bent = theory.scales.filter((s) => set.includes(s.id) && s.compareWith === id && s.tellingNote).map((s) => degrees.find((d) => number(d) === number(s.tellingNote)));
  return [...new Set(bent)].length ? [...new Set(bent)] : [degrees[2]];
}
/** Steps of the relative major's home chord inside a mode, which would move home if they were outlined. */
function relativeTriad(degrees) {
  const half = degrees.map(degreeHalfSteps);
  const at = half.findIndex((h, i) => i > 0 && Array.from({ length: 7 }, (_, k) => mod(half[(i + k) % 7] - h, 12)).join() === MAJOR);
  return at < 0 ? null : [at, (at + 2) % 7, (at + 4) % 7];
}

/** @returns {{ notes: { degree: string, beat: number, beats: number }[], events: object[], seconds: number }} */
export function modeRiff(rng, id, { key, set, sound = "guitar" }) {
  const { degrees } = scaleOf(id), tell = telling(id, set), tellSteps = tell.map((d) => degrees.indexOf(d)), away = relativeTriad(degrees);
  let line;
  for (;;) {
    const rhythm = [...rng.pick(BARS), ...rng.pick(LAST)];
    let step = rng.pick([0, 0, 4, 2]), beat = 0;
    line = rhythm.map((beats, i) => {
      if (i) {
        // Pulled toward the telling notes, by step where it can be.
        const near = [-1, 1, -1, 1, 2, -2, 3].map((d) => step + d).filter((s) => s >= -3 && s <= 8), pulls = near.filter((s) => tellSteps.includes(mod(s, 7)));
        step = pulls.length && rng.chance(0.45) ? rng.pick(pulls) : rng.pick(near);
      }
      const note = { step, beat, beats };
      beat += beats;
      return note;
    });
    if (good(line)) break;
  }
  function good(list) {
    const told = list.filter((n) => tellSteps.includes(mod(n.step, 7)));
    if (told.length < 2 || !told.some((n) => n.beat % 2 === 0) || !tellSteps.every((t) => told.some((n) => mod(n.step, 7) === t))) return false;
    if (away && list.some((_, i) => i + 3 <= list.length && new Set(list.slice(i, i + 3).map((n) => mod(n.step, 7))).size === 3 && list.slice(i, i + 3).every((n) => away.includes(mod(n.step, 7))))) return false;
    const half = list.map((n) => mod(degreeHalfSteps(degrees[mod(n.step, 7)]), 12));
    return set.filter((s) => { const own = scaleOf(s).degrees.map((d) => mod(degreeHalfSteps(d), 12)); return half.every((h) => own.includes(h)); }).length === 1;
  }
  const notes = line.map((n) => ({ degree: stepDegree(n.step, degrees), beat: n.beat, beats: n.beats }));
  const home = placeHome(key, notes.map((n) => degreeHalfSteps(n.degree)), 54, 84);
  const events = [
    { t: 0, dur: RIFF_SECONDS, notes: [placeAbove(key, 40)], sound: "organ", gain: 0.45 },
    ...notes.map((n) => ({ t: LEAD + n.beat * BEAT, dur: n.beats * BEAT, notes: [degreeNote(home, n.degree)], sound })),
  ];
  return { notes, events, seconds: RIFF_SECONDS, home: midi(home) };
}
