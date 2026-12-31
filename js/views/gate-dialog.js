// Asks for the day's cold note check before the first pitched sound. Resolves "done",
// "skip" or "cancel".
import { h } from "../ui.js";

export function askForCheck() {
  return new Promise((resolve) => {
    const finish = (value) => { answer = value; dialog.close(); };
    let answer = "cancel";
    const skip = h("button", { type: "button", class: "sd-btn sd-primary", text: "Skip today's check", on: { click: () => finish("skip") } });
    const dialog = h("dialog", { class: "sd-dialog", "aria-labelledby": "gateTitle" },
      h("header", null, h("h2", { id: "gateTitle", text: "Before the first sound" })),
      h("div", { class: "sd-body" }, h("p", { text: "The cold note check comes before any other sound that day, because the first note you hear gives the answer away." })),
      h("footer", null, h("button", { type: "button", class: "sd-btn", text: "Not now", on: { click: () => finish("cancel") } }), skip));
    dialog.addEventListener("close", () => { dialog.remove(); resolve(answer); });
    document.body.append(dialog);
    dialog.showModal();
  });
}
