// One lesson, readable at any time from the course map. A session shows the same steps.
import { h, clear } from "../ui.js";
import content from "../lib/content/lessons.js";
import { say } from "./bits.js";
import { STEPS } from "./lesson-steps.js";

export default {
  id: "lesson",
  title: "Lesson",
  mount(el, ctx) {
    const lesson = content.lessons.find((l) => l.id === ctx.params.id);
    if (!lesson) {
      el.append(h("h1", { text: "No such lesson" }), h("p", { text: "That address doesn't match a lesson." }), h("p", null, h("a", { href: "#/course", text: "Open the course" })));
      return;
    }
    let at = 0;
    const nav = h("div", { class: "sd-tabs", role: "group", "aria-label": "Steps" });
    const body = h("section", { class: "stack", tabindex: "-1" });
    const back = h("button", { type: "button", class: "sd-btn", text: "Back" }), next = h("button", { type: "button", class: "sd-btn sd-primary" });
    const show = (i, focus = true) => {
      at = i;
      ctx.sound.stopAll();
      for (const b of nav.children) { if (+b.dataset.step === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); }
      clear(body).append(h("h2", { text: STEPS[i].title }));
      STEPS[i].mount(body, ctx, lesson);
      back.hidden = i === 0;
      next.textContent = i === STEPS.length - 1 ? "Back to the course" : `Next: ${STEPS[i + 1].title.toLowerCase()}`;
      if (focus) { body.focus({ preventScroll: true }); scrollTo(0, 0); }
    };
    STEPS.forEach((s, i) => nav.append(h("button", { type: "button", class: "sd-tab", "data-step": String(i), text: s.title, on: { click: () => show(i) } })));
    back.addEventListener("click", () => show(at - 1));
    next.addEventListener("click", () => (at === STEPS.length - 1 ? ctx.go("course") : show(at + 1)));
    el.append(h("p", { class: "sd-note" }, h("a", { href: "#/course", text: "Course" }), `, week ${lesson.week}`), h("h1", null, say(lesson.title)), nav, body, h("div", { class: "actions end" }, back, next));
    show(0, false);
  },
};
