// Asks one question and shows what was right. It gets the public part of the question from
// run.js; the rest comes only with the reveal.
import { h, icon } from "../ui.js";
import { say, playButton } from "./bits.js";
import { inputFor } from "./inputs/index.js";
import { createRun } from "../lib/session/run.js";
import { drillInfo } from "../lib/drills/contract.js";
import { staff } from "./draw/staff.js";


/** What to do, in the words of the course, and whatever may be seen before the answer. */
function prompt(pub, ctx) {
  const { drillId, show } = pub, ask = drillInfo(drillId).ask;
  const big = (text) => h("p", { class: "ask-big" }, say(text)), line = (text) => h("p", { class: "lead" }, say(text));
  switch (drillId) {
    case "sing-degree": return [line(ask), big(show.degree)];
    case "fret-find": return [line(show.string ? "Find this note on the string named below." : "Find this note on the keys."), big(show.note)];
    case "staff-read": return [line(ask), staff({ items: [{ notes: [show.note], beats: 4 }], clef: show.clef, label: "One note on a staff" })];
    case "spell-scale": return [line(`Write the ${show.scale} scale on ${show.root}.`)];
    case "key-signature": return show.ask === "key"
      ? [line(`Which ${show.mode} key has this signature?`), staff({ items: [], clef: "treble", key: signatureKey(show.signature), label: `${show.signature.count} ${show.signature.sign === "#" ? "sharp" : "flat"}${show.signature.count === 1 ? "" : "s"}` })]
      : [line(`What is in the key signature of ${show.key} ${show.mode}?`)];
    case "echo": return [line(`${ask} It is in ${show.key} ${show.mode}.`)];
    default: return [line(ask)];
  }
}
// Any key with this signature draws it; the major one always exists.
const SIGNED = { "#": ["C", "G", "D", "A", "E", "B", "F#"], b: ["C", "F", "Bb", "Eb", "Ab", "Db", "Gb"] };
const signatureKey = ({ sign, count }) => `${SIGNED[sign][count]} major`;

/**
 * @param {HTMLElement} el
 * @param {object} question
 * @param {{ mic: object|null, limitSec?: number|null, feedback?: boolean, shown?: boolean,
 *   onAnswer?(result, question): void, onDone(): void, last?: boolean }} o
 *   feedback false: a test, which goes straight on. shown: the answer comes with the question.
 * @returns clean-up
 */
export function askQuestion(el, ctx, question, { mic, limitSec = null, feedback = true, shown = false, onAnswer = () => {}, onDone }) {
  const { sound, store } = ctx, run = createRun(question, { limitSec }), { pub } = run;
  let alive = true, handle = null, timer = 0;
  const after = h("div", { class: "stack", "aria-live": "polite" });
  const replay = pub.sounds ? playButton({ label: "Play again", start: () => play() }) : null;
  const { settings } = store.state.saved;

  const env = {
    settings, sound, mic, latencyMs: settings.latency?.ms ?? 0,
    commit: (answer) => finish(answer),
    hearAnswer: () => new Promise((done) => { const events = run.hear(); if (!events) { done(); return; } sound.play(events, { onEnd: done }).then((got) => { if (!got) done(); }); }),
  };
  const input = inputFor(pub, env);

  async function play(done = () => {}) {
    const { events, seconds } = run.sound();
    if (!run.canReplay()) return null;
    const got = await sound.play(events, { seconds, onEnd: () => { done(); if (shown && alive) finish(undefined); } });
    if (!alive) { got?.stop(); return null; }
    if (!got) { waiting(); return null; }
    handle = got;
    run.begin(sound.toPerformanceTime(got.startTime));
    input.start({ startTime: got.startTime, seconds });
    if (!run.canReplay() && replay) replay.disabled = true;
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
    const slow = result.right && drillInfo(pub.drillId).targetMs > 0 && result.ms > drillInfo(pub.drillId).targetMs;
    const word = result.right ? (slow ? "Right. Next time, trust the first thing you hear." : "Right.") : answer === undefined ? "Time's up." : result.spelling ? "" : "Not this time.";
    const line = h("div", null, h("p", null, h("b", { text: word }), word ? " " : null, say(result.explain)), question.title && !result.right ? null : question.title ? h("p", { text: question.title }) : null);
    after.append(shown ? h("p", null, say(result.explain)) : h("div", { class: "verdict", "data-verdict": result.right ? "right" : "wrong" }, icon(result.right ? "check" : "close"), line),
      ...(!result.right && !shown && sounds.right ? [h("p", { class: "sd-note", text: "Sing the right one before you go on." })] : []),
      h("div", { class: "actions" }, buttons, next));
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: "nearest" });
    // The right sound, then theirs, without having to ask for it.
    if (!result.right && !shown && buttons[0]) { handle?.stop(); buttons[0].click(); }
  }

  const keys = (e) => {
    if (e.key !== " " || e.ctrlKey || e.metaKey || e.altKey || e.repeat || !replay || replay.hidden || pub.input.kind === "tap") return;
    if (document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
    e.preventDefault();
    replay.click();
  };
  document.addEventListener("keydown", keys);
  el.append(h("div", { class: "ask" }, prompt(pub, ctx)), replay ? h("div", { class: "actions" }, replay) : "", input.el, after);
  if (pub.sounds) replay.click();
  else { run.begin(performance.now()); input.start(null); watch(); if (shown) finish(undefined); }
  return () => { alive = false; clearTimeout(timer); document.removeEventListener("keydown", keys); input.destroy(); handle?.stop(); };
}
