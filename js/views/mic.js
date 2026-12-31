// Opening the mic from a press, with a plain word when it can't be.
import { h } from "../ui.js";

const WHY = {
  denied: "The browser isn't letting Home Note use the microphone. You can change that in the browser's site settings. Until then, mark yourself.",
  missing: "No microphone was found. Plug one in, or mark yourself.",
  busy: "Another program is using the microphone. Close it, or mark yourself.",
  unsupported: "This browser can't use a microphone here, so mark yourself.",
};
/** @returns the open mic, or null after saying why */
export async function openMic(ctx, { quiet = false } = {}) {
  const { mic } = ctx.sound;
  if (mic.isOpen) return mic;
  await ctx.sound.unlock();
  const got = await mic.open();
  if (got.ok) return mic;
  if (!quiet && got.reason !== "cancelled" && !ctx.store.state.micTold) { ctx.store.state.micTold = true; ctx.notice(WHY[got.reason], h("button", { type: "button", class: "sd-btn", text: "All right", on: { click: (e) => e.target.closest(".notice").remove() } })); }
  return null;
}
