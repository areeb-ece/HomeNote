// Self-marked: write or say it, then compare. Or one point of a checklist, ticked or not.
import { h, say } from "../../ui.js";
import { bed, field, key, link, p } from "../../keys.js";
import { createInput } from "./shared.js";

export function explain(pub, env) {
  const input = createInput(env, "explain");
  if (pub.input.ask === "point") {
    input.stage.append(h("div", { class: "pad" }, link("Open the Sketchpad", "#/sketch")));
    input.beds.append(bed(2, [key("Yes, I could show it", { run: () => input.done([true]) }), key("Not yet", { run: () => input.done([false]) })]));
    return { input, plain: true, reveal: () => ({}) };
  }
  const box = field("In your own words", { area: true, lines: 4 });
  input.stage.append(h("div", { class: "pad" }, box.el, h("p", { class: "small quiet", text: "Or say it out loud. What you write isn't kept." })));
  input.pedal = { label: "Compare", go: true, run: compare };
  function compare() {
    const { idea, points } = env.open(), ticks = points.map(() => h("input", { type: "checkbox" }));
    input.pedal = { label: "Done", go: true, run: () => input.done(ticks.map((t) => t.checked)) };
    env.restage([h("div", { class: "pad say" }, h("h1", { text: "One way to say it" }), p(idea), box.input.value.trim() && h("p", { class: "p quiet" }, "Yours: ", box.input.value.trim()),
      h("fieldset", { class: "plain-set" }, h("legend", { class: "small", text: "Tick what yours covered" }), points.map((t, i) => h("label", { class: "check" }, ticks[i], h("span", null, say(t))))))]);
    input.changed();
  }
  return { input, reveal: () => ({}) };
}
