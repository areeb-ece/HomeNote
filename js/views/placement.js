// Finds the unit to start at: the tests of the units in order, until one isn't passed.
import { h } from "../ui.js";
import { ask, bed, key, p, q } from "../keys.js";
import { placementSteps, placed, testQuestions, score, finishPlacement } from "../lib/session/tests.js";
import { drillOf } from "../lib/drills/index.js";
import { createRng } from "../lib/rng.js";
import { unitOf } from "../lib/session/course.js";
import { say } from "./bits.js";
import { askQuestion } from "./question.js";
import { openMic } from "./mic.js";

export function placement(screen, ctx, { top, onDone }) {
  const { store } = ctx, steps = placementSteps(), passed = [], byEar = [];
  let off = null, mic = null, alive = true;
  const show = (fill) => { off?.(); off = null; ctx.sound.stopAll(); off = fill() ?? null; };

  function step(n) {
    const s = steps[n];
    if (!s) { result(null); return; }
    const list = testQuestions(s.items, (Math.random() * 2 ** 31) | 0, store.state.saved.settings), done = [];
    const ask_ = () => {
      const t = list[done.length];
      if (!t) {
        const how = placed(s, score(s.items, done));
        if (how === "failed") { result(s.ifNot); return; }
        passed.push(s.ifNot);
        if (how === "ear") byEar.push(s.ifNot);
        step(n + 1);
        return;
      }
      show(() => askQuestion(screen, ctx, drillOf(t.drillId).make(t.params, createRng(t.seed)), { top: h("div", { class: "bar0" }, h("p", { class: "count" }, h("span", { class: "sr-only", text: "Question " }), `${done.length + 1} of ${list.length}`)), first: done.length === 0, mic, limitSec: t.limitSec, feedback: false, onAnswer: (r) => done.push({ test: t.test, right: r.right }), onDone: ask_ }));
    };
    const start = async () => { ctx.sound.unlock(); if (store.state.saved.settings.mic && !mic) mic = await openMic(ctx); if (alive) ask_(); };
    show(() => { screen.show({ top, stage: ask([say(unitOf(s.ifNot).name)], p(s.task)), keys: bed(1, [key("I don’t know this yet", { run: () => result(s.ifNot) })], "low"), pedal: { label: "Start", go: true, run: start } }); });
  }
  function result(failed) {
    const patch = finishPlacement(passed, failed, Date.now(), byEar), { startUnit } = patch.placement;
    store.patch("saved", patch);
    show(() => { screen.show({ top, stage: ask(["Start with ", say(unitOf(startUnit).name)], q(unitOf(startUnit).goal), byEar.length ? p("Your ear has some catching up to do with what you know on paper, so ear practice from earlier units comes along.") : null), keys: [], pedal: { label: "Go to Today", go: true, run: onDone } }); });
  }
  step(0);
  return () => { alive = false; off?.(); };
}
