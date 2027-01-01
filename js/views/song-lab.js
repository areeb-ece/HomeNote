// The Song lab: write down the person's own song, or a practice song the app wrote and can mark.
import { h, icon, rovingRadios, plainMusic } from "../ui.js";
import { say } from "./bits.js";
import theory from "../lib/content/theory.js";
import { drillOf, makeQuestion } from "../lib/drills/index.js";
import { publicPart } from "../lib/drills/contract.js";
import { recordAnswer } from "../lib/session/review.js";
import { chart as chartInput, routineList, slice } from "./inputs/chart.js";
import { chartEditor } from "./chart-editor.js";
import { songPlayer, clock } from "./song-file.js";

const PARTS = ["melody", "bass", "chords"];
/** Bass and chords join after week 9, minor songs in week 14, the harder levels later still. */
const BASS_FROM = 10, MINOR_FROM = 14, LEVEL_FROM = { 1: 1, 2: 14, 3: 22 };
const partsFor = (week) => (week >= BASS_FROM ? PARTS : ["melody"]);
const NEW_SECTIONS = [{ name: "A", bars: 8 }];
const emptyBars = (n) => Array.from({ length: n }, () => ({ melody: [], bass: [], chords: [] }));
const newId = () => `c${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
const written = (c) => c.bars.some((b) => PARTS.some((p) => b[p].length));
// A file picked on one screen and opened on the next. It can't be stored, so it lives only here.
let picked = null;

function chartsOf(ctx) {
  const charts = () => ctx.store.state.saved.charts;
  return {
    charts,
    get: (id) => charts().find((c) => c.id === id),
    set: (list) => ctx.store.patch("saved", { charts: list }),
    save(chart) { this.set(charts().some((c) => c.id === chart.id) ? charts().map((c) => (c.id === chart.id ? chart : c)) : [...charts(), chart]); },
  };
}
const blank = (saved, more) => ({ id: newId(), title: "", at: Date.now(), week: saved.position.week, key: "", mode: "major", routine: [], sections: NEW_SECTIONS.map((s) => ({ ...s })), bars: emptyBars(8), file: null, grid: null, song: null, ...more });
const back = () => h("a", { class: "sd-btn sd-small sd-ghost song-back", href: "#/song" }, icon("prev"), "Song lab");

/* ── the front of the lab ── */
function filePicker(label, onFile, cls = "sd-btn") {
  const input = h("input", { type: "file", accept: "audio/*", hidden: true });
  input.addEventListener("change", () => { if (input.files[0]) onFile(input.files[0]); input.value = ""; });
  return [h("button", { type: "button", class: cls, on: { click: () => input.click() } }, icon("note"), label), input];
}
/** A removal takes two presses, since the chart can't be got back. */
function removeButton(name, run) {
  let sure = false;
  const b = h("button", { type: "button", class: "sd-btn sd-ghost", "aria-label": `Remove ${name}`, text: "Remove" });
  b.addEventListener("click", () => {
    if (sure) { run(); return; }
    sure = true;
    b.textContent = "Remove it?";
    b.setAttribute("aria-label", `Press again to remove ${name}`);
  });
  b.addEventListener("blur", () => { sure = false; b.textContent = "Remove"; b.setAttribute("aria-label", `Remove ${name}`); });
  return b;
}
function segmented(label, options, start, { onPick, hint } = {}) {
  const group = h("div", { class: "sd-seg", role: "radiogroup", "aria-label": label });
  let value = start;
  for (const [v, text, why] of options) {
    const b = h("button", { type: "button", role: "radio", "aria-checked": String(v === value), disabled: !!why, title: why || null, text });
    b.addEventListener("click", () => { value = v; for (const o of group.children) o.setAttribute("aria-checked", String(o === b)); onPick?.(v); });
    group.append(b);
  }
  rovingRadios(group);
  const note = hint ? h("p", { class: "sd-hint", text: hint }) : null;
  return { el: h("div", { class: "song-choice" }, h("span", { class: "sd-label", "aria-hidden": "true", text: label }), group, note), get value() { return value; } };
}

function front(el, ctx) {
  const db = chartsOf(ctx), { saved } = ctx.store.state, { week } = saved.position;
  const root = h("div", { class: "stack" });
  el.append(h("h1", { text: "Song lab" }), root);

  function open(file) {
    const known = db.charts().find((c) => c.file && c.file.name === file.name && c.file.size === file.size);
    const id = known?.id ?? newId();
    picked = { id, file, isNew: !known };
    ctx.go("song", { id });
  }
  const start = (params) => another(ctx, params);

  function chartList(list, name, meta) {
    return h("ul", { class: "song-list" }, list.map((c) => h("li", null,
      h("a", { class: "sd-card", href: `#/song/${encodeURIComponent(c.id)}` }, h("b", { class: "sd-card-title", text: name(c) }), h("span", { class: "sd-card-meta" }, say(meta(c)))),
      removeButton(name(c), () => { db.set(db.charts().filter((o) => o.id !== c.id)); draw(); }))));
  }

  // The harder levels can be opened early; the line under them says when the course gets there.
  const later = [2, 3].filter((n) => week < LEVEL_FROM[n]).map((n) => `level ${n} is from week ${LEVEL_FROM[n]}`).join(", ");
  const level = segmented("Level", [1, 2, 3].map((n) => [n, String(n)]), 1, { hint: later && `${later[0].toUpperCase()}${later.slice(1)}.` });
  const length = segmented("Bars", [4, 8, 16].map((n) => [n, String(n)]), 4);
  const early = week < MINOR_FROM ? `Minor songs start in week ${MINOR_FROM}.` : "";
  const mode = segmented("Mode", [["major", "Major"], ["minor", "Minor", early]], "major", { hint: early });
  const begin = h("button", { type: "button", class: "sd-btn sd-primary", text: "Start", on: { click: () => start({ mode: mode.value, bars: length.value, level: level.value, parts: partsFor(week) }) } });

  function cues() {
    const list = current().ref.cues;
    const setCues = (next) => { ctx.store.patch("saved", { ref: { ...current().ref, cues: next } }); draw(); };
    const title = h("input", { type: "text", class: "sd-input", maxlength: "60" });
    const note = h("select", { class: "sd-select" }, ["E", "A", "C"].map((n) => h("option", { value: n, text: n })));
    const form = h("form", { class: "song-cue" },
      h("label", { class: "sd-field" }, h("span", { class: "sd-label", text: "Song" }), title),
      h("label", { class: "sd-field" }, h("span", { class: "sd-label", text: "First note" }), note),
      h("button", { type: "submit", class: "sd-btn", text: "Add" }));
    // The page's policy allows no form to be sent; this one only adds to the list.
    form.addEventListener("submit", (e) => { e.preventDefault(); const text = title.value.trim(); if (text) setCues([...current().ref.cues, { title: text, note: note.value }]); });
    return h("section", { class: "panel" }, h("h2", { text: "Songs you start on the right note" }),
      h("p", { text: "Sing the opening of a song you know well, before hearing it, then check the first note here." }),
      list.length ? h("ul", { class: "song-list" }, list.map((c, i) => h("li", null,
        h("span", { class: "song-cue-name" }, h("b", { text: c.title }), ", starts on ", say(c.note)),
        removeButton(c.title, () => setCues(current().ref.cues.filter((_, k) => k !== i)))))) : null,
      form);
  }
  const current = () => ctx.store.state.saved;

  function draw() {
    const mine = db.charts().filter((c) => c.file), half = db.charts().filter((c) => c.song && !c.checked && written(c));
    root.replaceChildren(
      h("section", { class: "panel" }, h("h2", { text: "Your song" }),
        h("p", { text: "Loop and slow a file of your own, and chart it. It stays in this tab: nothing is uploaded or kept, only your chart." }),
        h("div", { class: "actions" }, filePicker("Choose an audio file", open, "sd-btn sd-primary")),
        mine.length ? chartList(mine, (c) => c.title, (c) => clock(c.file.length)) : null),
      h("section", { class: "panel" }, h("h2", { text: "Practice songs" }),
        h("p", { text: "The app writes a short song, you write it down, and it marks your chart." }),
        level.el, length.el, mode.el, h("div", { class: "actions" }, begin),
        half.length ? [h("h3", { text: "Not finished" }), chartList(half, (c) => `Level ${c.song.params.level}, ${c.bars.length} bars, ${c.mode}`, (c) => `In ${c.key} ${c.mode}`)] : null),
      cues());
  }
  draw();
  return () => {};
}

