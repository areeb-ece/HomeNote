import { h } from "../ui.js";

export default {
  id: "practice",
  title: "Practice",
  mount(el) {
    el.append(h("h1", { text: "Practice" }), h("p", { text: "Drills you can pick and run on their own will be here." }));
  },
};
