// Songs: write down a song of the person's own, or a practice song the app wrote and can mark.
import { h } from "../ui.js";
import { ask, bed, field, key, link, p, q, rows } from "../keys.js";
import { plainMusic } from "../lib/music-text.js";
import theory from "../lib/content/theory.js";
import { makeQuestion } from "../lib/drills/index.js";
import { recordAnswer } from "../lib/session/review.js";
import { say } from "./bits.js";
import { chartEditor, routineLine, songChart } from "./chart.js";
import { songPlayer, clock } from "./song-file.js";

const PARTS = ["melody", "bass", "chords"];
/** Bass and chords join after week 9, minor songs in week 14, the harder levels later still. */
const BASS_FROM = 10, MINOR_FROM = 14, LEVEL_FROM = { 1: 1, 2: 14, 3: 22 };
const partsFor = (week) => (week >= BASS_FROM ? PARTS : ["melody"]);
const NEW_SECTIONS = [{ name: "A", bars: 8 }];
const emptyBars = (n) => Array.from({ length: n }, () => ({ melody: [], bass: [], chords: [] }));
const newId = () => `c${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
const written = (c) => c.bars.some((b) => PARTS.some((x) => b[x].length));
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
const titleOf = (c) => (c.song ? `Practice song in ${c.key} ${c.mode}` : c.title);

/** Opens the browser's file picker. The input stays out of the page. */
function chooseFile(onFile) {
  const input = h("input", { type: "file", accept: "audio/*", hidden: true });
  input.addEventListener("change", () => { if (input.files[0]) onFile(input.files[0]); input.remove(); });
  input.addEventListener("cancel", () => input.remove());
  document.body.append(input);
  input.click();
}
/** A removal takes two presses, since the chart can't be got back. */
function removeKey(name, run) {
  let sure = false;
  const b = link("Remove", () => { if (sure) { run(); return; } sure = true; b.textContent = "Remove it?"; b.setAttribute("aria-label", `Press again to remove ${name}`); }, { "aria-label": `Remove ${name}` });
  b.addEventListener("blur", () => { sure = false; b.textContent = "Remove"; b.setAttribute("aria-label", `Remove ${name}`); });
  return b;
}
const pair = (...nodes) => h("div", { class: "pairrow" }, nodes);

/* ── the front of Songs ── */
function front(screen, ctx) {
  const db = chartsOf(ctx), now = () => ctx.store.state.saved, top = [ctx.nav("song")];
  const open = (file) => {
    const known = db.charts().find((c) => c.file && c.file.name === file.name && c.file.size === file.size), id = known?.id ?? newId();
    picked = { id, file, isNew: !known };
    ctx.go("song", { id });
  };
  function main(focus = "heading") {
    const mine = db.charts().filter((c) => c.file || (c.song && !c.checked && written(c)));
    screen.show({
      top, focus, keys: [], pedal: null,
      stage: h("div", { class: "pad" }, h("h1", { class: "sr-only", text: "Songs" }),
        rows([{ label: "Chart a song of yours", run: () => chooseFile(open) }, { label: "Chart a practice song", run: () => choose() }, { label: "Sketchpad", href: "#/sketch" }, { label: "Songs that start on your notes", run: () => cues() }]),
        mine.length ? [h("h2", { text: "Not finished" }), rows(mine.map((c) => ({ node: pair(h("a", { href: `#/song/${encodeURIComponent(c.id)}` }, h("span", null, say(titleOf(c)))), removeKey(titleOf(c), () => { db.set(db.charts().filter((o) => o.id !== c.id)); main(); })) })), { close: true })] : null),
    });
  }

  /** Level, length and mode of a practice song. */
  function choose(want = { level: 1, bars: 4, mode: "major" }) {
    const { week } = now().position, early = week < MINOR_FROM;
    const set = (more) => { choose({ ...want, ...more }); };
    const pick = (name, list) => list.map(([v, text, off]) => key(text, { pressed: want[name] === v, off, run: () => set({ [name]: v }) }));
    const from = LEVEL_FROM[want.level], note = week < from ? `The course gets to level ${want.level} in week ${from}. You can try it now.` : early ? `Minor songs start in week ${MINOR_FROM}.` : null;
    screen.show({
      top, focus: "keys", stage: ask("The app writes a short song, and you write it down.", note && p(note)),
      keys: [bed(3, pick("level", [[1, "Level 1"], [2, "Level 2"], [3, "Level 3"]]), "pick3 low"), bed(5, [...pick("bars", [[4, "4 bars"], [8, "8 bars"], [16, "16 bars"]]), ...pick("mode", [["major", "Major"], ["minor", "Minor", early]])], "row2")],
      pedal: { label: "Start", go: true, run: () => another(ctx, { mode: want.mode, bars: want.bars, level: want.level, parts: partsFor(week) }) },
    });
  }

  /** Songs whose first note is one being learnt by heart. */
  function cues() {
    const list = now().ref.cues, set = (next) => { ctx.store.patch("saved", { ref: { ...now().ref, cues: next } }); cues(); };
    const title = field("Song", { maxlength: "60" }), first = field("First note", { options: ["E", "A", "C"].map((n) => [n, n]) });
    screen.show({
      top, keys: bed(1, [key("Back to Songs", { run: () => main() })], "low"),
      stage: h("div", { class: "pad say" }, h("h1", { text: "Songs that start on your notes" }), p("Sing the opening of one from memory, then check its first note."),
        list.length ? rows(list.map((c, i) => ({ node: pair(h("div", { class: "row" }, h("span", null, c.title), h("small", null, say(c.note))), removeKey(c.title, () => set(now().ref.cues.filter((_, k) => k !== i)))) })), { close: true }) : null, h("div", { class: "fields" }, title.el, first.el)),
      pedal: { label: "Add it", go: true, run() { const text = title.input.value.trim(); if (!text) { title.fail("Write the song's name first."); return; } set([...now().ref.cues, { title: text, note: first.input.value }]); } },
    });
  }
  main();
  return () => {};
}

