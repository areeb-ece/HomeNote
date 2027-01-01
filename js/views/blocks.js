// The parts of a session. Each block mounts into the player and calls done() when it is
// finished. The player owns the clock: over() says a block's time is up, and a block stops at
// the end of the question it is on.
import { h, clear, plainMusic } from "../ui.js";
import rules from "../lib/content/rules.js";
import rhythms from "../lib/content/rhythms.js";
import { drillInfo, paramsOf } from "../lib/drills/contract.js";
import { drillOf } from "../lib/drills/index.js";
import { createRng, hashSeed } from "../lib/rng.js";
import { dayOf } from "../lib/date.js";
import { patternOf, isPoly } from "../lib/rhythm.js";
import { createPicker } from "../lib/session/choose.js";
import { weekOf, lessonOf, unitOf, withInstrument } from "../lib/session/course.js";
import { recordAnswer, addCard, dueCards, gradeCard, wantsReword, rewordCard, dropCard } from "../lib/session/review.js";
import { testQuestions, unitParts, keptParts, score, finishUnitTest, checkpointParts, keepScores, practiceOf } from "../lib/session/tests.js";
import { tuneEvents, tunesBy } from "../lib/gen/tune.js";
import { say, droneButton, clickButton, playButton } from "./bits.js";
import { STEPS } from "./lesson-steps.js";
import { askQuestion } from "./question.js";
import { practiceSong, practiceChart } from "./song-lab.js";
import { refNotes } from "./ref-notes.js";
import { rhythmGrid } from "./draw/rhythm-grid.js";

const button = (text, run, primary = false) => h("button", { type: "button", class: primary ? "sd-btn sd-primary" : "sd-btn", text, on: { click: run } });
const lead = (text) => h("p", { class: "lead" }, say(text));
const seedNow = (what) => hashSeed(`${Date.now()} ${what}`);

/** Swaps what a block shows, cleaning up what was there. */
function stage(el, ctx) {
  const box = h("div", { class: "stack", tabindex: "-1" });
  let off = null;
  el.append(box);
  return {
    /** fill(box) may return a clean-up. */
    show(fill, focus = true) { off?.(); ctx.sound.stopAll(); clear(box); if (focus) box.focus({ preventScroll: true }); off = fill(box) ?? null; },
    end() { off?.(); off = null; },
  };
}
/** Saves an answer and says whether it was slow. */
export function keepAnswer(ctx, result, question) {
  const { store } = ctx, { targetMs } = drillInfo(question.drillId);
  store.patch("saved", recordAnswer(store.state.saved, { drillId: question.drillId, seed: question.seed, result, ms: result.ms, targetMs, at: Date.now() }));
  return targetMs > 0 && result.ms > targetMs;
}
const isNew = (ctx, drillId) => { const { answers, history } = ctx.store.state.saved; return !answers.some((a) => a.drillId === drillId) && !Object.values(history).some((w) => w[drillId]); };

/**
 * Question after question from a picker, until enough() is true.
 * @param {{ shown?: boolean, intro?: boolean, enough(count: number): boolean, onEnd(): void }} o
 */
export function questions(el, ctx, picker, { shown = false, intro = true, enough, onEnd, onResult = () => {} }) {
  const s = stage(el, ctx), told = new Set();
  let count = 0;
  const next = () => {
    if (enough(count)) { s.end(); onEnd(); return; }
    const q = picker.next();
    if (!q) { s.end(); onEnd(); return; }
    // The first time a drill turns up, it says what it is and how to go about it.
    if (intro && isNew(ctx, q.drillId) && !told.has(q.drillId)) {
      told.add(q.drillId);
      const info = drillInfo(q.drillId);
      s.show((box) => { const go = button("Start", () => ask(q), true); box.append(h("h3", { text: info.name }), h("p", null, say(info.intro)), h("div", { class: "actions" }, go)); });
    } else ask(q);
  };
  const ask = (q) => s.show((box) => askQuestion(box, ctx, q, {
    mic: ctx.mic?.() ?? null, shown,
    onAnswer(result, question) {
      const { unlock } = picker.answered(result, keepAnswer(ctx, result, question));
      const { saved } = ctx.store.state;
      if (unlock && !saved.unlocked.includes(unlock)) ctx.store.patch("saved", { unlocked: [...saved.unlocked, unlock] });
      onResult(result, question);
    },
    onDone() { count++; next(); },
  }));
  next();
  return () => s.end();
}
const pickerFor = (ctx, o) => createPicker({ saved: () => ctx.store.state.saved, now: Date.now, seed: seedNow(JSON.stringify(o.parts ?? "")), ...o });

