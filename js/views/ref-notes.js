// The notes known from memory, told apart or named one at a time. It comes straight after the
// cold check, and soft noise after every answer lets the last note fade.
import { h, clear } from "../ui.js";
import rules from "../lib/content/rules.js";
import { createRng, hashSeed } from "../lib/rng.js";
import { drillOf } from "../lib/drills/index.js";
import { drillInfo, paramsOf } from "../lib/drills/contract.js";
import { refPlan, recordNamed, needsNoise } from "../lib/session/reference.js";
import { soundsFor } from "../lib/session/choose.js";
import { recordAnswer } from "../lib/session/review.js";
import { askQuestion } from "./question.js";
import { say } from "./bits.js";

const { seconds, skipAfter } = rules.noiseGap;

export function refNotes(el, ctx, block, { done, over }) {
  const { store, sound } = ctx, plan = refPlan(store.state.saved, { check: block.check });
  if (!plan) { done(); return () => {}; }
  const box = h("div", { class: "stack", tabindex: "-1" }), info = drillInfo(plan.drill), sounds = soundsFor(store.state.saved.settings);
  let off = null, asked = 0, right = 0, before = null, alive = true;
  /** The drill for this turn: in the last stage two of them alternate. */
  const turn = () => (plan.then && asked % 2 ? plan.then : plan);
  const button = (text, run) => h("button", { type: "button", class: "sd-btn sd-primary", text, on: { click: run } });
  const show = (fill) => { if (!alive) return; off?.(); off = null; sound.stopAll(); clear(box); box.focus({ preventScroll: true }); off = fill() ?? null; };

  function start() {
    show(() => {
      const known = store.state.saved.answers.some((a) => a.drillId === plan.drill);
      box.append(h("h3", { text: plan.check ? "A test of the notes" : info.name }),
        h("p", null, say(plan.check ? `${plan.count} notes, ${plan.params.limitSec} seconds each, and nothing said about them until the end.` : known ? info.ask : info.intro)),
        h("div", { class: "actions" }, button("Start", () => (needsNoise(store.state.saved, Date.now()) ? noise(ask) : ask()))));
    });
  }
  function ask() {
    const seed = hashSeed(`${Date.now()} ref ${asked}`), use = turn(), params = paramsOf(use.drill, { ...use.params, sounds, ...(before !== null && { before }) });
    const q = drillOf(use.drill).make(params, createRng(seed));
    before = q.carry;
    show(() => askQuestion(box, ctx, q, {
      mic: null, limitSec: use.params.limitSec ?? null, feedback: !plan.check,
      onAnswer(result) {
        asked++;
        if (result.right) right++;
        const now = Date.now(), { targetMs } = drillInfo(use.drill);
        store.patch("saved", recordAnswer(store.state.saved, { drillId: use.drill, seed, result, ms: result.ms, targetMs, at: now }));
        if (plan.check) store.patch("saved", recordNamed(store.state.saved, result.right, now));
      },
      // A test is always asked in full: with the noise between, eight notes take longer than a short block.
      onDone: () => (asked >= plan.count || (!plan.check && over()) ? end() : noise(ask)),
    }));
  }
  /** Soft noise, which can be cut short once it has done most of its work. */
  function noise(next) {
    show(() => {
      const bar = h("div", { class: "time-bar" }), started = performance.now(), skip = button("Next note", () => next());
      let timer = 0;
      skip.disabled = true;
      box.append(h("p", { class: "lead", text: "Let the last note fade." }), bar, h("div", { class: "actions" }, skip));
      Promise.resolve(sound.noise(seconds)).catch(() => {});
      const tick = () => {
        const gone = (performance.now() - started) / 1000;
        bar.style.setProperty("--time", `${Math.max(0, 100 * (1 - gone / seconds))}%`);
        if (skip.disabled && gone >= skipAfter) { skip.disabled = false; skip.focus({ preventScroll: true }); }
        if (gone >= seconds) next(); else timer = setTimeout(tick, 250);
      };
      tick();
      return () => clearTimeout(timer);
    });
  }
  function end() {
    if (!plan.check) { done(); return; }
    show(() => { box.append(h("p", { class: "lead", text: `${right} of ${asked} right.` }), h("div", { class: "actions end" }, button("Next", () => done()))); });
  }
  el.append(box);
  start();
  return () => { alive = false; off?.(); };
}
