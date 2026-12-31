// The course as a list: units, their weeks and every lesson. Lessons can be read at any time.
import { h } from "../ui.js";
import course from "../lib/content/course.js";
import content from "../lib/content/lessons.js";
import { say } from "./bits.js";

const lessonOf = new Map(content.lessons.map((l) => [l.id, l]));

export default {
  id: "course",
  title: "Course",
  mount(el, ctx) {
    const { week } = ctx.store.state.saved.position;
    el.append(h("h1", { text: "Course" }), h("p", null, h("a", { href: "#/start", text: "New to all this? Start here." })));
    for (const u of course.units) {
      const weeks = course.weeks.filter((w) => w.unit === u.unit);
      const list = weeks.map((w) => h("li", null, h("b", { text: `Week ${w.week}` }), w.week === week ? h("span", { class: "sd-tag", text: "You are here" }) : null,
        w.lessons.length ? h("ul", { class: "sd-nav" }, w.lessons.map((id) => h("li", null, h("a", { href: `#/lesson/${id}` }, say(lessonOf.get(id).title))))) : h("p", { class: "sd-note", text: w.kind === "capstone" ? "Retests, transcription and your final piece" : "Tests, repair work and a song. Nothing new." })));
      el.append(h("details", { class: "unit", open: weeks.some((w) => w.week === week) }, h("summary", null, h("h2", null, typeof u.unit === "number" ? `${u.unit}. ` : "", say(u.name))), h("p", null, say(u.goal)), h("ol", { class: "weeks" }, list)));
    }
  },
};
