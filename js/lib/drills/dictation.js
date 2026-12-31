// A whole short song to write down. The person fills in a chart; the app knows every note.
import { question, explain } from "./contract.js";
import { makeSong, songEvents, chartOf } from "../gen/song.js";
import { gradeChart } from "../grade/chart.js";

export const id = "dictation";
export const items = () => [];

export function make(p, rng) {
  const song = makeSong(rng, { mode: p.mode, bars: p.bars, level: p.level, keys: Array.isArray(p.keys) ? p.keys : undefined });
  // Everything plays: picking a line out of the rest is the skill.
  const { events, seconds, barSeconds } = songEvents(song);
  return question(id, rng, {
    itemKey: null, wanted: chartOf(song), song, parts: p.parts, maxMistakes: p.maxMistakes ?? 0, key: { root: song.key, mode: song.mode },
    sound: { events, seconds }, clock: 0,
    input: { kind: "chart", parts: p.parts, bars: song.bars, sections: song.sections, mode: song.mode, barSeconds },
    show: { key: song.key, mode: song.mode },
  });
}
/** @param given [{ melody, bass, chords }], one for each bar */
export function grade(q, given) {
  const { mistakes, bars, byPart } = gradeChart(q.wanted, given, q.parts), { mode } = q.key;
  const notes = bars.flatMap((bar) => q.parts.flatMap((part) => bar[part].filter((m) => m.wanted !== null).map((m) => ({ ...m, itemKey: part === "chords" ? `prog:${mode}:${m.wanted}` : `deg:${mode}:${m.wanted}` }))));
  return { right: Array.isArray(given) && mistakes <= q.maxMistakes, spelling: false, parts: [], notes, bars, byPart, mistakes, explain: explain(id, mistakes === 0 ? "right" : mistakes === 1 ? "one" : "wrong", { n: mistakes }) };
}
/** Any stretch of the song, with only some of its parts, once it has been marked. */
export const hear = (q) => ({ right: q.sound.events, given: null });
export const partEvents = (q, tracks) => songEvents(q.song, { tracks });
