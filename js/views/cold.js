// The cold note check: a note from memory, before any other sound. It is the first screen of
// the day on Today, and comes up over any page before the day's first pitched sound.
import rules from "../lib/content/rules.js";
import { h, say } from "../ui.js";
import { ask, bed, field, key, link, p, q } from "../keys.js";
import { coldNote, coldStatus, quietLeft, recordCold } from "../lib/session/reference.js";
import { drillInfo } from "../lib/drills/contract.js";
import { drillOf } from "../lib/drills/index.js";
import { createRng } from "../lib/rng.js";
import { dayOf } from "../lib/date.js";
import { createTracker } from "../lib/listen/track.js";
import { micLevel, silence } from "./inputs/shared.js";
import { openMic } from "./mic.js";

const { trueNoteSec, imagineSec, holdMs, withinCents } = rules.coldCheck;
const SELF = [["matched", "Matched"], ["little", "A little off"], ["far", "Far off"]];

export const coldDue = (ctx) => coldStatus(ctx.store.state.saved, Date.now()) === "due";
/** Without its words: the note, as large as the screen allows. */
const letter = (note) => h("span", { class: "letter" }, say(note));
const side = (title, ...more) => { const el = ask(title, ...more); el.classList.add("side"); el.removeAttribute("data-big"); return el; };

/** The first screen: what to sing, and why it is quiet. */
export function coldStage(ctx, { title = "Sing this note from memory", lead = null, onSkip = null } = {}) {
  const { saved } = ctx.store.state, now = Date.now(), heard = quietLeft(saved, now) > 0;
  const why = heard ? "You heard notes here within the last hour, so this one is practice and won't count." : lead ?? (saved.ref.checks.length ? "Before any other sound today." : drillInfo("ref-cold").intro);
  return [side(title, p(why), onSkip && link("Heard music already? Skip it today", onSkip)), letter(coldNote(saved, now))];
}
export const skipCold = (ctx) => ctx.store.patch("saved", { ref: { ...ctx.store.state.saved.ref, skippedOn: dayOf(Date.now()) } });
export const SUNG = "I’ve sung it. Play the note", LISTEN = "Listen to me";
/** What the pedal on the first screen says, and what it starts. Called from the press, so the sound and the mic may open. */
export const coldPedal = (ctx, run) => {
  const withMic = ctx.store.state.saved.settings.mic;
  return { label: withMic ? LISTEN : SUNG, go: true, run: () => { ctx.sound.unlock(); run({ note: coldNote(ctx.store.state.saved, Date.now()), quiet: quietLeft(ctx.store.state.saved, Date.now()) === 0, mic: withMic }); } };
};

/**
 * @param {{ onDone(how: "done"|"skip"): void, onCancel?(): void, top?: Node[], from?: { note, quiet, mic }|null, extra?: boolean }} o
 *   from: the first screen was Today's, and its pedal has been pressed
 * @returns a clean-up function
 */
