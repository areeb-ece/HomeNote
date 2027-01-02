// The five steps of a lesson: hear, sing, play, name, write. Each is a screen or a few, and
// says by what it asks which step it is. Used by the lesson page and, in a session, by the
// Main part. mount(screen, ctx, lesson, go) gets go.next(), and go.back() when there is a
// step before it, and returns a clean-up.
import { h } from "../ui.js";
import { ask, bed, big, key, link, marked, p, q, tell, words as standing } from "../keys.js";
import { LETTERS } from "../lib/note.js";
import { soundEvents } from "../lib/sound-text.js";
import { gradeWritten, words } from "../lib/grade/written.js";
import { exampleOf, pickOf } from "../lib/lesson-example.js";
import { sayWithTerms, tools } from "./bits.js";
import { exampleView, instrumentView } from "./example.js";

const NAMES = { a: "First", b: "Second" }, GAP = 0.9, FIRST = 2.5, LONG = 84;
const soundOf = (lesson, k) => soundEvents(lesson.hear[k], { click: !!lesson.hear.click });

/** Plays one example, moving the picture along with it. Returns { play(k, { picture, onEnd }), stop() }. */
function player(ctx, lesson) {
  let handle = null, frame = 0, turn = 0, shown = null;
  const stop = () => { turn++; cancelAnimationFrame(frame); shown?.setTime(null); shown = null; handle?.stop(); handle = null; };
  async function play({ events, seconds }, { picture = null, onEnd = () => {} } = {}) {
    stop();
    const mine = turn, got = await ctx.sound.play(events, { seconds, onEnd: () => { if (mine !== turn) return; stop(); onEnd(); } });
    if (mine !== turn) { got?.stop(); return null; }
    handle = got;
    if (got && picture) { shown = picture; const tick = () => { picture.setTime(got.position()); frame = requestAnimationFrame(tick); }; tick(); }
    return got;
  }
  return { stop, play, one: (k, o) => play(soundOf(lesson, k), o) };
}
const pair = (sounds, lesson, words_ = ["Hear the first", "Hear the second"]) => words_.map((w, i) => key(w, { run: () => sounds.one("ab"[i]) }));

/** Both examples, one after the other, and a question about them. */
function hear(screen, ctx, lesson, go) {
  const sounds = player(ctx, lesson), right = pickOf(lesson.hear), a = soundOf(lesson, "a"), b = soundOf(lesson, "b"), second = a.seconds + GAP;
  const both = { events: [...a.events, ...b.events.map((e) => ({ ...e, t: e.t + second }))], seconds: second + b.seconds };
  let timer = 0, done = false, alive = true;
  const keys = right ? ["a", "b"].map((k) => key(NAMES[k], { off: true, data: { answer: "" }, run: () => answer(k) })) : pair(sounds, lesson);
  async function play() {
    const got = await sounds.play(both, { onEnd: () => { if (done || !alive) return; screen.listen(false); screen.say("Your turn"); } });
    if (!alive || done) return;
    if (!got) { screen.setPedal({ label: "Play it now", run: play }); return; }
    screen.listen(true);
    // The two can be told apart once the second has begun.
    clearTimeout(timer);
    timer = setTimeout(() => { for (const k of keys) k.disabled = false; }, Math.max(0, (got.startTime - ctx.sound.now() + second) * 1000));
    screen.setPedal(right ? { label: "Hear it again", run: play } : { label: "Show the answer", go: true, run: () => answer(null) });
  }
  function answer(k) {
    done = true;
    sounds.stop();
    const line = lesson.hear.answer, ok = k === right;
    const title = k === null ? line : ok ? "Right." : "Not this time.";
    screen.show({ stage: k === null ? ask(line) : tell(title, q(line)), keys: bed(2, pair(sounds, lesson)), pedal: { label: "Next", go: true, run: go.next }, focus: "keys", gestures: { left: go.next }, say: k === null ? line : `${title} ${line}` });
  }
  screen.show({ stage: ask(lesson.hear.ask), keys: bed(2, keys), pedal: { label: "Play it now", run: play, wait: FIRST }, gestures: { down: () => { if (!done) play(); } } });
  ctx.sound.prepare(both.events);
  return () => { alive = false; clearTimeout(timer); sounds.stop(); screen.listen(false); };
}

