// One sketch: transport, a tab per track, settings, export and delete. The music itself is
// worked out in js/lib/sketch.js; this screen draws it and passes on what was pressed.
import { h, clear, icon, plainMusic } from "../ui.js";
import { droneButton } from "./bits.js";
import { createGrid } from "./sketch-grid.js";
import { s, rect } from "./draw/svg.js";
import { button, choice, pager, numeral, chordName, tabDrawing, download, fileName } from "./sketch-parts.js";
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

export function mountEditor(el, ctx, id) {
  const pieces = () => ctx.store.state.saved.pieces;
  const found = pieces().find((p) => p.kind === "sketch" && p.id === id);
  if (!found) { el.append(h("h1", { text: "Sketchpad" }), h("p", { text: "That sketch isn't here." }), h("a", { class: "sd-btn", href: "#/sketch", text: "All sketches" })); return () => {}; }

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
  const playIcon = h("span", { class: "slot" }, icon("play")), playText = h("span", { text: "Play" });
  const playBtn = h("button", { type: "button", class: "sd-btn sd-primary", "aria-pressed": "false" }, playIcon, playText);
  const showPlaying = (on) => { playBtn.setAttribute("aria-pressed", String(on)); playText.textContent = on ? "Stop" : "Play"; playIcon.replaceChildren(icon(on ? "pause" : "play")); };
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
  playBtn.addEventListener("click", () => (playing ? stop() : play()));
  const loopBtn = button("Loop", () => change({ ...now(), loop: !now().loop }), "sd-btn", { "aria-pressed": "false" });
  loopBtn.prepend(icon("repeat"));

  let drone = null;
  const droneSlot = h("span", { class: "slot" });
  function newDrone() {
    if (drone?.getAttribute("aria-pressed") === "true") drone.click();
    drone = droneButton(ctx.sound, `${now().key}3`, "Home note");
    droneSlot.replaceChildren(drone);
  }

  const tempoOut = h("output", { class: "sd-num" });
  const tempo = h("input", { type: "range", class: "sd-range", min: "40", max: "200", step: "1", "aria-label": "Tempo, beats a minute" });
  tempo.addEventListener("input", () => (tempoOut.textContent = `${tempo.value} BPM`));
  tempo.addEventListener("change", () => change({ ...now(), bpm: +tempo.value }));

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

    const lengths = choice("Note length", sk.lengthsFor(now().meter).map((l) => ({ value: l.len, name: l.name })), len, (v) => { len = v; update(); });
    const nudge = (sign) => () => { const n = chosen(); if (n) change(sk.resize(now(), track, n.at, n.len + sign * cell())); };
    const longer = button("Longer", nudge(1)), shorter = button("Shorter", nudge(-1)), del = button("Delete", remove);
    const over = h("p", { class: "sk-over" });
    const legend = h("ul", { class: "draw-legend" }, Object.entries({ chord: "In the chord", passing: "In the key", outside: "Outside the key" }).map(([kind, name]) => h("li", null, legendKey(kind), name)));
    const out = h("label", { class: "sd-check" }, h("input", { type: "checkbox", checked: outside, on: { change: (e) => { outside = e.target.checked; update(); } } }), "Show notes outside the key");
    const tabBtn = button("Tab view", () => { asTab = !asTab; tabBtn.setAttribute("aria-pressed", String(asTab)); update(); }, "sd-btn", { "aria-pressed": String(asTab) });
    const rollBox = h("div", { class: "stack" }, grid.el, over, legend, out);

    function update() {
      const n = chosen();
      if (!n) selected = null;
      for (const b of [longer, shorter, del]) b.disabled = !n;
      rollBox.hidden = asTab;
      tabHolder.hidden = !asTab;
      if (asTab) { const span = page(lastWidth, 30); drawTab(span, lastWidth + 50); } else grid.draw();
      const chord = sk.chordAt(now(), n?.at ?? cursor.beat);
      over.replaceChildren(...(chord ? ["Over ", chordName(chord.symbol), ", the ", ...numeral(chord.numeral), " chord"] : []));
      over.hidden = !chord;
    }
    return {
      nodes: [lengths, h("div", { class: "actions" }, longer, shorter, del), pages, rollBox, tabHolder, h("div", { class: "actions" }, tabBtn)],
      follow: true, draw: update, head: (beat) => grid.playhead(beat),
    };
  }

  function chordsPanel() {
    const list = h("div", { class: "sk-slots", role: "group", "aria-label": "Chords, bar by bar" });
    const picks = h("div", { class: "stack sk-palette", role: "group" });
    const per = choice("Chords in each bar", [{ value: false, name: "One per bar" }, { value: true, name: "Two per bar" }], half, (v) => { half = v; slot = 0; update(); });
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
        buttons = slots.map((_, i) => h("button", { type: "button", class: "sd-btn sk-slot", on: { click: () => { slot = i; update(); } } }));
        list.replaceChildren(...buttons);
      }
      slots.forEach((s, i) => {
        const c = chordIn(s), b = buttons[i];
        b.setAttribute("aria-pressed", String(i === slot));
        b.replaceChildren(h("small", { text: half ? `${s.bar + 1}.${(i % 2) + 1}` : String(s.bar + 1), "aria-hidden": "true" }), h("span", { class: "sr-only", text: `${slotName(s, i)}: ` }),
          ...(c ? [h("b", null, numeral(c.numeral)), h("span", null, chordName(sk.chordAt(now(), s.at).symbol))] : [h("b", { text: "+", "aria-hidden": "true" }), h("span", { class: "sr-only", text: "empty" })]));
      });
      const s = slots[slot], mine = chordIn(s)?.numeral ?? null, all = sk.palette(now().key, now().mode);
      const item = (p) => h("button", { type: "button", class: "sd-btn sk-pick", "aria-pressed": String(p.numeral === mine), on: { click: () => pick(p.numeral) } }, h("b", null, numeral(p.numeral)), h("span", null, chordName(p.symbol)));
      const focused = picks.contains(document.activeElement) ? [...picks.querySelectorAll("button")].indexOf(document.activeElement) : -1;
      picks.setAttribute("aria-label", `Chords for ${slotName(s, slot)}`);
      picks.replaceChildren(h("h2", { text: slotName(s, slot) }),
        h("div", { class: "sk-picks" }, all.filter((p) => p.inKey).map(item)),
        h("h3", { text: "From outside the key" }),
        h("div", { class: "sk-picks" }, all.filter((p) => !p.inKey).map(item)),
        button("No chord here", () => pick(null)));
      if (focused >= 0) picks.querySelectorAll("button")[focused]?.focus();
    }
    return {
      nodes: [per, list, picks], follow: false, draw: update,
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
    const steps = choice("Steps", [{ value: false, name: "Wide steps" }, { value: true, name: "Fine steps" }], fine, (v) => { fine = v; grid.draw(); });
    return { nodes: [steps, pages, grid.el], follow: true, draw: () => grid.draw(), head: (beat) => grid.playhead(beat) };
  }

  const panel = h("div", { class: "stack sk-panel", role: "tabpanel", id: "sk-panel" });
  const tabs = h("div", { class: "sd-tabs", role: "tablist", "aria-label": "Track" }, TABS.map(([key, name]) => h("button", { type: "button", class: "sd-tab", role: "tab", id: `sk-tab-${key}`, "aria-controls": "sk-panel", text: name, on: { click: () => open(key) } })));
  tabs.addEventListener("keydown", (e) => {
    const i = TABS.findIndex(([k]) => k === tab), to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault();
    open(TABS[(to + TABS.length) % TABS.length][0]);
    tabs.querySelector('[aria-selected="true"]').focus();
  });
  function open(key) {
    tab = key; selected = null; cursor.note = null;
    for (const b of tabs.children) { const on = b.id === `sk-tab-${key}`; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; }
    panel.setAttribute("aria-labelledby", `sk-tab-${key}`);
    view = key === "chords" ? chordsPanel() : key === "drums" ? drumsPanel() : rollPanel(key);
    clear(panel).append(...view.nodes);
    view.draw();
  }

  /* ── settings ── */
  const select = (items, run) => {
    const s = h("select", { class: "sd-select", on: { change: () => run(s.value) } }, items.map(([value, name]) => h("option", { value, text: name })));
    return s;
  };
  const field = (label, control) => (control.setAttribute("aria-label", label), h("label", { class: "sd-field" }, h("span", { class: "sd-label", text: label }), control));
  const bars = h("input", { type: "number", class: "sd-input", min: "1", max: "64", inputmode: "numeric", on: { change: (e) => { if (!change(sk.setBars(now(), +e.target.value))) refresh(now()); } } });
  const meter = select(sk.METERS.map((m) => [m.meter, m.meter]), (v) => change(sk.setMeter(now(), v)));
  const keySel = select([], (v) => change(sk.transposeTo(now(), v)));
  const mode = select([["major", "Major"], ["minor", "Minor"]], (v) => change(sk.setMode(now(), v)));
  const sound = select([["keys", "Keys"], ["guitar", "Guitar"]], (v) => change({ ...now(), sound: v }));
  const settings = h("details", { class: "sk-settings" }, h("summary", { text: "Bars, meter and key" }),
    h("div", { class: "sk-fields" }, field("Bars", bars), field("Meter", meter), field("Key", keySel), field("Major or minor", mode), field("Melody sound", sound)));

  /* ── undo, export, delete ── */
  const step = (fn) => () => {
    const next = fn(hist), was = now();
    if (next === hist) return;
    hist = next;
    selected = null;
    save(); refresh(was);
  };
  const undoBtn = button("Undo", step(sk.undo)), redoBtn = button("Redo", step(sk.redo));
  const status = h("p", { class: "sd-note", role: "status" });
  const midiBtn = button("MIDI file", () => { download(sketchToMidi(now()), "audio/midi", `${fileName(now().title)}.mid`); status.textContent = "Saved to your downloads."; });
  const wavBtn = button("WAV file", async () => {
    const sketch = now(), { events, seconds } = sk.sketchEvents(sketch);
    wavBtn.disabled = true;
    status.textContent = "Making the file…";
    try {
      const data = await mixDown(events, seconds, RATE, { breathe, onProgress: (p) => (status.textContent = `Making the file… ${Math.round(p * 100)}%`) });
      if (!alive) return;
      download(encodeWav([data], RATE), "audio/wav", `${fileName(sketch.title)}.wav`);
      status.textContent = "Saved to your downloads.";
    } catch (e) {
      console.error(e);
      status.textContent = "The file couldn't be made. Try fewer bars.";
    } finally { wavBtn.disabled = false; }
  });
  const danger = h("div", { class: "actions" });
  const askDelete = () => {
    const keep = button("Keep it", () => { showDelete(); danger.firstChild.focus(); });
    danger.replaceChildren(h("span", { text: "Delete this sketch for good?" }), button("Yes, delete", () => {
      stop();
      ctx.store.patch("saved", { pieces: pieces().filter((p) => p.id !== id) });
      ctx.go("sketch");
    }, "sd-btn sd-danger"), keep);
    keep.focus();
  };
  function showDelete() { danger.replaceChildren(button("Delete sketch", askDelete, "sd-btn sd-danger")); }
  showDelete();

  const title = h("input", { type: "text", class: "sd-input", "aria-label": "Sketch name", maxlength: "80", on: { change: (e) => { const t = e.target.value.trim() || "Sketch"; if (!change({ ...now(), title: t })) e.target.value = now().title; } } });

  /** Brings every control up to date. was: the sketch before, to see what moved. */
  function refresh(was) {
    const s = now();
    title.value = s.title;
    loopBtn.setAttribute("aria-pressed", String(!!s.loop));
    tempo.value = String(s.bpm);
    tempoOut.textContent = `${s.bpm} BPM`;
    bars.value = String(s.bars);
    meter.value = s.meter;
    mode.value = s.mode;
    sound.value = s.sound ?? "keys";
    keySel.replaceChildren(...sk.keysFor(s.mode).map((k) => h("option", { value: k, text: plainMusic(k) })));
    keySel.value = s.key;
    undoBtn.disabled = !hist.past.length;
    redoBtn.disabled = !hist.future.length;
    if (!drone || was.key !== s.key) newDrone();
    // A new meter has other lengths and steps, so its panel is built afresh.
    if (was.meter !== s.meter) { len = 1; fine = null; half = false; open(tab); } else view?.draw();
    if (was !== s && was.title === s.title) replay();
  }

  el.append(
    h("h1", { class: "sr-only", text: "Sketchpad" }),
    h("div", { class: "sk-top" }, h("a", { class: "sd-btn", href: "#/sketch" }, icon("prev"), "Back"), title),
    h("div", { class: "actions" }, playBtn, loopBtn, droneSlot),
    h("div", { class: "sk-tempo" }, tempo, tempoOut),
    h("div", { class: "actions" }, undoBtn, redoBtn),
    tabs, panel, said, settings,
    h("section", { class: "stack" }, h("h2", { text: "Export" }), h("div", { class: "actions" }, midiBtn, wavBtn), status),
    danger);
  el.onkeydown = (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.target.matches("input, textarea, select")) return;
    const k = e.key.toLowerCase();
    if (k === "z") (e.shiftKey ? redoBtn : undoBtn).click(); else if (k === "y") redoBtn.click(); else return;
    e.preventDefault();
  };
  refresh(now());
  open(tab);

  return () => { alive = false; stop(); el.onkeydown = null; ctx.sound.stopAll(); };
}

const legendKey = (kind) => s("svg", { width: 20, height: 12, "aria-hidden": "true" }, s("g", { class: "sk-block", "data-kind": kind }, rect(1.5, 1.5, 17, 9, "sk-shape", 2)));
