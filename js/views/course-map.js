import { h } from "../ui.js";

export default {
  id: "course",
  title: "Course",
  mount(el) {
    el.append(h("h1", { text: "Course" }), h("p", { text: "All 32 weeks, and what each one teaches, will be here." }));
  },
};