function sing(screen, ctx, lesson, go) {
  const sounds = player(ctx, lesson), keys = tools(ctx, { home: lesson.drone, first: pair(sounds, lesson) });
  screen.show({ stage: ask(lesson.sing, p("Any octave that is comfortable. Quietly is fine.")), keys, pedal: { label: "I’ve sung it", go: true, run: go.next } });
  return () => { sounds.stop(); keys.quiet(); };
}

function play(screen, ctx, lesson, go) {
  const { settings } = ctx.store.state.saved, ex = exampleOf(lesson.hear.a), keys = tools(ctx, { home: lesson.drone }), where = settings.instrument === "guitar" ? "fretboard" : "piano";
  const show = ex.kind === "notes" && link(`Show the first example on the ${where}`, () => screen.cover([h("div", { class: "pad say" }, h("h1", { class: "sr-only", text: `The first example on the ${where}` }), instrumentView(ex.notes, { name: "First example", settings }))]));
  screen.show({ stage: ask(lesson.play, show), keys, pedal: { label: "I’ve played it", go: true, run: go.next } });
  return () => keys.quiet();
}

/** One idea to a screen: the idea, what is behind it, each fact, and the mistake to watch for. */
function name(screen, ctx, lesson, go) {
  const { settings } = ctx.store.state.saved, sounds = player(ctx, lesson), seen = new Set();
  const list = [{ text: lesson.idea, show: "a" }, ...lesson.background.map((text) => ({ text })), ...lesson.facts.map((text, i) => ({ text, show: i % 2 ? "a" : "b" })), { text: lesson.trap, lead: "Common mistake" }];
  const view = (i) => {
    sounds.stop();
    const { text, show, lead } = list[i], which = show ?? "a", long = text.length > LONG;
    const picture = show ? exampleView(lesson.hear[show], { name: NAMES[show], settings, start: "staff" }) : null;
    const head = h("h1", { "data-long": long ? (text.length > 2 * LONG ? "very" : "") : null }, sayWithTerms(screen, text, lesson, seen));
    screen.show({
      stage: [h("div", { class: "pad say" }, lead && h("p", { class: "small", text: lead }), head), picture && h("div", { class: "standing" }, h("p", { class: "cap", text: `${NAMES[show]} example` }), picture)],
      keys: bed(i || go.back ? 2 : 1, [i ? key("Back", { run: () => view(i - 1) }) : go.back ? key("Back", { run: go.back }) : null, key("Hear it", { run: () => sounds.one(which, { picture }) })].filter(Boolean), "low"),
      pedal: { label: "Next", go: true, run: () => (i < list.length - 1 ? view(i + 1) : go.next()) }, gestures: { left: () => (i < list.length - 1 ? view(i + 1) : go.next()) },
    });
  };
  view(0);
  return () => sounds.stop();
}

