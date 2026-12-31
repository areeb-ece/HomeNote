// Finds the unit to start at: the tests of the units in order, until one isn't passed.
import { h, clear } from "../ui.js";
import { placementSteps, testQuestions, score, finishPlacement } from "../lib/session/tests.js";
import { drillOf } from "../lib/drills/index.js";
import { createRng } from "../lib/rng.js";
import { unitOf, READY_WEEKS, unitAt } from "../lib/session/course.js";
import { say } from "./bits.js";
import { askQuestion } from "./question.js";
import { openMic } from "./mic.js";

/** The last unit whose tests can be run so far. */
const READY_UNIT = Math.max(...Array.from({ length: READY_WEEKS }, (_, i) => unitAt(i + 1).unit).filter(Number.isInteger));

export function placement(el, ctx, { onDone }) {
  const { store } = ctx, steps = placementSteps(READY_UNIT), passed = [];
  let off = null, mic = null, alive = true;
  const show = (fill) => { off?.(); off = null; ctx.sound.stopAll(); clear(el); off = fill() ?? null; };
  const button = (text, run) => h("button", { type: "button", class: "sd-btn sd-primary", text, on: { click: run } });

  function step(n) {
    const s = steps[n];
    if (!s) { result(null); return; }
    const list = testQuestions(s.items, (Math.random() * 2 ** 31) | 0, store.state.saved.settings), done = [];
    const ask = () => {
      const t = list[done.length];
      if (!t) { if (score(s.items, done).every((r) => r.passed)) { passed.push(s.ifNot); step(n + 1); } else result(s.ifNot); return; }
      show(() => askQuestion(el, ctx, drillOf(t.drillId).make(t.params, createRng(t.seed)), { mic, limitSec: t.limitSec, feedback: false, onAnswer: (r) => done.push({ test: t.test, right: r.right }), onDone: ask }));
    };
    show(() => { el.append(h("h2", null, say(unitOf(s.ifNot).name)), h("p", null, say(s.task)), h("div", { class: "actions" }, button("Start", async () => { if (store.state.saved.settings.mic && !mic) mic = await openMic(ctx); if (alive) ask(); }), h("button", { type: "button", class: "sd-btn", text: "I don't know this yet", on: { click: () => result(s.ifNot) } }))); });
  }
  function result(failed) {
    const patch = finishPlacement(passed, failed, Date.now()), { startUnit } = patch.placement;
    store.patch("saved", patch);
    show(() => { el.append(h("p", { class: "lead" }, "Start with ", say(unitOf(startUnit).name), "."), h("p", null, say(unitOf(startUnit).goal)), h("div", { class: "actions" }, button("Go to Today", onDone))); });
  }
  step(0);
  return () => { alive = false; off?.(); };
}
