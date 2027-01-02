// One lesson, open at any time from the course. A session shows the same steps.
import { ask, bed, key, link, tell } from "../keys.js";
import { lessonOf, unitAt } from "../lib/session/course.js";
import { STEPS, lessonSteps } from "./lesson-steps.js";

export default {
  id: "lesson",
  title: "Lesson",
  mount(screen, ctx) {
    const lesson = lessonOf(ctx.params.id), top = [ctx.nav("course")];
    if (!lesson) { screen.show({ top, stage: ask("There is no lesson at that address."), keys: [], pedal: { label: "Open the course", go: true, run: () => ctx.go("course") } }); return; }
    const unit = unitAt(lesson.week), back = () => ctx.go("unit", { id: unit.unit });
    let off = null;
    const open = (at) => { off = lessonSteps(screen, ctx, lesson, { at, onEnd: back }); };
    screen.show({
      top, stage: tell(lesson.title, link(unit.name, `#/unit/${unit.unit}`)),
      keys: bed(5, STEPS.map((s, i) => key(s.title, { run: () => open(i) })), "low"), pedal: { label: "Start", go: true, run: () => open(0) },
    });
    return () => off?.();
  },
};
