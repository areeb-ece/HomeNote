import { h } from "../ui.js";

export default {
  id: "sketch",
  title: "Sketchpad",
  mount(el) {
    el.append(h("h1", { text: "Sketchpad" }), h("p", { text: "A place to write down short ideas and hear them back will be here." }));
  },
};
