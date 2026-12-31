// Home: the day's cold note, then the one next step.
import { h, clear } from "../ui.js";
import rules from "../lib/content/rules.js";
import { SESSION_MINUTES } from "../lib/state/schema.js";
import { settled, nextWeek, dayKind, coldMinutes } from "../lib/session/build.js";
import { unitAt, lessonOf, READY_WEEKS } from "../lib/session/course.js";
import { itemOf } from "../lib/session/tests.js";
import { extraCheck } from "../lib/session/reference.js";
import { dayOf } from "../lib/date.js";
import { say } from "./bits.js";
import { coldCheck, coldDue } from "./cold.js";
import { currentOrNew } from "./session.js";

const MAIN = { lesson: (b) => ["New: ", say(lessonOf(b.lesson).title)], mixed: () => "Mixed problems", selfTest: () => "Self-test", passTest: () => "Unit test", checkpoint: (b) => ({ written: "Mixed test on paper", ear: "Mixed test by ear", again: "Both repaired parts again" })[b.which], repair: (b) => ["Repair: ", say(itemOf(b.test).label)] };

export default {
  id: "today",
  title: "Today",
  mount(el, ctx) {
    const { store } = ctx, now = Date.now(), today = dayOf(now);
    if (!store.state.saved.setUp) { ctx.go("start"); return; }
    store.patch("saved", { position: settled(store.state.saved, today) });
    const cold = h("div", { class: "stack" }), plan = h("div", { class: "stack" });
    let off = null;

    const drawCold = () => {
      const due = coldDue(ctx), again = !due && extraCheck(store.state.saved, Date.now());
      clear(cold);
      if (!due && !again) return;
      const open = () => { clear(cold).append(h("section", { class: "panel" }, h("h2", { text: "Cold note check" }))); off = coldCheck(cold.firstChild, ctx, { extra: again, onDone() { off?.(); off = null; drawCold(); } }); };
      cold.append(h("section", { class: "panel" }, h("h2", { text: due ? "Cold note check" : "Try your note again" }), h("p", { text: due ? "Before any other sound today." : "This one is only for practice." }), h("div", { class: "actions" }, h("button", { type: "button", class: "sd-btn sd-primary", text: "Check now", on: { click: open } }))));
    };

    function drawPlan() {
      const { saved } = store.state, { week, day } = saved.position, kind = dayKind(saved, today);
      clear(plan);
      if (kind === "later") {
        plan.append(h("h2", { text: `Week ${week}` }), h("p", { text: `Home Note is built as far as week ${READY_WEEKS} so far. Everything up to here stays open in Practice.` }), h("div", { class: "actions" }, h("a", { class: "sd-btn sd-primary", href: "#/practice", text: "Open Practice" })));
        return;
      }
      if (kind === "off") {
        plan.append(h("h2", { text: `Week ${week} is done` }), h("p", { text: "Today is off. Practice is open if you feel like it." }), h("div", { class: "actions" }, h("button", { type: "button", class: "sd-btn", text: `Start week ${week + 1} now`, on: { click: () => { store.patch("saved", { position: nextWeek(saved.position) }); drawPlan(); } } })));
        return;
      }
      const { minutes } = saved.settings, { plan: next, resumed } = currentOrNew(saved, now, minutes);
      const start = (m) => { store.state.minutesNow = m; ctx.go("session"); };
      const pick = h("div", { class: "sd-seg", role: "group", "aria-label": "Minutes a session" }, SESSION_MINUTES.map((m) => h("button", { type: "button", "aria-pressed": String(m === minutes), text: String(m), on: { click: () => { store.patch("saved", { settings: { ...saved.settings, minutes: m } }); drawPlan(); } } })));
      const rows = [...(coldDue(ctx) && minutes !== 5 ? [["Cold note", coldMinutes(saved)]] : []), ...next.blocks.filter((b) => b.status === "waiting").map((b) => [b.type && MAIN[b.type] ? MAIN[b.type](b) : b.name, b.minutes])];
      plan.append(...[
        h("h2", { text: kind === "review" ? "Welcome back" : kind === "project" ? `Week ${week}, project day` : `Week ${week}, day ${day}` }),
        h("p", null, say(kind === "review" ? "One session of mixed review first. Your place in the course hasn't moved." : unitAt(week).goal)),
        minutes === 5 ? h("p", { text: "Five minutes keeps things fresh. It doesn't move the course on." }) : null,
        h("table", { class: "sd-table plan" }, h("caption", { class: "sr-only", text: "Today's parts" }), h("tbody", null, rows.map(([name, min]) => h("tr", null, h("td", null, name), h("td", { text: `${Math.round(min)} min` }))))),
        h("div", { class: "actions" }, h("button", { type: "button", class: "sd-btn sd-primary", text: resumed ? "Go on where you stopped" : "Start", on: { click: () => start(minutes) } }), minutes === 5 ? null : h("button", { type: "button", class: "sd-btn", text: "Just 5 minutes", on: { click: () => start(5) } })),
        h("div", { class: "sd-field" }, h("span", { class: "sd-label", text: "Minutes a session" }), pick)].filter(Boolean));
      if (saved.sessions.length && now - Math.max(saved.lastBackupAt, saved.sessions[0].at) > rules.progress.backupReminderDays * 864e5) plan.append(h("p", { class: "sd-note" }, "Your progress is only in this browser. ", h("a", { href: "#/settings", text: "Download a backup" })));
    }
    el.append(h("h1", { text: "Today" }), cold, plan);
    drawCold(); drawPlan();
    return () => off?.();
  },
};
