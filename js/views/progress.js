// How you're doing: the pair mixed up most, the last cold notes, test results, every mix-up.
import { h } from "../ui.js";
import { ask, bed, key, p, rows } from "../keys.js";
import { mixedUp, pairDrill, worstPair } from "../lib/session/practice.js";
import { markOf } from "../lib/session/reference.js";
import { itemOf, unitOfTest } from "../lib/session/tests.js";
import { unitOf } from "../lib/session/course.js";
import { capital } from "../lib/drills/contract.js";
import { say } from "./bits.js";
import { offerPedal } from "./practice.js";

const ENOUGH = 5, LAST = 12, ROWS = [["matched", "Matched"], ["little", "A little off"], ["far", "Far off"]];

export default {
  id: "progress",
  title: "How you’re doing",
  mount(screen, ctx) {
    const { saved } = ctx.store.state, top = [ctx.nav("practice")], now = Date.now(), { part } = ctx.params;
    const back = { label: "Back", run: () => ctx.go("progress") };
    const tests = Object.entries(saved.tests).filter(([id, list]) => itemOf(id) && list.length), mixups = mixedUp(saved, now);

    if (part === "tests") {
      const units = [...new Set(tests.map(([id]) => unitOfTest(id)))];
      screen.show({
        top, keys: [], pedal: back,
        stage: h("div", { class: "pad" }, h("h1", { text: tests.length ? "Test results" : "No tests yet" }), units.map((u) => h("section", null, h("h2", null, say(unitOf(u)?.name ?? "")), h("table", { class: "res" }, h("tbody", null, tests.filter(([id]) => unitOfTest(id) === u).map(([id, list]) => {
          const { score, count, passed } = list.at(-1), { pass, count: of } = itemOf(id);
          return h("tr", null, h("td", null, say(itemOf(id).label)), h("td", { text: `${score} of ${count}` }), passed ? h("td", { "data-passed": "", text: "passed" }) : h("td", { text: `needs ${Math.floor((count * pass) / of)}` }));
        })))))),
      });
      return;
    }
    if (part === "mixups") {
      const list = mixups.map((m) => ({ label: h("span", null, say(capital(m.was)), " taken for ", say(m.said)), note: m.n === 1 ? "once" : m.n === 2 ? "twice" : `${m.n} times`, href: `#/practice/${encodeURIComponent(pairDrill(m.key, saved) ? m.key : m.drill)}` }));
      screen.show({ top, keys: [], pedal: back, stage: h("div", { class: "pad" }, h("h1", { text: list.length ? "Every mix-up" : "No mix-ups yet" }), list.length ? [p("From the last 30 days. Press one to practise it."), rows(list, { close: true })] : null) });
      return;
    }

    const worst = worstPair(saved, now), notes = saved.ref.checks.filter((c) => c.valid && c.firstOfDay).slice(-LAST);
    const keys = bed(2, [key("Test results", { href: "#/progress/tests" }), key("Every mix-up", { href: "#/progress/mixups" })], "low");
    if (!worst && notes.length < ENOUGH) { screen.show({ top, keys, pedal: offerPedal(ctx), stage: ask("Nothing to show yet", p("It fills in as you practise.")) }); return; }
    const cold = notes.length >= ENOUGH && h("div", null, h("h2", { text: `Your last ${notes.length} cold notes` }), h("div", { class: "cold", vars: { "--notes": String(notes.length) } }, ROWS.flatMap(([id, label]) => {
      const mine = notes.map((c) => markOf(c) === id);
      return [h("span", { text: label }), h("div", { role: "img", "aria-label": `${label}: ${mine.filter(Boolean).length} of ${notes.length}` }, mine.map((on) => h("span", null, on && h("i"))))];
    })));
    screen.show({ top, keys, pedal: offerPedal(ctx), stage: h("div", { class: "pad prog" }, h("h1", worst ? null : { class: cold ? "sr-only" : null }, worst ? say(worst.text) : "How you’re doing"), cold) });
  },
};
