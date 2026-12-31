/* Whole sessions in a real browser: from the first visit to the end of unit 2, by a student who
 * answers right; by keyboard and by touch alone; with and without a microphone. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { serve, BASE_PATH } from "./serve.js";
import { lapse, expose, student } from "./lapse.js";
import { newState } from "../js/lib/state/schema.js";
import { problemWith } from "../js/lib/state/schema.js";
import tests from "../js/lib/content/tests.js";
import { dayOf } from "../js/lib/date.js";

const { chromium } = await import("playwright").catch(() => createRequire(import.meta.url)("playwright"));
const { server, origin, design } = await serve();
const base = origin + BASE_PATH, KEY = "homenote.v1";
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

/** change(saved) starts someone part of the way; null is a first visit. */
async function open(change, { speed = 0, hash = "", init = null, ...more } = {}) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 800 }, ...more }), saved = newState();
  if (change) { saved.setUp = true; change(saved); await context.addInitScript(([k, t]) => { localStorage.getItem(k) ?? localStorage.setItem(k, t); }, [KEY, JSON.stringify(saved)]); }
  if (speed) await context.addInitScript(lapse, speed);
  if (init) await context.addInitScript(init);
  const page = await context.newPage(), errors = [];
  await expose(page);
  page.on("pageerror", (e) => errors.push(e.stack));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(base + hash);
  await page.waitForSelector("#view h1");
  if (design) await page.evaluate(() => window.SiteDesign?.set({ motion: false }));
  // Saving waits a moment, so ask for it once that has passed.
  const state = async () => { await page.waitForTimeout(700); return JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)); };
  const close = async () => { assert.deepEqual(errors, []); await context.close(); };
  return { page, errors, state, close, button: (name) => page.getByRole("button", { name, exact: typeof name === "string" }) };
}
const heading = (page, text) => page.waitForFunction((t) => document.querySelector("#view h1")?.textContent === t, text);
const checked = (s) => { s.ref.skippedOn = dayOf(Date.now()); };

/* ── from the first visit to the end of unit 2 ── */
async function wholeWay() {
  const { page, state, close, button } = await open(null, { speed: 40 });
  await heading(page, "Start here");
  for (let i = 0; i < 12 && !(await button("Next: your instrument").count()); i++) await button("Next").click();
  await button("Next: your instrument").click();
  for (const name of ["Your instrument", "Microphone", "Tap timing"]) { await heading(page, name); await button("Next").click(); }
  await button("Start at week 1").click();
  await heading(page, "Today");
  await button("30").click();
  let last = "";
  for (let day = 0; day < 40; day++) {
    const { position } = await state();
    if (position.week > 5) break;
    if (process.env.VERBOSE) console.log(new Date().toISOString().slice(14, 19), JSON.stringify(position));
    const at = JSON.stringify(position);
    assert.notEqual(at, last, "each session moves the course on");
    last = at;
    // the day off is a button on Today
    if (position.day === 7) await button(/^Start week/).click();
    else {
      await button("Start").click();
      // the first day is played in full; after that the parts around Main are skipped
      const got = await page.evaluate(student, { skill: 1, full: day === 0 });
      assert.ok(got.ended, `week ${position.week}, day ${position.day}: ${JSON.stringify(got).slice(0, 1500)}`);
      await page.getByRole("link", { name: "Back to Today" }).click();
    }
    await page.evaluate(() => { window.__skip += 864e5; location.hash = "#/settings"; });
    await heading(page, "Settings");
    await page.evaluate(() => { location.hash = "#/today"; });
    await heading(page, "Today");
  }
  const end = await state();
  assert.deepEqual(end.position, { week: 6, day: 1, part: 1 });
  assert.deepEqual(Object.keys(end.units), ["1", "2"]);
  const tests = Object.entries(end.tests);
  assert.ok(tests.length >= 6 && tests.every(([, runs]) => runs[0].passed), JSON.stringify(end.tests));
  assert.equal(end.sessions.length, 30);
  assert.ok(end.cards.length >= 14, `${end.cards.length} cards`);
  await page.getByRole("heading", { name: "Week 6" }).waitFor();
  await close();
}

