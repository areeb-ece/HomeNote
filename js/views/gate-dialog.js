// The day's cold note check, asked for just before the first pitched sound. Resolves "done",
// "skip" or "cancel".
import { h } from "../ui.js";
import { coldCheck } from "./cold.js";

export function askForCheck(ctx) {
  return new Promise((resolve) => {
    let answer = "cancel", stop = () => {};
    const body = h("div", { class: "sd-body" });
    const dialog = h("dialog", { class: "sd-dialog", "aria-labelledby": "gateTitle" },
      h("header", null, h("h2", { id: "gateTitle", text: "Before the first sound" })), body,
      h("footer", null, h("button", { type: "button", class: "sd-btn", text: "Not now", on: { click: () => dialog.close() } })));
    dialog.addEventListener("close", () => { stop(); dialog.remove(); resolve(answer); });
    document.body.append(dialog);
    dialog.showModal();
    stop = coldCheck(body, ctx, { onDone: (how) => { answer = how; dialog.close(); } });
  });
}
