// A piano roll: higher is higher, left to right is time. Takes the same event lists the
// player plays ({ t, dur, notes | hit } in seconds), so the picture can't disagree with the
// sound. One unit is one pixel.
import { midi, nameOf, parseNote, pitchClass } from "../../lib/note.js";
import { s, line, rect, frame, size, fit, musicText } from "./svg.js";

const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const ROW = 12, GUTTER = 36, TOP = 2;

/**
 * tracks: [{ id, label }] to tell parts apart (events carry `track`: an id or an index).
 * home: a note name whose rows are named and ruled instead of C. names: false hides the
 * row names. playhead: true for the line that setTime(seconds | null) moves.
 */
export function roll({ events, seconds, tracks = null, label, playhead = false, home = null, names = true }) {
  const { el, svg, body } = frame("roll", label);
  const pitched = events.filter((e) => e.notes);
  const drums = events.some((e) => e.hit);
  const pitches = pitched.flatMap((e) => e.notes.map(midi));
  let lo = pitches.length ? Math.min(...pitches) - 1 : 0, hi = pitches.length ? Math.max(...pitches) + 1 : -1;
  // at least eight rows, and always a row to name
  const ref = home ? pitchClass(home) : 0;
  while (pitches.length && (hi - lo < 7 || !Array.from({ length: hi - lo + 1 }, (_, i) => (lo + i) % 12).includes(ref))) {
    lo--;
    if (hi - lo < 7) hi++;
  }
  const rows = hi - lo + 1;
  const length = seconds ?? Math.max(0, ...events.map((e) => e.t + e.dur));
  const trackOf = (e) => {
    if (!tracks || e.track == null) return 0;
    const i = tracks.findIndex((t) => t.id === e.track);
    return (i < 0 ? +e.track || 0 : i) % 4;
  };
  const shortest = Math.min(...events.map((e) => e.dur), length || 1);
  const rowsHeight = rows * ROW + (drums ? ROW + 4 : 0);
  let pps = 1, time = null;
  const head = playhead ? s("g", { class: "d-playhead", "data-off": true }, line(0, TOP, 0, TOP + rowsHeight, "d-playline", 2)) : null;

  function place() {
    if (!head) return;
    head.toggleAttribute("data-off", time == null);
    if (time != null) head.style.setProperty("transform", `translate(${GUTTER + Math.max(0, Math.min(length, time)) * pps}px, 0px)`);
  }

  fit(el, (px) => {
    // fill the width, but never so narrow that a short note vanishes
    pps = Math.max((px - GUTTER - 2) / (length || 1), 14 / (shortest || 1));
    pps = Math.min(pps, Math.max(200, 14 / (shortest || 1)));
    const W = Math.ceil(GUTTER + length * pps + 2), H = TOP + rowsHeight + 2;
    const y = (m) => TOP + (hi - m) * ROW;
    body.replaceChildren();
    for (let m = lo; m <= hi; m++) {
      if (NAMES[m % 12].length > 1) body.append(rect(GUTTER, y(m), W - GUTTER, ROW, "d-row-black"));
      body.append(line(GUTTER, y(m) + ROW, W, y(m) + ROW, "d-rowline"));
      if (m % 12 === ref) {
        body.append(line(GUTTER, y(m) + ROW, W, y(m) + ROW, "d-octave", 1.5));
        if (names) body.append(musicText(home ? nameOf(home) : `C${Math.floor(m / 12) - 1}`, { x: GUTTER - 4, y: y(m) + ROW - 1.5, size: 12, anchor: "end", cls: "d-num" }));
      }
    }
    if (drums) body.append(line(0, TOP + rows * ROW + 2, W, TOP + rows * ROW + 2, "d-octave", 1));
    body.append(line(GUTTER, TOP, GUTTER, TOP + rowsHeight, "d-octave", 1.5));
    for (const e of events) {
      const x = GUTTER + e.t * pps + 1, w = Math.max(3, e.dur * pps - 2);
      const boxes = e.hit ? [{ y: TOP + rows * ROW + 4, soft: e.hit === "g" }] : (e.notes ?? []).map((n) => ({ y: y(midi(n)) }));
      for (const b of boxes) {
        const g = s("g", { class: "d-block", "data-track": trackOf(e), "data-hit": !!e.hit, "data-soft": !!b.soft },
          rect(x, b.y + 1.5, e.hit ? Math.min(w, 8) : w, ROW - 3, "d-shape", 2));
        // a second cue besides colour: a stripe along the third part, dots on the fourth
        if (trackOf(e) === 3 && !e.hit) g.append(line(x + 2, b.y + ROW / 2, x + w - 2, b.y + ROW / 2, "d-stripe", 2));
        body.append(g);
      }
    }
    if (head) body.append(head);
    size(svg, W, H);
    place();
  });

  if (tracks) {
    const legend = document.createElement("ul");
    legend.className = "draw-legend";
    tracks.forEach((t, i) => {
      const key = s("svg", { width: 18, height: 10, "aria-hidden": "true" }, s("g", { class: "d-block", "data-track": i % 4 }, rect(1, 1, 16, 8, "d-shape", 2), i % 4 === 3 ? line(3, 5, 15, 5, "d-stripe", 2) : null));
      const item = document.createElement("li");
      item.append(key, t.label);
      legend.append(item);
    });
    // outside the scrolling part, so the key stays in view
    const scroll = document.createElement("div");
    scroll.className = "draw-scroll";
    scroll.append(svg);
    el.append(scroll, legend);
  }
  el.setTime = (t) => { time = t; place(); };
  return el;
}
