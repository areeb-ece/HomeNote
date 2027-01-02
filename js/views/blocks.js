// The parts of a session. Each block gets the screen and calls done() when it is finished.
// The player owns the clock: over() says a block's time is up, and a block stops at the end
// of the question it is on.
import { h, say } from "../ui.js";
import { ask, bed, field, key, link, p, pressWithNumbers, q, tell, words } from "../keys.js";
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
import { droneKey, tools } from "./bits.js";
import { STEPS, lessonSteps } from "./lesson-steps.js";
import { askQuestion } from "./question.js";
import { practiceSong, practiceChart } from "./song-lab.js";
import { refNotes } from "./ref-notes.js";
import { posts } from "./inputs/posts.js";
import { rhythmGrid } from "./draw/rhythm-grid.js";

const TURN = 4; // seconds a change inside a part is announced before it goes on by itself
const seedNow = (what) => hashSeed(`${Date.now()} ${what}`);

/** Swaps what a block shows, cleaning up what was there. */
function stage(ctx) {
  let off = null;
  return {
    /** fill() may return a clean-up. */
    show(fill) { off?.(); off = null; ctx.sound.stopAll(); off = fill() ?? null; },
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
export function questions(screen, ctx, picker, { shown = false, intro = true, enough, onEnd, onResult = () => {} }) {
  const s = stage(ctx), told = new Set();
  let count = 0;
  const next = () => {
    if (enough(count)) { s.end(); onEnd(); return; }
    const question = picker.next();
    if (!question) { s.end(); onEnd(); return; }
    // The first time a drill turns up, it says what it is and how to go about it.
    if (intro && isNew(ctx, question.drillId) && !told.has(question.drillId)) {
      told.add(question.drillId);
      const info = drillInfo(question.drillId);
      s.show(() => { screen.show({ stage: ask(info.name, p(info.intro)), keys: [], pedal: { label: "Start", go: true, run: () => put(question, true) } }); });
    } else put(question, count === 0);
  };
  const put = (question, first) => s.show(() => askQuestion(screen, ctx, question, {
    mic: ctx.mic?.() ?? null, shown, first,
    onAnswer(result) {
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
// A short answer in notes, numbers or numerals stands on the felt. Anything longer is a sentence.
const SHORT = /^[A-G0-9IViv#b°/m+ ]{1,20}$/;
const answerView = (back) => (SHORT.test(back) ? words(back.split(" "), { large: true }) : null);

function recall(screen, ctx, block, { done, over }) {
  const { store } = ctx, s = stage(ctx), today = dayOf(Date.now());
  const next = () => {
    const [card] = over() ? [] : dueCards(store.state.saved, today);
    if (!card) { memory(); return; }
    s.show(() => {
      const shownAt = performance.now();
      let off = null;
      const show = () => {
        const slow = performance.now() - shownAt > 12e3, standing = answerView(card.back), stuck = wantsReword(card);
        const marks = [["missed", "Missed"], ["slow", "Had to think"], ["fast", "Knew it"]].map(([how, label]) => key(label, { run: () => { store.patch("saved", gradeCard(store.state.saved, card.id, how, today)); next(); } }));
        screen.show({
          stage: [ask(card.front, standing ? null : q(card.back)), standing], keys: bed(3, marks, stuck ? "pick3" : "pick3 tall"), focus: marks[slow ? 1 : 2], say: card.back,
          pedal: stuck ? { label: "Change this card", run: () => reword(card) } : null,
        });
        off = pressWithNumbers(screen.beds);
      };
      screen.show({ stage: ask(card.front), keys: [], pedal: { label: "Show the answer", go: true, run: show } });
      return () => off?.();
    });
  };
  const reword = (card) => s.show(() => {
    const front = field("Question", { area: true, lines: 2, value: card.front }), back = field("Answer", { area: true, lines: 2, value: card.back });
    screen.show({
      stage: ask("Say it another way", front.el, back.el),
      keys: bed(2, [key("Drop this card", { run: () => { store.patch("saved", dropCard(store.state.saved, card.id)); next(); } }), key("Leave it as it is", { run: () => { store.patch("saved", rewordCard(store.state.saved, card.id, card)); next(); } })], "low"),
      pedal: { label: "Save", go: true, run() {
        if (!front.input.value.trim()) { front.fail("Write a question for it."); return; }
        if (!back.input.value.trim()) { back.fail("Write its answer."); return; }
        store.patch("saved", rewordCard(store.state.saved, card.id, { front: front.input.value.trim(), back: back.input.value.trim() }));
        next();
      } },
    });
  });
  const memory = () => {
    const end = () => { s.end(); done(); };
    if (!block.memory) { end(); return; }
    s.show(() => STEPS.find((x) => x.id === "write").mount(screen, ctx, lessonOf(block.memory), { next: end }));
  };
  next();
  return () => s.end();
}

/* ── ear: sing, listen with the answers, quiz ── */
function ear(screen, ctx, block, { done, over, elapsed }) {
  const { sing, listen } = block.split, shares = block.review ? { thisWeek: 0, lastTwoWeeks: 0.5, older: 0.5 } : block.firstQuiz ? { thisWeek: rules.pools.firstQuiz.new, lastTwoWeeks: rules.pools.firstQuiz.earlier / 2, older: rules.pools.firstQuiz.earlier / 2 } : undefined;
  const s = stage(ctx), run = (picker, o) => s.show(() => questions(screen, ctx, picker, o));
  const turn = (title, line, go) => s.show(() => { screen.show({ stage: ask(title, line && q(line)), keys: [], pedal: { label: "Start now", go: true, wait: TURN, run: go } }); });
  const asked = () => run(pickerFor(ctx, { parts: ["ear"], ...(shares && { shares }) }), { enough: () => over(), onEnd: () => { s.end(); done(); } });
  const heard = () => run(pickerFor(ctx, { parts: ["ear"], pace: false }), { shown: true, enough: () => elapsed() >= (sing + listen) * 60, onEnd: () => turn("Now you answer", null, asked) });
  const hear = () => (listen > 0 && elapsed() < (sing + listen) * 60 ? (sing > 0 ? turn("Now listen", "You hear each one with its answer.", heard) : heard()) : asked());
  if (sing > 0 && elapsed() < sing * 60) run(pickerFor(ctx, { parts: ["sing"], pace: false }), { enough: () => elapsed() >= sing * 60, onEnd: hear }); else hear();
  return () => s.end();
}

/* ── rhythm: hear and tap, then play ── */
const picture = (pattern) => (isPoly(pattern) ? h("div", { class: "pad" }, rhythmGrid({ pattern, label: "Both rhythms on one grid: squares for the left hand, circles for the right", counts: pattern.grid <= 16 })) : posts(pattern));
function rhythm(screen, ctx, block, { done, over, elapsed }) {
  const pattern = patternOf(block.pattern), focus = rhythms.focuses.find((f) => f.name === pattern.focus), s = stage(ctx);
  const poly = isPoly(pattern), beatsPerBar = poly ? Math.min(pattern.beats, 4) : pattern.beatsPerBar, drill = poly ? "poly-tap" : "rhythm-tap";
  const drills = [{ drill, params: { patterns: [pattern.id], ...(!poly && { toleranceMs: pattern.week >= rules.rhythm.fineFromWeek ? rules.rhythm.fineToleranceMs : drillInfo("rhythm-tap").params.toleranceMs }) } }];
  const known = ctx.store.state.saved.answers.some((a) => a.drillId === drill && a.itemKey?.includes(pattern.id));
  const tap = () => s.show(() => questions(screen, ctx, pickerFor(ctx, { drills, pace: false }), { intro: known, enough: () => elapsed() >= block.minutes * 40 || over(), onEnd: play }));
  const play = () => s.show(() => {
    const keys = tools(ctx, { bpm: pattern.bpm, beatsPerBar });
    screen.show({ stage: [ask(poly ? "Play one rhythm on your instrument and the other with your foot or a hand." : "Play it on your instrument, on one note."), picture(pattern)], keys, pedal: { label: "I’ve played it", go: true, run: () => { s.end(); done(); } } });
    return () => keys.quiet();
  });
  // A rhythm that hasn't been tapped before says what it is and how to count it.
  if (known) tap(); else s.show(() => { screen.show({ stage: [ask(focus.name[0].toUpperCase() + focus.name.slice(1), p(focus.about), p(focus.count)), picture(pattern)], keys: [], pedal: { label: "Tap it", go: true, run: tap } }); });
  return () => s.end();
}

/* ── main ── */
function lessonMain(screen, ctx, block, { done, save }) {
  const lesson = lessonOf(block.lesson);
  return lessonSteps(screen, ctx, lesson, {
    steps: block.steps, at: block.step ?? 0, onStep: (i) => { block.step = i; save(); },
    onEnd() {
      // The card joins the deck when the lesson ends, which in a split lesson is the second time.
      if (block.steps.includes("write")) ctx.store.patch("saved", addCard(ctx.store.state.saved, { ...lesson.card, from: lesson.id }, dayOf(Date.now())));
      done();
    },
  });
}
function mixed(screen, ctx, block, { done, over, count }) {
  const plan = block.type === "selfTest" ? block.plan : null, shares = block.review ? { thisWeek: 0.2, lastTwoWeeks: 0.4, older: 0.4 } : undefined;
  let right = 0, asked = 0;
  const s = stage(ctx), place = () => { if (plan) count(asked < plan.length ? `${asked + 1} of ${plan.length}` : null); }, end = () => { s.end(); done(); };
  place();
  s.show(() => questions(screen, ctx, pickerFor(ctx, { parts: ["ear", "written"], plan, pace: !plan, ...(shares && { shares }) }), {
    enough: (n) => { if (plan) place(); return plan ? n >= plan.length : over(); },
    onResult: (r) => { asked++; if (r.right) right++; },
    onEnd: () => (plan ? s.show(() => { screen.show({ stage: tell(`${right} of ${asked} right.`, q(right >= asked * 0.8 ? "This week has stuck." : "What you missed will come back over the next few days.")), keys: [], pedal: { label: "Next", go: true, run: end } }); }) : end()),
  }));
  return () => s.end();
}

const SAYS = {
  passed: "Every part passed.", narrow: "One part was just short, so it gets extra practice for two weeks and you carry on.",
  repeat: "This unit needs another pass. Its last week comes round once more, then you move on either way.", moveOn: "Some parts were short. You carry on, and they stay in your practice.",
  piece: "Your piece isn't there yet. You carry on, and it waits for you in the Sketchpad.", last: "What was short stays in your practice.",
};
/** The result of a test: what it means, then each part with what you got and what it takes. */
export function resultView(line, results) {
  const [, head, rest] = /^(.*?[.!?])(?:\s+(.*))?$/.exec(line) ?? [null, line, null];
  return ask(head, rest && p(rest), h("table", { class: "res" }, h("tbody", null, results.map((x) => h("tr", null, h("th", { scope: "row" }, say(x.label)), h("td", { text: `${x.score} of ${x.count}` }), h("td", { "data-passed": x.passed ? "" : null, text: x.passed ? "passed" : `needs ${x.need}` }))))));
}
/**
 * A test. Answers stay unmarked until the end, and it can stop after any question.
 * @param {{ parts: object[], title: string, whole?: boolean, onScore(results): string }} o
 *   whole: it doesn't stop when time is up. more(): parts already scored elsewhere. onScore keeps the results and says what they mean.
 */
function test(screen, ctx, block, { parts, title, whole = false, more = () => [], onScore }, { done, over, save, count }) {
  const { store } = ctx, s = stage(ctx);
  const run = (block.test ??= { seed: seedNow(`test ${title}`), done: [] }), list = testQuestions(parts, run.seed, store.state.saved.settings);
  const next = () => {
    if (run.done.length >= list.length) { finish(); return; }
    if (run.done.length && over() && !whole) { s.end(); done("partial"); return; }
    const t = list[run.done.length], before = list[run.done.length - 1], label = score([{ test: t.test }], [])[0].label;
    count(`${run.done.length + 1} of ${list.length}`);
    const time = t.limitSec ? `${t.limitSec} seconds for each one.` : "Take the time you need.";
    if (before?.test !== t.test) s.show(() => { screen.show({ stage: ask(label, p(run.done.length ? time : `${time} You'll see how it went at the end.`)), keys: [], pedal: { label: "Start", go: true, run: () => put(t, true) } }); });
    else put(t, false);
  };
  const put = (t, first) => s.show(() => askQuestion(screen, ctx, drillOf(t.drillId).make(t.params, createRng(t.seed)), {
    mic: ctx.mic?.() ?? null, limitSec: t.limitSec, feedback: false, first,
    onAnswer(result, question) { keepAnswer(ctx, result, question); run.done.push({ test: t.test, right: result.right }); save(); },
    onDone: next,
  }));
  const finish = () => {
    const results = [...score(parts, run.done), ...more()], line = onScore(results);
    block.test = null;
    count(null);
    s.show(() => { screen.show({ stage: resultView(line, results), keys: [], pedal: { label: "Go on", go: true, run: () => { s.end(); done(); } } }); });
  };
  next();
  return () => s.end();
}
const KEPT = (results) => (results.every((r) => r.passed) ? SAYS.passed : "What slipped goes back into your practice.");
/** A unit's pass test, or its retest a week later. */
const unitTest = (screen, ctx, block, unit, { retest, title = unitOf(unit).name, whole = false, ...player }) => test(screen, ctx, block, {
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
function checkpoint(screen, ctx, block, player) {
  const { store } = ctx, again = block.which === "again";
  return test(screen, ctx, block, {
    parts: again ? block.tests.map((id) => ({ test: id })) : checkpointParts(store.state.saved.position, block.which), title: block.which,
    onScore(results) {
      store.patch("saved", keepScores(store.state.saved, results, Date.now(), { extra: again }));
      return again ? KEPT(results) : results.every((r) => r.passed) ? SAYS.passed : "The next days go to what was weakest.";
    },
  }, player);
}
/** Nothing but the drill that went worst. */
function repair(screen, ctx, block, { done, over }) {
  const { saved } = ctx.store.state, { drill, params } = practiceOf(block.test);
  return questions(screen, ctx, pickerFor(ctx, { drills: [{ drill, params: withInstrument(drill, params, saved.settings) }] }), { enough: () => over(), onEnd: done });
}
/** A song to write down. The chart is kept, so the next of these days goes on with it. */
function transcribe(screen, ctx, block, { done }) {
  const { saved } = ctx.store.state, { charts } = saved, [{ params }] = weekOf(block.week).main;
  let chart = charts.find((c) => c.song?.forWeek === block.week && !c.checked);
  if (!chart) { chart = practiceChart(saved, paramsOf("dictation", params), { forWeek: block.week }); ctx.store.patch("saved", { charts: [...charts, chart] }); }
  return practiceSong(screen, ctx, chart, { lead: p("Stop whenever you like. What you've written is kept, and you can go on with it next time or in Songs."), leave: { label: "That’s all for today", run: () => done() }, onEnd: () => done() });
}
const MAIN = { lesson: lessonMain, checkpoint, repair, transcribe, unitRetest: (screen, ctx, block, player) => unitTest(screen, ctx, block, block.unit, { ...player, retest: true }), passTest: (screen, ctx, block, player) => unitTest(screen, ctx, block, block.unit, { ...player, retest: false }) };
function main(screen, ctx, block, player) {
  let off = null;
  const rest = () => { off?.(); off = null; off = (MAIN[block.type] ?? mixed)(screen, ctx, block, player); };
  // An older unit's retest comes first, and keeps its own place in case it is left half way.
  if (block.retest) { const again = (block.again ??= {}); off = unitTest(screen, ctx, again, block.retest, { ...player, retest: true, whole: true, title: `${unitOf(block.retest).name}, a week later`, done: () => { block.retest = null; player.save(); rest(); } }); } else rest();
  return () => off?.();
}

/* ── play and write, exit, and the project day ── */
function play(screen, ctx, block, { done, save }) {
  const { week } = ctx.store.state.saved.position, w = weekOf(week), lesson = block.lesson && lessonOf(block.lesson), s = stage(ctx);
  const half = (at) => {
    block.half = at;
    save();
    s.show(() => {
      const keys = tools(ctx, { home: lesson?.drone });
      screen.show(at ? { stage: ask(w.write, link("Open the Sketchpad", "#/sketch")), keys, pedal: { label: "Done", go: true, run: () => { s.end(); done(); } } }
        : { stage: ask(lesson ? lesson.play : w.play, lesson?.drone && week > 2 ? q("If that is all in one key, do it in a second one too.") : null), keys, pedal: { label: "Next", go: true, run: () => half(1) } });
      return () => keys.quiet();
    });
  };
  half(block.half ?? 0);
  return () => s.end();
}
function exit(screen, ctx, block, { done, session }) {
  const lesson = session.blocks.find((b) => b.type === "lesson")?.lesson, front = lesson ? `In your own words: ${lessonOf(lesson).title}` : `In your own words: week ${session.week}, day ${session.day}`;
  const box = field("One sentence, in your own words", { area: true, hidden: true });
  screen.show({
    stage: ask("In one sentence, what did you learn?", box.el), keys: bed(1, [key("Finish without a card", { run: () => done() })], "low"),
    pedal: { label: "Make it a card", go: true, run() {
      const back = box.input.value.trim();
      if (!back) { box.fail("Nothing here yet. Write a few words, or finish without a card."); return; }
      ctx.store.patch("saved", addCard(ctx.store.state.saved, { front, back, from: "exit" }, dayOf(Date.now())));
      done();
    } },
  });
  return () => {};
}
/** Kept with the person's own pieces, one page for each project day. */
function notesBox(ctx) {
  const { store } = ctx, { week } = store.state.saved.position, id = `project-w${week}`;
  const box = field("Your notes", { area: true, lines: 3, value: store.state.saved.pieces.find((x) => x.id === id)?.text ?? "" });
  box.input.addEventListener("input", () => store.patch("saved", { pieces: [...store.state.saved.pieces.filter((x) => x.id !== id), ...(box.input.value.trim() ? [{ id, kind: "notes", week, at: Date.now(), text: box.input.value }] : [])] }));
  return box.el;
}
const project = (what) => (screen, ctx, block, { done }) => {
  const { week } = ctx.store.state.saved.position, w = weekOf(week), drone = droneKey(ctx, "E2", "Drone");
  const open = what === "song" ? key("Chart a song", { href: "#/song" }) : key("Open the Sketchpad", { href: "#/sketch" });
  screen.show({
    stage: ask(w[what], block.all && p(w.write), what === "song" && w.kind !== "capstone" && p("Use a song you know well. Songs can loop and slow a file you have, or write a practice song for you."), notesBox(ctx)),
    keys: bed(3, [open, key("Tunes to play", { href: "#/practice/tunes" }), drone], "low"), pedal: { label: "Done", go: true, run: () => done() },
  });
  return () => drone.quiet();
};
const quiz = (screen, ctx, block, player) => questions(screen, ctx, pickerFor(ctx, { parts: ["ear", "written"] }), { enough: () => player.over(), onEnd: player.done });

export const BLOCKS = { ref: refNotes, recall, ear, rhythm, main, play, exit, song: project("song"), write: project("write"), quiz };
