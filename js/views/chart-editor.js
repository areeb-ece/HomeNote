// The chart editor: bars with a line each for melody, bass and chords, and a keypad that types
// into one line at a time. Used by the Song lab and as the answer input of the dictation drill.
import { h, icon, noteText, plainMusic } from "../ui.js";
import { showNumeral, sayNumeral, chordsInKey, chordKeys } from "../lib/numeral.js";

const LABEL = { melody: "Melody", bass: "Bass", chords: "Chords" };
const NUMBERS = ["1", "2", "3", "4", "5", "6", "7"];
const MOST = 16, MAX_BARS = 64;
const AIR = 8; // px kept clear around the bar being written
const TEXT_FIELD = "input:not([type=button], [type=checkbox], [type=radio]), textarea, select, [contenteditable]:not([contenteditable=false])";
const diatonic = (mode) => chordsInKey("C", mode).map((c) => c.numeral);

const drawn = (text) => noteText(plainMusic(text));
/** One entry as drawn and as said. */
function entryText(part, value) {
  if (part !== "chords") return [drawn(value)];
  return [h("span", { "aria-hidden": "true" }, showNumeral(value).map((p) => (p.sup ? h("sup", null, drawn(p.text)) : drawn(p.text)))),
    h("span", { class: "sr-only", text: sayNumeral(value) })];
}

/**
 * @param {{ bars: number, sections?: { name: string, bars: number }[], parts: string[], mode?: string,
 *   value?: object[], onChange?(value: object[], sections: object[]): void, playBar?: ((i: number) => void)|null,
 *   editableSections?: boolean }} o
 */
