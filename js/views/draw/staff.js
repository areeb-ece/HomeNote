// A staff: clef, key and time signature, notes, chords, rests, beams, triplets and ties,
// wrapping to as many systems as the width needs. Spaces are 10 units; y = 0 is the top line.
import { parseNote } from "../../lib/note.js";
import { accidentalsFor, beamGroups, chordOffsets, keySignaturePositions, ledgerSteps, splitDuration, staffPosition, staggerAccidentals, stemUp } from "../../lib/layout.js";
import { s, path, line, rect, circle, frame, size, fit, accidental, ACCIDENTALS, musicText } from "./svg.js";

const K = 1.1; // px per unit: spaces of 11px
const HEAD = 6; // half a notehead's width
const STEM = 35;
const yOf = (pos) => 40 - pos * 5;

// The clefs are drawn here. The treble curls round the G line (y = 30); the bass dots
// straddle the F line (y = 10).
const TREBLE = "M15.8 33.6C12.600000000000001 33.8 10.8 31 11.6 28C12.600000000000001 24.4 16.2 22.6 19.6 23.6C23.6 24.8 25.6 28.4 24.8 32.4C23.8 37 19.6 39.8 14.8 39.4C7.6 38.8 2.8 33.4 3.4 26.6C4.2 18.4 12 13.6 17.2 7.4C20.8 3 22.4 -2 21.4 -7.6C20.8 -11 19 -13.4 17.2 -12.4C14.4 -10.8 12.4 -5.4 12.6 0C12.8 6.6 14.6 14 15.8 21.6L19.6 45.4C20.6 51.6 18.2 55.4 13.8 55.6C10.8 55.8 8.6 54 8.6 51.4";
// thicker where a pen would press: the same curves as above, drawn again wider
const TREBLE_SWELL = "M17.2 7.4C12 13.6 4.2 18.4 3.4 26.6C2.8 33.4 7.6 38.8 14.8 39.4M12.6 0C12.8 6.6 14.6 14 15.8 21.6";
const BASS = "M3.5 11C3.5 4.5 7.6 1 12.6 1C18.6 1 22 5.6 21.8 12.4C21.4 23.6 13 31.6 1.6 37";
function clefShape(clef) {
  if (clef === "bass") return s("g", null,
    path(BASS, "d-clef"), path("M12.6 1C18.6 1 22 5.6 21.8 12.4", "d-clef d-swell"),
    circle(6, 11, 3.8, "d-ink"), circle(27.5, 5, 2.4, "d-ink"), circle(27.5, 15, 2.4, "d-ink"));
  return s("g", null, path(TREBLE, "d-clef"), path(TREBLE_SWELL, "d-clef d-swell"), circle(11.6, 51.2, 3.2, "d-ink"),
    clef === "treble8" ? s("text", { x: 14.5, y: 72, "font-size": 17, class: "d-ottava", "text-anchor": "middle" }, "8") : null);
}

// One token per written symbol: a length with no single symbol becomes tied ones.
function tokenise(items, clef) {
  const out = [];
  let tied = false;
  items.forEach((item, index) => {
    if (item.bar) { out.push({ bar: true, index }); return; }
    const pieces = splitDuration(item.beats ?? 1);
    pieces.forEach((p, i) => {
      const notes = item.rest ? [] : [...item.notes].sort((a, b) => staffPosition(a, clef) - staffPosition(b, clef));
      const tie = !item.rest && (i < pieces.length - 1 || !!item.tie);
      out.push({ ...p, index, rest: !!item.rest, notes, pos: notes.map((n) => staffPosition(n, clef)), tie, tied });
      tied = tie;
    });
  });
  return out;
}

// Measures, each ending with its barline.
function measures(tokens) {
  const out = [[]];
  tokens.forEach((t) => { out[out.length - 1].push(t); if (t.bar) out.push([]); });
  return out.filter((m) => m.length);
}

