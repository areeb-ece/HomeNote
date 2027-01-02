// A song written down bar by bar: chords, melody and bass over the keys that write them. One
// bar is open at a time on a phone, and the line of four it belongs to on a laptop. Used for
// practice songs, which the app can mark, and for the person's own.
import { h, icon, say } from "../ui.js";
import { ask, bed, big, key, link, rows } from "../keys.js";
import { chordKeys, chordsInKey } from "../lib/numeral.js";
import { chartEvents, pairEvents, slice } from "../lib/gen/chart-sound.js";
import { findingOf } from "../lib/grade/finding.js";
import { drillOf } from "../lib/drills/index.js";
import { publicPart } from "../lib/drills/contract.js";
import { numeralFace, numeralText } from "./inputs/numerals.js";

const LABEL = { chords: "Chord", melody: "Melody", bass: "Bass" }, ORDER = ["chords", "melody", "bass"];
const LINE = 4, MOST = 16, MAX_BARS = 64, SLOW = 0.7;
const FIELD = "input:not([type=button], [type=checkbox], [type=radio], [type=range]), textarea, select";
const face = (part, v) => (part === "chords" ? numeralFace(v) : say(v)), plain = (part, v) => (part === "chords" ? numeralText(v) : v);
const emptyBar = () => ({ melody: [], bass: [], chords: [] });
const copy = (b) => ({ melody: [...(b?.melody ?? [])], bass: [...(b?.bass ?? [])], chords: [...(b?.chords ?? [])] });

/** The lines of a song: four bars each, starting again with each section. */
function linesOf(sections) {
  const out = [];
  let at = 0;
  for (const s of sections) { for (let i = 0; i < s.bars; i += LINE) out.push({ name: s.name, from: at + i, to: at + Math.min(s.bars, i + LINE) }); at += s.bars; }
  return out;
}
const lineText = (l, named) => `${named ? `${l.name}: ` : ""}${l.to - l.from === 1 ? `bar ${l.from + 1}` : `bars ${l.from + 1} to ${l.to}`}`, upper = (t) => t[0].toUpperCase() + t.slice(1);

/** Which bar is open, and the ways to get to another. draw() is called after every move. */
function opener(screen, { sections, draw, rows: barRows }) {
  const where = h("div", { class: "pad where" }), over = h("div", { class: "overw" }), bars = h("div", { class: "bars" });
  const nav = {
    bar: 0, where, over, bars,
    get lines() { return linesOf(sections()); },
    get line() { return nav.lines.find((l) => nav.bar >= l.from && nav.bar < l.to); },
    get total() { return sections().reduce((n, s) => n + s.bars, 0); },
    go(to) { nav.bar = Math.max(0, Math.min(nav.total - 1, to)); nav.paint(); draw(); },
    paint() {
      const { line, lines } = nav;
      // With one line there is nowhere else to go.
      where.replaceChildren(...(lines.length > 1 ? [link([upper(lineText(line, sections().length > 1)), icon("down")], pick)] : []));
      over.replaceChildren(h("div", { class: "over", role: "group", "aria-label": "Bars" }, Array.from({ length: line.to - line.from }, (_, i) => {
        const bar = line.from + i, on = bar === nav.bar;
        return h("button", { type: "button", "aria-pressed": String(on), "aria-label": `Bar ${bar + 1}`, "data-bar": bar, on: { click: () => { nav.go(bar); over.querySelector(`[data-bar="${bar}"]`)?.focus(); } } }, `${on ? "Bar " : ""}${bar + 1}`);
      })));
      bars.replaceChildren(...Array.from({ length: line.to - line.from }, (_, i) => barRows(line.from + i, line.from + i === nav.bar, i === 0)));
    },
  };
  function pick() {
    const close = screen.cover([h("div", { class: "pad say" }, h("h1", { text: "Go to" }), rows(nav.lines.map((l) => ({ label: upper(lineText(l, sections().length > 1)), on: l.from === nav.line.from, run: () => { close(); nav.go(l.from); } })), { close: true }))], { alone: true });
  }
  return nav;
}

/**
 * Writing. The pedal goes from bar to bar, and at the last one does `last`.
 * @param {{ bars: number, sections?: { name, bars }[], parts: string[], mode?: string, value?: object[], top?: Node[], head?: Node,
 *   sounds(nav): Node[], onChange?(value, sections): void, last: { label: string, run(value): void } }} o
 *   head: what stands over the chart. sounds: the keys that play it
 */
