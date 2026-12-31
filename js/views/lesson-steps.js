// The five steps of a lesson: hear, sing, play, name, write. Used by the lesson screen and,
// in a session, by the Main block. Each step mounts into an element and returns a clean-up.
import { h, icon } from "../ui.js";
import { soundEvents } from "../lib/sound-text.js";
import { gradeWritten } from "../lib/grade/written.js";
import { say, sayWithTerms, playButton, droneButton, clickButton } from "./bits.js";
import { exampleView, instrumentView } from "./example.js";
import { exampleOf } from "../lib/lesson-example.js";

/** One of the two examples as a play button that also moves the picture along. */
function hearButton(ctx, lesson, which, { label, big, onHeard, picture }) {
  const { events, seconds } = soundEvents(lesson.hear[which], { click: !!lesson.hear.click });
  let frame = 0;
  const stop = () => { cancelAnimationFrame(frame); picture?.()?.setTime(null); };
  const button = playButton({
    label, big, onHeard,
    start: async (done) => {
      const got = await ctx.sound.play(events, { seconds, onEnd: () => { stop(); done(); } });
      if (!got) return null;
      const tick = () => { picture?.()?.setTime(got.position()); frame = requestAnimationFrame(tick); };
      if (picture) tick();
      return { stop() { stop(); got.stop(); } };
    },
  });
  return button;
}

/** Only one of a set of play buttons looks pressed at a time. */
const alone = (buttons) => { for (const b of buttons) b.addEventListener("click", () => { for (const o of buttons) if (o !== b) o.quiet(); }, true); return buttons; };

function hear(el, ctx, lesson) {
  const heard = { a: false, b: false }, pictures = {};
  const answer = h("div", { class: "stack", hidden: true, "aria-live": "polite" });
  const show = h("button", { type: "button", class: "sd-btn", text: "Show the answer", hidden: true });
  const onHeard = (k) => () => { heard[k] = true; if (heard.a && heard.b && answer.hidden) show.hidden = false; };
  const buttons = alone(["a", "b"].map((k) => hearButton(ctx, lesson, k, { label: k === "a" ? "First" : "Second", big: true, onHeard: onHeard(k), picture: () => pictures[k] })));
  show.addEventListener("click", () => {
    show.hidden = true;
    answer.hidden = false;
    answer.append(h("p", { class: "lead" }, say(lesson.hear.answer)), ...["a", "b"].map((k) => {
      const name = k === "a" ? "First" : "Second";
      pictures[k] = exampleView(lesson.hear[k], { name, settings: ctx.store.state.saved.settings });
      return h("figure", null, h("figcaption", { text: name }), pictures[k]);
    }));
  });
  el.append(h("p", { class: "lead" }, say(lesson.hear.ask)), h("div", { class: "keys-two" }, buttons), h("p", { class: "sd-note", text: "Play each as often as you like. Decide before you look." }), h("div", { class: "actions" }, show), answer);
  ctx.sound.prepare(["a", "b"].flatMap((k) => soundEvents(lesson.hear[k], { click: !!lesson.hear.click }).events));
}

const helpers = (ctx, lesson) => h("div", { class: "actions" }, lesson.drone ? droneButton(ctx.sound, lesson.drone, "Hold the home note") : null, clickButton(ctx.sound));

function sing(el, ctx, lesson) {
  el.append(h("p", { class: "lead" }, say(lesson.sing)), helpers(ctx, lesson),
    h("p", { class: "sd-note", text: "Any octave that is comfortable. Quietly is fine." }));
}

function play(el, ctx, lesson) {
  const { settings } = ctx.store.state.saved, ex = exampleOf(lesson.hear.a);
  el.append(h("p", { class: "lead" }, say(lesson.play)), helpers(ctx, lesson));
  if (ex.kind === "notes") {
    const show = h("button", { type: "button", class: "sd-btn", text: "Show the notes of the first example" });
    show.addEventListener("click", () => show.replaceWith(instrumentView(ex.notes, { name: "First example", settings })));
    el.append(show);
  }
}