/* ── a practice song ── */
/** A new song to write down, as an empty chart. more: anything to keep with its seed. */
export function practiceChart(saved, params, more = {}) {
  const seed = Math.floor(Math.random() * 2 ** 31), made = makeQuestion("dictation", params, seed);
  return blank(saved, { title: "Practice song", key: made.key.root, mode: made.key.mode, sections: made.input.sections.map((s) => ({ ...s })), bars: emptyBars(made.input.bars), song: { params, seed, ...more } });
}
function another(ctx, params) {
  const db = chartsOf(ctx), made = practiceChart(ctx.store.state.saved, params);
  // Practice songs already marked, or never written in, have nothing left to keep.
  db.set([...db.charts().filter((c) => !c.song || (!c.checked && written(c))), made]);
  ctx.go("song", { id: made.id });
}
/** @param {{ top?: Node[], lead?: Node, leave?: { label, run }, more?: boolean, onEnd(): void }} o more: offer another one after it is marked */
export function practiceSong(screen, ctx, saved, { top, lead = null, leave = null, more = false, onEnd }) {
  const db = chartsOf(ctx), question = makeQuestion("dictation", saved.song.params, saved.song.seed);
  let chart = saved, off = null;
  const save = (patch) => { chart = { ...chart, ...patch }; db.save(chart); };
  const begin = () => {
    off = songChart(screen, ctx, question, {
      top, value: chart.bars, routine: chart.routine, checked: chart.checked, onEnd,
      head: leave ? [h("div", { class: "pad" }, link(leave.label, leave.run))] : [],
      again: more ? { label: "Try another", run: () => another(ctx, chart.song.params) } : null,
      onChange: (bars) => save({ bars }), onRoutine: (routine) => save({ routine }),
      onMarked(bars, result) {
        ctx.store.patch("saved", recordAnswer(ctx.store.state.saved, { drillId: "dictation", seed: question.seed, result, ms: result.ms, targetMs: 0, at: Date.now() }));
        save({ bars, checked: true });
      },
    });
  };
  // What key it is in is worth knowing before the first note of it.
  if (chart.checked || written(chart)) begin(); else screen.show({ top, stage: ask(["It is in ", say(`${chart.key} ${chart.mode}.`)], lead), keys: [], pedal: { label: "Start", go: true, run: begin } });
  return () => off?.();
}

