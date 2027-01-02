// The session player: one part at a time, a clock that never cuts a question short, and a
// place to come back to the same day. The strip at the top fills with time, not with score.
import { h, icon, say } from "../ui.js";
import { bed, key, q, tell } from "../keys.js";
import rules from "../lib/content/rules.js";
import { currentOrNew, finishSession, settled, coldMinutes, suggestStop, LONG_AGO } from "../lib/session/build.js";
import { dayOf } from "../lib/date.js";
import { BLOCKS } from "./blocks.js";
import { coldCheck, coldDue } from "./cold.js";
import { openMic } from "./mic.js";
import { minutesToday, pickMinutes } from "./today.js";
import { hasCard, partLine, partTitle, isTest } from "./parts.js";
import reference from "./reference.js";

const CARD = 4; // seconds a part's card stands before the part starts by itself

/** One segment for each part, as long as its minutes. parts: { name, minutes, share } */
const stripOf = (parts) => h("ol", { class: "strip", "aria-label": "Session time" }, parts.map((x) => h("li", { vars: { "--w": String(Math.max(0.5, x.minutes)), "--f": x.share.toFixed(3) } }, h("span", { class: "sr-only" }, say(x.name), x.state ? `, ${x.state}` : ""))));

export default {
  id: "session",
  title: "Session",
  mount(screen, ctx) {
    const { store } = ctx, minutes = minutesToday(store);
    store.patch("saved", { position: settled(store.state.saved, dayOf(Date.now())) });
    const { plan } = currentOrNew(store.state.saved, Date.now(), minutes);
    if (!plan) { ctx.go("today"); return; }
    const cold = coldDue(ctx) ? { name: "Cold note", minutes: coldMinutes(store.state.saved, minutes), id: "cold" } : null, from = store.state.cold ?? null;
    store.state.cold = null;
    let off = null, alive = true, clock = 0, mic = null, lid = null, limit = 1, spent = 0, since = 0, running = null, extra = null, count = null;

    const holding = new Set();
    // onHold(fn): fn(true) when the person pauses, before the sound stops, and fn(false) when they go on.
    const context = { ...ctx, mic: () => mic, onHold: (fn) => { holding.add(fn); return () => holding.delete(fn); } };
    const save = () => { if (!extra) store.patch("saved", { current: { ...plan, blocks: plan.blocks.map((b) => ({ ...b })) } }); };
    const elapsed = () => spent + (lid || !since ? 0 : (performance.now() - since) / 1000);

    /* ── the strip, or in a test the question's number ── */
    const share = () => Math.min(1, elapsed() / limit);
    const parts = () => (extra ? [extra] : [cold, ...plan.blocks].filter(Boolean)).map((b) => {
      const now = b === running, at = plan.blocks.indexOf(b), past = b === cold ? !now : !extra && at < plan.at;
      return { name: b === cold ? b.name : partTitle(b), minutes: b.minutes, share: past ? 1 : now ? share() : 0, state: past ? "done" : now ? "now" : "" };
    });
    const bar = (paused) => h("div", { class: "bar0" }, count ? h("p", { class: "count" }, h("span", { class: "sr-only", text: "Question " }), count) : stripOf(parts()), paused ? null : h("button", { type: "button", class: "icon", "aria-label": "Pause", on: { click: () => pause() } }, icon("pause")));
    const top = () => screen.setTop(bar(false));
    const tick = () => { const at = screen.el.querySelectorAll(".strip li")[(extra ? [extra] : [cold, ...plan.blocks].filter(Boolean)).indexOf(running)]; at?.style.setProperty("--f", share().toFixed(3)); };
    const run = (b, at = 0) => { running = b; limit = Math.max(1, b.minutes * 60); spent = at; since = performance.now(); clearInterval(clock); clock = setInterval(tick, 500); count = null; top(); };

    /* ── pause ── */
    function pause() {
      if (lid || !running) return;
      spent = elapsed();
      for (const fn of [...holding]) fn(true);
      ctx.sound.stopAll();
      lid = ctx.shell.push({ onEscape: resume });
      const left = Math.max(1, Math.round((limit - spent) / 60)), name = running === cold ? "Cold note" : partTitle(running), test = running !== cold && isTest(running);
      lid.show({
        top: bar(true), stage: tell("Paused", q(`${name}, ${left} min left`)),
        keys: running === cold ? bed(1, [key("Stop here", { run: leave })]) : bed(test ? 2 : 3, [key("Skip this part", { run: () => { close(); finish("skipped"); } }), test ? null : key("Look it up", { run: lookUp }), key("Stop here", { run: leave })].filter(Boolean), "pick3"),
        pedal: { label: "Go on", go: true, run: resume },
      });
    }
    const close = () => { const was = lid; lid = null; since = performance.now(); was?.pop(); };
    function resume() { if (!lid) return; close(); for (const fn of [...holding]) fn(false); }
    function lookUp() {
      const page = ctx.shell.push({ onEscape: () => end() });
      const stop = reference.mount(page, { ...ctx, params: {}, inside: () => end() });
      const end = () => { stop?.(); ctx.sound.stopAll(); page.pop(); };
    }

    /* ── one part after another ── */
    function swap(fill) { off?.(); off = null; ctx.sound.stopAll(); off = fill() ?? null; }
    const block = () => plan.blocks[plan.at];
    const play = (b, done) => swap(() => BLOCKS[b.id](screen, context, b, {
      session: plan, save, elapsed, over: () => elapsed() >= limit, done,
      /** A test shows which question it is on in place of the strip. */
      count(text) { if (text === count) return; count = text; top(); },
    }));
    function open() {
      const b = block();
      if (!b) { end(); return; }
      const fresh = !(b.spent > 0);
      run(b, b.spent);
      if (fresh && hasCard(b, plan.at)) card(b, () => { since = performance.now(); spent = 0; play(b, (status = "done") => finish(status)); });
      else play(b, (status = "done") => finish(status));
    }
    /** What comes next and how long it is. It starts by itself. */
    function card(b, start) {
      const line = partLine(b);
      swap(() => { screen.show({ stage: tell([say(partTitle(b)), `, ${Math.round(b.minutes)} minutes`], line && q(line)), keys: bed(1, [key("Skip this part", { run: () => (extra ? wrap() : finish("skipped")) })], "low"), pedal: { label: "Start now", go: true, wait: CARD, run: start } }); });
    }
    function finish(status) {
      if (!alive) return;
      if (extra) { wrap(); return; }
      const b = block();
      if (!b) return;
      b.status = status;
      b.spent = 0;
      plan.at++;
      save();
      open();
    }
    let told = [];
    function end() {
      const { saved } = store.state, status = {};
      for (const b of plan.blocks) status[b.id] = b.status === "waiting" ? "skipped" : b.status;
      const main = plan.blocks.find((b) => b.id === "main"), unfinished = main?.test && main.status === "partial";
      const patch = finishSession(saved, plan, status, Date.now(), main?.next ?? null);
      // A test that ran out of time is kept, to go on with next time.
      if (unfinished) patch.current = { ...plan, on: LONG_AGO };
      // So is one from before, when this session had no room for it.
      else if (plan.held && !patch.position) patch.current ??= plan.held;
      store.patch("saved", patch);
      pickMinutes(store, null);
      told = [
        unfinished ? "The test isn't finished. It goes on from the same question next time." : patch.position || !plan.moves ? null : plan.kind === "project" ? "Nothing finished today, so the project is still here next time." : "The main part wasn't finished, so this day of the course comes round again next time.",
        suggestStop(store.state.saved, dayOf(Date.now())) ? "That's two sessions today. Sleep does part of the learning, so tomorrow is a better time for more." : null,
      ].filter(Boolean);
      plan.at = plan.blocks.length;
      wrap();
    }
    /** The last screen. A little more ear or rhythm is there for the taking, and doesn't move the course. */
    function wrap() {
      extra = null;
      running = null;
      since = 0;
      clearInterval(clock);
      const more = ["ear", "rhythm"].map((id) => plan.blocks.find((b) => b.id === id)).filter((b) => b && b.status === "done").map((b) => key(`${rules.session.extendMinutes} more minutes of ${b.id}`, { run: () => again(b) }));
      swap(() => { screen.show({ top: [], stage: tell("Done for now", told.map((t) => q(t))), keys: more.length ? bed(more.length, more) : [], pedal: { label: "Back to Today", run: () => ctx.go("today") } }); });
    }
    function again(b) {
      extra = { ...b, minutes: rules.session.extendMinutes, spent: 0, status: "waiting", ...(b.id === "ear" && { split: { sing: 0, listen: 0 } }) };
      told = [];
      run(extra);
      play(extra, () => wrap());
    }
    function leave() {
      const b = block();
      if (b && !extra && running !== cold) { b.spent = Math.max(1, spent); save(); }
      ctx.go("today");
    }

    async function start() {
      if (store.state.saved.settings.mic) mic = await openMic(ctx);
      if (!alive) { mic?.close(); return; }
      open();
    }
    if (cold) { run(cold); off = coldCheck(screen, context, { onDone: start, top: [...screen.el.querySelector(".top").childNodes], from }); } else start();

    return () => {
      alive = false;
      const b = block();
      if (b && !extra && running && running !== cold) { b.spent = elapsed(); if (plan.at > 0 || b.spent > 5) save(); }
      clearInterval(clock);
      off?.();
      ctx.sound.mic.close();
    };
  },
};
