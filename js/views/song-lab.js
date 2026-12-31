import { h } from "../ui.js";

export default {
  id: "song",
  title: "Song lab",
  mount(el) {
    el.append(h("h1", { text: "Song lab" }), h("p", { text: "A place to loop your own recordings and chart their chords will be here." }));
  },
};