/* ── a practice song ── */
/** A new song to write down, as an empty chart. more: anything to keep with its seed. */
export function practiceChart(saved, params, more = {}) {
  const seed = Math.floor(Math.random() * 2 ** 31), q = makeQuestion("dictation", params, seed);
  return blank(saved, { title: "Practice song", key: q.key.root, mode: q.key.mode, sections: q.input.sections.map((s) => ({ ...s })), bars: emptyBars(q.input.bars), song: { params, seed, ...more } });
}
function another(ctx, params) {
  const db = chartsOf(ctx), made = practiceChart(ctx.store.state.saved, params);
  // Practice songs already marked, or never written in, have nothing left to keep.
  db.set([...db.charts().filter((c) => !c.song || (!c.checked && written(c))), made]);
  ctx.go("song", { id: made.id });
}
/** @param {{ more?: boolean, onMarked?(): void }} o more: offer another one after it is marked */
export function practiceSong(el, ctx, saved, { more = false, onMarked = () => {} } = {}) {
  const db = chartsOf(ctx), { sound } = ctx;
  let chart = saved, alive = true;
  const q = makeQuestion("dictation", chart.song.params, chart.song.seed), began = performance.now();
  const save = (patch) => { chart = { ...chart, ...patch }; db.save(chart); };
  const env = {
    settings: ctx.store.state.saved.settings, sound, mic: null,
    playPart: async (from, to, { speed, onEnd }) => sound.play(slice(q.sound.events, from, to, speed), { seconds: (to - from) / speed, onEnd }),
    chartValue: chart.bars, routine: chart.routine,
    onChart: (bars) => save({ bars }),
    onRoutine: (routine) => save({ routine }),
    commit: (value) => {
      const result = drillOf("dictation").grade(q, value), at = Date.now();
      ctx.store.patch("saved", recordAnswer(ctx.store.state.saved, { drillId: "dictation", seed: q.seed, result, ms: Math.round(performance.now() - began), targetMs: 0, at }));
      save({ bars: value, checked: true });
      marked(value, result);
    },
  };
  const input = chartInput(publicPart(q), env), after = h("div", { class: "stack", "aria-live": "polite" });

  function marked(value, result) {
    sound.stopAll();
    input.reveal({ wanted: q.wanted, given: value, result });
    const alone = (part) => {
      const b = h("button", { type: "button", class: "sd-btn" }, icon("play"), `${part[0].toUpperCase()}${part.slice(1)} alone`);
      b.addEventListener("click", () => sound.play(drillOf("dictation").partEvents(q, [part]).events));
      return b;
    };
    onMarked();
    const again = more && h("button", { type: "button", class: "sd-btn sd-primary", text: "Try another", on: { click: () => another(ctx, chart.song.params) } });
    after.replaceChildren(
      h("div", { class: "verdict", "data-verdict": result.right ? "right" : "wrong" }, icon(result.right ? "check" : "close"), h("div", null, h("p", null, say(result.explain)))),
      h("h2", { text: "Hear one part by itself" }),
      h("div", { class: "actions" }, q.parts.map(alone), h("button", { type: "button", class: "sd-btn", on: { click: () => sound.stopAll() } }, "Stop")),
      ...(again ? [h("div", { class: "actions" }, again)] : []));
    if (alive) after.scrollIntoView({ block: "nearest" });
  }

  el.append(input.input.el, after);
  // A chart already checked opens marked, and isn't counted a second time.
  if (chart.checked) marked(chart.bars, drillOf("dictation").grade(q, chart.bars));
  return () => { alive = false; input.input.destroy(); };
}

