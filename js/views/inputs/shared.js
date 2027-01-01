// What every answer input shares: one commit, a lock, listeners that go away with it, and the
// two controls other screens use too (self-marking and the mic level).
import { h, icon } from "../../ui.js";
import { createTracker } from "../../lib/listen/track.js";

const TEXT_FIELD = "input:not([type=button], [type=checkbox], [type=radio], [type=range]), textarea, select, [contenteditable]:not([contenteditable=false])";

/** The part of an input that isn't about what is being asked. */
export function createInput(env, kind) {
  const el = h("div", { class: "input", "data-input": kind });
  const cleanups = new Set(), locks = [];
  let locked = false, dead = false;

  const input = {
    el,
    get locked() { return locked || dead; },
    /** Nothing more can be entered. Everything stays readable. */
    lock() {
      if (locked) return;
      locked = true;
      for (const fn of locks) fn();
      for (const b of el.querySelectorAll("button")) b.setAttribute("aria-disabled", "true");
    },
    onLock: (fn) => locks.push(fn),
    /** The answer, once. */
    done(answer) {
      if (locked || dead) return;
      input.lock();
      env.commit(answer);
    },
    onDestroy: (fn) => cleanups.add(fn),
    /**
     * Shortcuts that work wherever the focus is. fn(event) returns true for a key it used,
     * which then goes no further, so the same press can't also move the player on.
     */
    keys(fn) {
      let used = null;
      const down = (e) => {
        if (locked || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        if (!el.isConnected || document.querySelector("dialog[open]") || e.target.closest?.(TEXT_FIELD)) return;
        if (!fn(e)) return;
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

/** A button with words, and an icon before them if named. */
export function button(label, run, { cls = "sd-btn", pic = null, ...props } = {}) {
  return h("button", { type: "button", class: cls, ...props, on: { click: (e) => { if (e.currentTarget.getAttribute("aria-disabled") !== "true") run(); } } }, pic && icon(pic), label);
}
/** A line that is read out when it changes. */
export function status(text = "") {
  const el = h("p", { class: "input-status", role: "status", text });
  el.say = (next) => { if (el.textContent !== next) el.textContent = next; };
  return el;
}
export const srOnly = (...children) => h("span", { class: "sr-only" }, ...children);

/** Right or wrong on an element: an attribute, a tick or a cross, and words for a screen reader. */
export function markOn(el, right, words) {
  el.dataset.mark = right ? "right" : "wrong";
  el.append(icon(right ? "check" : "close"), srOnly(words ?? (right ? "right" : "wrong")));
}
/** The same for an .answer-key, which draws its own tick or cross. */
export function markKey(el, right, words) {
  el.dataset.mark = el.dataset.verdict = right ? "right" : "wrong";
  el.append(srOnly(", " + words));
}

const SELF = [["matched", "Matched"], ["little", "A little off"], ["far", "Far off"]];
/** "How close was it?" Three buttons that commit({ self }) once. */
export function selfMark(commit) {
  let done = false;
  const buttons = SELF.map(([self, label]) => button(label, () => {
    if (done) return;
    done = true;
    commit({ self });
  }, { cls: "answer-key", "data-self": self }));
  return h("div", { class: "input-self", role: "group", "aria-label": "How close was it?" }, h("p", { class: "input-ask", text: "How close was it?" }), h("div", { class: "input-three" }, buttons));
}

/**
 * How loud the mic hears it, and nothing about pitch. Returns the meter, with .destroy().
 * The bar runs from -60 to -12 dBFS.
 */
export function micLevel(mic) {
  const el = h("div", { class: "meter", role: "img", "aria-label": "Microphone level" });
  const off = mic.listen((frame) => el.style.setProperty("--level", `${Math.round(Math.min(1, Math.max(0, (frame.db + 60) / 48)) * 100)}%`));
  el.destroy = off;
  return el;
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
    armed ||= !(frame.hz > 0) || frame.clarity < 0.9 || frame.db < -50;
    if (!armed) return;
    tracker.push({ ...frame, t: frame.t * 1000 });
    const { status: now, hz } = tracker.state();
    if (now === "held") { stop(); found(toMidi(hz)); }
  });
  input.onLock(stop);
}
export { toMidi };