/* ── the same day again after leaving in the middle ── */
async function leaving() {
  const { page, state, close, button } = await open(checked, { hash: "#/today" });
  await button("Start").click();
  await heading(page, "Ear");
  await button("Skip this part").click();
  await heading(page, "Rhythm");
  await button("Quit and come back later").click();
  await heading(page, "Today");
  assert.equal((await state()).position.day, 1);
  await page.reload();
  await button("Go on where you stopped").click();
  await heading(page, "Rhythm");
  await button("Pause").click();
  await page.getByText("Paused.").waitFor();
  await button("Go on").click();
  for (const next of ["Main", "Play and write", "Exit", "Done for now"]) { await button("Skip this part").click(); await heading(page, next); }
  const s = await state();
  assert.deepEqual(s.position, { week: 1, day: 1, part: 1 }, "without Main the day comes round again");
  assert.equal(s.current, null);
  await close();
}

/* ── the keyboard alone, and touch alone: a first lesson, start to finish ── */
async function byHand(label, act, more) {
  const { page, state, close } = await open(checked, { hash: "#/today", ...more });
  const go = (name) => act(page, page.getByRole("button", { name, exact: typeof name === "string" }).or(page.getByRole("link", { name })).first());
  await go("Start");
  await heading(page, "Ear");
  await go("Skip this part");
  await heading(page, "Rhythm");
  await go("Skip this part");
  await heading(page, "Main");
  for (const next of ["sing", "play", "name", "write"]) await go(`Next: ${next}`);
  await go("Finish the lesson");
  await go("Start");
  await go("Done");
  await go("Start");
  await page.locator("#exitNote").waitFor();
  await page.locator("#exitNote").pressSequentially("A bar holds four beats");
  await go("Make it a card");
  await heading(page, "Done for now");
  await go("Back to Today");
  await heading(page, "Today");
  const s = await state();
  assert.deepEqual(s.position, { week: 1, day: 2, part: 1 }, label);
  assert.ok(s.cards.some((c) => c.back === "A bar holds four beats"), label);
  await close();
}
/** Tab until it is reached, then Enter; a ring has to show where the person is. */
async function byKey(page, target) {
  await target.waitFor();
  for (let i = 0; i < 60; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) {
      assert.ok(await target.evaluate((el) => el.matches(":focus-visible") && getComputedStyle(el).outlineStyle !== "none"), "the focused button shows a ring");
      await page.keyboard.press("Enter");
      return;
    }
    await page.keyboard.press("Tab");
  }
  assert.fail(`Tab never reaches ${target}`);
}

/* ── nothing gives an answer away ── */
async function noLeaks() {
  const { page, close } = await open(checked, { hash: "#/course", speed: 1 });
  const got = await page.evaluate(async () => {
    const at = (p) => import(new URL(p, document.baseURI));
    const [{ DRILLS, makeQuestion }, { askQuestion }, { newState }] = await Promise.all([at("js/lib/drills/index.js"), at("js/views/question.js"), at("js/lib/state/schema.js")]);
    const out = {}, box = document.createElement("div");
    document.querySelector("#view").append(box);
    const quiet = { play: async () => ({ startTime: 0, stop() {} }), now: () => 0, toPerformanceTime: (t) => t, toAudioTime: (t) => t, prepare() {}, stopAll() {}, drone: async () => null, metronome: async () => null };
    const ctx = { store: { state: { saved: newState() } }, sound: quiet, notice() {} };
    for (const id of DRILLS.keys()) {
      if (id === "ref-cold") continue;
      const pages = new Map();
      for (let seed = 1; seed <= 60; seed++) {
        const q = makeQuestion(id, id === "rhythm-tap" ? { patterns: ["r01a"] } : {}, seed), key = JSON.stringify([q.show, q.input]);
        box.replaceChildren();
        const off = askQuestion(box, ctx, q, { mic: null, onDone() {} });
        await null; await null; await null;
        const seen = pages.get(key) ?? { html: new Set(), wanted: new Set() };
        seen.html.add(box.innerHTML + document.title); seen.wanted.add(JSON.stringify(q.wanted));
        pages.set(key, seen);
        off();
      }
      out[id] = { most: Math.max(...[...pages.values()].map((p) => p.html.size)), mixed: [...pages.values()].filter((p) => p.wanted.size > 1).length };
    }
    return out;
  });
  for (const [id, { most }] of Object.entries(got)) assert.equal(most, 1, `${id}: the page before the answer depends on more than what is shown`);
  for (const id of ["home-note", "ends-home", "degree-id", "degree-seq", "echo"]) assert.ok(got[id].mixed > 0, `${id}: no two questions looked alike, so nothing was compared: ${JSON.stringify(got[id])}`);
  await close();
}

