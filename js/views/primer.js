// "Start here": a few cards for someone who has never studied theory. Shown at the start of
// the first run, and always open from the course map.
import { h, clear } from "../ui.js";
import primer from "../lib/content/primer.js";
import { soundEvents } from "../lib/sound-text.js";
import { say, playButton } from "./bits.js";

/** @param {{ onDone(): void, doneLabel: string }} o */
export function primerCards(el, ctx, { onDone, doneLabel }) {
  const { cards } = primer;
  const body = h("section", { class: "stack", tabindex: "-1" });
  const back = h("button", { type: "button", class: "sd-btn", text: "Back" }), next = h("button", { type: "button", class: "sd-btn sd-primary" });
  let at = 0;
  const show = (i, focus = true) => {
    at = i;
    ctx.sound.stopAll();
    const c = cards[i];
    clear(body).append(h("h2", { text: c.title }), ...c.text.map((p) => h("p", null, say(p))));
    if (c.hear) {
      const play = (k, label) => playButton({ label, big: true, start: async (done) => { const { events, seconds } = soundEvents(c.hear[k]); return ctx.sound.play(events, { seconds, onEnd: done }); } });
      const both = [play("a", "First"), play("b", "Second")];
      for (const b of both) b.addEventListener("click", () => { for (const o of both) if (o !== b) o.quiet(); }, true);
      const answer = h("p", { "aria-live": "polite" }), show = h("button", { type: "button", class: "sd-btn", text: "Show the answer", on: { click: () => { answer.replaceChildren(say(c.hear.answer)); show.remove(); } } });
      body.append(h("p", { class: "lead" }, say(c.hear.ask)), h("div", { class: "keys-two" }, both), show, answer);
    }
    back.hidden = i === 0;
    next.textContent = i === cards.length - 1 ? doneLabel : "Next";
    if (focus) { body.focus({ preventScroll: true }); scrollTo(0, 0); }
  };
  back.addEventListener("click", () => show(at - 1));
  next.addEventListener("click", () => (at === cards.length - 1 ? onDone() : show(at + 1)));
  el.append(body, h("div", { class: "actions end" }, back, next));
  show(0, false);
}
