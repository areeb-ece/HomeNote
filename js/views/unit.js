// One unit of the course: what it is for, and its lessons. They can be read at any time.
import { h } from "../ui.js";
import { p, rows } from "../keys.js";
import course from "../lib/content/course.js";
import { lessonOf } from "../lib/session/course.js";
import { say } from "./bits.js";

export default {
  id: "unit",
  title: "Course",
  mount(screen, ctx) {
    const unit = course.units.find((u) => String(u.unit) === ctx.params.id), { week } = ctx.store.state.saved.position;
    if (!unit) { ctx.go("course"); return; }
    const weeks = course.weeks.filter((w) => w.unit === unit.unit), here = weeks.some((w) => w.week === week);
    const lessons = (w) => (w.lessons.length ? rows(w.lessons.map((id) => ({ label: lessonOf(id).title, href: `#/lesson/${id}` })), { close: true }) : p(w.kind === "capstone" ? "Retests, transcription and your final piece." : "Tests, repair work and a song. Nothing new."));
    screen.show({
      top: [ctx.nav("course")], keys: [],
      stage: h("div", { class: "pad" }, h("h1", null, say(unit.name)), p(unit.goal), weeks.map((w) => h("section", { class: "week-of" }, h("h2", { text: `Week ${w.week}${w.week === week ? ", where you are" : ""}` }), lessons(w)))),
      pedal: here ? { label: `Go on with week ${week}`, go: true, run: () => ctx.go("today") } : { label: "Back to the course", run: () => ctx.go("course") },
    });
  },
};