/* ── recall ── */
function recall(el, ctx, block, { done, over }) {
  const { store } = ctx, s = stage(el, ctx), today = dayOf(Date.now());
  const next = () => {
    const [card] = over() ? [] : dueCards(store.state.saved, today);
    if (!card) { memory(); return; }
    s.show((box) => {
      const shownAt = performance.now();
      const grade = (how) => { store.patch("saved", gradeCard(store.state.saved, card.id, how, today)); const now = store.state.saved.cards.find((c) => c.id === card.id); if (how === "missed" && wantsReword(now)) reword(now); else next(); };
      const show = button("Show the answer", () => {
        const slow = performance.now() - shownAt > 12e3;
        show.replaceWith(h("div", { class: "card-back" }, lead(card.back)), h("div", { class: "keys-three" }, [["missed", "Missed"], ["slow", "Had to think"], ["fast", "Knew it"]].map(([how, label]) => h("button", { type: "button", class: "answer-key", text: label, on: { click: () => grade(how) } }))));
        box.querySelector(slow ? "button:nth-child(2)" : "button:nth-child(3)")?.focus();
      }, true);
      box.append(h("h3", { text: "Card" }), lead(card.front), show);
      show.focus({ preventScroll: true });
    });
  };
  const reword = (card) => s.show((box) => {
    const front = h("textarea", { class: "sd-textarea", id: "cardFront", rows: "2" }), back = h("textarea", { class: "sd-textarea", id: "cardBack", rows: "2" });
    front.value = card.front; back.value = card.back;
    box.append(h("h3", { text: "This card keeps slipping" }), h("p", { text: "Say it another way, or drop it." }),
      h("div", { class: "sd-field" }, h("label", { class: "sd-label", for: "cardFront", text: "Question" }), front), h("div", { class: "sd-field" }, h("label", { class: "sd-label", for: "cardBack", text: "Answer" }), back),
      h("div", { class: "actions" }, button("Save", () => { store.patch("saved", rewordCard(store.state.saved, card.id, { front: front.value.trim() || card.front, back: back.value.trim() || card.back })); next(); }, true), button("Drop it", () => { store.patch("saved", dropCard(store.state.saved, card.id)); next(); }), button("Leave it", next)));
  });
  const memory = () => {
    if (!block.memory) { s.end(); done(); return; }
    s.show((box) => { box.append(h("h3", { text: "From memory" })); STEPS.find((x) => x.id === "write").mount(box, ctx, lessonOf(block.memory)); box.append(h("div", { class: "actions end" }, button("Next", () => { s.end(); done(); }))); });
  };
  next();
  return () => s.end();
}

/* ── ear: sing, listen with the answers, quiz ── */
function ear(el, ctx, block, { done, over, elapsed }) {
  const { sing, listen } = block.split, shares = block.review ? { thisWeek: 0, lastTwoWeeks: 0.5, older: 0.5 } : block.firstQuiz ? { thisWeek: rules.pools.firstQuiz.new, lastTwoWeeks: rules.pools.firstQuiz.earlier / 2, older: rules.pools.firstQuiz.earlier / 2 } : undefined;
  const title = h("h3"), box = h("div", { class: "stack" });
  let off = () => {};
  el.append(title, box);
  const part = (text, picker, o) => { off(); clear(box); title.textContent = text; off = questions(box, ctx, picker, o); };
  const quiz = () => part("Quiz", pickerFor(ctx, { parts: ["ear"], ...(shares && { shares }) }), { enough: () => over(), onEnd: done });
  const hear = () => part("Listen, with the answers", pickerFor(ctx, { parts: ["ear"], pace: false }), { shown: true, enough: () => elapsed() >= (sing + listen) * 60, onEnd: quiz });
  if (sing > 0) part("Sing", pickerFor(ctx, { parts: ["sing"], pace: false }), { enough: () => elapsed() >= sing * 60, onEnd: hear }); else hear();
  return () => off();
}

