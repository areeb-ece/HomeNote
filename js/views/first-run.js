import { h } from "../ui.js";
import { primerCards } from "./primer.js";

export default {
  id: "start",
  title: "Start here",
  mount(el, ctx) {
    el.append(h("h1", { text: "Start here" }));
    primerCards(el, ctx, { doneLabel: "To the course", onDone: () => ctx.go("course") });
  },
};
