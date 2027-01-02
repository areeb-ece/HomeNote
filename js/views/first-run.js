// The first visit: a few cards for beginners, then the instrument, the microphone and the tap
// timing, then where to begin. Each can be skipped, and the cards stay open afterwards.
import { h } from "../ui.js";
import { ask, bed, key, p } from "../keys.js";
import { primerCards } from "./primer.js";
import { instrumentKeys, leftHanded, micSetting } from "./settings.js";
import { calibration } from "./calibrate.js";
import { placement } from "./placement.js";

export default {
  id: "start",
  title: "Start here",
  mount(screen, ctx) {
    const { store } = ctx, known = store.state.saved.setUp, top = known ? [ctx.nav("course")] : [h("p", { class: "nav" }, h("span", { class: "name", text: "Home Note" }))];
    let off = null;
    const step = (fill) => () => { off?.(); off = null; ctx.sound.stopAll(); off = fill() ?? null; };
    const done = () => { store.patch("saved", { setUp: true }); ctx.go("today"); };

    const instrument = step(() => {
      const draw = (focus) => { screen.show({ top, focus: focus ? "none" : "heading", stage: ask("What will you play?", p("You don’t need to be good at it."), leftHanded(ctx)), keys: instrumentKeys(ctx, draw), pedal: { label: "Next", go: true, run: mic } }); if (focus) screen.beds.querySelector(`[data-instrument="${focus}"]`)?.focus({ preventScroll: true }); };
      draw();
    });
    const mic = step(() => {
      const set = micSetting(ctx);
      screen.show({ top, stage: h("div", { class: "pad say" }, h("h1", { text: "Do you have a microphone?" }), p("With one, Home Note can hear whether you sing or play the right note. The sound stays in this tab and is never saved. Without one you mark yourself, and everything still works."), set.nodes), keys: [], pedal: { label: "Next", go: true, run: timing } });
      return set.stop;
    });
    const timing = step(() => calibration(screen, ctx, { top, done: { label: "Next", run: where }, keys: [key("Skip this", { run: () => where() })] }));
    const where = step(() => { screen.show({ top, stage: ask("Where will you begin?", p("New to music theory? Start at week 1. If you already know some, a short test finds your place.")), keys: bed(1, [key("Find my place", { run: step(() => placement(screen, ctx, { top, onDone: done })) })]), pedal: { label: "Start at week 1", go: true, run: done } }); });

    primerCards(screen, ctx, known ? { top, doneLabel: "To the course", onDone: () => ctx.go("course") } : { top, doneLabel: "Next", onDone: instrument, skip: { label: "I know this already", run: instrument } });
    return () => { off?.(); ctx.sound.mic.close(); };
  },
};