// Stem direction, head offsets, accidental columns and the room each token needs.
function prepare(measure, meter) {
  const notes = measure.filter((t) => !t.bar);
  const groups = beamGroups(notes, meter).map((g) => g.map((i) => notes[i]));
  for (const g of groups) { const up = stemUp(g.flatMap((t) => t.pos)); g.forEach((t) => { t.up = up; t.beam = g; }); }
  for (const t of measure) {
    if (t.bar) { t.left = 4; t.right = 10; continue; }
    if (t.rest) { t.left = 8; t.right = 10 * (t.units / 3) ** 0.45 + 2 + t.dots * 6; continue; }
    t.up ??= stemUp(t.pos);
    t.off = chordOffsets(t.pos, t.up);
    const signs = t.pos.map((_, i) => i).filter((i) => t.acc[i] != null);
    const cols = staggerAccidentals(signs.map((i) => t.pos[i]));
    const widths = [];
    signs.forEach((i, k) => (widths[cols[k]] = Math.max(widths[cols[k]] ?? 0, ACCIDENTALS[t.acc[i]].w)));
    const headLeft = HEAD + (t.off.includes(-1) ? 11 : 0);
    let edge = headLeft + 3;
    const colX = widths.map((w) => { const x = -(edge + w / 2); edge += w + 2; return x; });
    t.signs = signs.map((i, k) => ({ acc: t.acc[i], pos: t.pos[i], x: colX[cols[k]] }));
    t.left = (signs.length ? edge : headLeft) + 3;
    t.right = 18 * (t.units / 3) ** 0.45 + (t.off.includes(1) ? 11 : 0) + t.dots * 6 + (!t.beam && t.value >= 8 && t.up ? 6 : 0);
  }
}
const width = (list) => list.reduce((a, t) => a + t.left + t.right, 0);

// Whole measures on a line where they fit; a measure too long for a line breaks between beams.
function systems(list, avail) {
  const lines = [[]];
  let used = 0;
  const put = (chunk, w) => {
    if (used + w > avail && used) { lines.push([]); used = 0; }
    lines[lines.length - 1].push(...chunk);
    used += w;
  };
  for (const m of list) {
    if (width(m) <= avail) { put(m, width(m)); continue; }
    for (let i = 0; i < m.length;) {
      const chunk = m[i].beam ? m[i].beam : [m[i]];
      // the barline stays with the note before it
      if (m[i + chunk.length]?.bar) { const c = [...chunk, m[i + chunk.length]]; put(c, width(c)); i += c.length; }
      else { put(chunk, width(chunk)); i += chunk.length; }
    }
  }
  return lines;
}

const flag = (x, y, up, n) => Array.from({ length: n }, (_, i) => {
  const d = up ? 1 : -1;
  return path(`M${x} ${y + d * i * 8}c${1} ${d * 8} ${11} ${d * 9} ${7.5} ${d * 21}c${1} ${-d * 8} ${-3} ${-d * 11} ${-7.5} ${-d * 12.5}z`, "d-flag");
});

function restShape(t, x) {
  if (t.value === 1) return rect(x - 6.5, 10, 13, 5.5, "d-ink");
  if (t.value === 2) return rect(x - 6.5, 14.5, 13, 5.5, "d-ink");
  if (t.value === 4) return path(`M${x - 2.5} 4.5L${x + 5} 13.5C${x + 1.5} 17.5 ${x + 1} 21 ${x + 5} 27C${x} 25.5 ${x - 2} 29 ${x + 2.5} 35C${x - 3.5} 33 ${x - 6.5} 28 ${x - 4} 25C${x - 2.5} 23.3 ${x - 0.5} 23.3 ${x + 1} 24L${x - 4.5} 17C${x - 0.5} 13 ${x - 0.5} 9.5 ${x - 2.5} 4.5Z`, "d-quarterrest");
  const flags = t.value === 8 ? 1 : 2;
  return s("g", null, path(`M${x + 5} 14L${x - 2} ${flags > 1 ? 40 : 32}`, "d-rest"),
    Array.from({ length: flags }, (_, i) => s("g", null,
      circle(x - 3.5 - i * 2.2, 16.5 + i * 10, 2.6, "d-ink"),
      path(`M${x - 4 - i * 2.2} ${18 + i * 10}Q${x + 1 - i * 2.2} ${20.5 + i * 10} ${x + 4.6 - i * 2.9} ${15 + i * 10}`, "d-rest"))));
}

