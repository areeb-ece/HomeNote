// Asks one question and shows what was right. It gets the public part of the question from
// run.js; the rest comes only with the reveal. The felt comes up while it sounds.
import { ask, bed, key, p, q, small } from "../keys.js";
import { inputFor } from "./inputs/index.js";
import { songChart } from "./chart.js";
import { createRun } from "../lib/session/run.js";
import { drillInfo } from "../lib/drills/contract.js";
import { pitchClass } from "../lib/note.js";
import { createTracker } from "../lib/listen/track.js";
import { prompt } from "./prompts.js";

const FIRST = 2.5, BETWEEN = 1;              // seconds before the sound, by itself
const RIGHT = 2.5, SLOW = 3.5, TAKEN = 1.5;  // and before the next question

/**
 * @param {object} screen from the shell
 * @param {object} question
 * @param {{ mic: object|null, limitSec?: number|null, feedback?: boolean, shown?: boolean, first?: boolean, top?: Node[],
 *   onAnswer?(result, question): void, onDone(): void }} o
 *   feedback false: a test, which says nothing about the answer. shown: the answer comes with the question.
 * @returns clean-up
 */
export function askQuestion(screen, ctx, question, o) {
  // A whole song to write down is a screen of its own.
  if (question.input.kind === "chart") return songChart(screen, ctx, question, { onMarked: (value, result) => o.onAnswer?.(result, question), onEnd: o.onDone });
  let turn = mount(screen, ctx, question, o), again = false;
  // Paused in the middle of what can't be picked up again, a question starts over.
  const off = ctx.onHold?.((on) => {
    if (on) { again = turn.breaks(); if (again) turn.stop(); return; }
    if (again) { again = false; turn = mount(screen, ctx, question, { ...o, first: true }); }
  });
  return () => { off?.(); turn.stop(); };
}

