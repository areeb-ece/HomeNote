// A lesson's sound example, drawn. A rhythm shows as a grid. Notes show as a roll, on a
// staff, or on the person's instrument.
import { h } from "../ui.js";
import { link } from "../keys.js";
import { exampleOf, writtenFor, written } from "../lib/lesson-example.js";
import { positionsOf } from "../lib/guitar.js";
import { midi } from "../lib/note.js";
import { chooseFrets } from "../lib/layout.js";
import { roll } from "./draw/roll.js";
import { staff } from "./draw/staff.js";
import { fretboard } from "./draw/fretboard.js";
import { piano } from "./draw/piano.js";
import { rhythmGrid } from "./draw/rhythm-grid.js";

/**
 * @param {string} text lesson notation
 * @param {{ name: string, settings: object, start?: "roll"|"staff"|"instrument" }} o
 * @returns {HTMLElement & { setTime(seconds: number|null): void }}
 */
export function exampleView(text, { name, settings, start = "roll" }) {
  const ex = exampleOf(text), box = h("div", { class: "example", "data-solid": "" });
  if (ex.kind === "rhythm") {
    const grid = rhythmGrid({ pattern: ex.pattern, label: `${name}, as a rhythm grid` });
    const step = 60 / ex.pattern.bpm / ex.pattern.stepsPerBeat;
    box.append(grid);
    box.setTime = (s) => grid.setStep(s == null || s < 0 ? null : Math.min(ex.pattern.steps.length - 1, Math.floor(s / step)));
    return box;
  }
  let now = null;
  const guitar = settings.instrument === "guitar", stage = h("div");
  const VIEWS = {
    roll: ["Grid", () => (now = roll({ events: ex.events, seconds: ex.seconds, label: `${name}, on a grid: higher is higher in pitch` }))],
    staff: ["Staff", () => { const w = writtenFor(ex.notes, settings.instrument); return staff({ items: ex.items.map((i) => written(i, w)), clef: w.clef, label: `${name}, on a staff` }); }],
    instrument: [guitar ? "Fretboard" : "Piano", () => instrumentView(ex.notes, { name, settings, events: ex.items.filter((i) => i.notes) })],
  };
  const tabs = h("div", { class: "pick", role: "group", "aria-label": "How to show it" });
  const open = (id) => {
    now = null;
    stage.replaceChildren(VIEWS[id][1]());
    for (const b of tabs.children) b.setAttribute("aria-pressed", String(b.dataset.view === id));
  };
  for (const [id, [title]] of Object.entries(VIEWS)) tabs.append(link(title, () => open(id), { "data-view": id }));
  box.append(tabs, stage);
  open(start);
  box.setTime = (s) => now?.setTime(s);
  return box;
}

// A chord too wide for one hand still shows where each of its notes is.
const alone = (note) => ({ note, ...positionsOf(note).sort((a, b) => a.fret - b.fret)[0] });

/** Every note of a list on the fretboard or the piano, named. `events` places them as they are played. */
export function instrumentView(notes, { name, settings, events = notes.map((note) => ({ notes: [note] })) }) {
  if (settings.instrument !== "guitar") {
    const low = notes[0], high = notes.at(-1);
    return piano({ from: "C" + (Math.floor(midi(low) / 12) - 1), to: "B" + (Math.floor(midi(high) / 12) - 1), marks: notes.map((note) => ({ note, text: note.replace(/-?\d+$/, "") })), label: `${name}, on the piano` });
  }
  const spots = new Map(), placed = chooseFrets(events, { maxFret: 15 });
  const list = placed.flatMap((p, i) => p ?? events[i].notes.map(alone)).filter((p) => p.string);
  for (const p of list) spots.set(`${p.string}/${p.fret}`, { string: p.string, fret: p.fret, text: p.note.replace(/-?\d+$/, "") });
  const marks = [...spots.values()], frets = marks.map((m) => m.fret);
  const from = Math.min(...frets) <= 5 ? 0 : Math.min(...frets) - 1;
  return fretboard({ marks, from, to: Math.max(from + 5, ...frets), leftHanded: settings.leftHanded, label: `${name}, on the fretboard` });
}