export function chartEditor({ bars, sections, parts, mode = "major", value = [], onChange = () => {}, playBar = null, editableSections = false }) {
  let secs = (sections?.length ? sections : [{ name: "A", bars }]).map((s) => ({ name: s.name, bars: s.bars }));
  const total = () => secs.reduce((n, s) => n + s.bars, 0);
  const emptyBar = () => ({ melody: [], bass: [], chords: [] });
  const copy = (b) => ({ melody: [...(b?.melody ?? [])], bass: [...(b?.bass ?? [])], chords: [...(b?.chords ?? [])] });
  let val = Array.from({ length: total() }, (_, i) => copy(value[i]));
  let sel = { bar: 0, part: parts[0] }, locked = false, marks = null, more = false;
  const history = [];
  let lines = [], boxes = [];

  const body = h("div", { class: "chart-sections" });
  const mixed = h("div", { class: "chart-mixed" });
  const said = h("p", { class: "sr-only", role: "status" });
  const keys = h("div", { class: "chart-keys" });
  const moves = h("div", { class: "chart-moves" });
  const hint = h("p", { class: "chart-hint", text: "♭ and ♯ change the last number." });
  const pad = h("div", { class: "chart-pad", role: "group" }, keys, moves);
  const el = h("div", { class: "chart" }, body, mixed, pad, said);

  const press = (label, run, props = {}) => h("button", { type: "button", class: "sd-btn", ...props, on: { click: () => run() } }, label);

  /* ── changing what is written ── */
  const notify = () => onChange(val.map(copy), secs.map((s) => ({ ...s })));
  const remember = () => { history.push({ val: val.map(copy), secs: secs.map((s) => ({ ...s })), sel: { ...sel } }); if (history.length > 100) history.shift(); };
  const line = () => val[sel.bar][sel.part];
  function change(fn) {
    if (locked) return;
    remember();
    fn();
    paint(sel.bar);
    clearOfPad();
    said.replaceChildren(`Bar ${sel.bar + 1}, ${LABEL[sel.part].toLowerCase()}: `, ...(line().length ? line().flatMap((v) => [...entryText(sel.part, v), " "]) : ["empty"]));
    notify();
  }
  const add = (v) => { if (line().length < MOST) change(() => line().push(v)); };
  const remove = () => { if (line().length) change(() => line().pop()); };
  function bend(sign) {
    if (sel.part === "chords" || !line().length) return;
    change(() => {
      const last = line().pop(), plain = last.replace(/^[b#]/, "");
      line().push(last === sign + plain ? plain : sign + plain);
    });
  }
  function clearBar() {
    if (parts.some((p) => val[sel.bar][p].length)) change(() => { for (const p of parts) val[sel.bar][p] = []; });
  }
  function undo() {
    const was = history.pop();
    if (!was || locked) return;
    const rebuild = JSON.stringify(was.secs) !== JSON.stringify(secs);
    ({ val, secs, sel } = was);
    if (rebuild) build(); else val.forEach((_, i) => paint(i));
    select(sel.bar, sel.part);
    notify();
  }

  /* ── choosing a line ── */
  function select(bar, part, { focus = false, scroll = false } = {}) {
    sel = { bar: Math.max(0, Math.min(total() - 1, bar)), part };
    lines.forEach((row, i) => { for (const [p, b] of Object.entries(row)) b.setAttribute("aria-pressed", String(!locked && i === sel.bar && p === sel.part)); });
    pad.setAttribute("aria-label", `Keypad for bar ${sel.bar + 1}, ${LABEL[sel.part].toLowerCase()}`);
    drawKeys();
    const target = lines[sel.bar]?.[sel.part];
    if (focus) target?.focus({ preventScroll: true });
    if (scroll || focus) clearOfPad();
  }
  /** The keypad sticks to the bottom of the window, so the bar has to stop above it, also when its notes take another row. */
  function clearOfPad() {
    el.style.setProperty("--pad-space", `${pad.offsetHeight}px`);
    if (!boxes[sel.bar]) return;
    // Measured, because some browsers' scrollIntoView does nothing for a bar that is on screen behind the keypad.
    const floor = pad.getBoundingClientRect().top - AIR, whole = boxes[sel.bar].getBoundingClientRect();
    // In a window too low for the whole bar, the line being written is what has to show.
    const { top, bottom } = whole.height <= floor - AIR ? whole : lines[sel.bar][sel.part].getBoundingClientRect();
    if (bottom > floor) scrollBy(0, bottom - floor); else if (top < AIR) scrollBy(0, top - AIR);
  }

  let drawnKeys = "";
  function drawKeys() {
    const chords = sel.part === "chords", now = `${chords ? mode : "numbers"}:${more}`;
    hint.hidden = chords;
    if (now === drawnKeys) return;
    drawnKeys = now;
    keys.dataset.kind = chords ? "chords" : "numbers";
    const key = (part, v) => press(entryText(part, v), () => add(v), { class: "answer-key", "data-key": v });
    if (!chords) {
      keys.replaceChildren(...NUMBERS.map((n) => key(sel.part, n)),
        press(drawn("♭"), () => bend("b"), { class: "answer-key", "data-key": "b", "aria-label": "Flat the last number" }),
        press(drawn("♯"), () => bend("#"), { class: "answer-key", "data-key": "#", "aria-label": "Sharp the last number" }));
      return;
    }
    const { usual, rest: list } = chordKeys(mode);
    const extra = press("More", () => { more = !more; drawKeys(); keys.querySelector("[data-more]").focus(); }, { class: "answer-key", "data-more": "", "aria-expanded": String(more) });
    keys.replaceChildren(...usual.map((n) => key("chords", n)), extra, ...(more ? list.map((n) => key("chords", n)) : []));
  }
  // A click or tap on a key leaves the focus on the line, so Enter still goes to the next bar.
  pad.addEventListener("mousedown", (e) => e.preventDefault());
  const step = (by) => select(sel.bar + by, sel.part, { scroll: true });
  moves.append(press(icon("prev"), () => step(-1), { "aria-label": "Previous bar" }), press(icon("next"), () => step(1), { "aria-label": "Next bar" }),
    press("Undo last", undo), press("Clear bar", clearBar), hint);

  /* ── drawing the bars ── */
  function paintLine(i, part) {
    const b = lines[i][part], slot = b.querySelector(".chart-entries");
    const marked = marks?.[i]?.[part];
    if (marked) {
      slot.replaceChildren(...marked.map(markEntry(part)));
      if (!marked.length) slot.replaceChildren(h("span", { class: "sr-only", text: "nothing to write" }));
      return;
    }
    const list = val[i][part];
    slot.replaceChildren(...(list.length ? list.map((v) => h("span", { class: "chart-entry" }, entryText(part, v))) : [h("span", { class: "sr-only", text: "empty" })]));
  }
  const paint = (i) => { for (const p of parts) paintLine(i, p); };
  const markEntry = (part) => ({ wanted, given, right }) => {
    if (right) return h("span", { class: "chart-entry", "data-mark": "right" }, entryText(part, given), icon("check"), h("span", { class: "sr-only", text: ", right" }));
    if (wanted == null) return h("span", { class: "chart-entry", "data-mark": "wrong", "data-kind": "extra" }, h("s", null, entryText(part, given)), icon("close"), h("small", { text: "extra" }));
    if (given == null) return h("span", { class: "chart-entry", "data-mark": "wrong", "data-kind": "missed" }, entryText(part, wanted), icon("close"), h("small", { text: "missed" }));
    return h("span", { class: "chart-entry", "data-mark": "wrong", "data-kind": "wrong" }, entryText(part, given), icon("close"), h("small", null, "was ", entryText(part, wanted)));
  };

  function barBox(i) {
    const row = {};
    const head = h("div", { class: "chart-bar-head" }, h("span", { class: "chart-number", "aria-hidden": "true", text: String(i + 1) }),
      playBar ? press(icon("play"), () => playBar(i), { class: "sd-btn sd-ghost sd-icon", "data-play": "", "aria-label": `Play bar ${i + 1}` }) : null);
    const box = h("div", { class: "chart-bar", role: "group", "aria-label": `Bar ${i + 1}` }, head);
    for (const part of parts) {
      const b = h("button", { type: "button", class: "chart-line", "data-part": part, "data-bar": String(i), "aria-pressed": "false" },
        h("span", { class: "chart-part" }, h("span", { class: "sr-only", text: `Bar ${i + 1} ` }), LABEL[part]), h("span", { class: "chart-entries" }));
      b.addEventListener("click", () => { if (!locked) select(i, part, { scroll: true }); });
      b.addEventListener("focus", () => { if (!locked && (sel.bar !== i || sel.part !== part)) select(i, part); });
      row[part] = b;
      box.append(b);
    }
    lines[i] = row;
    boxes[i] = box;
    return box;
  }

  function resize(change_) {
    if (locked) return;
    remember();
    // Each section keeps its own bars when another one grows or shrinks.
    let at = 0;
    const chunks = secs.map((s) => val.slice(at, (at += s.bars)));
    change_(secs, chunks);
    val = secs.flatMap((s, k) => Array.from({ length: s.bars }, (_, i) => chunks[k]?.[i] ?? emptyBar()));
    build();
    select(sel.bar, sel.part);
    notify();
  }
  const freeName = () => [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((c) => !secs.some((s) => s.name === c)) ?? String(secs.length + 1);
  function sectionHead(s, k) {
    if (!editableSections) return h("h3", { text: `Section ${s.name}` });
    const name = h("input", { type: "text", class: "sd-input sd-small chart-name", value: s.name, maxlength: "20", "aria-label": `Name of section ${k + 1}` });
    name.addEventListener("change", () => { remember(); secs[k].name = name.value.trim() || secs[k].name; name.value = secs[k].name; notify(); });
    const set = (by) => () => { resize((list) => { list[k].bars = Math.max(1, Math.min(MAX_BARS, list[k].bars + by)); }); body.querySelectorAll(".chart-head")[k]?.querySelector(`[data-by="${by}"]`)?.focus(); };
    return h("div", { class: "chart-head" }, h("span", { class: "chart-word", text: "Section" }), name,
      h("span", { class: "chart-count" },
        press(icon("minus"), set(-1), { class: "sd-btn sd-icon", "data-by": "-1", "aria-label": `One bar fewer in section ${s.name}` }),
        h("output", { text: `${s.bars} ${s.bars === 1 ? "bar" : "bars"}` }),
        press(icon("plus"), set(1), { class: "sd-btn sd-icon", "data-by": "1", "aria-label": `One bar more in section ${s.name}` })),
      secs.length > 1 ? press("Remove", () => resize((list, chunks) => { list.splice(k, 1); chunks.splice(k, 1); }), { class: "sd-btn sd-ghost", "aria-label": `Remove section ${s.name}` }) : null);
  }
  function build() {
    lines = [];
    boxes = [];
    let at = 0;
    body.replaceChildren(...secs.map((s, k) => {
      const from = at;
      at += s.bars;
      return h("section", { class: "chart-section" }, sectionHead(s, k), h("div", { class: "chart-grid" }, Array.from({ length: s.bars }, (_, i) => barBox(from + i))));
    }));
    if (editableSections && !locked) body.append(press("Add a section", () => resize((list) => list.push({ name: freeName(), bars: 4 })), { class: "sd-btn chart-add" }));
    val.forEach((_, i) => paint(i));
  }

  /* ── the keyboard ── */
  function keydown(e) {
    if (locked || !el.isConnected || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
    const t = e.target, onPage = t === document.body || t.id === "view";
    // Keys belong to the chart when the focus is in it, beside it, or nowhere in particular.
    if (!(onPage || el.contains(t) || t.closest?.('[data-input="chart"]')) || t.closest?.(TEXT_FIELD)) return;
    const onLine = !!t.closest?.(".chart-line");
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (/^[1-7]$/.test(e.key)) add(sel.part === "chords" ? diatonic(mode)[+e.key - 1] : e.key);
    else if (e.key === "b" || e.key === "#") bend(e.key);
    else if (e.key === "Backspace") remove();
    else if (arrow && (onPage || el.contains(t))) {
      const p = Math.max(0, Math.min(parts.length - 1, parts.indexOf(sel.part) + arrow[1]));
      select(sel.bar + arrow[0], parts[p], { focus: true });
    } else if (e.key === "Enter" && (onLine || onPage)) select(sel.bar + 1, sel.part, { focus: true });
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  document.addEventListener("keydown", keydown, true);

  function lock() {
    locked = true;
    pad.remove();
    el.querySelector(".chart-add")?.remove();
    for (const row of lines) for (const b of Object.values(row)) { b.setAttribute("aria-disabled", "true"); b.setAttribute("aria-pressed", "false"); }
    for (const x of body.querySelectorAll(".chart-head :is(button, input)")) x.disabled = true;
  }
  function mark(result) {
    marks = result.bars;
    lock();
    val.forEach((_, i) => paint(i));
    const pairs = new Map();
    marks.forEach((bar, i) => {
      for (const part of parts) for (const m of bar[part]) {
        if (m.right) continue;
        const id = `${part}|${m.wanted}|${m.given}`;
        if (!pairs.has(id)) pairs.set(id, { part, wanted: m.wanted, given: m.given, bars: [], n: 0 });
        const pair = pairs.get(id);
        pair.n++;
        if (!pair.bars.includes(i + 1)) pair.bars.push(i + 1);
      }
    });
    if (!pairs.size) { mixed.replaceChildren(); return; }
    mixed.replaceChildren(h("h3", { text: "What was mixed up" }), h("ul", { class: "chart-pairs" }, [...pairs.values()].map(({ part, wanted, given, bars: where, n }) => h("li", null,
      h("b", { text: `${LABEL[part]}: ` }),
      wanted == null ? ["you wrote ", entryText(part, given), " where nothing was played"] : ["it was ", entryText(part, wanted), ", you wrote ", given == null ? "nothing" : entryText(part, given)],
      `, ${where.length === 1 ? "bar" : "bars"} ${where.join(", ")}`, n > where.length ? ` (${n} times)` : ""))));
  }

  build();
  select(0, parts[0]);

  return {
    el,
    value: () => val.map(copy),
    sections: () => secs.map((s) => ({ ...s })),
    /** The bar the keypad is on, from 0. */
    bar: () => sel.bar,
    setMode(next) { if (next !== mode) { mode = next; more = false; drawKeys(); } },
    mark,
    lock,
    focusBar: (i) => select(i, sel.part, { focus: true }),
    destroy: () => document.removeEventListener("keydown", keydown, true),
  };
}
