import { h } from "../ui.js";

export default {
  id: "session",
  title: "Session",
  mount(el) {
    el.append(h("h1", { text: "Session" }), h("p", { text: "The session player, one step at a time, will be here." }));
  },
};