/* ── rhythm: hear and tap, then play ── */
function rhythm(el, ctx, block, { done, over, elapsed }) {
  const pattern = patternOf(block.pattern), focus = rhythms.focuses.find((f) => f.name === pattern.focus), s = stage(el, ctx);
  const poly = isPoly(pattern), beats = poly ? Math.min(pattern.beats, 4) : pattern.beatsPerBar;
  const drills = [poly ? { drill: "poly-tap", params: { patterns: [pattern.id] } } : { drill: "rhythm-tap", params: { patterns: [pattern.id], toleranceMs: pattern.week >= rules.rhythm.fineFromWeek ? rules.rhythm.fineToleranceMs : drillInfo("rhythm-tap").params.toleranceMs } }];
  const tap = () => s.show((box) => questions(box, ctx, pickerFor(ctx, { drills, pace: false }), { enough: () => elapsed() >= block.minutes * 40 || over(), onEnd: play }));
  const play = () => s.show((box) => { box.append(lead(poly ? "Now play it with the click: one rhythm on your instrument, the other with your foot or a hand." : "Now play it on your instrument, on one note, with the click."), rhythmGrid({ pattern, label: "The rhythm", counts: true }), clickButton(ctx.sound, { bpm: pattern.bpm, beatsPerBar: beats }), h("div", { class: "actions end" }, button("Next", () => { s.end(); done(); }, true))); });
  s.show((box) => { box.append(h("h3", null, say(focus.name[0].toUpperCase() + focus.name.slice(1))), h("p", null, say(focus.about)), h("p", null, say(focus.count)), rhythmGrid({ pattern, label: "The rhythm", counts: true }), h("div", { class: "actions" }, button("Start", tap, true))); });
  return () => s.end();
}

/* ── main ── */
function lessonSteps(el, ctx, block, { done }) {
  const lesson = lessonOf(block.lesson), steps = block.steps.map((id) => STEPS.find((s) => s.id === id));
  el.append(h("h2", { class: "lesson-title" }, say(lesson.title)));
  const s = stage(el, ctx);
  const show = (i) => s.show((box) => {
    box.append(h("h3", { text: steps[i].title }));
    steps[i].mount(box, ctx, lesson);
    const last = i === steps.length - 1;
    box.append(h("div", { class: "actions end" }, i ? button("Back", () => show(i - 1)) : null, button(last ? "Finish the lesson" : `Next: ${steps[i + 1].title.toLowerCase()}`, () => {
      if (!last) { show(i + 1); return; }
      // The card joins the deck when the lesson ends, which in a split lesson is the second time.
      if (block.steps.includes("write")) ctx.store.patch("saved", addCard(ctx.store.state.saved, { ...lesson.card, from: lesson.id }, dayOf(Date.now())));
      s.end(); done();
    }, true)));
    scrollTo(0, 0);
  });
  show(0);
  return () => s.end();
}
function mixed(el, ctx, block, { done, over }) {
  const plan = block.type === "selfTest" ? block.plan : null, shares = block.review ? { thisWeek: 0.2, lastTwoWeeks: 0.4, older: 0.4 } : undefined;
  let right = 0, asked = 0;
  const s = stage(el, ctx);
  s.show((box) => questions(box, ctx, pickerFor(ctx, { parts: ["ear", "written"], plan, pace: !plan, ...(shares && { shares }) }), {
    enough: (n) => (plan ? n >= plan.length : over()),
    onResult: (r) => { asked++; if (r.right) right++; },
    onEnd: () => (plan ? s.show((b) => { b.append(h("h3", { text: "Self-test" }), lead(`${right} of ${asked} right.`), h("p", { text: right >= asked * 0.8 ? "This week has stuck." : "What you missed will come back over the next few days." }), h("div", { class: "actions end" }, button("Next", () => { s.end(); done(); }, true))); }) : done()),
  }));
  return () => s.end();
}

