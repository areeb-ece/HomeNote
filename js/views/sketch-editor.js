// One sketch: a track on the stage, the keys that change it, and a pedal that plays it. Its key,
// speed and sound are in one sheet, its files in another. The music itself is worked out in
// js/lib/sketch.js; this screen draws it and passes on what was pressed.
import { h, plainMusic } from "../ui.js";
import { ask, bed, field, key as keyOf, link, p, unseen } from "../keys.js";
import { droneKey } from "./bits.js";
import { numeralFace } from "./inputs/numerals.js";
import { createGrid } from "./sketch-grid.js";
import { s, rect } from "./draw/svg.js";
import { choice, pager, chordName, tabDrawing, download, fileName } from "./sketch-parts.js";
import * as sk from "../lib/sketch.js";
import { midi, showNote, sayNote } from "../lib/note.js";
import { sketchToMidi } from "../lib/export/midi.js";
import { mixDown } from "../lib/export/mix.js";
import { encodeWav } from "../lib/export/wav.js";
import { coldStatus } from "../lib/session/reference.js";

const TABS = [["melody", "Melody"], ["chords", "Chords"], ["bass", "Bass"], ["drums", "Drums"]];
const DRUMS = [["hat", "Hi-hat"], ["snare", "Snare"], ["kick", "Kick"]];
const ROLE = { chord: "chord note", passing: "in the key", outside: "outside the key" };
const RATE = 44100, EPS = 1e-6;
const breathe = () => new Promise((done) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); done(); }; port2.postMessage(0); });

