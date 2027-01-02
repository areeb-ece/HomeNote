// "Start here": a few cards for someone who has never studied theory, one a screen. Shown at
// the start of the first visit, and always open from Course and Settings.
import { h } from "../ui.js";
import { ask, bed, key, p, q } from "../keys.js";
import primer from "../lib/content/primer.js";
import { soundEvents } from "../lib/sound-text.js";

/** @param {{ top?, onDone(): void, doneLabel: string, skip?: { label, run } }} o */
export function primerCards(screen, ctx, { top, onDone, doneLabel, skip = null }) {
  const { cards } = primer;
  const show = (i) => {
    ctx.sound.stopAll();
    const c = cards[i], last = i === cards.length - 1, next = { label: last ? doneLabel : "Next", go: true, run: () => (last ? onDone() : show(i + 1)) };
    const back = i > 0 ? key("Back", { run: () => show(i - 1) }) : skip && key(skip.label, { run: skip.run });
    if (!c.hear) { screen.show({ top, stage: h("div", { class: "pad say" }, h("h1", { text: c.title }), c.text.map((t) => p(t))), keys: back ? bed(1, [back], "low") : [], pedal: next }); return; }
    const play = (k, label) => key(label, { run: () => { const { events, seconds } = soundEvents(c.hear[k]); ctx.sound.play(events, { seconds }); } });
    const keys = () => [bed(2, [play("a", "First"), play("b", "Second")]), bed(1, [back], "row2")];
    const listen = () => screen.show({ stage: ask(c.hear.ask), keys: keys(), pedal: { label: "Show the answer", go: true, run: () => screen.show({ stage: ask(c.hear.ask, q(c.hear.answer)), keys: keys(), pedal: next, focus: "none", say: c.hear.answer }) } });
    screen.show({ top, stage: h("div", { class: "pad say" }, h("h1", { text: c.title }), c.text.map((t) => p(t))), keys: bed(1, [back], "low"), pedal: { label: "Hear it", go: true, run: listen } });
  };
  show(0);
}