const arc = (x1, x2, y, down) => {
  const d = down ? 1 : -1, mid = Math.min(9, 4 + (x2 - x1) / 14) * d;
  return path(`M${x1} ${y}C${x1 + 7} ${y + mid} ${x2 - 7} ${y + mid} ${x2} ${y}C${x2 - 7} ${y + mid - 2.4 * d} ${x1 + 7} ${y + mid - 2.4 * d} ${x1} ${y}z`, "d-ink");
};

// Draws one system at y = 0 and says how far above and below the staff it reaches.
function drawSystem(tokens, { clef, sig, meter, width: W, startX, last, highlight, carry }) {
  const g = s("g");
  let top = 0, bottom = 40;
  const reach = (...ys) => { for (const y of ys) { top = Math.min(top, y); bottom = Math.max(bottom, y); } };
  if (clef === "bass") reach(0, 40);
  else reach(-14, clef === "treble8" ? 72 : 57);

  const lines = s("g");
  g.append(lines);
  g.append(s("g", { transform: "translate(4 0)" }, clefShape(clef)));
  let x = 38;
  for (const k of sig) {
    const acc = k.sign === "b" ? -1 : 1;
    g.append(accidental(acc, x + 4, yOf(k.step)));
    reach(yOf(k.step) - 15, yOf(k.step) + 14);
    x += acc < 0 ? 9 : 10;
  }
  if (meter) {
    const [a, b] = meter.split("/");
    for (const [n, y] of [[a, 19], [b, 39]]) g.append(s("text", { x: x + 10, y, class: "d-meter", "text-anchor": "middle", "font-size": 27 }, n));
  }

  // justify, unless the line is nearly empty (a short example shouldn't be spread out)
  const used = width(tokens), avail = W - startX;
  const stretch = used > avail * (last ? 0.82 : 0.5) ? (avail - used) / tokens.reduce((a, t) => a + (t.bar ? 0 : t.right), 0) : 0;
  let at = startX;
  for (const t of tokens) {
    t.x = at + t.left;
    at += t.left + t.right * (1 + (t.bar ? 0 : stretch));
  }
  // the last barline closes the staff; a last line that wasn't spread out stops there too
  const end = tokens[tokens.length - 1];
  if (end?.bar && (!last || stretch)) end.x = W - 0.75;
  const right = last && !stretch ? Math.min(W, end?.bar ? end.x + 0.75 : at + 4) : W;
  for (let i = 0; i < 5; i++) lines.append(line(0, i * 10, right, i * 10, "d-staffline"));

  for (const t of tokens) {
    if (t.bar) { g.append(line(t.x, 0, t.x, 40, "d-barline")); continue; }
    const el = s("g", { class: "d-note", "data-item": t.index, "data-current": highlight.has(t.index) });
    g.append(el);
    if (t.rest) {
      el.append(restShape(t, t.x));
      if (t.dots) el.append(circle(t.x + 11, 15, 2.2, "d-ink"));
      continue;
    }
    for (const sign of t.signs) {
      el.append(accidental(sign.acc, t.x + sign.x, yOf(sign.pos)));
      reach(yOf(sign.pos) - 15, yOf(sign.pos) + 14);
    }
    const ledgers = new Map();
    t.pos.forEach((pos, i) => {
      for (const l of ledgerSteps(pos)) {
        const [a, b] = ledgers.get(l) ?? [-10, 10], dx = t.off[i] * 11.2;
        ledgers.set(l, [Math.min(a, dx - 10), Math.max(b, dx + 10)]);
      }
    });
    for (const [l, [a, b]] of ledgers) el.append(line(t.x + a, yOf(l), t.x + b, yOf(l), "d-ledger"));
    t.pos.forEach((pos, i) => {
      const cx = t.x + t.off[i] * 11.2, cy = yOf(pos);
      reach(cy - 6, cy + 6);
      el.append(t.value >= 4
        ? s("ellipse", { cx, cy, rx: 6.4, ry: 4.6, class: "d-ink", transform: `rotate(-20 ${cx} ${cy})` })
        : t.value === 2
          ? s("ellipse", { cx, cy, rx: 5.6, ry: 3.6, class: "d-open", transform: `rotate(-24 ${cx} ${cy})` })
          : s("ellipse", { cx, cy, rx: 6.4, ry: 3.8, class: "d-open d-whole" }));
      if (t.dots) el.append(circle(t.x + (t.off.includes(1) ? 11.2 : 0) + 11, yOf(pos % 2 === 0 ? pos + 1 : pos), 2.2, "d-ink"));
    });
    // stem: from the far head to 3.5 spaces past the near one, and at least to the middle line
    t.stemX = t.x + (t.up ? 5.7 : -5.7);
    t.near = yOf(t.up ? t.pos[t.pos.length - 1] : t.pos[0]);
    t.far = yOf(t.up ? t.pos[0] : t.pos[t.pos.length - 1]);
    t.tip = t.up ? Math.min(t.near - STEM, 20) : Math.max(t.near + STEM, 20);
    t.el = el;
  }

  // beams: a slightly sloped straight line that leaves every stem long enough
  const done = new Set();
  for (const t of tokens) {
    if (!t.beam || done.has(t.beam)) continue;
    done.add(t.beam);
    const list = t.beam, up = t.up, a = list[0], b = list[list.length - 1], d = up ? -1 : 1;
    const slope = Math.max(-7, Math.min(7, (b.near - a.near) / 2)) / (b.stemX - a.stemX);
    const need = list.map((n) => n.near + d * (n.value === 16 ? 33 : 30) - slope * (n.stemX - a.stemX));
    let base = up ? Math.min(...need) : Math.max(...need);
    // far from the staff, the beam still reaches the middle line
    base = up ? Math.min(base, 20 - Math.max(0, slope * (b.stemX - a.stemX))) : Math.max(base, 20 - Math.min(0, slope * (b.stemX - a.stemX)));
    const by = (x) => base + slope * (x - a.stemX);
    list.forEach((n) => (n.tip = by(n.stemX)));
    const bar = (x1, x2, level) => {
      const off = -d * level * 7.5, x0 = x1 - 0.7, x9 = x2 + 0.7;
      g.append(path(`M${x0} ${by(x0) + off}L${x9} ${by(x9) + off}l0 ${-d * 5}L${x0} ${by(x0) + off - d * 5}z`, "d-ink d-beam"));
    };
    bar(a.stemX, b.stemX, 0);
    list.forEach((n, i) => {
      if (n.value !== 16) return;
      const next = list[i + 1], prev = list[i - 1];
      if (next?.value === 16) bar(n.stemX, next.stemX, 1);
      else if (prev?.value !== 16) bar(...(i === 0 ? [n.stemX, n.stemX + 8] : [n.stemX - 8, n.stemX]), 1);
    });
  }
  for (const t of tokens) {
    if (t.bar || t.rest || t.value === 1) continue;
    t.el.append(line(t.stemX, t.far + (t.up ? -1.5 : 1.5), t.stemX, t.tip, "d-stem"));
    if (!t.beam && t.value >= 8) t.el.append(...flag(t.stemX, t.tip, t.up, t.value === 8 ? 1 : 2));
    reach(t.tip - 2, t.tip + 2);
  }

  // triplets: a 3 over the beam, or a bracket when there is no beam to carry it
  let group = [], sum = 0;
  const triplet = () => {
    if (!group.length) return;
    const a = group[0], b = group[group.length - 1], sounding = group.filter((t) => !t.rest);
    const up = sounding.length ? sounding.filter((t) => t.up).length * 2 >= sounding.length : true;
    const edge = group.map((t) => (t.rest ? (up ? 4 : 36) : up ? Math.min(t.tip, t.near - 6) : Math.max(t.tip, t.near + 6)));
    const y = up ? Math.min(0, ...edge) - 8 : Math.max(40, ...edge) + 8;
    const x1 = a.stemX ?? a.x - 5, x2 = b.stemX ?? b.x + 5, mid = (x1 + x2) / 2;
    const beamed = a.beam && group.every((t) => t.beam === a.beam) && a.beam.length === group.length;
    const ty = beamed ? (a.tip + b.tip) / 2 + (up ? -6 : 19) : y + 6;
    g.append(s("text", { x: mid, y: ty, class: "d-tuplet", "text-anchor": "middle", "font-size": 17 }, "3"));
    if (!beamed) {
      const h = up ? 5 : -5;
      g.append(path(`M${x1 - 4} ${y + h}V${y}H${mid - 10}M${mid + 10} ${y}H${x2 + 4}V${y + h}`, "d-bracket"));
    }
    reach(ty - 14, ty + 2);
    group = []; sum = 0;
  };
  for (const t of tokens) {
    if (!t.tuplet) { triplet(); continue; }
    group.push(t); sum += t.units;
    // three of the written value fill the group (twice the value of one of them)
    const full = 12 * (8 / Math.min(...group.map((n) => n.value)));
    if (sum >= full - 0.5 || sum % 12 === 0) triplet();
  }
  triplet();

  // ties, each head to the same head of the next note; half a tie at a line break
  const heads = tokens.filter((t) => !t.bar);
  const tie = (from, to, t) => t.pos.forEach((pos, i) => {
    // one note curves away from its stem; in a chord the upper ties curve up, the lower down
    const down = t.pos.length === 1 ? t.up : i < t.pos.length / 2;
    g.append(arc(from, to, yOf(pos) + (down ? 6 : -6), down));
    reach(yOf(pos) + (down ? 15 : -15));
  });
  if (carry && heads[0]?.tied) tie(heads[0].x - 22, heads[0].x - 7, heads[0]);
  heads.forEach((t, i) => {
    if (!t.tie) return;
    const next = heads[i + 1];
    tie(t.x + 6, next ? next.x - 6 : W - 2, t);
  });
  return { g, top, bottom, right };
}