const SPOKEN = { "#": "sharp", b: "flat", m: "minor", "°": "diminished", 7: "seven" };
/** The keys that write this answer: notes and chords, numerals, or numbers. Words need a real keyboard. */
function kindOf(check) {
  const parts = check.split(" ").flatMap((w) => w.replace(/\?$/, "").split("|"));
  const all = (re) => parts.every((w) => re.test(w));
  return all(/^\d+$/) || all(/^(\d+|four)$/) ? "numbers" : all(/^(vii°|[ivIV]+)$/) ? "numerals" : all(/^[A-G](#|b)*(m|°|maj|m7b5|dim)?7?(\/[A-G]#?)?$|^(major|minor)$/) ? "notes" : "words";
}
const ROWS = { notes: [...LETTERS], numerals: ["I", "ii", "iii", "IV", "V", "vi", "vii°"], numbers: [..."1234567"] };

function write(screen, ctx, lesson, go) {
  const { task, check, answer, anyOrder } = lesson.write;
  if (!check) {
    screen.show({ stage: ask(task, p("Do it on paper, or in your head, then look.")), keys: [], pedal: { label: "Show the answer", go: true, run: () => screen.show({ stage: ask(task, q(answer)), keys: [], pedal: { label: "Next", go: true, run: go.next }, say: answer }) } });
    return () => {};
  }
  const kind = kindOf(check), typed = kind === "words", err = h("p", { class: "err", role: "alert", id: "writeErr" });
  const input = h("input", { class: "text", type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": "Your answer", inputmode: typed ? null : "none" });
  const face = h("div", { "aria-hidden": "true" }), box = h("div", { class: typed ? "pad" : "typed" }, typed ? null : face, input);
  const draw = () => {
    err.textContent = "";
    input.removeAttribute("aria-invalid");
    if (typed) return;
    // What is being typed stands on the felt. A space ends one and begins the next.
    const list = input.value.split(/\s+/);
    if (list.length > 1 && list[0] === "") list.shift();
    face.replaceChildren(standing(list, { caret: true }));
  };
  const put = (text) => { input.value = text === null ? input.value.replace(/(\s+|\S)$/, "") : input.value + text; draw(); input.focus({ preventScroll: true }); };
  input.addEventListener("input", draw);
  // Notes are told apart by the next letter; numbers and numerals by the key that wrote them.
  const main = typed ? [] : ROWS[kind].map((t) => key(big(t), { run: () => put((kind === "notes" ? /[^\s/]$/.test(input.value) : /\S$/.test(input.value)) ? ` ${t}` : t) }));
  const slash = /\/[A-G]/.test(check), more = kind === "notes" ? ["#", "b", "m", "°", "7"].map((t) => key(big(t === "#" ? "♯" : t === "b" ? "♭" : t), { name: SPOKEN[t], run: () => put(t) })) : kind === "numbers" ? [key(big("0"), { run: () => put("0") })] : [];
  const under = [...more, slash && key(big("/"), { name: "over", run: () => put("/") }), typed ? null : key("Next", { name: "next one", run: () => { if (/\S$/.test(input.value)) put(" "); } }), typed ? null : key("Undo", { run: () => put(null) })].filter(Boolean);
  const keys = typed ? [] : [bed(7, main, "letters"), bed(under.length, under, "row2")];
  function grade() {
    if (!input.value.trim()) { err.textContent = "Nothing here yet. Write an answer, and it will be checked."; input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", "writeErr"); input.focus(); return; }
    const r = gradeWritten(check, input.value, { anyOrder });
    const title = r.right ? "Right." : r.spelling ? "Right sound, wrong name." : "Not this time.";
    const line = r.right ? null : r.spelling ? "Each letter is used once." : r.extra.length ? "There is more here than the task asks for." : r.parts.some((x) => x.given == null) ? "Something is missing." : "Say the right one aloud, then go on.";
    const cols = [...r.parts.map((x) => ({ was: x.wanted, yours: x.given ?? null, right: x.right })), ...r.extra.map((x) => ({ was: null, yours: x, right: false }))];
    const note = typeof answer === "string" && words(answer).join(" ") !== words(check).join(" ") ? answer : null;
    screen.show({ stage: [ask(title, line && q(line), note && p(note)), marked(cols, { size: typed ? "words" : null })], keys: [], pedal: { label: "Next", go: true, run: go.next }, focus: "heading", say: [title, line].filter(Boolean).join(" ") });
  }
  screen.show({ stage: [ask(task, typed && box, err), typed ? null : box], keys, pedal: { label: "Check", go: true, run: grade } });
  draw();
  return () => {};
}

export const STEPS = [
  { id: "hear", title: "Hear", mount: hear }, { id: "sing", title: "Sing", mount: sing }, { id: "play", title: "Play", mount: play },
  { id: "name", title: "Name", mount: name }, { id: "write", title: "Write", mount: write },
];
/**
 * Some steps of a lesson, one after another.
 * @param {{ steps?: string[], at?: number, onStep?(i: number): void, onEnd(): void }} o
 * @returns clean-up
 */
export function lessonSteps(screen, ctx, lesson, { steps = STEPS.map((s) => s.id), at = 0, onStep = () => {}, onEnd }) {
  const list = steps.map((id) => STEPS.find((s) => s.id === id));
  let off = null;
  const show = (i) => {
    off?.();
    off = null;
    ctx.sound.stopAll();
    if (i >= list.length) { onEnd(); return; }
    onStep(i);
    off = list[i].mount(screen, ctx, lesson, { next: () => show(i + 1), back: i ? () => show(i - 1) : null });
  };
  show(Math.min(at, list.length - 1));
  return () => { off?.(); off = null; };
}