export function mountEditor(screen, ctx, id) {
  const pieces = () => ctx.store.state.saved.pieces, top = [ctx.nav("song")];
  const found = pieces().find((x) => x.kind === "sketch" && x.id === id);
  if (!found) { screen.show({ top, stage: ask("That sketch isn’t here"), keys: [], pedal: { label: "All sketches", go: true, run: () => ctx.go("sketch") } }); return () => {}; }

  let hist = sk.history(found), tab = "melody", first = 0, len = 1, selected = null, outside = false, asTab = false;
  let half = found.chords.some((c) => Math.abs(c.len - sk.meterOf(found.meter).beats) > EPS), slot = 0, fine = null, alive = true, view = null, perPage = 2;
  const cursor = { note: null, beat: 0, drum: 0 };
  const now = () => hist.present;
  const save = () => ctx.store.patch("saved", { pieces: pieces().map((p) => (p.id === id ? now() : p)) });
  const change = (next) => {
    if (next === now()) return false;
    const was = now();
    hist = sk.push(hist, next);
    save(); refresh(was);
    return true;
  };

  /* ── sound ── */
  let playing = null, turn = 0;
  const openToday = () => coldStatus(ctx.store.state.saved, Date.now()) === "open";
  // A tap is heard only when it wouldn't bring up the day's cold note question.
  const preview = (notes, sound = now().sound ?? "keys") => { if (!playing && openToday()) ctx.sound.play([{ t: 0, dur: 0.5, notes, sound, gain: 0.5 }], { main: false }); };
  const showPlaying = (on) => { if (!covered) screen.setPedal(on ? { label: "Stop", run: stop } : { label: "Play", run: () => play() }); };
  let covered = false;
  function stop() {
    turn++;
    playing?.handle?.stop();
    playing = null;
    showPlaying(false);
    head(null);
  }
  async function play(from = 0) {
    const mine = ++turn, sketch = now(), loop = !!sketch.loop;
    const whole = sk.sketchEvents(sketch), bit = sk.fromTime(whole, from, loop);
    const state = playing = { handle: null, from, seconds: whole.seconds, spb: sk.secondsPerBeat(sketch) };
    showPlaying(true);
    const handle = await ctx.sound.play(bit.events, {
      loop, seconds: bit.seconds,
      onEnd: () => { if (mine === turn) stop(); },
      onTick: (p) => { if (mine === turn) head((((from + p) % whole.seconds) / state.spb)); },
    });
    if (mine !== turn || !alive) return handle?.stop();
    if (handle) state.handle = handle; else stop();
  }
  // An edit while playing is heard at once, from the same place in the music.
  function replay() {
    if (!playing?.handle) return;
    const beat = ((playing.from + (playing.handle.position() ?? 0)) % playing.seconds) / playing.spb;
    const from = beat < sk.totalBeats(now()) ? beat * sk.secondsPerBeat(now()) : 0;
    playing.handle.stop();
    play(from);
  }
  const loopKey = keyOf("Loop", { pressed: !!now().loop, run: () => change({ ...now(), loop: !now().loop }) });
  let drone = null, droneOf = null;
  /** The home note to hold follows the sketch's key. */
  function homeKey() {
    if (droneOf !== now().key) { drone?.quiet(); droneOf = now().key; drone = droneKey(ctx, `${now().key}3`, "Home note"); }
    return drone;
  }

  /* ── the panels ── */
  const said = h("p", { class: "sr-only", role: "status", "aria-live": "polite" });
  const say = (text) => (said.textContent = text);
  const where = (beat) => {
    const bar = sk.barBeats(now()), in_ = Math.floor(beat / bar + EPS), at = Math.round((beat - in_ * bar) * 100) / 100 + 1;
    return `bar ${in_ + 1} beat ${at}`;
  };
  const turnPage = (by) => {
    const bar = sk.barBeats(now());
    first = Math.max(0, Math.min(now().bars - perPage, first + by * perPage));
    cursor.beat = cursor.drum = first * bar;
    selected = null;
    view.draw();
  };
  const pages = pager(turnPage);
  // Called while drawing: how many bars fit, and the first of them.
  function page(width, beatPx) {
    const bar = sk.barBeats(now()), bars = now().bars;
    let fit = Math.floor(width / (bar * beatPx));
    if (fit < 2 && beatPx <= 30 && width >= bar * 2 * 14) fit = 2;
    perPage = Math.max(1, Math.min(4, bars, fit));
    first = Math.max(0, Math.min(first, bars - perPage));
    pages.set(first, perPage, bars);
    return { start: first * bar, beats: perPage * bar, barBeats: bar, firstBar: first };
  }
  const reveal = (beat) => {
    const bar = Math.floor(beat / sk.barBeats(now()) + EPS);
    if (bar >= first && bar < first + perPage) return false;
    first = Math.floor(bar / perPage) * perPage;
    return true;
  };
  function head(beat) {
    if (!view) return;
    if (beat != null && view.follow && reveal(beat)) view.draw();
    view.head(beat);
  }

  function rollPanel(track) {
    const cell = () => Math.min(len, 1);
    let rows = [];
    const rowsNow = () => sk.rowsFor(track, now().key, now().mode, { outside, notes: now()[track].map((n) => n.note) });
    const rowOf = (note) => { const i = rows.findIndex((r) => midi(r.note) === midi(note)); return i < 0 ? rows.findIndex((r) => r.home) : i; };
    const chosen = () => now()[track].find((n) => selected != null && Math.abs(n.at - selected) < EPS) ?? null;
    const role = (n) => sk.roleOf(n.note, sk.chordAt(now(), n.at)?.numeral ?? null, now().key, now().mode);
    const announce = () => {
      const n = sk.noteAt(now(), track, cursor.beat, cursor.note);
      say(`${sayNote(cursor.note, true)}, ${where(cursor.beat)}, ${n ? ROLE[role(n)] + (chosen() === n ? ", selected" : "") : "empty"}`);
    };
    const add = (note, beat) => {
      selected = null;
      if (change(sk.addNote(now(), track, { at: beat, len, note }))) { preview([note], track === "bass" ? "bass" : undefined); say(`Added ${sayNote(note, true)}, ${where(beat)}`); }
    };
    function press(note, beat) {
      const n = sk.noteAt(now(), track, beat, note);
      cursor.note = note;
      cursor.beat = Math.floor(beat / cell() + EPS) * cell();
      if (!n) return add(note, cursor.beat);
      selected = chosen() === n ? null : n.at;
      cursor.beat = n.at;
      if (selected != null) preview([n.note], track === "bass" ? "bass" : undefined);
      update();
      announce();
    }
    const remove = () => {
      const n = chosen() ?? sk.noteAt(now(), track, cursor.beat, cursor.note);
      if (!n) return;
      selected = null;
      change(sk.removeNote(now(), track, n.at));
      say("Deleted");
    };
    function key(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const dx = { ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0, dy = { ArrowUp: -1, ArrowDown: 1 }[e.key] ?? 0;
      const note = chosen();
      if (dx || dy) {
        const row = rows[Math.max(0, Math.min(rows.length - 1, rowOf(note?.note ?? cursor.note) + dy))].note;
        const beat = Math.max(0, Math.min(sk.totalBeats(now()) - cell(), (note?.at ?? cursor.beat) + dx * cell()));
        if (note) {
          const next = sk.moveNote(now(), track, note.at, { at: beat, note: row });
          if (next === now()) say("No room there");
          else { selected = beat; cursor.note = row; cursor.beat = beat; reveal(beat); change(next); preview([row], track === "bass" ? "bass" : undefined); announce(); }
        } else { cursor.note = row; cursor.beat = beat; reveal(beat); update(); announce(); }
      } else if (e.key === "Enter" || e.key === " ") press(cursor.note, cursor.beat);
      else if (e.key === "Delete" || e.key === "Backspace") remove();
      else if (e.key === "Escape" && note) { selected = null; update(); announce(); } else return;
      e.preventDefault();
      grid.showCursor();
    }
    let tabHolder = h("div"), lastWidth = 300;
    const grid = createGrid({
      label: `${track === "bass" ? "Bass" : "Melody"} notes. Arrow keys move, Enter adds or selects, Delete removes.`,
      onKey: key,
      onPick: (row, beat) => press(rows[row].note, beat),
      model(width) {
        lastWidth = width;
        rows = rowsNow();
        cursor.note ??= rows.findLast((r) => r.home)?.note ?? rows[0].note;
        if (rowOf(cursor.note) < 0 || !rows.some((r) => midi(r.note) === midi(cursor.note))) cursor.note = rows[Math.max(0, rowOf(cursor.note))].note;
        const span = page(width, Math.max(30, 14 / cell()));
        cursor.beat = Math.max(span.start, Math.min(span.start + span.beats - cell(), cursor.beat));
        if (asTab) drawTab(span, width + 50);
        return {
          ...span, cell: cell(),
          rows: rows.map((r) => ({ label: showNote(r.note, true), quiet: !r.inKey, home: r.home })),
          blocks: now()[track].map((n) => ({ row: rowOf(n.note), at: n.at, len: n.len, kind: role(n), selected: selected != null && Math.abs(n.at - selected) < EPS })),
          cursor: { row: Math.max(0, rowOf(cursor.note)), beat: cursor.beat },
        };
      },
    });
    const drawTab = (span, width) => tabHolder.replaceChildren(tabDrawing({ notes: sk.tabOf(now()[track]), ...span, width }));

    const nudge = (sign) => () => { const n = chosen(); if (n) change(sk.resize(now(), track, n.at, n.len + sign * cell())); };
    const over = h("p", { class: "small" }), legend = h("ul", { class: "draw-legend" }, Object.entries({ chord: "In the chord", passing: "In the key", outside: "Outside the key" }).map(([kind, name]) => h("li", null, legendKey(kind), name)));
    const out = link("Notes outside the key", () => { outside = !outside; out.setAttribute("aria-pressed", String(outside)); update(); }, { "aria-pressed": String(outside) });
    const tabLink = link("Tab view", () => { asTab = !asTab; tabLink.setAttribute("aria-pressed", String(asTab)); update(); }, { "aria-pressed": String(asTab) });
    const rollBox = h("div", { class: "sk-roll" }, grid.el, legend);
    /** With a note chosen the keys change it. Otherwise they say how long the next one is. */
    const keys = () => (chosen() ? bed(3, [keyOf("Shorter", { run: nudge(-1) }), keyOf("Longer", { run: nudge(1) }), keyOf("Delete", { run: remove })], "row2")
      : bed(sk.lengthsFor(now().meter).length, sk.lengthsFor(now().meter).map((l) => keyOf(l.name, { pressed: l.len === len, run: () => { len = l.len; update(); } })), "row2"));

    function update() {
      const n = chosen();
      if (!n) selected = null;
      rollBox.hidden = out.hidden = asTab;
      tabHolder.hidden = !asTab;
      if (asTab) { const span = page(lastWidth, 30); drawTab(span, lastWidth + 50); } else grid.draw();
      const chord = sk.chordAt(now(), n?.at ?? cursor.beat);
      over.replaceChildren(...(chord ? ["Over ", chordName(chord.symbol), ", the ", numeralFace(chord.numeral), " chord"] : []));
      over.hidden = !chord;
      putKeys();
    }
    return {
      nodes: [pages, rollBox, tabHolder, over, h("div", { class: "pick" }, out, tabLink)], keys,
      follow: true, draw: update, head: (beat) => grid.playhead(beat),
    };
  }

  function chordsPanel() {
    const list = h("div", { class: "sk-slots", role: "group", "aria-label": "Chords, bar by bar" });
    const per = choice("Chords in each bar", [{ value: false, name: "One chord a bar" }, { value: true, name: "Two chords a bar" }], half, (v) => { half = v; slot = 0; update(); });
    const chordIn = (s) => now().chords.find((c) => s.at >= c.at - EPS && s.at < c.at + c.len - EPS);
    const slotName = (s, i) => `Bar ${s.bar + 1}${half ? (i % 2 ? ", second half" : ", first half") : ""}`;
    let buttons = [], slots = [];
    function pick(value) {
      const s = slots[slot];
      const at = slot;
      if (value) {
        const chord = sk.chordAt(sk.setChord(now(), s.at, s.len, value), s.at);
        preview(chord.notes.map((n) => `${n}4`), "keys");
        slot = Math.min(slots.length - 1, slot + 1);
      }
      if (!change(sk.setChord(now(), s.at, s.len, value))) update();
      say(value ? `${slotName(s, at)} set` : `${slotName(s, at)} empty`);
    }
    function update() {
      slots = sk.chordSlots(now(), half);
      slot = Math.min(slot, slots.length - 1);
      if (buttons.length !== slots.length) {
        buttons = slots.map((_, i) => h("button", { type: "button", class: "sk-slot", on: { click: () => { slot = i; update(); } } }));
        list.replaceChildren(...buttons);
      }
      slots.forEach((s, i) => {
        const c = chordIn(s), b = buttons[i];
        b.setAttribute("aria-pressed", String(i === slot));
        b.replaceChildren(h("small", { text: half ? `${s.bar + 1}.${(i % 2) + 1}` : String(s.bar + 1), "aria-hidden": "true" }), h("span", { class: "sr-only", text: `${slotName(s, i)}: ` }),
          ...(c ? [h("b", null, numeralFace(c.numeral)), h("span", null, chordName(sk.chordAt(now(), s.at).symbol))] : [h("b", { text: "+", "aria-hidden": "true" }), h("span", { class: "sr-only", text: "empty" })]));
      });
      buttons[slot].scrollIntoView({ block: "nearest" });
      putKeys();
    }
    /** The seven chords of the key, and under them the ones from outside it. */
    function keys() {
      const all = sk.palette(now().key, now().mode), mine = slots[slot] && chordIn(slots[slot])?.numeral, one = (x) => keyOf([h("b", null, numeralFace(x.numeral)), h("small", null, chordName(x.symbol))], { pressed: x.numeral === mine, data: { chord: x.numeral }, run: () => pick(x.numeral) });
      const inside = all.filter((x) => x.inKey), rest = all.filter((x) => !x.inKey);
      return [bed(inside.length, inside.map(one), "letters romans low"), bed(Math.ceil((rest.length + 1) / 2), [...rest.map(one), keyOf("No chord", { run: () => pick(null) })], "row2 two-up")];
    }
    return {
      nodes: [list, per], keys, follow: false, draw: update,
      head: (beat) => slots.forEach((s, i) => buttons[i].toggleAttribute("data-now", beat != null && beat >= s.at - EPS && beat < s.at + s.len - EPS)),
    };
  }

  function drumsPanel() {
    const meter = sk.meterOf(now().meter), coarse = 2 / meter.steps;
    fine ??= now().drums.some((d) => Math.abs(d.at / coarse - Math.round(d.at / coarse)) > EPS);
    const cell = () => (fine ? 1 / meter.steps : coarse);
    let row = 0;
    const soundName = (i) => DRUMS[i][1];
    const has = (i, beat) => now().drums.find((d) => Math.abs(d.at - beat) < EPS && d.sound.startsWith(DRUMS[i][0]));
    function press(i, beat) {
      row = i;
      cursor.drum = Math.floor(beat / cell() + EPS) * cell();
      const was = has(i, cursor.drum);
      if (!was && !playing) ctx.sound.play([{ t: 0, dur: 0.2, hit: "x", sound: DRUMS[i][0] }], { main: false });
      change(sk.toggleDrum(now(), cursor.drum, DRUMS[i][0]));
      say(`${soundName(i)}, ${where(cursor.drum)}, ${was ? "off" : "on"}`);
    }
    const grid = createGrid({
      label: "Drum steps. Arrow keys move, Enter turns a hit on or off, Delete removes.",
      onPick: press,
      onKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const dx = { ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0, dy = { ArrowUp: -1, ArrowDown: 1 }[e.key] ?? 0;
        if (dx || dy) {
          row = Math.max(0, Math.min(2, row + dy));
          cursor.drum = Math.max(0, Math.min(sk.totalBeats(now()) - cell(), cursor.drum + dx * cell()));
          reveal(cursor.drum);
          grid.draw();
          say(`${soundName(row)}, ${where(cursor.drum)}, ${has(row, cursor.drum) ? "on" : "off"}`);
        } else if (e.key === "Enter" || e.key === " ") press(row, cursor.drum);
        else if (e.key === "Delete" || e.key === "Backspace") { if (has(row, cursor.drum)) press(row, cursor.drum); } else return;
        e.preventDefault();
        grid.showCursor();
      },
      model(width) {
        const span = page(width, 28 / cell());
        cursor.drum = Math.max(span.start, Math.min(span.start + span.beats - cell(), cursor.drum));
        return {
          ...span, cell: cell(),
          rows: DRUMS.map(([, name]) => ({ label: name })),
          blocks: now().drums.map((d) => ({ row: DRUMS.findIndex(([s]) => d.sound.startsWith(s)), at: d.at, len: cell() * (fine ? 1 : d.at % coarse > EPS ? 0.5 : 1), kind: d.sound === "hatOpen" ? "passing" : "chord" })).filter((b) => b.row >= 0),
          cursor: { row, beat: cursor.drum },
        };
      },
    });
    const keys = () => bed(2, [[false, "Wide steps"], [true, "Fine steps"]].map(([v, name]) => keyOf(name, { pressed: !!fine === v, run: () => { fine = v; grid.draw(); putKeys(); } })), "row2");
    return { nodes: [pages, grid.el], keys, follow: true, draw: () => { grid.draw(); putKeys(); }, head: (beat) => grid.playhead(beat) };
  }

  /* ── what stands where ── */
  const panel = h("div", { class: "pad sk-panel" }), title = h("h1"), trackKeys = h("div"), ownKeys = h("div"), lastKeys = h("div");
  function putKeys() {
    const at = ownKeys.contains(document.activeElement) ? [...ownKeys.querySelectorAll("button")].indexOf(document.activeElement) : -1;
    ownKeys.replaceChildren(...[view.keys()].flat());
    if (at >= 0) ownKeys.querySelectorAll("button")[at]?.focus({ preventScroll: true });
  }
  function open(which) {
    tab = which; selected = null; cursor.note = null;
    trackKeys.replaceChildren(bed(4, TABS.map(([k, name]) => keyOf(name, { pressed: k === which, data: { track: k }, run: () => { open(k); trackKeys.querySelector(`[data-track="${k}"]`).focus({ preventScroll: true }); } })), "row2"));
    view = which === "chords" ? chordsPanel() : which === "drums" ? drumsPanel() : rollPanel(which);
    panel.replaceChildren(title, ...view.nodes, said);
    view.draw();
  }

  /* ── the sheet: name, speed, key and sound ── */
  function sheet() {
    covered = true;
    const s = now(), set = (fn) => (e) => { change(fn(e.target.value)); draw(); };
    const name = field("Name", { value: s.title, maxlength: "80" }), bars = field("Bars", { type: "number", min: "1", max: "64", inputmode: "numeric", value: s.bars });
    const meter = field("Meter", { options: sk.METERS.map((m) => [m.meter, m.meter]), value: s.meter }), mode = field("Major or minor", { options: [["major", "Major"], ["minor", "Minor"]], value: s.mode });
    const home = field("Key", { options: sk.keysFor(s.mode).map((k) => [k, plainMusic(k)]), value: s.key }), sound = field("Melody sound", { options: [["keys", "Keys"], ["guitar", "Guitar"]], value: s.sound ?? "keys" });
    const tempo = field(`Speed, ${s.bpm} BPM`, { type: "range", min: "40", max: "200", step: "1", value: s.bpm });
    tempo.input.classList.remove("text");
    tempo.input.addEventListener("input", () => { tempo.el.querySelector("label").textContent = `Speed, ${tempo.input.value} BPM`; });
    const draw = () => { bars.input.value = String(now().bars); home.input.replaceChildren(...sk.keysFor(now().mode).map((k) => h("option", { value: k, text: plainMusic(k) }))); home.input.value = now().key; };
    name.input.addEventListener("change", () => { change({ ...now(), title: name.input.value.trim() || "Sketch" }); name.input.value = now().title; });
    bars.input.addEventListener("change", set((v) => sk.setBars(now(), +v)));
    meter.input.addEventListener("change", set((v) => sk.setMeter(now(), v)));
    home.input.addEventListener("change", set((v) => sk.transposeTo(now(), v)));
    mode.input.addEventListener("change", set((v) => sk.setMode(now(), v)));
    sound.input.addEventListener("change", set((v) => ({ ...now(), sound: v })));
    tempo.input.addEventListener("change", set((v) => ({ ...now(), bpm: +v })));
    let sure = false;
    const gone = link("Delete this sketch", () => {
      if (!sure) { sure = true; gone.textContent = "Press again to delete it for good"; return; }
      stop();
      ctx.store.patch("saved", { pieces: pieces().filter((x) => x.id !== id) });
      ctx.go("sketch");
    });
    gone.addEventListener("blur", () => { sure = false; gone.textContent = "Delete this sketch"; });
    screen.cover([h("div", { class: "pad say" }, unseen("Name, speed, key and sound"), h("div", { class: "fields" }, [name, tempo, home, mode, bars, meter, sound].map((f) => f.el)), gone)], { label: "Done", alone: true, onClose: uncovered });
  }
  function uncovered() { covered = false; showPlaying(!!playing); view.draw(); }

  /* ── files ── */
  function files() {
    const status = h("p", { class: "p", role: "status" }), page = ctx.shell.push({ onEscape: () => page.pop() });
    const midi = keyOf("MIDI file", { run() { download(sketchToMidi(now()), "audio/midi", `${fileName(now().title)}.mid`); status.textContent = "Saved to your downloads."; } });
    const wav = keyOf("WAV file", { async run() {
      const sketch = now(), { events, seconds } = sk.sketchEvents(sketch);
      wav.disabled = true;
      status.textContent = "Making the file…";
      try {
        const data = await mixDown(events, seconds, RATE, { breathe, onProgress: (x) => { status.textContent = `Making the file… ${Math.round(x * 100)}%`; } });
        if (!alive) return;
        download(encodeWav([data], RATE), "audio/wav", `${fileName(sketch.title)}.wav`);
        status.textContent = "Saved to your downloads.";
      } catch (e) {
        console.error(e);
        status.textContent = "The file couldn’t be made. Try fewer bars.";
      } finally { wav.disabled = false; }
    } });
    page.show({ top: [], stage: ask("Save it as a file", p("MIDI opens in other music programs. WAV is the sound itself."), status), keys: bed(2, [midi, wav]), pedal: { label: "Back to the sketch", go: true, run: page.pop } });
  }

  const step = (fn) => () => {
    const next = fn(hist), was = now();
    if (next === hist) return;
    hist = next;
    selected = null;
    save(); refresh(was);
  };
  const undo = step(sk.undo), redo = step(sk.redo), undoKey = keyOf("Undo", { run: undo }), redoKey = keyOf("Redo", { run: redo });

  /** Brings every control up to date. was: the sketch before, to see what moved. */
  function refresh(was) {
    const s = now();
    title.textContent = s.title;
    loopKey.setAttribute("aria-pressed", String(!!s.loop));
    undoKey.disabled = !hist.past.length;
    redoKey.disabled = !hist.future.length;
    if (droneOf !== s.key) lastKeys.replaceChildren(bed(6, [undoKey, redoKey, loopKey, homeKey(), keyOf("Set up", { name: "Name, speed, key and sound", run: sheet }), keyOf("Save", { name: "Save as a file", run: files })], "row2 six"));
    // A new meter has other lengths and steps, so its panel is built afresh.
    if (was.meter !== s.meter) { len = 1; fine = null; half = false; open(tab); } else view?.draw();
    if (was !== s && was.title === s.title) replay();
  }

  const shortcuts = (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.target.matches("input, textarea, select")) return;
    const k = e.key.toLowerCase();
    if (k === "z") (e.shiftKey ? redo : undo)(); else if (k === "y") redo(); else return;
    e.preventDefault();
  };
  document.addEventListener("keydown", shortcuts);
  screen.show({ top, stage: panel, keys: [trackKeys, ownKeys, lastKeys], pedal: null, stud: false });
  showPlaying(false);
  refresh(now());
  open(tab);
  screen.focusHeading();

  return () => { alive = false; stop(); drone?.quiet(); document.removeEventListener("keydown", shortcuts); ctx.sound.stopAll(); };
}

const legendKey = (kind) => s("svg", { width: 20, height: 12, "aria-hidden": "true" }, s("g", { class: "sk-block", "data-kind": kind }, rect(1.5, 1.5, 17, 9, "sk-shape", 2)));
