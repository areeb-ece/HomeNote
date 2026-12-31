import { h } from "../ui.js";

export default {
  id: "reference",
  title: "Reference",
  mount(el) {
    el.append(h("h1", { text: "Reference" }), h("p", { text: "Scales, chords, intervals and terms you can look up and hear will be here." }));
  },
};
