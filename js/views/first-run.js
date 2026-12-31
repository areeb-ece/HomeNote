// The first visit: a few cards for beginners, then the instrument, the mic and the tap timing,
// then where to begin. The cards stay open afterwards from the course map.
import { h, clear } from "../ui.js";
import { primerCards } from "./primer.js";
import { instrumentSetting, micSetting } from "./settings.js";
import { calibration } from "./calibrate.js";
import { placement } from "./placement.js";

export default {
  id: "start",
  title: "Start here",
  mount(el, ctx) {
    const { store } = ctx, title = h("h1", { text: "Start here" }), box = h("div", { class: "stack", tabindex: "-1" });
    let off = null;
    const done = () => { store.patch("saved", { setUp: true }); ctx.go("today"); };
    const button = (text, run, primary) => h("button", { type: "button", class: primary ? "sd-btn sd-primary" : "sd-btn", text, on: { click: run } });
    const step = (name, fill) => { off?.(); off = null; ctx.sound.stopAll(); title.textContent = name; clear(box); off = fill(box) ?? null; box.focus({ preventScroll: true }); scrollTo(0, 0); };

    const cards = () => step("Start here", (b) => { primerCards(b, ctx, store.state.saved.setUp ? { doneLabel: "To the course", onDone: () => ctx.go("course") } : { doneLabel: "Next: your instrument", onDone: instrument }); if (!store.state.saved.setUp) b.append(h("p", null, h("button", { type: "button", class: "sd-link", text: "I know this already", on: { click: instrument } }))); });
    const instrument = () => step("Your instrument", (b) => { b.append(h("p", { text: "What will you play? You don't need to be good at it." }), instrumentSetting(ctx), h("div", { class: "actions end" }, button("Next", mic, true))); });
    const mic = () => step("Microphone", (b) => { const place = h("div", { class: "stack" }), end = micSetting(place, ctx); b.append(h("p", { text: "With a microphone, Home Note can hear whether you sing or play the right note. Without one you mark yourself, and everything still works." }), place, h("div", { class: "actions end" }, button("Next", tap, true))); return end; });
    const tap = () => step("Tap timing", (b) => { const place = h("div", { class: "stack" }), end = calibration(place, ctx); b.append(h("p", { text: "Sound reaches you a little late, most of all over Bluetooth. This measures how late, so your rhythm is marked fairly." }), place, h("div", { class: "actions end" }, button("Next", where, true))); return end; });
    const where = () => step("Where to begin", (b) => { b.append(h("p", { text: "New to music theory? Start at week 1. If you already know some, a short test finds your place." }), h("div", { class: "actions" }, button("Start at week 1", done, true), button("Find my place", () => step("Find your place", (x) => placement(x, ctx, { onDone: done }))))); });

    el.append(title, box);
    cards();
    return () => { off?.(); ctx.sound.mic.close(); };
  },
};
