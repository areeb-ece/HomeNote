// The cold note check: a note from memory, before any other sound. Used on Today, at the start
// of a session, and in the dialog that comes up before the day's first pitched sound.
import { h, clear } from "../ui.js";
import rules from "../lib/content/rules.js";
import { say } from "./bits.js";
import { coldNote, coldStatus, quietLeft, recordCold } from "../lib/session/reference.js";
import { drillInfo } from "../lib/drills/contract.js";
import { drillOf } from "../lib/drills/index.js";
import { createRng } from "../lib/rng.js";
import { dayOf } from "../lib/date.js";
import { createTracker } from "../lib/listen/track.js";
import { selfMark, micLevel } from "./inputs/shared.js";
import { openMic } from "./mic.js";

const { trueNoteSec, imagineSec, holdMs } = rules.coldCheck;

/**
 * @param {{ onDone(how: "done"|"skip"): void }} o
 * @returns a clean-up function
 */
export function coldCheck(el, ctx, { onDone, extra = false }) {
  const { store, sound } = ctx, note = coldNote(store.state.saved, Date.now());
  const body = h("div", { class: "stack", tabindex: "-1" });
  let alive = true, off = () => {}, timer = 0, playing = null;
  // Its own note only: stopping everything would also drop the press that is waiting on this check.
  const quietNow = () => { playing?.stop(); playing = null; };
  const truth = async () => { quietNow(); playing = await sound.revealCold(note + "3", trueNoteSec); if (!alive) quietNow(); };
  const button = (text, run, primary = false) => h("button", { type: "button", class: primary ? "sd-btn sd-primary" : "sd-btn", text, on: { click: run } });
  const step = (...parts) => { if (!alive) return; off(); off = () => {}; clear(body).append(...parts.filter(Boolean)); body.focus({ preventScroll: true }); };
  const skip = () => { store.patch("saved", { ref: { ...store.state.saved.ref, skippedOn: dayOf(Date.now()) } }); onDone("skip"); };

  function ready() {
    const left = quietLeft(store.state.saved, Date.now()), first = store.state.saved.ref.checks.length === 0;
    step(
      h("p", null, say(first ? `${drillInfo("ref-cold").intro}` : "One note from memory, before you hear anything else.")),
      left ? h("p", { text: "You heard notes here within the last hour, so this one is practice and won't count." }) : h("p", { text: "Has it been quiet for the last hour? No music and no tuning." }),
      h("div", { class: "actions" },
        left ? button("Start", () => sing(false), true) : [button("It's been quiet", () => sing(true), true), button("I've heard music", () => sing(false))],
        extra ? null : button("Skip today", skip)));
  }

  async function sing(quiet) {
    // Opened from this press, and closed as soon as the note is in.
    const mic = store.state.saved.settings.mic ? await openMic(ctx) : null;
    if (!alive) { mic?.close(); return; }
    const parts = [h("p", { class: "ask-big" }, say(note)), h("p", { class: "lead", text: "Sing it from memory and hold it. A guess is fine." })];
    const byHand = () => step(...parts, h("div", { class: "actions" }, button("I've sung it. Play the note", () => hearFirst(quiet), true)), tuner(quiet));
    if (!mic) { byHand(); return; }
    // No pitch is shown while they sing: that would be tuning by eye.
    const tracker = createTracker({ holdMs }), level = micLevel(mic), status = h("p", { class: "sd-note", role: "status", text: "Listening." });
    step(...parts, level.el ?? level, status, h("div", { class: "actions" }, button("Mark it myself", () => { mic.close(); byHand(); })));
    const stop = mic.listen((f) => {
      tracker.push({ t: f.t * 1000, hz: f.hz, clarity: f.clarity, db: f.db });
      const s = tracker.state();
      if (s.status !== "held" || s.ms < holdMs) return;
      const got = { hz: s.hz, ms: s.ms };
      off();
      keep(quiet, got, "mic");
    });
    off = () => { off = () => {}; stop(); level.destroy?.(); mic.close(); };
  }
  function tuner(quiet) {
    const input = h("input", { class: "sd-input", id: "tunerCents", type: "number", min: "-600", max: "600", step: "1", inputmode: "numeric" });
    const form = h("form", { class: "actions" }, h("div", { class: "sd-field" }, h("label", { class: "sd-label", for: "tunerCents" }, "Cents from ", say(note)), input), h("button", { type: "submit", class: "sd-btn", text: "Use this" }));
    form.addEventListener("submit", (e) => { e.preventDefault(); const cents = Number(input.value); if (input.value !== "" && Math.abs(cents) <= 600) keep(quiet, { cents }, "tuner"); else input.focus(); });
    return h("details", null, h("summary", { text: "I used a tuner" }), form);
  }
  // Without a mic the note has to be heard to be marked. It is kept as said, whatever comes after.
  function hearFirst(quiet) {
    truth();
    step(h("p", { class: "ask-big" }, say(note)), h("p", { class: "lead", text: "Was yours the same note? Any octave counts." }),
      selfMark((answer) => keep(quiet, answer, answer.self, true)));
  }

  function keep(quiet, answer, how, heard = false) {
    const saved = store.state.saved, drill = drillOf("ref-cold"), result = drill.grade(drill.make({ notes: [note] }, createRng(1)), answer);
    const { cents } = result;
    store.patch("saved", recordCold(saved, { note, cents, how, quiet }, Date.now()));
    const line = cents === null ? { matched: "You had it.", little: "Close.", far: "Not this time." }[how] : cents === 0 ? "Exactly on it." : `${Math.abs(cents)} cents ${cents > 0 ? "high" : "low"}. ${Math.abs(cents) <= rules.coldCheck.withinCents ? "That counts as the note." : "A half step is 100."}`;
    step(h("p", { class: "ask-big" }, say(note)), h("p", { class: "lead", text: line }), h("p", null, say(result.explain)),
      h("div", { class: "actions" }, button(heard ? "Hear it again" : "Hear the true note", truth, !heard), button("Next", imagine, heard)));
    if (!heard) truth();
  }
  function imagine() {
    quietNow();
    const left = h("div", { class: "time-bar" }), started = performance.now();
    const go = button("Done", () => onDone("done"), true);
    step(h("p", { class: "lead", text: "Sing it once. Then hear it in your head, in silence." }), left, h("div", { class: "actions" }, go));
    const tick = () => { const share = Math.min(1, (performance.now() - started) / (imagineSec * 1000)); left.style.setProperty("--time", `${100 * (1 - share)}%`); if (share < 1 && alive) timer = setTimeout(tick, 250); };
    tick();
  }

  el.append(body);
  ready();
  return () => { alive = false; clearTimeout(timer); off(); quietNow(); };
}
export const coldDue = (ctx) => coldStatus(ctx.store.state.saved, Date.now()) === "due";
