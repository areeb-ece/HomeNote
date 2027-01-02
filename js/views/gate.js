// The day's cold note check, asked for just before the first pitched sound. Resolves "done",
// "skip" or "cancel".
import { coldCheck } from "./cold.js";

export function askForCheck(ctx) {
  return new Promise((resolve) => {
    let stop = () => {};
    const close = (answer) => { stop(); screen.pop(); resolve(answer); };
    const screen = ctx.shell.push({ onEscape: () => close("cancel") });
    stop = coldCheck(screen, ctx, { onDone: close, onCancel: () => close("cancel") });
  });
}
