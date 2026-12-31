// Self-marked: write or say it, then compare. Or one point of a checklist, ticked or not.
import { h } from "../../ui.js";
import { say } from "../bits.js";
import { createInput, button } from "./shared.js";

export function explain(pub, env) {
  const input = createInput(env, "explain");
  if (pub.input.ask === "point") {
    input.el.append(
      h("div", { class: "actions" }, button("Yes, I could show it", () => input.done([true]), { cls: "sd-btn sd-primary" }), button("Not yet", () => input.done([false]))),
      h("div", { class: "actions" }, h("a", { class: "sd-btn sd-ghost", href: "#/sketch", text: "Open the Sketchpad" })));
    return { input, reveal: () => input.lock() };
  }
  const box = h("textarea", { class: "sd-textarea", id: "ownWords", rows: "5" });
  const compare = button("Compare", () => {
    const { idea, points } = env.open(), ticks = points.map(() => h("input", { type: "checkbox" }));
    compare.closest(".actions").remove();
    box.readOnly = true;
    input.el.append(
      h("div", { class: "sd-callout", tabindex: "-1" }, h("span", { class: "sd-callout-title", text: "One way to say it" }), h("p", null, say(idea))),
      h("fieldset", { class: "sd-fieldset" }, h("legend", { text: "Tick what yours covered" }), h("div", { class: "stack" }, points.map((p, i) => h("label", { class: "sd-check" }, ticks[i], h("span", null, say(p)))))),
      h("div", { class: "actions" }, button("Done", () => { for (const t of ticks) t.disabled = true; input.done(ticks.map((t) => t.checked)); }, { cls: "sd-btn sd-primary" })));
    input.el.querySelector(".sd-callout").focus({ preventScroll: true });
  }, { cls: "sd-btn sd-primary" });
  input.el.append(
    h("div", { class: "sd-field" }, h("label", { class: "sd-label", for: "ownWords", text: "In your own words" }), box, h("p", { class: "sd-hint", text: "Or say it out loud. What you write isn't kept." })),
    h("div", { class: "actions" }, compare));
  return { input, reveal: () => input.lock() };
}
