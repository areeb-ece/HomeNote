// The session player: one block at a time, a clock that never cuts a question short, and a
// place to come back to the same day.
import { h, clear, icon } from "../ui.js";
import rules from "../lib/content/rules.js";
import { buildSession, finishSession, settled, coldMinutes, suggestStop } from "../lib/session/build.js";
import { dayOf } from "../lib/date.js";
import { BLOCKS } from "./blocks.js";
import { coldCheck, coldDue } from "./cold.js";
import { openMic } from "./mic.js";

const root = document.documentElement;

/** The session to go on with: today's half-finished one, or a new one. */
export function currentOrNew(saved, now, minutes) {
  const today = dayOf(now), c = saved.current;
  if (c && c.on === today && c.minutes === minutes && c.week === saved.position.week && c.day === saved.position.day && c.part === saved.position.part) return { plan: c, resumed: true };
  const plan = buildSession(saved, now, minutes);
  if (!plan) return { plan: null, resumed: false };
  // A test left half way yesterday goes on where it stopped.
  const old = c?.blocks.find((b) => b.id === "main"), main = plan.blocks.find((b) => b.id === "main");
  if (old?.test && main?.type === old.type && main.unit === old.unit && main.which === old.which) main.test = old.test;
  if (old?.again?.test && main?.retest === old.retest) main.again = old.again;
  return { plan: { on: today, at: 0, ...plan, blocks: plan.blocks.map((b) => ({ ...b, status: "waiting", spent: 0 })) }, resumed: false };
}