/* ── no pitched sound before the cold check ── */
async function coldFirst() {
  const { page, close, button } = await open(() => {}, { speed: 1, hash: "#/practice/home-note" });
  await button("Start").click();
  await page.locator("dialog[open]").waitFor();
  assert.deepEqual(await page.evaluate(() => window.__started), [], "nothing has sounded");
  await page.locator("dialog[open]").getByRole("button", { name: "Skip today" }).click();
  await page.waitForFunction(() => window.__started.length > 0);
  await close();
}

/* ── the microphone ── */
const hum = (hz) => `navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), d = c.createMediaStreamDestination(); o.type = "triangle"; o.frequency.value = ${hz}; g.gain.value = 0.3; o.connect(g).connect(d); o.start(); await c.resume(); return d.stream; };`;
async function microphone() {
  const withMic = (s) => { s.settings.mic = true; };
  // heard: E is held, 20 cents high
  const e = await open(withMic, { hash: "#/today", init: hum(164.81 * 2 ** (20 / 1200)) });
  await e.button("Check now").click();
  await e.button("It's been quiet").click();
  await e.page.getByText(/^(19|20|21) cents high/).waitFor({ timeout: 8000 });
  const [check] = (await e.state()).ref.checks;
  assert.equal(check.how, "mic");
  assert.ok(Math.abs(check.cents - 20) <= 2);
  await e.close();

  // refused: it says so, and the same drill goes on by hand
  const r = await open((s) => { withMic(s); checked(s); }, { hash: "#/practice/sing-degree", init: `navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("no", "NotAllowedError"); };` });
  await r.button("Start").click();
  await r.button(/^I've sung it/).click();
  assert.ok(await r.page.locator(".notice").count(), "a refused microphone is explained");
  await r.button(/^Matched/).click();
  await r.button("Next").click();
  assert.equal((await r.state()).answers.length, 1);
  await r.close();
}

/* ── every drill starts from Practice, at the start of the course and at week 5 ── */
async function practice() {
  for (const week of [1, 20, 31]) {
    const { page, close, button } = await open((s) => { checked(s); s.position = { week, day: 6, part: 1 }; }, { hash: "#/practice", speed: 1 });
    const links = await page.locator(".drills a").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
    assert.ok(links.length >= 11);
    for (const link of links) {
      await page.goto(base + link);
      await button("Start").click();
      await page.locator(".input").waitFor();
      await button("Stop here").click();
      await button("Start").waitFor();
    }
    await close();
  }
}

/* ── the last weeks: a song kept over two days, the pass test, the end, and a day full of the newest drills ── */
async function capstone() {
  const start = (week, day, more) => open((s) => { checked(s); s.position = { week, day, part: 1 }; s.ref.stage = 5; s.settings.minutes = 30; more?.(s); }, { speed: 40, viewport: { width: 360, height: 780 } });
  const song = async () => {
    const { page, state, close, button } = await start(31, 3);
    await button("Start").click();
    for (let i = 0; i < 8 && !(await page.getByRole("heading", { name: "Main", level: 1 }).count()); i++) { await button("Skip this part").click(); await page.waitForTimeout(100); }
    await page.locator('.input [data-bar="0"][data-part="melody"]').click();
    await page.locator('.input .chart-keys [data-key="3"]').click();
    await button("That's all for today").click();
    await page.waitForTimeout(700);
    const [chart] = (await state()).charts;
    assert.deepEqual([chart.bars[0].melody, chart.bars.length, chart.song.forWeek, chart.checked], [["3"], 8, 31, undefined]);
    await close();
    // Two days on, the same song is waiting.
    const next = await start(31, 5, (s) => { s.charts = [chart]; });
    await next.button("Start").click();
    for (let i = 0; i < 8 && !(await next.page.getByRole("heading", { name: "Main", level: 1 }).count()); i++) { await next.button("Skip this part").click(); await next.page.waitForTimeout(100); }
    assert.match(await next.page.locator('.input [data-bar="0"][data-part="melody"]').textContent(), /3/);
    assert.deepEqual((await next.state()).charts.map((c) => c.id), [chart.id]);
    await next.close();
  };
  const last = async () => {
    const { page, state, close, button } = await start(32, 5, (s) => { for (const u of tests.tests.filter((t) => t.unit >= 2 && t.unit <= 6)) for (const i of u.items) s.tests[i.id] = [{ at: 1, score: i.pass, count: i.count, passed: i.id !== "u4-2", retest: true }]; });
    await button("Start").click();
    const test_ = await page.evaluate(student, { skill: 1 });
    assert.ok(test_.ended, JSON.stringify(test_).slice(0, 1500));
    const s = await state();
    assert.deepEqual([s.position, s.tests["u10-2"][0].score, s.tests["u10-3"][0].passed, s.units[10].retestOn], [{ week: 32, day: 6, part: 1 }, 4, true, null]);
    await page.getByRole("link", { name: "Back to Today" }).click();
    await button("Start").click();
    assert.ok((await page.evaluate(student, { skill: 1 })).ended);
    await page.getByRole("link", { name: "Back to Today" }).click();
    await page.getByRole("heading", { name: "That was the course" }).waitFor();
    await button("Start").waitFor();
    await close();
  };
  const newest = async (week, day, wanted) => {
    const { page, state, close, button } = await start(week, day, (s) => { s.settings.minutes = 50; });
    await button("Start").click();
    const got = await page.evaluate(student, { skill: 0.5, full: true });
    assert.ok(got.ended, `week ${week}, day ${day}: ${JSON.stringify(got).slice(0, 1500)}`);
    for (const d of wanted) assert.ok(got.log.includes(d), `week ${week}, day ${day} asks ${d}: ${[...new Set(got.log)]}`);
    assert.equal(problemWith(await state()), "");
    await close();
  };
  await Promise.all([song(), last(), newest(30, 2, ["ref-name", "home-note", "poly-tap"])]);
}

/* ── later in the course: a checkpoint, a unit test with a chart, and a whole day answered half right ── */
async function later() {
  const run = async (week, day, { stage = 1, minutes = 30, skill = 1, full = false } = {}) => {
    const { page, state, close, button } = await open((s) => { checked(s); s.position = { week, day, part: 1 }; s.ref.stage = stage; s.settings.minutes = minutes; }, { speed: 40, viewport: { width: 360, height: 780 } });
    await button("Start").click();
    const got = await page.evaluate(student, { skill, full });
    assert.ok(got.ended, `week ${week}, day ${day}: ${JSON.stringify(got).slice(0, 1500)}`);
    const s = await state();
    await close();
    return { s, log: got.log };
  };
  const [paper, unit6, half] = await Promise.all([run(9, 1), run(20, 5, { minutes: 50 }), run(12, 2, { stage: 3, minutes: 30, skill: 0.5, full: true })]);
  assert.ok(paper.log.includes("interval-name") && !paper.log.includes("interval-key"), "the first day of a checkpoint is on paper");
  assert.ok(Object.values(paper.s.tests).every(([r]) => r.passed && r.retest));
  assert.deepEqual(["u6-1", "u6-2", "u6-3"].map((t) => unit6.s.tests[t][0].passed), [true, true, true], "a song written down, loops connected, jobs named");
  assert.equal(half.log.filter((d) => d !== "cold")[0], "ref-detect", "the notes come before anything in a key");
  assert.deepEqual(half.s.position, { week: 12, day: 3, part: 1 });
}

/* ── pausing: what is timed by its sound isn't marked against silence, and starts over ── */
async function pausing() {
  const { page, state, close, button } = await open((s) => { checked(s); s.position = { week: 2, day: 1, part: 1 }; }, { speed: 10 });
  await button("Start").click();
  await button("Skip this part").click();
  for (let i = 0; i < 5 && !(await page.getByRole("heading", { name: "Rhythm", level: 1 }).count()); i++) { await page.waitForTimeout(100); await button("Skip this part").click(); }
  const pad = page.locator('.input[data-input="tap"]');
  for (let i = 0; i < 60 && !(await pad.count()); i++) { const go = page.locator("#view button", { hasText: /^Start$/ }); if (await go.count()) await go.first().click(); await page.waitForTimeout(50); }
  await pad.waitFor();
  await page.waitForTimeout(150);
  await button("Pause").click();
  await page.getByText("Paused.").waitFor();
  const heard = await page.evaluate(() => window.__started.length);
  await page.waitForTimeout(3000);
  assert.equal((await state()).answers.length, 0, "nothing is marked while it is paused");
  assert.equal(await page.evaluate(() => window.__started.length), heard, "and nothing sounds");
  await button("Go on").click();
  await pad.waitFor();
  assert.equal(await page.locator(".input").count(), 1);
  assert.equal(await page.locator(".verdict").count(), 0);
  await page.waitForFunction((n) => window.__started.length > n, heard);
  await page.locator(".verdict").waitFor({ timeout: 15000 });
  assert.equal((await state()).answers.length, 1, "it is asked again, once");
  await close();
}

/* ── a backup, a reset and a restore ── */
async function backup() {
  const { page, state, close, button } = await open((s) => { checked(s); s.position = { week: 3, day: 2, part: 1 }; }, { hash: "#/settings" });
  const [file] = await Promise.all([page.waitForEvent("download"), button("Download a backup").click()]);
  await button("Start over").click();
  await button("Erase everything").click();
  await heading(page, "Start here");
  assert.equal((await state()).setUp, false);
  await page.goto(base + "#/settings");
  await heading(page, "Settings");
  await page.locator("#restoreFile").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await page.getByText("Nothing was changed.").waitFor();
  await page.locator("#restoreFile").setInputFiles(await file.path());
  await button("Replace with the file").click();
  assert.deepEqual((await state()).position, { week: 3, day: 2, part: 1 });
  await close();
}

try {
  const only = process.argv.slice(2);
  const all = { leaving, keyboard: () => byHand("keyboard", byKey), touch: () => byHand("touch", (page, target) => target.tap(), { hasTouch: true, viewport: { width: 360, height: 740 } }), noLeaks, coldFirst, microphone, practice, later, capstone, pausing, backup, wholeWay };
  for (const name of only) if (!Object.hasOwn(all, name)) throw new Error(`there is no part called "${name}"`);
  for (const [name, run] of Object.entries(all)) { if (only.length && !only.includes(name)) continue; const t = Date.now(); await run(); console.log(`ok ${name} (${Math.round((Date.now() - t) / 1000)} s)`); }
  console.log("session check passed");
} finally { await browser.close(); server.close(); }