export function coldCheck(screen, ctx, { onDone, onCancel = null, top = [], from = null, extra = false }) {
  const { store, sound } = ctx;
  let alive = true, off = () => {}, playing = null, before = null;
  // Its own note only: stopping everything would also drop the press that is waiting on this check.
  const quietNow = () => { playing?.stop(); playing = null; };
  const truth = async (note) => { quietNow(); playing = await sound.revealCold(note + "3", trueNoteSec); if (!alive) quietNow(); };
  const show = (s) => { if (alive) { off(); off = () => {}; screen.show({ top, ...s }); } };
  const done = (how) => { quietNow(); onDone(how); };

  function ready() {
    show({
      stage: coldStage(ctx, { onSkip: extra ? null : () => { skipCold(ctx); done("skip"); } }), keys: onCancel ? bed(1, [key("Not now", { run: onCancel })], "low") : [],
      pedal: coldPedal(ctx, sung),
    });
  }
  function sung(at) { if (at.mic) listen(at); else closeness(at); }

  async function listen(at) {
    const mic = await openMic(ctx);
    if (!alive) { mic?.close(); return; }
    if (!mic) { byHand(at); return; }
    // No pitch is shown while they sing: that would be tuning by eye.
    const level = micLevel(mic), stop = mic.listen(hear), tracker = createTracker({ holdMs });
    const close = () => { stop(); hush(); level.destroy(); };
    const hush = silence(mic, () => { close(); off = () => {}; mute(at); });
    show({ stage: [side("Sing it and hold it", p("Any octave. A guess is fine.")), letter(at.note), level], keys: [], pedal: { label: "I’ll mark it myself", run: () => { close(); off = () => {}; byHand(at); } }, say: "" });
    off = close;
    function hear(f) {
      tracker.push({ t: f.t * 1000, hz: f.hz, clarity: f.clarity, db: f.db });
      const s = tracker.state();
      if (s.status !== "held" || s.ms < holdMs) return;
      close(); off = () => {};
      keep(at, { hz: s.hz, ms: s.ms }, "mic");
      heard(at);
    }
  }
  const mute = (at) => show({ stage: ask("I can’t hear you.", q("Sing a little closer.")), keys: bed(2, [key("Hear it and mark it myself", { run: () => { sound.unlock(); closeness(at); } }), key("Check the microphone", { href: "#/settings/sound" })]), pedal: { label: "Listen again", go: true, run: () => listen(at) } });
  const byHand = (at) => show({ stage: [side("Sing it and hold it", p("Any octave. A guess is fine.")), letter(at.note)], keys: [], pedal: { label: SUNG, go: true, run: () => { sound.unlock(); closeness(at); } } });

  // Without a mic the note has to be heard to be marked. It is kept as said, whatever comes after.
  function closeness(at) {
    truth(at.note);
    show({
      stage: [side("How close were you?", link("I used a tuner", () => tuner(at))), letter(at.note)],
      keys: bed(3, SELF.map(([self, label]) => key(label, { run: () => { keep(at, { self }, self); after(at, self); } })), "pick3"),
      pedal: { label: "Hear it again", run: () => truth(at.note) },
    });
  }
  function tuner(at) {
    const f = field("Cents from the note, high or low", { type: "number", min: "-600", max: "600", step: "1", inputmode: "numeric" });
    screen.cover([ask("What did the tuner say?", f.el)], { label: "Use this", run() {
      const cents = Number(f.input.value);
      if (f.input.value === "" || !(Math.abs(cents) <= 600)) { f.fail("Write a number from −600 to 600. 0 is exactly on the note."); return false; }
      keep(at, { cents }, "tuner");
      queueMicrotask(() => heard(at));
      return true;
    } });
    f.input.focus();
  }

  let last = null;
  /** Kept at once. Changing the mark puts the new one in its place. */
  function keep({ note, quiet }, answer, how) {
    before ??= store.state.saved.ref;
    const drill = drillOf("ref-cold"), result = drill.grade(drill.make({ notes: [note] }, createRng(1)), answer);
    last = { result, how };
    store.patch("saved", recordCold({ ...store.state.saved, ref: before }, { note, cents: result.cents ?? null, how, quiet }, Date.now()));
  }
  // The microphone or a tuner said how close it was: the same three marks, with theirs chosen.
  function heard(at) {
    const { cents } = last.result, off_ = Math.abs(cents), mark = last.how in { matched: 1, little: 1, far: 1 } ? last.how : off_ <= withinCents ? "matched" : off_ <= 100 ? "little" : "far";
    const line = cents === null ? null : cents === 0 ? "Exactly on it." : `${off_} cents ${cents > 0 ? "high" : "low"}.`;
    truth(at.note);
    show({
      stage: [side(line ?? "Changed.", p(off_ > withinCents ? "A half step is 100." : "That counts as the note.")), letter(at.note)],
      keys: bed(3, SELF.map(([self, label]) => key(label, { pressed: self === mark, run: () => { keep(at, { self }, self); after(at, self); } })), "pick3"),
      pedal: { label: "Next", go: true, wait: 4, run: () => after(at, mark) },
    });
  }
  function after(at, mark) {
    if (extra && mark === "matched") { done("done"); return; }
    quietNow();
    show({
      stage: [side("Sing it once. Then hear it in your head, in silence.", mark === "matched" ? null : p(last.result.explain)), letter(at.note)], keys: bed(1, [key("Hear it again", { run: () => truth(at.note) })], "low"),
      pedal: { label: onCancel ? "Done" : "Next", go: true, wait: imagineSec, run: () => done("done") },
    });
  }

  if (from) sung(from); else ready();
  return () => { alive = false; off(); quietNow(); };
}