export default {
  id: "session",
  title: "Session",
  mount(el, ctx) {
    const { store } = ctx, minutes = store.state.minutesNow ?? store.state.saved.settings.minutes;
    store.patch("saved", { position: settled(store.state.saved, dayOf(Date.now())) });
    const { plan } = currentOrNew(store.state.saved, Date.now(), minutes);
    if (!plan) { ctx.go("today"); return; }
    root.setAttribute("data-focus-mode", "");
    let off = null, alive = true, clock = 0, mic = null, paused = false, limit = 0, spent = 0, since = 0;

    const name = h("h1", { class: "block-name" }), bar = h("div", { class: "time-bar" }), body = h("div", { class: "stack block", tabindex: "-1" });
    const tool = (label, pic, run) => h("button", { type: "button", class: "sd-btn", "aria-label": label, title: label, on: { click: run } }, icon(pic));
    const pause = tool("Pause", "pause", () => hold()), skip = tool("Skip this part", "skip", () => finish("skipped")), quit = tool("Quit and come back later", "close", () => leave());
    const lid = h("div", { class: "stack", hidden: true });
    el.append(h("header", { class: "player-bar" }, name, h("div", { class: "actions" }, pause, skip, quit)), bar, body, lid);
    const context = { ...ctx, mic: () => mic };

    const save = () => store.patch("saved", { current: { ...plan, blocks: plan.blocks.map((b) => ({ ...b })) } });
    const elapsed = () => spent + (paused || !since ? 0 : (performance.now() - since) / 1000);
    const tick = () => { bar.style.setProperty("--time", `${Math.max(0, 100 * (1 - elapsed() / limit))}%`); };
    const run = (min, from = 0) => { limit = min * 60; spent = from; since = performance.now(); clearInterval(clock); clock = setInterval(tick, 500); tick(); };

    function hold(on = !paused) {
      if (on === paused) return;
      if (on) { spent = elapsed(); ctx.sound.stopAll(); }
      paused = on;
      since = performance.now();
      body.hidden = on;
      lid.hidden = !on;
      if (on) { const go = h("button", { type: "button", class: "sd-btn sd-primary", text: "Go on", on: { click: () => hold(false) } }); clear(lid).append(h("p", { class: "lead", text: "Paused." }), h("div", { class: "actions" }, go)); go.focus(); } else body.focus({ preventScroll: true });
    }
    function mount(title, fill) {
      off?.(); off = null;
      ctx.sound.stopAll();
      paused = false; body.hidden = false; lid.hidden = true;
      name.textContent = title;
      clear(body);
      scrollTo(0, 0);
      body.focus({ preventScroll: true });
      off = fill(body) ?? null;
    }
    const block = () => plan.blocks[plan.at];

    function open() {
      const b = block();
      if (!b) { end(); return; }
      run(b.minutes, b.spent);
      const player = { session: plan, save, elapsed, over: () => elapsed() >= limit, done: (status = "done") => finish(status) };
      mount(b.name, (box) => BLOCKS[b.id](box, context, b, player));
    }
    function finish(status) {
      if (!alive) return;
      const b = block();
      if (!b) return;
      b.status = status;
      b.spent = 0;
      const ranOver = elapsed() < limit - 60 && status === "done";
      plan.at++;
      save();
      const next = block();
      if (!next || status === "skipped") { open(); return; }
      clearInterval(clock);
      bar.style.setProperty("--time", "0%");
      // Between blocks: a breath, and the choice to stay a little longer.
      mount(next.name, (box) => {
        const go = h("button", { type: "button", class: "sd-btn sd-primary", text: "Start", on: { click: open } });
        const more = h("button", { type: "button", class: "sd-btn", text: `${rules.session.extendMinutes} more minutes of ${b.name.toLowerCase()}`, on: { click: () => { plan.at--; b.minutes = rules.session.extendMinutes; b.status = "waiting"; open(); } } });
        box.append(h("p", { class: "lead", text: `Next: ${next.name.toLowerCase()}, ${Math.round(next.minutes)} minutes.` }), h("div", { class: "actions" }, go, ["ear", "rhythm"].includes(b.id) && !ranOver ? more : null));
        go.focus({ preventScroll: true });
      });
    }
    function end() {
      clearInterval(clock);
      const saved = store.state.saved, status = {};
      for (const b of plan.blocks) status[b.id] = b.status === "waiting" ? "skipped" : b.status;
      const main = plan.blocks.find((b) => b.id === "main"), unfinished = main?.test && main.status === "partial";
      const patch = finishSession(saved, plan, status, Date.now(), main?.next ?? null);
      // A test that ran out of time is kept, to go on with next time.
      if (unfinished) patch.current = { ...plan, on: "2000-01-01" };
      store.patch("saved", patch);
      store.state.minutesNow = null;
      bar.hidden = true;
      for (const b of [pause, skip, quit]) b.hidden = true;
      mount("Done for now", (box) => {
        const today = dayOf(Date.now()), moved = patch.position;
        box.append(...[h("p", { class: "lead", text: unfinished ? "The test isn't finished. It goes on from the same question next time." : moved || !plan.moves ? "That's the session." : plan.kind === "project" ? "Nothing finished today, so the project is still here next time." : "The main part wasn't finished, so this day of the course comes round again next time." }),
          suggestStop(store.state.saved, today) ? h("p", { text: "That's two sessions today. Sleep does part of the learning, so tomorrow is a better time for more." }) : null,
          h("div", { class: "actions" }, h("a", { class: "sd-btn sd-primary", href: "#/today", text: "Back to Today" }))].filter(Boolean));
      });
    }
    function leave() {
      const b = block();
      if (b) { b.spent = elapsed(); save(); }
      ctx.go("today");
    }

    async function start() {
      if (store.state.saved.settings.mic) mic = await openMic(ctx);
      if (!alive) { mic?.close(); return; }
      open();
    }
    const cold = () => { run(coldMinutes(store.state.saved, minutes)); mount("Cold note", (box) => coldCheck(box, ctx, { onDone: start })); };
    if (coldDue(ctx) && plan.kind !== "off") cold(); else start();

    return () => {
      alive = false;
      const b = block();
      if (b && plan.at < plan.blocks.length) { b.spent = elapsed(); if (plan.at > 0 || b.spent > 5) save(); }
      clearInterval(clock);
      off?.();
      ctx.sound.mic.close();
      root.removeAttribute("data-focus-mode");
    };
  },
};