/**
 * items: { notes: ["E4","G4"], beats, tie } | { rest: true, beats } | { bar: true }. Pitches as
 * written; beats are quarter notes. highlight: an item index or a list of them.
 * Returns a <div> with .setHighlight(index | list | null).
 */
export function staff({ items, clef = "treble", key = null, meter = null, label, highlight = null }) {
  const { el, svg, body } = frame("staff", label);
  const sig = keySignaturePositions(key, clef);
  const tokens = tokenise(items, clef);
  accidentalsFor(tokens, key).forEach((acc, i) => (tokens[i].acc = acc));
  const list = measures(tokens);
  list.forEach((m) => prepare(m, meter));
  const current = (h) => new Set(h == null ? [] : [h].flat());
  let marked = current(highlight);

  const sigWidth = sig.reduce((a, k) => a + (k.sign === "b" ? 9 : 10), 0);
  const head = 38 + sigWidth;
  const first = head + (meter ? 22 : 0) + 6, rest = head + 8;
  const minW = first + Math.max(0, ...tokens.map((t) => t.left + t.right)) + 4;

  fit(el, (px) => {
    const W = Math.max(minW, Math.floor(px / K));
    // a short staff stops soon after its last note instead of running across the page
    const total = first + list.reduce((a, m) => a + width(m), 0);
    const lines = systems(list, W - first - 1);
    const lineW = lines.length === 1 ? Math.min(W, Math.max(total * 1.12 + 6, 220)) : W;
    body.replaceChildren();
    let y = 2, carry = false, drawn = 0;
    lines.forEach((tokensOfLine, i) => {
      const sys = drawSystem(tokensOfLine, {
        clef, sig, meter: i ? null : meter, width: lineW, startX: i ? rest : first,
        last: i === lines.length - 1, highlight: marked, carry,
      });
      carry = !!tokensOfLine.filter((t) => !t.bar).at(-1)?.tie;
      sys.g.setAttribute("transform", `translate(0 ${y - sys.top})`);
      body.append(sys.g);
      y += sys.bottom - sys.top + 14;
      drawn = Math.max(drawn, sys.right);
    });
    size(svg, drawn, Math.ceil(y - 12), K);
  });

  el.setHighlight = (h) => {
    marked = current(h);
    for (const n of body.querySelectorAll("[data-item]")) n.toggleAttribute("data-current", marked.has(+n.getAttribute("data-item")));
  };
  return el;
}