function practice(el, ctx, saved) {
  el.append(back(), h("h1", { text: "Practice song" }));
  return practiceSong(el, ctx, saved, { more: true });
}

/* ── the person's own song ── */
function own(el, ctx, saved, choice) {
  const db = chartsOf(ctx), { sound } = ctx;
  let chart = saved, player = null, alive = true;
  const save = (patch) => { chart = { ...chart, ...patch }; db.save(chart); };
  const where = h("div", { class: "stack" });
  const editor = chartEditor({
    bars: chart.bars.length, sections: chart.sections, parts: partsFor(ctx.store.state.saved.position.week), mode: chart.mode, value: chart.bars,
    editableSections: true,
    // Lines that are hidden before week 10 keep whatever was written in them.
    onChange: (bars, sections) => save({ bars, sections }),
    playBar: (i) => (player ? player.playBar(i) : where.scrollIntoView({ block: "nearest" })),
  });
  const title = h("h1", { text: chart.title });

  function close() { player?.destroy(); player = null; }
  function ask(extra = []) {
    close();
    where.replaceChildren(...extra, h("p", null, "To play it, choose the same file again: ", h("b", { text: chart.file.name }), ` (${clock(chart.file.length)}).`),
      h("div", { class: "actions" }, filePicker("Choose the file", (file) => load(file), "sd-btn sd-primary")));
  }
  async function load(file, fresh = false) {
    close();
    const mine = (player = songPlayer({ sound, file, grid: chart.grid, latencyMs: ctx.store.state.saved.settings.latency?.ms ?? 0, onGrid: (grid) => save({ grid }) }));
    where.replaceChildren(player.el);
    let info;
    // The player says what was wrong; a file that never opened leaves no chart behind.
    try { info = await player.ready; } catch {
      if (alive && mine === player) where.append(h("div", { class: "actions" }, filePicker("Choose another file", (f) => load(f, fresh))));
      return;
    }
    if (!alive || mine !== player) return;
    const now = { name: file.name, length: Math.round(info.seconds * 100) / 100, size: file.size };
    const same = chart.file && chart.file.name === now.name && chart.file.size === now.size && Math.abs(chart.file.length - now.length) < 1;
    if (fresh || !chart.file) { save({ file: now }); return; }
    if (same) return;
    const warn = h("div", { class: "sd-callout sd-warn song-differs", role: "alert" },
      h("p", null, `This is a different file from the one you charted (${chart.file.name}, ${clock(chart.file.length)}).`),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "sd-btn", text: "Use it anyway", on: { click: () => { save({ file: now }); warn.remove(); } } }),
        h("button", { type: "button", class: "sd-btn", text: "Choose another", on: { click: () => ask() } })));
    where.prepend(warn);
  }

  const key = h("select", { class: "sd-select sd-small" }, h("option", { value: "", text: "Not chosen" }));
  const fillKeys = () => {
    const names = theory.naming[chart.mode === "minor" ? "drillKeysMinor" : "drillKeysMajor"];
    key.replaceChildren(h("option", { value: "", text: "Not chosen" }), ...names.map((n) => h("option", { value: n, text: plainMusic(n) })));
    key.value = names.includes(chart.key) ? chart.key : "";
  };
  fillKeys();
  key.addEventListener("change", () => save({ key: key.value }));
  const mode = segmented("Mode", [["major", "Major"], ["minor", "Minor"]], chart.mode, { onPick: (m) => { save({ mode: m, key: "" }); editor.setMode(m); fillKeys(); } });

  el.append(back(), title, h("div", { class: "song-wide" },
    h("div", { class: "stack" }, where,
      h("h2", { text: "Your chart" }),
      h("div", { class: "song-keys" }, h("label", { class: "song-inline" }, "Key", key), mode.el),
      editor.el),
    h("aside", { class: "song-aside" }, routineList(partsFor(ctx.store.state.saved.position.week), chart.routine, (routine) => save({ routine })))));

  if (choice) load(choice.file, choice.isNew);
  else if (chart.file) ask();
  return () => { alive = false; close(); editor.destroy(); };
}

export default {
  id: "song",
  title: "Song lab",
  mount(el, ctx) {
    const id = ctx.params.id;
    if (!id) return front(el, ctx);
    const choice = picked?.id === id ? picked : null;
    picked = null;
    let found = chartsOf(ctx).get(id);
    // A new file's chart is saved once the file has been opened.
    if (!found && choice) found = blank(ctx.store.state.saved, { id, title: choice.file.name.replace(/\.[^.]+$/, "") || choice.file.name });
    if (!found) { el.append(back(), h("h1", { text: "Song lab" }), h("p", { text: "That chart isn't saved here. It may have been removed." })); return () => {}; }
    return found.song ? practice(el, ctx, found) : own(el, ctx, found, choice);
  },
};
