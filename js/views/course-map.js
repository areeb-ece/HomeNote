// Course: the units with their weeks, and where the person is. A unit opens to its lessons.
import { h } from "../ui.js";
import { link } from "../keys.js";
import course from "../lib/content/course.js";
import { unitAt } from "../lib/session/course.js";
import { say } from "./bits.js";

export const LAST_WEEK = course.weeks.at(-1).week;
const weeksOf = (u) => (u.fromWeek === u.toWeek ? String(u.fromWeek) : `${u.fromWeek}–${u.toWeek}`);

export default {
  id: "course",
  title: "Course",
  mount(screen, ctx) {
    const { week } = ctx.store.state.saved.position, here = unitAt(week);
    screen.show({
      top: [ctx.nav("course")], keys: [], pedal: null,
      stage: h("div", { class: "pad" }, h("h1", { text: `Week ${week} of ${LAST_WEEK}` }),
        h("ul", { class: "units" }, course.units.map((u) => h("li", null, h("a", { href: `#/unit/${u.unit}`, "aria-current": u === here ? "true" : null }, h("small", null, h("span", { class: "sr-only", text: "week " }), weeksOf(u)), h("span", null, say(u.name)))))),
        link("New to this? Start here", "#/start")),
    });
  },
};