function mount(screen, ctx, question, { mic, limitSec = null, feedback = true, shown = false, first = true, top, onAnswer = () => {}, onDone }) {
  const { sound, store } = ctx, run = createRun(question, { limitSec }), { pub } = run, { kind } = pub.input, { family, targetMs } = drillInfo(pub.drillId);
  const { settings } = store.state.saved, timers = new Set(), ends = [];
  let alive = true, handle = null, clock = 0, playing = false, started = false, lifted = false;
  const later = (fn, sec) => { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, Math.max(0, sec * 1000)); timers.add(id); };
  const canHear = () => pub.sounds && run.canReplay();

  const env = {
    settings, sound, mic, latencyMs: settings.latency?.ms ?? 0,
    commit: (answer) => finish(answer), open: () => run.open(),
    /** What a self-marked question is compared with. Resolves when it has been heard. */
    hearAnswer: () => new Promise((done) => { const events = run.hear(); if (!events) { done(); return; } sound.play(events, { onEnd: done }).then((got) => { if (!got) done(); }); }),
    hearAs: family === "ear" ? (answer) => hear(run.hearAs(answer)) : null,
    sing: (note) => sound.play([{ t: 0, dur: 0.6, notes: [note], sound: "keys" }], { main: false }),
    replay: () => play(), beat: (at) => screen.beat(at), say: (text) => screen.say(text),
    // A question that is answered in several steps keeps its pedal for Check, so hearing it again is a key.
    replayKey: () => (pub.sounds && pub.replays !== 0 && !shown ? (replay = key("Hear it again", { run: play })) : null),
    changed: () => { if (started && !run.result) pedal(); },
    restage(nodes, title) { if (run.result) return; screen.show({ stage: nodes ?? [ask(title), ...under], keys: input.input.beds, pedal: undefined, focus: "heading" }); started = true; pedal(); },
    mute,
  };
  let replay = null;
  const input = inputFor(pub, env), what = prompt(pub);
  const under = [...what.under, input.input.stage];
  const stage = () => [ask(what.title, ...what.more, input.line, input.err), ...under];

  function pedal() {
    if (run.result) return;
    const own = input.input.pedal;
    screen.setPedal(own ?? (pub.sounds ? { label: "Hear it again", title: input.taps ? "R" : "Space", run: play } : null));
  }
  /** The microphone heard nothing, or nothing it could name. */
  function mute(why, { again, self, label = "Hear it and mark it myself" }) {
    if (run.result || !alive) return;
    const back = (then) => { screen.show({ stage: stage(), keys: input.input.beds, pedal: null, focus: "heading" }); then(); pedal(); };
    screen.show({
      stage: [ask(why === "silent" ? "I can’t hear you." : "I can’t hear that clearly.", q(family === "instrument" ? "Play a little closer." : "Sing a little closer."))],
      keys: bed(2, [key(label, { run: () => back(self) }), key("Check the microphone", { href: "#/settings/sound" })]),
      pedal: { label: "Listen again", go: true, run: () => back(again) },
    });
  }

  async function play() {
    if (run.result || !alive) return;
    if (!canHear()) { if (input.err) input.err.textContent = "That was the last time. Write what you remember."; else screen.say("That was the last time."); return; }
    const { events, seconds } = run.sound();
    for (const id of timers) clearTimeout(id);
    timers.clear();
    const got = await sound.play(events, { seconds, onEnd: () => ended() });
    if (!alive || run.result) { got?.stop(); return; }
    // The browser or the cold check held the sound back: the question waits for a press.
    if (!got) { lift(false); screen.setPedal({ label: "Play it now", run: play }); return; }
    handle = got;
    playing = started = true;
    run.begin(sound.toPerformanceTime(got.startTime));
    const wait = Math.max(0, got.startTime - sound.now());
    input.start({ startTime: got.startTime, seconds });
    const until = input.listenTo ?? seconds;
    later(() => { if (until > 0) lift(true); if (shown) return; if (run.liveAt > 0 && !heardOnce) later(live, run.liveAt); else live(); }, wait);
    if (until > 0 && until < seconds) later(() => { lift(false); screen.say("Your turn"); }, wait + until);
    if (replay && !run.canReplay()) replay.setAttribute("aria-disabled", "true");
    pedal();
    watch();
  }
  let heardOnce = false;
  const live = () => { heardOnce = true; input.input.setLive(true); };
  function lift(on) { if (on !== lifted) { lifted = on; screen.listen(on); } }
  function ended() {
    playing = false;
    if (!alive || run.result) return;
    lift(false);
    if (shown) { finish(undefined); return; }
    if (!input.taps) screen.say("Your turn");
  }
  function watch() {
    clearTimeout(clock);
    if (limitSec === null || !alive) return;
    const left = run.left(performance.now());
    if (left === null) return;
    if (left === 0) { finish(undefined); return; }
    clock = setTimeout(watch, Math.min(left, 100));
  }
  /** Something heard after the answer. The stage stays in sight, because it says what is sounding. */
  async function hear(events) {
    if (!events) return;
    const got = await sound.play(events);
    if (!alive) got?.stop(); else handle = got;
  }

  function finish(answer) {
    if (run.result || !alive) return;
    clearTimeout(clock);
    for (const id of timers) clearTimeout(id);
    timers.clear();
    const result = run.commit(answer, performance.now()), { wanted, sounds } = run.reveal();
    lift(false);
    if (!shown) onAnswer(result, question);
    if (!feedback) { taken(answer); return; }
    const slow = result.right && targetMs > 0 && result.ms > targetMs, seen = input.reveal({ wanted, given: answer, result });
    // A point ticked, or your own words compared: you have just said how it went.
    if (kind === "explain" && !result.explain) { next(); return; }
    const line = slow ? "Next time, trust the first thing you hear." : seen.explain ?? result.explain;
    const title = shown ? result.explain || "Like this." : seen.title ?? (kind === "explain" ? "Compared." : result.right ? "Right." : answer === undefined ? "Time’s up." : result.spelling ? "Right sound, wrong name." : "Not this time.");
    const sing = !result.right && !shown && sounds.right && family === "ear" && !["sections", "listenTap"].includes(kind);
    const both = sounds.right && sounds.given;
    const hearing = [sounds.right && key(both ? "Hear the right one" : "Hear it", { run: () => hear(sounds.right) }), sounds.given && key("Hear yours", { run: () => hear(sounds.given) })].filter(Boolean);
    const row = hearing.length ? bed(hearing.length, hearing) : null;
    // For as long as it's the last thing said, it is the whole message.
    const head = ask(title, !shown && line && line !== title ? q(line) : null, seen.line && p(seen.line), sing && p("Sing the right one before you go on."), seen.small && small(seen.small), question.title && (result.right || shown) && small(question.title));
    const go = { label: "Next", go: true, run: next, wait: result.right || shown ? (slow ? SLOW : RIGHT) : undefined };
    screen.show({
      stage: [head, seen.under], keys: seen.keys ? seen.keys(row) : row ?? [], pedal: go, focus: "keys", gestures: { left: next, down: () => hear(sounds.right) },
      say: [title, line, sing && "Sing the right one before you go on."].filter(Boolean).join(" "),
    });
    // The right sound straight after a wrong answer, without having to ask for it.
    if (!result.right && !shown && sounds.right) { handle?.stop(); hear(sounds.right); }
    if (!result.right && mic && family === "ear") singOn(sounds.right);
  }
  /** Hands free: sing the right note back, and it goes on by itself. */
  function singOn(events) {
    const note = events?.[0]?.notes, target = note?.length === 1 ? pitchClass(note[0]) : null;
    if (target === null) return;
    const quietAt = sound.now() + Math.max(...events.map((e) => e.t + e.dur)) + 0.6, tracker = createTracker({ holdMs: 500 });
    ends.push(mic.listen((f) => {
      if (f.t < quietAt) return;
      tracker.push({ ...f, t: f.t * 1000 });
      const s = tracker.state();
      if (s.status !== "held") return;
      const off = (((69 + 12 * Math.log2(s.hz / 440) - target) % 12) + 12) % 12;
      if (Math.min(off, 12 - off) <= 0.5) next();
    }));
  }
  function taken(answer) {
    handle?.stop();
    for (const b of input.input.beds.querySelectorAll("[data-answer]")) {
      const mine = b.dataset.choice === answer || b.dataset.key === answer;
      b.toggleAttribute("data-taken", mine && answer !== undefined);
      b.setAttribute("aria-disabled", "true");
      b.disabled = false;
    }
    const title = answer === undefined ? "Time’s up." : "Answer taken.";
    screen.show({ stage: [ask(title)], pedal: { label: "Next", go: true, run: next, wait: TAKEN }, focus: "keys", gestures: { left: next }, say: title });
  }
  let gone = false;
  function next() { if (!alive || gone) return; gone = true; handle?.stop(); onDone(); }

  // R hears it again in a tapping drill, where Space is a tap.
  const keys = (e) => { if (input.taps && !run.result && /^r$/i.test(e.key) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && screen.el.offsetParent) { e.preventDefault(); play(); } };
  document.addEventListener("keydown", keys);
  const silent = !pub.sounds;
  input.input.setLive(silent);
  screen.show({
    top, stage: stage(), keys: input.input.beds, focus: first ? "heading" : "keys", gestures: { down: play }, say: first ? "" : what.title,
    pedal: silent ? input.input.pedal : { label: "Play it now", run: play, wait: first ? FIRST : BETWEEN },
  });
  if (silent) { started = true; run.begin(performance.now()); input.start(null); watch(); if (shown) finish(undefined); }
  else sound.prepare(run.sound().events);
  return {
    /** Would a pause now spoil it? A map of sections keeps what is marked, and plays on from there. */
    breaks: () => alive && !run.result && !input.keeps && (playing || !started || limitSec !== null || shown || !!pub.input.waitSec || !!input.taps),
    stop() { alive = false; clearTimeout(clock); for (const id of timers) clearTimeout(id); for (const end of ends) end(); document.removeEventListener("keydown", keys); input.destroy(); handle?.stop(); lift(false); },
  };
}