/* ── the person's own song ── */
function own(screen, ctx, saved, choice) {
  const db = chartsOf(ctx), top = [ctx.nav("song")], parts = partsFor(ctx.store.state.saved.position.week);
  let chart = saved, player = null, editor = null, alive = true;
  const save = (patch) => { chart = { ...chart, ...patch }; db.save(chart); };
  const close = () => { player?.destroy(); player = null; };

  const layer = (build) => { const s = ctx.shell.push({ onEscape: () => s.pop() }); build(s); return s; };
  const menu = () => layer((s) => {
    const then = (fn) => () => { s.pop(); fn(); };
    s.show({ top: [], keys: [], pedal: { label: "Back to the chart", go: true, run: s.pop }, stage: h("div", { class: "pad say" }, h("h1", { text: chart.title }), rows([
      player && { label: "Set up the beat", run: then(player.beat) }, player && { label: "Find the home note", run: then(player.homeNote) },
      { label: "Key", note: chart.key ? `${plainMusic(chart.key)} ${chart.mode}` : chart.mode, run: then(keyScreen) }, { label: "Sections", note: String(editor.sections.length), run: then(sections) },
      { label: player ? "Choose another file" : "Choose the file to play it", run: then(() => chooseFile((f) => load(f))) },
    ])) });
  });
  const keyScreen = () => layer((s) => {
    const draw = () => {
      const names = theory.naming[chart.mode === "minor" ? "drillKeysMinor" : "drillKeysMajor"], of = field("Key", { value: names.includes(chart.key) ? chart.key : "", options: [["", "Not chosen"], ...names.map((n) => [n, plainMusic(n)])] });
      of.input.addEventListener("change", () => save({ key: of.input.value }));
      const mode = (m, text) => key(text, { pressed: chart.mode === m, run: () => { if (chart.mode === m) return; save({ mode: m, key: "" }); editor.setMode(m); draw(); } });
      s.show({ top: [], stage: ask("Which key is it in?", of.el), keys: bed(2, [mode("major", "Major"), mode("minor", "Minor")], "low"), pedal: { label: "Done", go: true, run: s.pop } });
    };
    draw();
  });
  const sections = () => layer((s) => {
    const draw = (focus) => {
      const list = editor.sections;
      const one = (sec, k) => {
        const name = h("input", { type: "text", class: "text", value: sec.name, maxlength: "20", "aria-label": `Name of section ${k + 1}` });
        name.addEventListener("change", () => { editor.rename(k, name.value.trim() || sec.name); name.value = editor.sections[k].name; });
        const by = (n, label, sign) => h("button", { type: "button", "data-by": `${k}${sign}`, "aria-label": `${label} in section ${sec.name}`, text: sign, on: { click: () => { editor.resize((l) => { l[k].bars = Math.max(1, Math.min(editor.MAX_BARS, l[k].bars + n)); }); draw(`[data-by="${k}${sign}"]`); } } });
        return h("li", { class: "secrow" }, name, by(-1, "One bar fewer", "−"), h("output", { text: `${sec.bars} ${sec.bars === 1 ? "bar" : "bars"}` }), by(1, "One bar more", "+"), list.length > 1 ? removeKey(`section ${sec.name}`, () => { editor.resize((l, chunks) => { l.splice(k, 1); chunks.splice(k, 1); }); draw(); }) : null);
      };
      s.show({ top: [], stage: h("div", { class: "pad say" }, h("h1", { text: "Sections" }), h("ul", { class: "secs" }, list.map(one))), keys: bed(1, [key("Add a section", { run: () => { editor.resize((l) => l.push({ name: editor.freeName(), bars: 4 })); draw(); } })], "low"), pedal: { label: "Done", go: true, run: () => { s.pop(); editor.nav.go(editor.nav.bar); } } });
      if (focus) s.stage.querySelector(focus)?.focus();
    };
    draw();
  });

  function edit() {
    editor?.destroy();
    const at = editor?.nav.bar ?? 0;
    editor = chartEditor(screen, {
      bars: chart.bars.length, sections: chart.sections, parts, mode: chart.mode, value: chart.bars, top,
      head: h("div", null, h("div", { class: "pad where" }, player ? null : p(`To play it, choose ${chart.file?.name ?? "the file"} again${chart.file ? `, ${clock(chart.file.length)} long` : ""}.`)), routineLine(screen, parts, chart.routine, (routine) => save({ routine }))),
      // Lines that are hidden before week 10 keep whatever was written in them.
      onChange: (bars, list) => save({ bars, sections: list }),
      sounds: (nav) => (player ? player.keys(nav, menu) : [bed(2, [key("Choose the file", { run: () => chooseFile((f) => load(f)) }), key("More", { run: menu })], "row2")]),
      last: { label: "Back to Songs", run: () => ctx.go("song") },
    });
    editor.nav.go(at);
  }
  async function load(file, fresh = false) {
    close();
    const mine = songPlayer({ ctx, file, grid: chart.grid, latencyMs: ctx.store.state.saved.settings.latency?.ms ?? 0, onGrid: (grid) => save({ grid }), say: (text) => { if (editor) editor.err.textContent = text; } });
    player = mine;
    editor?.destroy();
    editor = null;
    screen.show({ top, stage: ask("Opening the file…"), keys: [], pedal: null });
    let info;
    try { info = await mine.ready; } catch (e) {
      if (!alive || mine !== player) return;
      close();
      // A file that never opened leaves no chart behind.
      const back = db.get(chart.id) ? key("Go on without it", { run: edit }) : key("Back to Songs", { href: "#/song" });
      screen.show({ top, stage: ask("That file can’t be opened", q(e.message)), keys: bed(1, [back], "low"), pedal: { label: "Choose another file", go: true, run: () => chooseFile((f) => load(f, fresh)) } });
      return;
    }
    if (!alive || mine !== player) return;
    const now = { name: file.name, length: Math.round(info.seconds * 100) / 100, size: file.size };
    const same = chart.file && chart.file.name === now.name && chart.file.size === now.size && Math.abs(chart.file.length - now.length) < 1;
    if (fresh || !chart.file || same) { if (!same) save({ file: now }); edit(); return; }
    screen.show({
      top, stage: ask("This is a different file", q(`You charted ${chart.file.name}, ${clock(chart.file.length)} long.`)),
      keys: bed(1, [key("Choose another", { run: () => chooseFile((f) => load(f)) })], "low"), pedal: { label: "Use it anyway", go: true, run: () => { save({ file: now }); edit(); } },
    });
  }
  if (choice) load(choice.file, choice.isNew); else edit();
  return () => { alive = false; close(); editor?.destroy(); };
}

export default {
  id: "song",
  title: "Songs",
  mount(screen, ctx) {
    const { id } = ctx.params;
    if (!id) return front(screen, ctx);
    const choice = picked?.id === id ? picked : null;
    picked = null;
    let found = chartsOf(ctx).get(id);
    // A new file's chart is saved once the file has been opened.
    if (!found && choice) found = blank(ctx.store.state.saved, { id, title: choice.file.name.replace(/\.[^.]+$/, "") || choice.file.name });
    if (!found) { screen.show({ top: [ctx.nav("song")], stage: ask("That chart isn’t saved here", q("It may have been removed.")), keys: [], pedal: { label: "Back to Songs", go: true, run: () => ctx.go("song") } }); return undefined; }
    return found.song ? practiceSong(screen, ctx, found, { top: [ctx.nav("song")], more: true, onEnd: () => ctx.go("song") }) : own(screen, ctx, found, choice);
  },
};
