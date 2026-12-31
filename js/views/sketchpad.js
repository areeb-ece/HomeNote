import { h } from "../ui.js";

export default {
  id: "sketch",
  title: "Sketchpad",
  mount(el, { store }) {
    const notes = store.state.saved.pieces.filter((p) => p.kind === "notes").sort((a, b) => b.week - a.week);
    el.append(h("h1", { text: "Sketchpad" }), h("p", { text: "A place to write down short ideas and hear them back will be here." }),
      ...notes.flatMap((n) => [h("h2", { text: `Week ${n.week} project` }), h("p", { class: "own-text", text: n.text })]));
  },
};
