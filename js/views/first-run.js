import { h } from "../ui.js";

export default {
  id: "start",
  title: "Start",
  mount(el) {
    el.append(h("h1", { text: "Start" }), h("p", { text: "First-time setup, which you can skip, will be here." }));
  },
};
