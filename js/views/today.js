import { h } from "../ui.js";

export default {
  id: "today",
  title: "Today",
  mount(el) {
    el.append(h("h1", { text: "Today" }), h("p", { text: "Your session for the day will be here." }));
  },
};
