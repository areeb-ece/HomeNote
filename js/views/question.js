// Asks one question and shows what was right. It gets the public part of the question from
// run.js; the rest comes only with the reveal.
import { h, icon } from "../ui.js";
import { say, playButton } from "./bits.js";
import { inputFor } from "./inputs/index.js";
import { slice } from "./inputs/chart.js";
import { createRun } from "../lib/session/run.js";
import { drillInfo } from "../lib/drills/contract.js";
import { prompt } from "./prompts.js";

/**
 * @param {HTMLElement} el
 * @param {object} question
 * @param {{ mic: object|null, limitSec?: number|null, feedback?: boolean, shown?: boolean,
 *   onAnswer?(result, question): void, onDone(): void, last?: boolean }} o
 *   feedback false: a test, which goes straight on. shown: the answer comes with the question.
 * @returns clean-up
 */
export function askQuestion(el, ctx, question, o) {
  let ask = mount(el, ctx, question, o), again = false;
  // Paused in the middle of what can't be picked up again, a question starts over.
  const off = ctx.onHold?.((on) => {
    if (on) { again = ask.breaks(); if (again) ask.stop(); return; }
    if (!again) return;
    again = false;
    for (const n of ask.nodes) n.remove();
    ask = mount(el, ctx, question, o);
  });
  return () => { off?.(); ask.stop(); };
}
function mount(el, ctx, question, { mic, limitSec = null, feedback = true, shown = false, onAnswer = () => {}, onDone }) {
  const { sound, store } = ctx, run = createRun(question, { limitSec }), { pub } = run, chart = pub.input.kind === "chart", { family, targetMs } = drillInfo(pub.drillId);
  let alive = true, handle = null, timer = 0, heard = [], playing = false, spaced = false;
  const after = h("div", { class: "stack", "aria-live": "polite" });
  const replay = pub.sounds && !chart ? playButton({ label: "Play again", start: () => play() }) : null;
  const { settings } = store.state.saved;

  /** A stretch of a long question, slower if asked for. The notes stay where they are in pitch. */
  async function playPart(from, to, { speed = 1, onEnd } = {}) {
    for (const b of heard) b.quiet();
    const got = await sound.play(slice(run.sound().events, from, to, speed), { seconds: (to - from) / speed, onEnd });
    if (!alive) { got?.stop(); return null; }
    return (handle = got);
  }
  const env = {
    playPart,
    settings, sound, mic, latencyMs: settings.latency?.ms ?? 0,
    commit: (answer) => finish(answer), open: () => run.open(),
    hearAnswer: () => new Promise((done) => { const events = run.hear(); if (!events) { done(); return; } sound.play(events, { onEnd: done }).then((got) => { if (!got) done(); }); }),
  };
  const input = inputFor(pub, env);

  async function play(done = () => {}) {
    const { events, seconds } = run.sound();
    if (!run.canReplay()) return null;
    const got = await sound.play(events, { seconds, onEnd: () => { playing = false; done(); if (shown && alive) finish(undefined); } });
    if (!alive) { got?.stop(); return null; }
    if (!got) { waiting(); return null; }
    handle = got;
    playing = true;
    run.begin(sound.toPerformanceTime(got.startTime));
    input.start({ startTime: got.startTime, seconds });
    if (!run.canReplay() && replay) { replay.disabled = true; replay.hidden = pub.replays === 0; }
    watch();
    return got;
  }
  // The browser or the cold check held the sound back: the question waits for a press.
  function waiting() { if (replay) replay.lastChild.textContent = "Play"; }

  function watch() {
    if (limitSec === null) return;
    const left = run.left(performance.now());
    if (left === null || !alive) return;
    if (left === 0) { finish(undefined); return; }
    timer = setTimeout(watch, Math.min(left, 100));
  }

  function finish(answer) {
    if (run.result || !alive) return;
    clearTimeout(timer);
    const result = run.commit(answer, performance.now()), { wanted, sounds } = run.reveal();
    if (!shown) onAnswer(result, question);
    if (!feedback) { handle?.stop(); onDone(); return; }
    input.reveal({ wanted, given: answer, result });
    if (replay) replay.hidden = true;
    const hear = (events, label) => events && playButton({ label, start: (done) => sound.play(events, { onEnd: done }) });
    const buttons = [hear(sounds.right, result.right || shown ? "Hear it" : "Hear the right one"), hear(sounds.given, "Hear yours")].filter(Boolean);
    for (const b of buttons) b.addEventListener("click", () => { for (const o of buttons) if (o !== b) o.quiet(); }, true);
    const next = h("button", { type: "button", class: "sd-btn sd-primary", text: "Next", on: { click: () => onDone() } });
    const slow = result.right && targetMs > 0 && result.ms > targetMs;
    const word = pub.input.kind === "explain" ? "" : result.right ? (slow ? "Right. Next time, trust the first thing you hear." : "Right.") : answer === undefined ? "Time's up." : result.spelling ? "" : "Not this time.";
    const line = h("div", null, h("p", null, h("b", { text: word }), word ? " " : null, say(result.explain)), question.title && !result.right ? null : question.title ? h("p", { text: question.title }) : null);
    heard = buttons;
    after.append(shown ? h("p", null, say(result.explain)) : h("div", { class: "verdict", "data-verdict": result.right ? "right" : "wrong" }, icon(result.right ? "check" : "close"), line),
      ...(!result.right && !shown && sounds.right && family === "ear" && !["sections", "listenTap"].includes(pub.input.kind) ? [h("p", { class: "sd-note", text: "Sing the right one before you go on." })] : []),
      h("div", { class: "actions" }, buttons, next));
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: "nearest" });
    // The right sound, then theirs, without having to ask for it.
    if (!result.right && !shown && buttons[0] && !chart) { handle?.stop(); buttons[0].click(); }
  }

  const keys = (e) => {
    if (e.key !== " " || e.ctrlKey || e.metaKey || e.altKey || e.repeat || !replay || replay.hidden || ["tap", "twoTaps"].includes(pub.input.kind)) return;
    if (document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
    e.preventDefault();
    spaced = true;
    replay.click();
  };
  // Firefox presses a focused button when Space comes up, whatever was done with it going down.
  const keyup = (e) => { if (e.key === " " && spaced) { spaced = false; e.preventDefault(); } };
  document.addEventListener("keydown", keys);
  document.addEventListener("keyup", keyup);
  const nodes = [h("div", { class: "ask" }, prompt(pub)), replay ? h("div", { class: "actions" }, replay) : null, input.el, after].filter(Boolean);
  el.append(...nodes);
  if (replay) replay.click();
  else { run.begin(performance.now()); input.start(null); watch(); if (shown) finish(undefined); }
  return {
    nodes,
    /** Would a pause now spoil it? A chart or a map of sections keeps what is written, and plays on from there. */
    breaks: () => alive && !run.result && !["chart", "sections"].includes(pub.input.kind) && (playing || limitSec !== null || shown || !!pub.input.waitSec || ["tap", "twoTaps", "listenTap"].includes(pub.input.kind)),
    stop() { alive = false; clearTimeout(timer); document.removeEventListener("keydown", keys); document.removeEventListener("keyup", keyup); input.destroy(); handle?.stop(); },
  };
}