const SAYS = {
  passed: "Every part passed.", narrow: "One part was just short, so it gets extra practice for two weeks and you carry on.",
  repeat: "This unit needs another pass. Its last week comes round once more, then you move on either way.", moveOn: "Some parts were short. You carry on, and they stay in your practice.",
  piece: "Your piece isn't there yet. You carry on, and it waits for you in the Sketchpad.", last: "What was short stays in your practice.",
};
/**
 * A test. Answers stay unmarked until the end, and it can stop after any question.
 * @param {{ parts: object[], title: string, whole?: boolean, onScore(results): string }} o
 *   whole: it doesn't stop when time is up. more(): parts already scored elsewhere. onScore keeps the results and says what they mean.
 */
function test(el, ctx, block, { parts, title, whole = false, more = () => [], onScore }, { done, over, save }) {
  const { store } = ctx, s = stage(el, ctx);
  const run = (block.test ??= { seed: seedNow(`test ${title}`), done: [] }), list = testQuestions(parts, run.seed, store.state.saved.settings);
  const next = () => {
    if (run.done.length >= list.length) { finish(); return; }
    if (run.done.length && over() && !whole) { s.end(); done("partial"); return; }
    const t = list[run.done.length], before = list[run.done.length - 1], label = score([{ test: t.test }], [])[0].label;
    if (before?.test !== t.test) s.show((box) => { box.append(h("h3", null, say(label)), h("p", { text: t.limitSec ? `${t.limitSec} seconds for each one. You'll see how it went at the end.` : "Take the time you need. You'll see how it went at the end." }), h("div", { class: "actions" }, button("Start", () => ask(t), true))); });
    else ask(t);
  };
  const ask = (t) => s.show((box) => askQuestion(box, ctx, drillOf(t.drillId).make(t.params, createRng(t.seed)), {
    mic: ctx.mic?.() ?? null, limitSec: t.limitSec, feedback: false,
    onAnswer(result, question) { keepAnswer(ctx, result, question); run.done.push({ test: t.test, right: result.right }); save(); },
    onDone: next,
  }));
  const finish = () => {
    const results = [...score(parts, run.done), ...more()], line = onScore(results);
    block.test = null;
    s.show((box) => {
      box.append(h("h3", { text: title }),
        h("table", { class: "sd-table" }, h("thead", null, h("tr", null, h("th", { scope: "col", text: "Part" }), h("th", { scope: "col", text: "Right" }), h("th", { scope: "col", text: "To pass" }), h("th", { scope: "col", text: "Result" }))),
          h("tbody", null, results.map((x) => h("tr", null, h("th", { scope: "row" }, say(x.label)), h("td", { class: "one-word", text: `${x.score} of ${x.count}` }), h("td", { text: String(x.need) }), h("td", { class: "one-word", text: x.passed ? "Passed" : "Not yet" }))))),
        h("p", { text: line }), h("div", { class: "actions end" }, button("Next", () => { s.end(); done(); }, true)));
    });
  };
  next();
  return () => s.end();
}
const KEPT = (results) => (results.every((r) => r.passed) ? SAYS.passed : "What slipped goes back into your practice.");
/** A unit's pass test, or its retest a week later. */
const unitTest = (el, ctx, block, unit, { retest, title = unitOf(unit).name, whole = false, ...player }) => test(el, ctx, block, {
  parts: unitParts(unit), title, whole, more: () => keptParts(ctx.store.state.saved, unit),
  onScore(results) {
    const { store } = ctx, r = finishUnitTest(store.state.saved, unit, results, { at: Date.now(), retest });
    store.patch("saved", r.patch);
    if (r.next) block.next = r.next;
    if (retest) return KEPT(results);
    // A piece has no drill to repeat, and after the last week there are no two weeks to count.
    const short = results.filter((x) => !x.passed), goesOn = r.verdict === "narrow" || r.verdict === "moveOn";
    if (goesOn && short.every((x) => practiceOf(x.test).drill === "explain")) return SAYS.piece;
    return goesOn && weekOf(store.state.saved.position.week).kind === "capstone" ? SAYS.last : SAYS[r.verdict];
  },
}, player);
/** Half of everything so far, or on the retest day the two parts that were repaired, in full. */
function checkpoint(el, ctx, block, player) {
  const { store } = ctx, again = block.which === "again", titles = { written: "On paper", ear: "By ear", again: "The two you repaired" };
  return test(el, ctx, block, {
    parts: again ? block.tests.map((id) => ({ test: id })) : checkpointParts(store.state.saved.position, block.which), title: titles[block.which],
    onScore(results) {
      store.patch("saved", keepScores(store.state.saved, results, Date.now(), { extra: again }));
      return again ? KEPT(results) : results.every((r) => r.passed) ? SAYS.passed : "The next days go to what was weakest.";
    },
  }, player);
}
/** Nothing but the drill that went worst. */
function repair(el, ctx, block, { done, over }) {
  const { saved } = ctx.store.state, { drill, params } = practiceOf(block.test), box = h("div");
  el.append(box);
  return questions(box, ctx, pickerFor(ctx, { drills: [{ drill, params: withInstrument(drill, params, saved.settings) }] }), { enough: () => over(), onEnd: done });
}
/** A song to write down. The chart is kept, so the next of these days goes on with it. */
function transcribe(el, ctx, block, { done }) {
  const { saved } = ctx.store.state, { charts } = saved, [{ params }] = weekOf(block.week).main;
  let chart = charts.find((c) => c.song?.forWeek === block.week && !c.checked);
  if (!chart) { chart = practiceChart(saved, paramsOf("dictation", params), { forWeek: block.week }); ctx.store.patch("saved", { charts: [...charts, chart] }); }
  const box = h("div", { class: "stack" }), later = h("p", { class: "sd-note", text: "Stop whenever you like. What you've written is kept, and you can go on with it next time or in the Song lab." });
  el.append(lead(drillInfo("dictation").ask), box, later, h("div", { class: "actions end" }, button("That's all for today", () => done(), true)));
  return practiceSong(box, ctx, chart, { onMarked: () => { later.hidden = true; } });
}
const MAIN = { lesson: lessonSteps, checkpoint, repair, transcribe, unitRetest: (el, ctx, block, player) => unitTest(el, ctx, block, block.unit, { ...player, retest: true }), passTest: (el, ctx, block, player) => unitTest(el, ctx, block, block.unit, { ...player, retest: false }) };
function main(el, ctx, block, player) {
  let off = null;
  const rest = () => { off?.(); clear(el); off = (MAIN[block.type] ?? mixed)(el, ctx, block, player); };
  // An older unit's retest comes first, and keeps its own place in case it is left half way.
  if (block.retest) { const again = (block.again ??= {}); off = unitTest(el, ctx, again, block.retest, { ...player, retest: true, whole: true, title: `${unitOf(block.retest).name}, a week later`, done: () => { block.retest = null; player.save(); rest(); } }); } else rest();
  return () => off?.();
}