function name(el, ctx, lesson) {
  const seen = new Set(), text = (t) => sayWithTerms(t, lesson, seen);
  const pictures = {}, names = { a: "First", b: "Second" }, { settings } = ctx.store.state.saved;
  const figures = ["a", "b"].map((k) => {
    pictures[k] = exampleView(lesson.hear[k], { name: names[k], settings, start: "staff" });
    return h("figure", null, h("figcaption", null, hearButton(ctx, lesson, k, { label: names[k], picture: () => pictures[k] })), pictures[k]);
  });
  alone(figures.map((f) => f.querySelector("button")));
  el.append(
    h("p", { class: "lead" }, text(lesson.idea)),
    ...lesson.background.map((p) => h("p", null, text(p))),
    h("ul", { class: "facts" }, lesson.facts.map((f) => h("li", null, text(f)))),
    h("div", { class: "sd-callout sd-warn" }, h("span", { class: "sd-callout-title", text: "Common mistake" }), h("p", null, text(lesson.trap))),
    h("h3", { text: "The two examples" }), ...figures);
}

function write(el, ctx, lesson) {
  const { task, check, answer, anyOrder } = lesson.write;
  const model = () => h("div", { class: "sd-callout" }, h("span", { class: "sd-callout-title", text: "Answer" }), h("p", null, say(answer)));
  el.append(h("p", { class: "lead" }, say(task)));
  if (!check) {
    const show = h("button", { type: "button", class: "sd-btn sd-primary", text: "Show the answer" });
    show.addEventListener("click", () => { show.replaceWith(model()); });
    el.append(h("p", { class: "sd-note", text: "Do it on paper, or in your head, then look." }), show);
    return;
  }
  const input = h("input", { class: "sd-input", id: "written", type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
  const add = (t) => h("button", { type: "button", class: "sd-btn", "aria-label": t === "b" ? "flat" : "sharp", on: { click: () => { input.setRangeText(t, input.selectionStart, input.selectionEnd, "end"); input.focus(); } } }, say(t === "b" ? "♭" : "♯"));
  const out = h("div", { class: "stack", role: "status" });
  const form = h("form", { class: "stack" }, h("div", { class: "sd-field" }, h("label", { class: "sd-label", for: "written", text: "Your answer" }), input, h("p", { class: "sd-hint", text: "Put a space between answers. Type b for flat and # for sharp." })),
    h("div", { class: "actions" }, h("button", { type: "submit", class: "sd-btn sd-primary", text: "Check" }), add("b"), add("#")));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!input.value.trim()) { input.focus(); return; }
    const r = gradeWritten(check, input.value, { anyOrder });
    out.replaceChildren(verdict(r), r.right ? "" : model());
  });
  el.append(form, out);
}

/** What happened, in words and with a shape. */
function verdict(r) {
  const line = r.right ? "That's right." : r.spelling ? "Right sound, wrong name. Each letter is used once." : r.extra.length ? "There is more here than the task asks for." : r.parts.some((p) => p.given == null) ? "Something is missing." : "Not this time.";
  const off = r.parts.filter((p) => !p.right && p.given != null);
  return h("div", { class: "verdict", "data-verdict": r.right ? "right" : "wrong" }, icon(r.right ? "check" : "close"), h("div", null, h("p", { text: line }),
    off.length ? h("ul", { class: "facts" }, off.slice(0, 4).map((p) => h("li", null, say(p.given), " should be ", say(p.wanted)))) : null));
}

export const STEPS = [
  { id: "hear", title: "Hear", mount: hear }, { id: "sing", title: "Sing", mount: sing }, { id: "play", title: "Play", mount: play },
  { id: "name", title: "Name", mount: name }, { id: "write", title: "Write", mount: write },
];
