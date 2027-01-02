// A rhythm standing on the felt: a post for each note, with the count over it, and after the
// answer a tick for each tap, moved by how early or late it was.
import { h } from "../../ui.js";
import { countWords, hits } from "../../lib/rhythm.js";

export const EARLY = 0.15; // a tap this far ahead of the first beat still counts; so does one this far past the end
export const ON_TIME = 30; // ms
const PX = 1 / 8, MOST = 24; // a tick moves 1 px for every 8 ms, 24 px at most
export const timing = (ms) => (ms === null ? "missed" : Math.abs(ms) < ON_TIME ? "on time" : ms < 0 ? "early" : "late");
/** Where a step is, in words: "3", "the & of 3", with the bar when there are several. */
export function spot(pattern, step) {
  const spoken = countWords(pattern), sub = step % pattern.stepsPerBeat, bar = pattern.bars > 1 ? ` in bar ${Math.floor(step / (pattern.beatsPerBar * pattern.stepsPerBeat)) + 1}` : "";
  return (sub ? `the ${spoken[step]} of ${spoken[step - sub]}` : spoken[step]) + bar;
}

/** One bar to a row. taps: for each hit in the pattern, the ms of every tap meant for it. */
export function posts(pattern, { taps = null } = {}) {
  const spoken = countWords(pattern), per = pattern.beatsPerBar * pattern.stepsPerBeat, own = hits(pattern);
  const first = taps?.findIndex((list) => list.some((ms) => ms !== null)) ?? -1;
  return Array.from({ length: pattern.bars }, (_, bar) => h("div", { class: "stand slots", "aria-hidden": "true", "data-dense": per > 9 ? "" : null, "data-rows": pattern.bars > 1 ? "many" : null, vars: { "--n": String(per) } }, Array.from({ length: per }, (_, i) => {
    const step = bar * per + i, c = pattern.steps[step], n = own.findIndex((x) => x.step === step), on = n >= 0, heard = taps && on ? taps[n].filter((ms) => ms !== null) : [];
    const ticks = taps && h("span", { class: "taps" }, heard.length ? heard.map((ms) => h("span", { class: "tap", vars: { "--o": `${Math.max(-MOST, Math.min(MOST, ms * PX)).toFixed(1)}px` } })) : h("span", { class: "tap", "data-none": "" }));
    return h("div", { class: "slot", "data-and": i % pattern.stepsPerBeat ? "" : null }, n === first && first >= 0 && h("span", { class: "tapl", text: "yours" }), ticks, h("span", { class: "count", text: spoken[step] }), h("span", { class: "post", "data-off": on ? null : "", "data-accent": c === "X" ? "" : null, "data-soft": c === "g" ? "" : null }));
  })));
}

/**
 * The stud on the felt swings along with the beat, slowing at the ends. With reduced motion it
 * steps between four marks instead. Returns a function that stops it.
 */
export function swing(beat, now, { start, beatSec }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0;
  const move = () => {
    const t = (now() - start) / beatSec;
    if (t >= 0) { const n = Math.floor(t), x = (1 - Math.cos(Math.PI * (t - n))) / 2; beat(calm ? 0.125 + 0.25 * (n % 4) : 0.125 + 0.75 * (n % 2 ? 1 - x : x)); }
    frame = requestAnimationFrame(move);
  };
  move();
  return () => { cancelAnimationFrame(frame); beat(null); };
}