/* ── play and write, exit, and the project day ── */
/** Out of the session, which waits where it is. */
const tool = (what) => h("a", { class: "sd-btn", href: what === "song" ? "#/song" : "#/sketch", text: what === "song" ? "Open the Song lab" : "Open the Sketchpad" });
const COMEBACK = "This part waits for you on Today.";
function tasks(el, ctx, list, { done, home = null }) {
  el.append(...list.flatMap(([title, text]) => [h("h3", { text: title }), h("p", null, say(text))]), h("div", { class: "actions" }, tool("write"), home ? droneButton(ctx.sound, home, "Hold the home note") : null, clickButton(ctx.sound)), h("p", { class: "sd-note", text: COMEBACK }), h("div", { class: "actions end" }, button("Done", () => done(), true)));
  return () => {};
}
function play(el, ctx, block, player) {
  const { week } = ctx.store.state.saved.position, w = weekOf(week), lesson = block.lesson && lessonOf(block.lesson);
  return tasks(el, ctx, lesson ? [["Play", lesson.play + (lesson.drone && week > 2 ? " If that is all in one key, do it in a second one too." : "")], ["Write", w.write]] : [["Play", w.play], ["Write", w.write]], { ...player, home: lesson?.drone });
}
function exit(el, ctx, block, { done, session }) {
  const box = h("textarea", { class: "sd-textarea", id: "exitNote", rows: "4" });
  const lesson = session.blocks.find((b) => b.type === "lesson")?.lesson, front = lesson ? `In your own words: ${lessonOf(lesson).title}` : `In your own words: week ${session.week}, day ${session.day}`;
  const make = button("Make it a card", () => { const back = box.value.trim(); if (!back) { box.focus(); return; } ctx.store.patch("saved", addCard(ctx.store.state.saved, { front, back, from: "exit" }, dayOf(Date.now()))); done(); }, true);
  el.append(h("div", { class: "sd-field" }, h("label", { class: "sd-label", for: "exitNote", text: "Today's idea in one sentence, with one example" }), box), h("div", { class: "actions" }, make, button("Finish without a card", () => done())));
  box.focus({ preventScroll: true });
  return () => {};
}
/** Kept with the person's own pieces, one page for each project day. */
function notesBox(ctx) {
  const { store } = ctx, { week } = store.state.saved.position, id = `project-w${week}`;
  const box = h("textarea", { class: "sd-textarea", id: "projectNotes", rows: "5" });
  box.value = store.state.saved.pieces.find((p) => p.id === id)?.text ?? "";
  box.addEventListener("input", () => store.patch("saved", { pieces: [...store.state.saved.pieces.filter((p) => p.id !== id), ...(box.value.trim() ? [{ id, kind: "notes", week, at: Date.now(), text: box.value }] : [])] }));
  return h("div", { class: "sd-field" }, h("label", { class: "sd-label", for: "projectNotes", text: "Your notes" }), box);
}
function drones(ctx) {
  const pick = h("select", { class: "sd-select", id: "droneKey" }, ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"].map((k) => h("option", { value: k, text: plainMusic(k) })));
  const hold = playButton({ label: "Hold it", toggle: true, start: () => ctx.sound.drone([`${pick.value}3`]) });
  pick.addEventListener("change", () => { if (hold.getAttribute("aria-pressed") === "true") { hold.click(); hold.click(); } });
  return h("div", { class: "sd-field" }, h("label", { class: "sd-label", for: "droneKey", text: "Home note to play over" }), h("div", { class: "actions" }, pick, hold));
}
function tuneList(ctx, week) {
  const list = tunesBy(week);
  if (!list.length) return "";
  const buttons = list.map((t) => playButton({ label: t.title, start: (onEnd) => ctx.sound.play(tuneEvents(t), { onEnd }) }));
  for (const b of buttons) b.addEventListener("click", () => { for (const o of buttons) if (o !== b) o.quiet(); }, true);
  return h("div", { class: "stack" }, h("h3", { text: "Or a tune from here" }), h("div", { class: "actions" }, buttons));
}
function project(what) {
  return (el, ctx, block, { done }) => {
    const { week } = ctx.store.state.saved.position;
    el.append(h("p", { class: "lead" }, say(weekOf(week)[what])), ...(block.all ? [h("p", null, say(weekOf(week).write))] : []), ...(what === "song" && weekOf(week).kind !== "capstone" ? [h("p", { text: "Use a song you know well. The Song lab can loop and slow a file you have, or write a practice song for you." }), tuneList(ctx, week)] : []),
      h("div", { class: "actions" }, tool(what)), h("p", { class: "sd-note", text: COMEBACK }), drones(ctx), clickButton(ctx.sound), notesBox(ctx), h("div", { class: "actions end" }, button("Done", () => done(), true)));
    return () => {};
  };
}
const song = project("song"), write = project("write");
const quiz = (el, ctx, block, player) => questions(el, ctx, pickerFor(ctx, { parts: ["ear", "written"] }), { enough: () => player.over(), onEnd: player.done });

export const BLOCKS = { ref: refNotes, recall, ear, rhythm, main, play, exit, song, write, quiz };
