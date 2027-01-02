// The notes known from memory, told apart or named one at a time. It comes straight after the
// cold check, and soft noise after every answer lets the last note fade.
import { ask, p, tell } from "../keys.js";
import rules from "../lib/content/rules.js";
import { createRng, hashSeed } from "../lib/rng.js";
import { drillOf } from "../lib/drills/index.js";
import { drillInfo, paramsOf } from "../lib/drills/contract.js";
import { refPlan, recordNamed, needsNoise } from "../lib/session/reference.js";
import { soundsFor } from "../lib/session/choose.js";
import { recordAnswer } from "../lib/session/review.js";
import { askQuestion } from "./question.js";

const { seconds, skipAfter } = rules.noiseGap;

export function refNotes(screen, ctx, block, { done, over, count }) {
  const { store, sound } = ctx, plan = refPlan(store.state.saved, { check: block.check });
  if (!plan) { done(); return () => {}; }
  const info = drillInfo(plan.drill), sounds = soundsFor(store.state.saved.settings);
  let off = null, asked = 0, right = 0, before = null, alive = true;
  /** The drill for this turn: in the last stage two of them alternate. */
  const turn = () => (plan.then && asked % 2 ? plan.then : plan);
  const show = (fill) => { if (!alive) return; off?.(); off = null; sound.stopAll(); off = fill() ?? null; };
  const begin = () => (needsNoise(store.state.saved, Date.now()) ? noise(next) : next());

  function start() {
    const known = store.state.saved.answers.some((a) => a.drillId === plan.drill);
    // A kind of question met before needs no introduction: the first note sounds at once.
    if (!plan.check && known) { begin(); return; }
    show(() => { screen.show({ stage: plan.check ? ask("A test of the notes", p(`${plan.count} notes, ${plan.params.limitSec} seconds each. You'll see how it went at the end.`)) : ask(info.name, p(info.intro)), keys: [], pedal: { label: "Start", go: true, run: begin } }); });
  }
  function next() {
    const seed = hashSeed(`${Date.now()} ref ${asked}`), use = turn(), params = paramsOf(use.drill, { ...use.params, sounds, ...(before !== null && { before }) });
    const question = drillOf(use.drill).make(params, createRng(seed));
    before = question.carry;
    if (plan.check) count?.(`${asked + 1} of ${plan.count}`);
    show(() => askQuestion(screen, ctx, question, {
      mic: null, limitSec: use.params.limitSec ?? null, feedback: !plan.check, first: false,
      onAnswer(result) {
        asked++;
        if (result.right) right++;
        const now = Date.now(), { targetMs } = drillInfo(use.drill);
        store.patch("saved", recordAnswer(store.state.saved, { drillId: use.drill, seed, result, ms: result.ms, targetMs, at: now }));
        if (plan.check) store.patch("saved", recordNamed(store.state.saved, result.right, now));
      },
      // A test is always asked in full: with the noise between, eight notes take longer than a short block.
      onDone: () => (asked >= plan.count || (!plan.check && over()) ? end() : noise(next)),
    }));
  }
  /** Soft noise, which can be cut short once it has done most of its work. */
  function noise(then) {
    show(() => {
      const from = performance.now();
      let timer = 0, gone = false;
      const go = () => { if (!gone) { gone = true; clearTimeout(timer); then(); } };
      screen.show({
        stage: ask("Let the last note fade."), keys: [], focus: "keys",
        pedal: { label: "Next note", go: true, wait: seconds, run() { const left = skipAfter - (performance.now() - from) / 1000; clearTimeout(timer); if (left <= 0) go(); else timer = setTimeout(go, left * 1000); } },
      });
      Promise.resolve(sound.noise(seconds)).catch(() => {});
      return () => { gone = true; clearTimeout(timer); };
    });
  }
  function end() {
    if (!plan.check) { done(); return; }
    show(() => { screen.show({ stage: tell(`${right} of ${asked} right.`), keys: [], pedal: { label: "Next", go: true, run: () => done() } }); });
  }
  start();
  return () => { alive = false; off?.(); };
}
