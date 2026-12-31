// A rhythm as one cell per step: an accent is a tall block, a plain hit a shorter one, a
// soft hit a small outline, and a held note a bar running on. A polyrhythm is two rows on
// one grid, squares over circles. Bars wrap to rows when the space is narrow.
import { countWords, isPoly } from "../../lib/rhythm.js";
import { s, rect, circle, line, path, frame, size, fit } from "./svg.js";

const GAP = 7; // between beats

// Where the beats (or felt groups) start within a bar, in steps.
function groupsOf({ meter, beatsPerBar, stepsPerBeat, grouping }) {
  const beats = grouping ?? (/^(6|9|12)\/8$/.test(meter) ? Array(beatsPerBar / 3).fill(3) : Array(beatsPerBar).fill(1));
  return beats.map((n) => n * stepsPerBeat);
}

/** pattern: an entry of rhythms.js. Returns a <div> with .setStep(i | null). */
export function rhythmGrid({ pattern, label, counts = true }) {
  const { el, svg, body } = frame("rhythm", label);
  const poly = isPoly(pattern);
  const layers = poly ? pattern.layers : [pattern.steps];
  const total = layers[0].length;
  const words = counts ? (poly ? Array.from({ length: total }, (_, i) => String(i + 1)) : countWords(pattern)) : null;
  // the groups of all bars, in steps; a polyrhythm splits at its beats when they fit the grid
  const groups = poly
    ? Array(total % pattern.beats ? 1 : pattern.beats).fill(total % pattern.beats ? total : total / pattern.beats)
    : Array.from({ length: pattern.bars }, () => groupsOf(pattern)).flat();
  const perBar = poly ? groups.length : groups.length / pattern.bars;
  const rowH = poly ? 30 : 40, H = layers.length * rowH + (counts ? 20 : 0);
  let current = null;

  function mark() {
    for (const c of body.querySelectorAll("[data-step]")) c.toggleAttribute("data-current", +c.getAttribute("data-step") === current);
  }

  // Rows of whole bars if they fit, else of halves, else of single groups.
  function rows(cell, avail) {
    const width = (list) => list.reduce((a, g) => a + g.steps * cell + GAP, -GAP);
    let at = 0;
    const all = groups.map((steps, i) => { const g = { steps, start: at, barStart: i % perBar === 0 }; at += steps; return g; });
    const cut = [perBar, perBar / 2, perBar / 4, 1].find((n) => Number.isInteger(n) && all.every((_, i) => i % n || width(all.slice(i, i + n)) <= avail)) ?? 1;
    const out = [[]];
    for (let i = 0; i < all.length; i += cut) {
      const chunk = all.slice(i, i + cut), row = out[out.length - 1];
      if (row.length && width([...row, ...chunk]) > avail) out.push(chunk);
      else row.push(...chunk);
    }
    return { list: out, width: Math.max(...out.map(width)) };
  }

  fit(el, (px) => {
    const pad = 4, avail = px - pad * 2;
    const min = !counts ? 14 : words.some((w) => w.length > 2) ? 23 : 18;
    // as wide as one bar allows, between a readable count and a comfortable block
    const bar = groups.slice(0, perBar), barSteps = bar.reduce((a, b) => a + b, 0);
    const cell = Math.max(min, Math.min(40, Math.floor((avail - GAP * (perBar - 1)) / barSteps)));
    const { list, width } = rows(cell, avail);
    const W = width + pad * 2;
    body.replaceChildren();
    list.forEach((row, r) => {
      const y0 = 2 + r * (H + 14);
      let x = pad;
      for (const g of row) {
        body.append(rect(x + 0.5, y0, g.steps * cell - 1, layers.length * rowH, "d-beat", 4));
        if (g.barStart) body.append(line(x - GAP / 2, y0 - 1, x - GAP / 2, y0 + layers.length * rowH + 1, "d-barline", 2.5));
        for (let i = g.start; i < g.start + g.steps; i++, x += cell) {
          const col = s("g", { class: "d-step", "data-step": i });
          col.append(rect(x + 1, y0 + 1, cell - 2, H - 2, "d-cursor", 3));
          layers.forEach((steps, l) => draw(col, steps, i, x, y0 + l * rowH, cell, l, g));
          if (words) col.append(s("text", { x: x + cell / 2, y: y0 + layers.length * rowH + 16, class: "d-num", "text-anchor": "middle", "font-size": 12 }, words[i]));
          body.append(col);
        }
        x += GAP;
      }
    });
    size(svg, W, list.length * (H + 14) - 10);
    mark();
  });

  function draw(col, steps, i, x, y, cell, layer, group) {
    const c = steps[i], mid = y + rowH / 2, cx = x + cell / 2;
    const w = Math.min(cell - 4, 20), floor = y + rowH - 6;
    const held = (j) => steps[j] === "-";
    // a held step: the bar carries on from the hit, across the gap between beats if need be
    if (c === "-") {
      const gapBefore = i === group.start ? GAP : 0;
      col.append(rect(x - 1 - gapBefore, poly ? mid - 2.5 : floor - 9, cell / 2 + 1 + gapBefore + (held(i + 1) ? cell / 2 : 2), 5, "d-hold", held(i + 1) ? 0 : 2.5));
      return;
    }
    if (c !== "X" && c !== "x" && c !== "g") { col.append(circle(cx, poly ? mid : floor - 6.5, 1.7, "d-silent")); return; }
    if (held(i + 1)) col.append(rect(cx, poly ? mid - 2.5 : floor - 9, cell / 2, 5, "d-hold"));
    if (poly) {
      const r = Math.min(9, cell / 2 - 2), k = c === "g" ? 0.7 : 1;
      col.append(layer === 0 ? rect(cx - r * k, mid - r * k, r * k * 2, r * k * 2, c === "g" ? "d-soft" : "d-hit", 2) : circle(cx, mid, r * k * 1.1, c === "g" ? "d-soft" : "d-hit"));
      if (c === "X") col.append(path(`M${cx - 4} ${y + 1.5}L${cx + 4} ${y + 4}L${cx - 4} ${y + 6.5}`, "d-accent"));
      return;
    }
    if (c === "X") col.append(rect(cx - w / 2, y + 12, w, floor - y - 12, "d-hit", 3), path(`M${cx - 6} ${y + 2}L${cx + 6} ${y + 6}L${cx - 6} ${y + 10}`, "d-accent"));
    else if (c === "x") col.append(rect(cx - w / 2, floor - 18, w, 18, "d-hit", 3));
    else col.append(rect(cx - w / 2 + 2.5, floor - 11, w - 5, 11, "d-soft", 3));
  }

  el.setStep = (i) => { current = i; mark(); };
  return el;
}
