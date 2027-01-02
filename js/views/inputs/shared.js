// What every answer input shares: one commit, a lock, listeners that go away with it, and the
// pieces for singing that other screens use too.
import { h } from "../../ui.js";
import { bed, key } from "../../keys.js";
import { createTracker } from "../../lib/listen/track.js";

const TEXT_FIELD = "input:not([type=button], [type=checkbox], [type=radio], [type=range], [inputmode=none]), textarea, select, [contenteditable]:not([contenteditable=false])";

/**
 * The part of an input that isn't about what is being asked. `beds` holds its keys, `stage`
 * what it puts on the stage. The player asks for both, and for the pedal when it has one.
 */
export function createInput(env, kind) {
  const stage = h("div", { class: "input", "data-input": kind }), beds = h("div", { class: "input-keys", "data-input": kind });
  const cleanups = new Set(), locks = [];
  let locked = false, dead = false, live = true;

  const input = {
    stage, beds,
    /** { label, go, run }, or null for an input that is answered by its keys alone. */
    pedal: null,
    get locked() { return locked || dead; },
    get live() { return live && !locked && !dead; },
    /** Keys can't be pressed while the chords before the note still sound. */
    setLive(on) {
      live = on;
      for (const b of beds.querySelectorAll("[data-answer]")) b.disabled = !on;
    },
    lock() {
      if (locked) return;
      locked = true;
      for (const fn of locks) fn();
    },
    onLock: (fn) => locks.push(fn),
    /** The answer, once. */
    done(answer) {
      if (locked || dead) return;
      input.lock();
      env.commit(answer);
    },
    onDestroy: (fn) => cleanups.add(fn),
    /** Says the keys or the pedal have changed. */
    changed: () => { if (!locked && !dead) env.changed?.(); },
    /**
     * Shortcuts that work wherever the focus is. fn(event) returns true for a key it used,
     * which then goes no further, so the same press can't also move the player on.
     */
    keys(fn) {
      let used = null;
      const down = (e) => {
        if (!input.live || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        if (!beds.offsetParent && !stage.offsetParent) return;
        if (e.target.closest?.(TEXT_FIELD) || !fn(e)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        used = e.key;
      };
      // Firefox presses a focused button when Space comes up, whatever was done with it going down.
      const up = (e) => { if (used === " " && e.key === " ") e.preventDefault(); used = null; };
      // on the way down, so it comes first whenever the player's own listener was added
      document.addEventListener("keydown", down, true);
      document.addEventListener("keyup", up, true);
      cleanups.add(() => { document.removeEventListener("keydown", down, true); document.removeEventListener("keyup", up, true); });
    },
    every(ms, fn) {
      const id = setInterval(fn, ms), stop = () => clearInterval(id);
      cleanups.add(stop);
      return stop;
    },
    /** Mic frames until the returned function is called, or the input goes. */
    listen(fn) {
      const off = env.mic.listen((frame) => { if (!dead) fn(frame); });
      const stop = () => { off(); cleanups.delete(stop); };
      cleanups.add(stop);
      return stop;
    },
    destroy() {
      if (dead) return;
      dead = true;
      for (const fn of [...cleanups]) fn();
      cleanups.clear();
    },
  };
  return input;
}

/** A key that is part of the answer: dead until the note being asked about sounds. */
export const answerKey = (input, label, run, o = {}) => key(label, { ...o, data: { answer: "", ...o.data }, run: () => { if (input.live) run(); } });

const SELF = [["matched", "Matched"], ["little", "A little off"], ["far", "Far off"]];
/** "How close was it?" Three keys that commit({ self }) once. */
export function selfKeys(commit) {
  let done = false;
  return bed(3, SELF.map(([self, label]) => key(label, { data: { self }, run: () => { if (!done) { done = true; commit({ self }); } } })), "pick3");
}

/** One line that thickens when the mic hears something, and says nothing about pitch. It runs from -60 to -12 dBFS. */
export function micLevel(mic) {
  const line = h("div", { class: "level", role: "img", "aria-label": "Microphone level" }), el = h("div", { class: "levelw" }, line);
  const off = mic.listen((frame) => line.style.setProperty("--level", Math.min(1, Math.max(0, (frame.db + 60) / 48)).toFixed(2)));
  el.destroy = off;
  return el;
}
export const SILENT = 5; // seconds of nothing before the app says it can't hear you
const HEARD = -50; // dBFS, above a quiet room
/**
 * Calls run() once when the mic has heard nothing for five seconds. from(): the moment on the
 * mic's clock the person was asked to sing, or undefined while they are still listening.
 */
export function silence(mic, run, from = null) {
  let since = null;
  const off = mic.listen((f) => {
    const start = from ? from() : 0;
    if (start === undefined || start > f.t) { since = null; return; }
    if (f.db > HEARD) { since = f.t; return; }
    since ??= f.t;
    if (f.t - since >= SILENT) { off(); run(); }
  });
  return off;
}

const toMidi = (hz) => Math.round(69 + 12 * Math.log2(hz / 440));
/**
 * Calls found(midi) once a note has been held for 150 ms. A note already ringing when the
 * listening starts is the last answer dying away, so it waits for a gap first.
 */
export function holdNote(input, found) {
  const tracker = createTracker({ holdMs: 150 });
  let armed = false;
  const stop = input.listen((frame) => {
    armed ||= !(frame.hz > 0) || frame.clarity < 0.9 || frame.db < HEARD;
    if (!armed) return;
    tracker.push({ ...frame, t: frame.t * 1000 });
    const { status: now, hz } = tracker.state();
    if (now === "held") { stop(); found(toMidi(hz)); }
  });
  input.onLock(stop);
}
export { toMidi };
