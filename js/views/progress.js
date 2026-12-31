import { h } from "../ui.js";

export default {
  id: "progress",
  title: "Progress",
  mount(el) {
    el.append(h("h1", { text: "Progress" }), h("p", { text: "How your accuracy and speed have changed will be here." }));
  },
};
