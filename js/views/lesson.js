import { h } from "../ui.js";

export default {
  id: "lesson",
  title: "Lesson",
  mount(el) {
    el.append(h("h1", { text: "Lesson" }), h("p", { text: "The lesson you picked will be here: hear it, sing it, play it, name it, write it." }));
  },
};
