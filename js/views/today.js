// Today: the next thing to do, and nothing else. The day's cold note comes first.
import { h, icon, say } from "../ui.js";
import { ask, bed, big, key, link, p, q, tell, word } from "../keys.js";
import rules from "../lib/content/rules.js";
import { SESSION_MINUTES } from "../lib/state/schema.js";
import { currentOrNew, settled, nextWeek, dayKind } from "../lib/session/build.js";
import { unitAt, unitOf, weekOf } from "../lib/session/course.js";
import { extraCheck } from "../lib/session/reference.js";
import { dayOf, daysBetween } from "../lib/date.js";
import { coldCheck, coldDue, coldPedal, coldStage, skipCold } from "./cold.js";
import { droneKey } from "./bits.js";
import { isTest, partTitle } from "./parts.js";

/** The length for today: the one picked today, then the one of a session left half way, then the usual. */
export function minutesToday(store, now = Date.now()) {
  const today = dayOf(now), { saved, picked } = store.state, c = saved.current;
  if (picked?.on === today) return picked.minutes;
  return c?.on === today && c.at < c.blocks.length && (c.at > 0 || c.blocks.some((b) => b.spent > 0)) ? c.minutes : saved.settings.minutes;
}
export const pickMinutes = (store, minutes) => { store.state.picked = minutes === null ? null : { on: dayOf(Date.now()), minutes }; };

export default {
  id: "today",
  title: "Today",
  mount(screen, ctx) {
    const { store } = ctx, today = dayOf(Date.now());
    if (!store.state.saved.setUp) { ctx.go("start"); return; }
    store.patch("saved", { position: settled(store.state.saved, today) });
    let off = null, planOpen = false, drone = null;

    const place = () => { const { week, day } = store.state.saved.position; return `Week ${week}, day ${day}`; };
    const top = (week = true) => [ctx.nav("today"), week && h("div", { class: "week" }, h("button", { type: "button", "aria-label": `${place()}, the plan`, on: { click: () => { planOpen = true; draw(); } } }, place(), icon("down")))];
    const start = (minutes) => { if (minutes) pickMinutes(store, minutes); ctx.sound.unlock(); ctx.go("session"); };
    const five = () => key("Just 5 minutes", { run: () => start(5) });
    const lengths = () => {
      const on = minutesToday(store);
      return bed(5, SESSION_MINUTES.map((m) => key([big(String(m)), m === on ? word("min") : null].filter(Boolean), { pressed: m === on, name: `${m} minutes today`, data: { minutes: m }, run: () => { pickMinutes(store, m); draw("none"); screen.beds.querySelector(`[data-minutes="${m}"]`)?.focus({ preventScroll: true }); } })), "minutes low");
    };
    const backup = () => {
      const { saved } = store.state;
      return saved.sessions.length && Date.now() - Math.max(saved.lastBackupAt, saved.sessions[0].at) > rules.progress.backupReminderDays * 864e5
        ? h("p", { class: "small" }, "Your progress is only in this browser. ", h("a", { class: "term", href: "#/settings/backup", text: "Download a backup" })) : null;
    };

    function draw(focus = "heading") {
      const { saved } = store.state, now = Date.now(), kind = dayKind(saved, today), due = coldDue(ctx) && kind !== "off";
      drone?.quiet();
      if (due && !planOpen) {
        const back = kind === "review";
        screen.show({
          top: top(), keys: lengths(), focus,
          stage: coldStage(ctx, { title: back ? "Welcome back" : undefined, lead: back ? "Sing this note from memory, before any other sound. A mixed review comes next." : null, onSkip: () => { skipCold(ctx); draw(); } }),
          pedal: coldPedal(ctx, (from) => { store.state.cold = from; ctx.go("session"); }),
        });
        return;
      }
      if (kind === "off") { dayOff(saved); return; }
      const { plan, resumed } = currentOrNew(saved, now, minutesToday(store, now)), b = plan.blocks[plan.at];
      if (resumed && !planOpen && (plan.at > 0 || b.spent > 0)) {
        const left = plan.blocks.slice(plan.at).reduce((sum, x) => sum + x.minutes, 0) - b.spent / 60;
        screen.show({ top: top(), stage: tell([say(partTitle(b)), " is next"], q(`${Math.max(1, Math.round(left))} minutes left. It waits until tonight.`), backup()), keys: plan.minutes === 5 ? [] : bed(1, [five()], "low"), pedal: { label: "Go on", go: true, run: () => start() }, focus });
        return;
      }
      whole(saved, kind, plan, due, focus);
    }

    /** The goal and the parts, with their minutes. */
    function whole(saved, kind, plan, due, focus) {
      const { week } = saved.position, main = plan.blocks.find((b) => b.id === "main"), test = kind === "session" && main && isTest(main);
      const title = kind === "done" ? "That was the course" : kind === "review" ? "Welcome back" : kind === "project" ? `Week ${week} project` : test ? partTitle(main) : place();
      const goal = kind === "done" ? "Everything stays open. A session is now a mix of all of it, and the cold note is worth keeping up on its own."
        : kind === "review" ? "One session of mixed review first. Your place in the course hasn't moved."
        : plan.minutes === 5 ? "Five minutes keeps things fresh. It doesn't move the course on."
        : kind === "project" ? weekOf(week).song : test ? `${place()}. ${unitOf(main.unit)?.name ?? unitAt(week).name}.` : unitAt(week).goal;
      const waiting = plan.blocks.slice(plan.at), again = !due && extraCheck(saved, Date.now());
      const parts = h("ul", { class: "parts", "aria-label": "Today's parts" }, waiting.map((b, i) => h("li", null, h("b", { text: String(Math.round(b.minutes)) }), h("small", { class: i ? "sr-only" : null, text: "min" }), h("span", null, b.type === "lesson" ? "New: " : null, say(partTitle(b))))));
      const keys = kind === "project" ? bed(3, [key("Tunes to play", { href: "#/practice/tunes" }), drone ??= droneKey(ctx, "E2", "Drone"), five()], "low") : test && plan.minutes !== 5 ? bed(1, [five()], "low") : lengths();
      screen.show({
        top: top(false), keys, focus,
        stage: h("div", { class: "pad plan" }, h("h1", null, say(title)), h("div", null, p(goal), again && link("Try your note again", once), backup()), parts),
        pedal: due ? { label: "Back to the note", run: () => { planOpen = false; draw(); } } : { label: kind === "project" ? "Open the project" : "Start", go: true, run: () => start() },
      });
    }

    function dayOff(saved) {
      const { week } = saved.position, last = saved.sessions.at(-1), fresh = last && daysBetween(dayOf(last.at), today) < 1;
      screen.show({
        top: top(false), stage: tell(fresh ? `Week ${week} is done` : "Day off", q(fresh ? `Tomorrow is a day off, then week ${week + 1} starts.` : `Week ${week + 1} starts tomorrow.`), backup()),
        keys: bed(2, [key("Practise a drill", { href: "#/practice" }), key("Open a song", { href: "#/song" })]),
        pedal: { label: `Start week ${week + 1} now`, run: () => { store.patch("saved", { position: nextWeek(saved.position) }); draw(); } },
      });
    }

    /** Later in the day, after an hour's quiet: the same note again, only for practice. */
    function once() { off = coldCheck(screen, ctx, { extra: true, top: [ctx.nav("today")], onDone: () => { off?.(); off = null; draw(); } }); }

    draw();
    return () => { off?.(); drone?.quiet(); };
  },
};