export function chartEditor(screen, { bars, sections, parts, mode = "major", value = [], top, head = null, sounds, onChange = () => {}, last }) {
  let secs = (sections?.length ? sections : [{ name: "A", bars }]).map((s) => ({ name: s.name, bars: s.bars })), covered = false;
  const total = () => secs.reduce((n, s) => n + s.bars, 0), rowsNow = ORDER.filter((p) => parts.includes(p));
  let val = Array.from({ length: total() }, (_, i) => copy(value[i])), part = parts.includes("melody") ? "melody" : rowsNow[0];
  const history = [], err = h("p", { class: "err", role: "alert" }), said = h("p", { class: "sr-only", role: "status" }), write = h("div", { class: "writing" });

  const nav = opener(screen, {
    sections: () => secs, draw: () => { keys(); pedal(); },
    rows: (i, now, first) => h("div", { class: "bar", role: "group", "aria-label": `Bar ${i + 1}`, "data-now": now ? "" : null, "data-first": first ? "" : null }, h("p", { class: "cap", "aria-hidden": "true", text: String(i + 1) }), rowsNow.map((p) => {
      const on = now && p === part, list = val[i][p];
      return h("button", { type: "button", class: "line", "data-part": p, "data-bar": i, "aria-pressed": String(on), on: { click: () => choose(i, p, true) } },
        h("small", null, h("span", { class: "sr-only", text: `Bar ${i + 1} ` }), LABEL[p]), h("span", { class: "entries", "data-many": list.length > 8 ? "more" : list.length > 4 ? "" : null }, list.length ? list.map((v) => h("span", null, face(p, v))) : h("span", { class: "sr-only", text: "empty" }), on && h("i", { class: "caret", "aria-hidden": "true" })));
    })),
  });
  function choose(bar, p, focus = false) { part = p; nav.go(bar); if (focus) nav.bars.querySelector(`[data-bar="${nav.bar}"][data-part="${p}"]`)?.focus({ preventScroll: true }); }

  /* ── changing what is written ── */
  const line = () => val[nav.bar][part];
  const remember = () => { history.push({ val: val.map(copy), secs: secs.map((s) => ({ ...s })), bar: nav.bar, part }); if (history.length > 100) history.shift(); };
  const notify = () => onChange(val.map(copy), secs.map((s) => ({ ...s })));
  function change(fn) {
    remember();
    fn();
    err.textContent = "";
    nav.paint();
    said.replaceChildren(`Bar ${nav.bar + 1}, ${LABEL[part].toLowerCase()}: `, ...(line().length ? line().flatMap((v) => [face(part, v), " "]) : ["empty"]));
    notify();
  }
  const add = (v) => { if (line().length < MOST) change(() => line().push(v)); };
  const bend = (sign) => { if (part !== "chords" && line().length) change(() => { const was = line().pop(), bare = was.replace(/^[b#]/, ""); line().push(was === sign + bare ? bare : sign + bare); }); };
  const back = () => { if (line().length) change(() => line().pop()); };
  const clearBar = () => { if (parts.some((p) => val[nav.bar][p].length)) change(() => { for (const p of parts) val[nav.bar][p] = []; }); };
  function undo() { const was = history.pop(); if (!was) return; ({ val, secs, part } = was); nav.go(was.bar); notify(); }

  /* ── the keys: numbers for a line, numerals for the chords ── */
  let drawn = "";
  const ends = () => [key("Undo", { run: undo, name: "Undo the last change" }), key("Clear bar", { run: clearBar })];
  function keys() {
    const kind = part === "chords" ? mode : "numbers";
    if (kind === drawn) return;
    drawn = kind;
    write.dataset.kind = kind;
    if (part !== "chords") {
      write.replaceChildren(bed(7, [..."1234567"].map((n) => key(big(n), { run: () => add(n), data: { key: n } })), "nums low"),
        bed(4, [key(big("♭"), { name: "flat", run: () => bend("b"), data: { key: "b" } }), key(big("♯"), { name: "sharp", run: () => bend("#"), data: { key: "#" } }), ...ends()], "row2"));
      return;
    }
    const { usual, rest } = chordKeys(mode), one = (v) => key(h("b", null, numeralFace(v)), { run: () => add(v), data: { key: v } });
    write.replaceChildren(bed(usual.length, usual.map(one), "letters romans low"), bed(5, [...rest.map(one), ...ends()], "row2"));
  }
  const pedal = () => screen.setPedal(nav.bar < total() - 1 ? { label: "Next bar", go: true, run: () => nav.go(nav.bar + 1) } : { label: last.label, go: true, run: () => last.run(val.map(copy)) });

  function typed(e) {
    if (covered || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !nav.bars.offsetParent || !nav.bars.isConnected || e.target.closest?.(FIELD)) return;
    const at = rowsNow.indexOf(part), rowBy = { ArrowUp: -1, ArrowDown: 1 }[e.key], barBy = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (/^[1-7]$/.test(e.key)) add(part === "chords" ? chordsInKey("C", mode)[+e.key - 1].numeral : e.key);
    else if (e.key === "b" || e.key === "#") bend(e.key);
    else if (e.key === "Backspace") back();
    else if (rowBy) choose(nav.bar, rowsNow[Math.max(0, Math.min(rowsNow.length - 1, at + rowBy))], true);
    else if (barBy && !e.target.closest?.("[role=slider], input")) choose(nav.bar + barBy, part, true);
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  document.addEventListener("keydown", typed, true);

  /** Sections of a song of the person's own: their names, how long they are, one more or one fewer. */
  function resize(fn) {
    remember();
    // Each section keeps its own bars when another one grows or shrinks.
    let at = 0;
    const chunks = secs.map((s) => val.slice(at, (at += s.bars)));
    fn(secs, chunks);
    val = secs.flatMap((s, k) => Array.from({ length: s.bars }, (_, i) => chunks[k]?.[i] ?? emptyBar()));
    nav.bar = Math.min(nav.bar, total() - 1);
    notify();
  }
  const freeName = () => [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((c) => !secs.some((s) => s.name === c)) ?? String(secs.length + 1);

  screen.show({
    top, stage: [head, nav.where, nav.over, nav.bars, h("div", { class: "pad" }, err, said)], keys: [h("div", { class: "sounds" }, sounds(nav)), write], focus: "heading",
    pedal: null, stud: false, gestures: { tap: false, left: () => nav.go(nav.bar + 1), right: () => nav.go(nav.bar - 1) },
  });
  nav.go(0);

  return {
    nav, err,
    value: () => val.map(copy),
    get sections() { return secs.map((s) => ({ ...s })); },
    resize, freeName, MAX_BARS,
    rename(k, name) { remember(); secs[k].name = name; nav.paint(); notify(); },
    setMode(next) { mode = next; drawn = ""; keys(); },
    /** While something else stands on the stage, letters and numbers belong to it. */
    set covered(on) { covered = on; if (!on) { nav.paint(); pedal(); } },
    destroy: () => document.removeEventListener("keydown", typed, true),
  };
}

/** One marked bar: each row as it was, and under it a tick or what was written instead. */
function markedBar(result, parts, i, now, first) {
  const bar = result.bars[i], rowsNow = ORDER.filter((p) => parts.includes(p)), widest = Math.max(1, ...rowsNow.map((p) => bar[p].length));
  let named = false;
  const cell = (p, m, span) => (m.given === null ? h("td", { colspan: span, "data-none": "" }, h("span", { "aria-hidden": "true", text: "–" }), h("span", { class: "sr-only", text: "nothing written" }))
    : m.right ? h("td", { colspan: span, "data-ok": "" }, icon("tick"), h("span", { class: "sr-only" }, face(p, m.given), ", right")) : h("td", { colspan: span }, say(plain(p, m.given)), h("span", { class: "sr-only", text: m.wanted === null ? ", extra" : ", not right" })));
  const spans = (n) => Array.from({ length: n }, (_, k) => String(Math.floor(((k + 1) * widest) / n) - Math.floor((k * widest) / n)));
  return h("table", { class: "bar", "data-now": now ? "" : null, "data-first": first ? "" : null, "data-many": widest > 8 ? "more" : widest > 5 ? "" : null }, h("caption", null, h("span", { class: "sr-only", text: "Bar " }), String(i + 1)), h("tbody", null, rowsNow.flatMap((p) => {
    const list = bar[p], at = spans(list.length), label = named ? { class: "sr-only" } : null;
    if (!list.length) return [h("tr", { "data-part": p }, h("th", { scope: "row", text: LABEL[p] }), h("td", { colspan: String(widest), "data-none": "", text: "–" }))];
    named = true;
    return [h("tr", { "data-part": p }, h("th", { scope: "row", text: LABEL[p] }), list.map((m, k) => (m.wanted === null ? h("td", { colspan: at[k], "data-extra": "", text: "extra" }) : h("td", { colspan: at[k] }, face(p, m.wanted))))),
      h("tr", { "data-yours": "" }, h("th", { scope: "row" }, h("span", label, "yours")), list.map((m, k) => cell(p, m, at[k])))];
  })));
}

/**
 * Reading back a chart that has been marked: one thing to hear again, and the bars.
 * @param {{ result, parts, sections, top?, sounds(nav, finding): Node[], onEnd(): void, more?: Node }} o
 */
export function markedChart(screen, { result, parts, sections, top, sounds, onEnd }) {
  const finding = findingOf(result.bars, parts);
  const nav = opener(screen, { sections: () => sections, rows: (i, now, first) => markedBar(result, parts, i, now, first), draw: () => screen.setPedal(nav.bar < nav.total - 1 ? { label: "Next bar", go: true, run: () => nav.go(nav.bar + 1) } : { label: "Done", go: true, run: onEnd }) });
  const head = ask(finding.text, finding.more && h("p", { class: "q" }, finding.more));
  head.classList.add("ch");
  head.removeAttribute("data-big");
  nav.bar = finding.bar;
  screen.show({ top, stage: [head, nav.where, nav.over, nav.bars], keys: sounds(nav, finding), pedal: null, stud: false, gestures: { tap: false, left: () => nav.go(nav.bar + 1), right: () => nav.go(nav.bar - 1) }, say: finding.text });
  nav.go(nav.bar);
  const arrows = (e) => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.altKey && nav.bars.offsetParent) { e.preventDefault(); nav.go(nav.bar + by); } };
  document.addEventListener("keydown", arrows);
  return () => document.removeEventListener("keydown", arrows);
}

const ROUTINE = [["listen", "listen three times"], ["beat", "tap the beat"], ["home", "hum home"], ["melody", "write the melody in numbers"], ["bass", "write the bass in numbers"], ["chords", "write the chords in numerals"], ["instrument", "play it on your instrument"]];
/** How to go about it, a step at a time. Ticking one shows the next; the words open the whole list. */
export function routineLine(screen, parts, done = [], onChange = () => {}) {
  const ticked = new Set(done), steps = ROUTINE.filter(([id]) => !["bass", "chords"].includes(id) || parts.includes(id)), el = h("div", { class: "pad routine" });
  const set = (id, on) => { if (on) ticked.add(id); else ticked.delete(id); onChange([...ticked]); draw(); };
  const box = ([id, text], label) => h("input", { type: "checkbox", checked: ticked.has(id), "aria-label": label ? null : upper(text), on: { change: (e) => set(id, e.target.checked) } });
  function all() { screen.cover([h("div", { class: "pad say" }, h("h1", { text: "One way to go about it" }), h("div", null, steps.map((s) => h("label", { class: "check" }, box(s, true), h("span", { text: upper(s[1]) })))))], { alone: true }); }
  function draw() {
    const next = steps.find(([id]) => !ticked.has(id));
    // Once every step is done the line makes room for the chart.
    el.replaceChildren(h("h1", { class: "sr-only", text: "Write the song down" }), next ? h("div", { class: "check" }, box(next), h("button", { type: "button", class: "term", text: `${ticked.size ? "Then" : "First"}, ${next[1]}`, on: { click: all } })) : "");
  }
  draw();
  return el;
}

/** Keys that play a stretch of a song the app wrote. play(from, to, { speed, onEnd }) gives a handle or null. */
function songKeys(play, { bars, barSeconds }) {
  let handle = null, turn = 0, playing = null, slow = false, loop = false;
  const off = () => { turn++; handle?.stop(); handle = null; playing?.setAttribute("aria-pressed", "false"); playing = null; };
  async function run(span, el) {
    off();
    const mine = turn;
    playing = el;
    el.setAttribute("aria-pressed", "true");
    const go = async () => {
      const got = await play(...span, { speed: slow ? SLOW : 1, onEnd: () => { if (mine !== turn) return; if (loop) go(); else off(); } });
      if (mine !== turn) { got?.stop(); return; }
      if (got) handle = got; else off();
    };
    await go();
  }
  const span = (first, count) => [first * barSeconds, Math.min(bars, first + count) * barSeconds];
  const stretch = (label, at, name) => key(label, { pressed: false, name, run: (el) => (playing === el ? off() : run(at(), el)) });
  const toggle = (label, flip) => key(label, { pressed: false, run: (el) => el.setAttribute("aria-pressed", String(flip())) });
  return {
    off, stretch, span,
    keys: (nav) => bed(5, [stretch("This bar", () => span(nav.bar, 1)), stretch("Two bars", () => span(Math.min(nav.bar, Math.max(0, bars - 2)), 2)), stretch("All", () => span(0, bars), "The whole song"), toggle("Slower", () => (slow = !slow)), toggle("Loop", () => (loop = !loop))], "row2"),
  };
}

/**
 * A song the app wrote: heard in pieces, written down, marked, and read back.
 * @param {{ top?, head?: Node[], value?: object[], routine?: string[], checked?: boolean, onChange?(bars): void, onRoutine?(done): void,
 *   onMarked?(value, result): void, onEnd(): void, again?: { label, run } }} o
 *   head: something to say over the chart. checked: it opens marked, and isn't counted again
 */
export function songChart(screen, ctx, question, { top, head = [], value = [], routine = [], checked = false, onChange, onRoutine, onMarked = () => {}, onEnd, again = null }) {
  const pub = publicPart(question), { parts, bars, sections, mode, barSeconds } = pub.input, { key: root } = pub.show, drill = drillOf("dictation"), began = performance.now();
  const play = (events) => async (from, to, { speed = 1, onEnd: ended } = {}) => ctx.sound.play(slice(events, from, to, speed), { seconds: (to - from) / speed, onEnd: ended });
  const song = songKeys(play(question.sound.events), { bars, barSeconds });
  let off = null, editor = null;
  function read(given, result) {
    const mine = songKeys(play(chartEvents(given, { key: root, barSeconds })), { bars, barSeconds }), stopAll = () => { song.off(); mine.off(); };
    const hear = (fn) => (el) => { stopAll(); fn(el); };
    editor?.destroy();
    editor = null;
    stopAll();
    off = markedChart(screen, {
      result, parts, sections, onEnd: () => { stopAll(); onEnd(); },
      sounds(nav, finding) {
        const one = (events) => key("", { run: hear(() => ctx.sound.play(events)) });
        const pair = finding.pair && (() => { const el = one(pairEvents(finding.part, finding.pair, root)); el.replaceChildren(say(`Hear ${plain(finding.part, finding.pair[0])}, then\u00a0${plain(finding.part, finding.pair[1])}`)); return el; })();
        const first = [key("Hear the song", { run: hear(() => play(question.sound.events)(...song.span(nav.bar, 1))) }), key("Hear yours", { run: hear(() => play(chartEvents(given, { key: root, barSeconds }))(...song.span(nav.bar, 1))) }), pair].filter(Boolean);
        const alone = parts.length > 1 ? parts.map((p) => key(`${p === "chords" ? "Chords" : LABEL[p]} alone`, { run: hear(() => ctx.sound.play(drill.partEvents(question, [p]).events)) })) : [];
        const under = [...alone, again && key(again.label, { run: () => { stopAll(); again.run(); } })].filter(Boolean);
        return [bed(first.length, first, "low"), under.length ? bed(under.length, under, "row2") : null];
      },
    });
  }
  if (checked) read(value, drill.grade(question, value));
  else {
    editor = chartEditor(screen, {
      bars, sections, parts, mode, value, top, head: h("div", null, head, routineLine(screen, parts, routine, onRoutine)), sounds: (nav) => [song.keys(nav)], onChange: (v) => onChange?.(v),
      last: { label: "Check", run(given) {
        if (!given.some((bar) => parts.some((p) => bar[p].length))) { editor.err.textContent = "Nothing is written yet. Start with the melody of bar 1."; return; }
        const result = { ...drill.grade(question, given), ms: Math.round(performance.now() - began) };
        onMarked(given, result);
        read(given, result);
      } },
    });
  }
  return () => { song.off(); off?.(); editor?.destroy(); ctx.sound.stopAll(); };
}
