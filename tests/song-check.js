/* The Song lab in a real browser: a practice song written down and marked on a phone, the
 * person's own file on a laptop, and what is hidden before week 10. Saves
 * test-results/screenshots/song-*.png.
 *   node tests/song-check.js          (DESIGN_DIR as for browser-check.js) */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { serve, ROOT, BASE_PATH } from "./serve.js";
import { newState } from "../js/lib/state/schema.js";
import { dayOf } from "../js/lib/date.js";
import { encodeWav } from "../js/lib/export/wav.js";

const { chromium } = await import("playwright").catch(() => createRequire(import.meta.url)("playwright"));
const SHOTS = path.join(ROOT, "test-results", "screenshots"), KEY = "homenote.v1";
const { server, origin, design } = await serve();
const base = origin + BASE_PATH;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
fs.mkdirSync(SHOTS, { recursive: true });

async function open({ width, height, week = 12, theme = "dark", ...more }) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", ...more });
  const saved = newState();
  saved.setUp = true;
  saved.position.week = week;
  saved.ref.skippedOn = dayOf(Date.now());
  await context.addInitScript(([key, text, look]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, text);
    localStorage.setItem("homenote.theme", look);
    // the file's audio element is never in the page, so keep hold of it
    const Real = window.Audio;
    window.Audio = function (...a) { return (window.__audio = new Real(...a)); };
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  }, [KEY, JSON.stringify(saved), theme]);
  const page = await context.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(`${base}#/song`);
  await page.waitForSelector("#view h1");
  if (design) await page.evaluate((t) => window.SiteDesign?.set({ theme: t, motion: false }), theme);
  const state = async () => { await page.waitForTimeout(700); return JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)); };
  const clean = async (what) => {
    assert.deepEqual(errors, [], `${what}: script errors`);
    assert.deepEqual(await page.evaluate(() => window.__csp), [], `${what}: CSP violations`);
    const [scroll, wide] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(scroll <= wide + 1, `${what} scrolls sideways: ${scroll} > ${wide}`);
  };
  const shot = (name, full = false) => page.screenshot({ path: path.join(SHOTS, `song-${name}${design ? "-design" : ""}.png`), fullPage: full });
  const button = (name) => page.getByRole("button", { name, exact: true });
  return { page, context, state, clean, shot, button };
}

/** The answer to the newest practice chart, worked out in the page as the app does. */
const answerOf = (page, chart) => page.evaluate(async ([at, song]) => {
  const { makeQuestion } = await import(`${at}js/lib/drills/index.js`);
  return makeQuestion("dictation", song.params, song.seed).wanted;
}, [base, chart.song]);

async function enter(page, bar, part, values) {
  await page.locator(`.chart-line[data-bar="${bar}"][data-part="${part}"]`).click();
  for (const v of values) {
    if (part === "chords") await page.locator(`.chart-keys [data-key="${v}"]`).click();
    else {
      await page.locator(`.chart-keys [data-key="${v.replace(/^[b#]/, "")}"]`).click();
      if (/^[b#]/.test(v)) await page.locator(`.chart-keys [data-key="${v[0]}"]`).click();
    }
  }
}

/** Notes that run on to more rows make the bar taller, and it still has to end above the keypad.
 *  Older browsers leave a bar that is on screen where it is, keypad or not, so scrollIntoView is off here. */
async function longBar() {
  const { page, button, context } = await open({ width: 360, height: 780, hasTouch: true, isMobile: true });
  await page.evaluate(() => { Element.prototype.scrollIntoView = () => {}; });
  await button("Start").click();
  await page.waitForSelector(".chart");
  const place = () => page.evaluate(() => { const box = document.querySelectorAll(".chart-bar")[1].getBoundingClientRect(); return { height: box.height, gap: document.querySelector(".chart-pad").getBoundingClientRect().top - box.bottom }; });
  await enter(page, 0, "chords", ["I"]);
  await enter(page, 1, "melody", []);
  const before = await place();
  for (let i = 0; i < 16; i++) { await page.locator('.chart-keys [data-key="5"]').click(); await page.locator('.chart-keys [data-key="b"]').click(); }
  const after = await place();
  assert.ok(after.height > before.height, "a full bar takes more than one row");
  assert.ok(after.gap >= -1, `the keypad covers ${-after.gap} px of a full bar`);
  await context.close();
}

/* ── a practice song, on a phone ── */
async function practice() {
  const { page, context, state, clean, shot, button } = await open({ width: 360, height: 780, hasTouch: true, isMobile: true });
  await shot("front-360", true);
  await button("Start").click();
  await page.waitForSelector(".chart");
  const editorHtml = () => page.locator('[data-input="chart"]').evaluate((el) => el.outerHTML.replace(/<p class="lead">.*?<\/p>/, ""));
  const first = await editorHtml(), seed = (await state()).charts.at(-1).song.seed;
  await page.locator(".song-back").click();
  await button("Start").click();
  await page.waitForSelector(".chart");
  let saved = await state();
  assert.equal(saved.charts.length, 1, "an untouched song isn't kept");
  assert.notEqual(saved.charts[0].song.seed, seed);
  assert.equal(await editorHtml(), first, "nothing about the answer is in the page before Check");

  await button("Check").click({ force: true });
  await page.getByText("Write something first.").waitFor();
  const chart = saved.charts[0], wanted = await answerOf(page, chart);
  const right = wanted[1].melody[0], wrong = right === "2" ? "3" : "2";
  for (let i = 0; i < wanted.length; i++) for (const part of ["melody", "bass", "chords"]) {
    const values = i === 1 && part === "melody" ? [wrong, ...wanted[i][part].slice(1)] : wanted[i][part];
    await enter(page, i, part, values);
    if (i === 1 && part === "melody") {
      const [bar, pad] = await Promise.all([page.locator(".chart-bar").nth(1).boundingBox(), page.locator(".chart-pad").boundingBox()]);
      assert.ok(bar.y + bar.height <= pad.y + 1, `the keypad covers the selected bar: it ends at ${bar.y + bar.height}, the keypad starts at ${pad.y}`);
      await shot("entry-360");
    }
  }
  // half filled is kept, and comes back after leaving
  saved = await state();
  assert.equal(saved.charts[0].bars[1].melody[0], wrong);
  await page.reload();
  await page.waitForSelector(".chart");
  assert.equal(await page.locator('.chart-line[data-bar="1"][data-part="melody"] .chart-entry').first().textContent(), wrong);
  await clean("before Check");

  await button("Check").click();
  await page.locator(".chart-pairs li").first().waitFor();
  assert.equal(await page.locator(".chart-pairs li").count(), 1);
  const said = await page.locator(".chart-pairs li").textContent();
  assert.ok(said.includes("it was ") && said.includes(`you wrote ${wrong}`) && said.includes("bar 2"), said);
  assert.equal(await page.locator('.chart-entry[data-mark="wrong"]').count(), 1);
  assert.equal(await page.locator(".chart-pad").count(), 0);
  await page.getByText("One mistake.").waitFor();
  saved = await state();
  const mixups = Object.entries(saved.mixups);
  assert.equal(mixups.length, 1, JSON.stringify(mixups));
  assert.ok(mixups[0][0].endsWith(`${right}>${wrong}`), mixups[0][0]);
  assert.equal(saved.charts[0].checked, true);
  await button("Melody alone").click();
  await button("Stop").click();
  await page.locator(".chart-mixed").scrollIntoViewIfNeeded();
  await shot("marked-360", true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await shot("marked-1440", true);
  await page.setViewportSize({ width: 360, height: 780 });
  // opened again it shows its marks, and isn't counted twice
  await page.reload();
  await page.locator(".chart-pairs li").waitFor();
  assert.equal(Object.values((await state()).mixups)[0].n, 1);
  await button("Try another").click();
  await page.waitForSelector(".chart-pad");
  assert.equal((await state()).charts.length, 1);
  await clean("practice song");
  await context.close();
}

/* ── the person's own file, on a laptop ── */
function wav(seconds, pitch = 220) {
  const rate = 22050, data = new Float32Array(rate * seconds);
  for (let i = 0; i < data.length; i++) {
    const beat = (i / rate) % 0.5;
    data[i] = Math.sin((2 * Math.PI * pitch * i) / rate) * 0.6 * Math.exp(-beat * 9);
  }
  return Buffer.from(encodeWav([data], rate));
}
async function ownFile() {
  const { page, context, state, clean, shot, button } = await open({ width: 1440, height: 900, theme: "light" });
  const file = { name: "my-tune.wav", mimeType: "audio/wav", buffer: wav(20) };
  await page.locator('input[type="file"]').setInputFiles(file);
  await page.locator(".song-wave").waitFor();
  await page.getByRole("heading", { name: "my-tune" }).waitFor();
  const at = () => page.evaluate(() => window.__audio.currentTime);
  await button("Play").click();
  await page.waitForFunction(() => window.__audio.currentTime > 0.3);
  await page.locator(".song-speed input").fill("70");
  assert.deepEqual(await page.evaluate(() => [window.__audio.playbackRate, window.__audio.preservesPitch]), [0.7, true]);
  for (let i = 0; i < 9; i++) { await page.locator(".song-tap").click(); await page.waitForTimeout(250); }
  await page.getByText("beats a minute").waitFor();
  assert.ok(await page.locator(".song-bars line").count() >= 4);
  await button("Nudge later").click();
  await button("This is beat 1").click();

  // markers by keyboard, then round the loop
  const end = page.getByRole("slider", { name: "Loop end" });
  await end.press("Home");
  for (let i = 0; i < 2; i++) await end.press("ArrowRight");
  assert.equal(await end.getAttribute("aria-valuetext"), "0:02");
  await button("Loop").click();
  await page.evaluate(() => { window.__seeks = 0; window.__audio.addEventListener("seeking", () => window.__seeks++); window.__audio.currentTime = 1.8; window.__seeks = 0; });
  await page.waitForFunction(() => window.__seeks > 1 && window.__audio.currentTime < 1.5);
  assert.ok(await at() < 2.4);
  // and by mouse
  const box = await page.locator(".song-picture").boundingBox(), grip = await end.boundingBox();
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height - 4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, grip.y + grip.height - 4);
  await page.mouse.up();
  assert.equal(await end.getAttribute("aria-valuetext"), "0:10");
  await button("Loop these bars").click();
  await button("Play bar 2").click();
  await button("Pause").click();

  await page.getByRole("combobox", { name: "Key" }).selectOption("G");
  await enter(page, 0, "melody", ["3", "2"]);
  await enter(page, 0, "chords", ["I"]);
  await page.keyboard.press("Enter");
  await page.keyboard.press("5");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("6");
  await page.keyboard.press("#");
  await page.keyboard.press("4");
  await page.keyboard.press("Backspace");
  await button("Add a section").click();
  await button("One bar fewer in section B").click();
  await page.getByRole("checkbox", { name: "Hum home" }).check();
  const saved = await state(), chart = saved.charts[0];
  assert.equal(chart.file.name, "my-tune.wav");
  assert.equal(chart.file.size, file.buffer.length);
  assert.ok(Math.abs(chart.file.length - 20) < 0.1);
  assert.ok(chart.grid.bar > 0.5 && chart.grid.beats === 4, JSON.stringify(chart.grid));
  assert.equal(chart.key, "G");
  assert.deepEqual(chart.bars[0].melody, ["3", "2"]);
  assert.deepEqual(chart.bars[1].chords, ["V"]);
  assert.deepEqual(chart.bars[1].bass, ["#6"]);
  assert.deepEqual(chart.sections, [{ name: "A", bars: 8 }, { name: "B", bars: 3 }]);
  assert.equal(chart.bars.length, 11);
  assert.deepEqual(chart.routine, ["home"]);
  const kept = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
  assert.ok(kept.length < 8000 && !kept.includes("blob:") && !kept.includes("UklGR") && !kept.includes("RIFF"), "no audio is kept");
  await clean("own file");
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("file-1440");
  await shot("file-1440-full", true);

  await page.reload();
  await page.getByText("choose the same file again").waitFor();
  assert.ok((await page.locator("#view").textContent()).includes("my-tune.wav (0:20)"));
  await page.locator('input[type="file"]').setInputFiles(file);
  await page.locator(".song-wave").waitFor();
  assert.equal(await page.locator(".song-differs").count(), 0);
  await page.locator(".song-back").click();
  await page.getByRole("heading", { name: "Your song" }).waitFor();
  await page.getByRole("link", { name: /my-tune/ }).click();
  await page.getByText("choose the same file again").waitFor();
  await page.locator('input[type="file"]').setInputFiles({ name: "other.wav", mimeType: "audio/wav", buffer: wav(5) });
  await page.getByText("This is a different file").waitFor();
  await button("Use it anyway").click();
  assert.equal((await state()).charts[0].file.name, "other.wav");
  // a file that isn't sound is refused in words, and leaves no chart behind
  await page.locator(".song-back").click();
  await page.getByRole("heading", { name: "Your song" }).waitFor();
  await page.locator('input[type="file"]').setInputFiles({ name: "notes.mp3", mimeType: "audio/mpeg", buffer: Buffer.from("not a song") });
  await page.getByText("can't play that file").waitFor();
  assert.equal((await state()).charts.length, 1);
  await page.locator(".song-back").click();
  await button("Remove my-tune").click();
  await button("Press again to remove my-tune").click();
  assert.equal((await state()).charts.length, 0);
  await page.getByRole("textbox", { name: "Song" }).fill("Happy birthday");
  await button("Add").click();
  assert.deepEqual((await state()).ref.cues, [{ title: "Happy birthday", note: "E" }]);
  await shot("front-1440", true);
  assert.deepEqual(await page.evaluate(() => window.__csp), []);
  await context.close();
}

/* ── before week 10 there is only the melody ── */
async function early() {
  const { page, context, clean, shot, button } = await open({ width: 360, height: 780, week: 8 });
  assert.equal(await page.getByRole("radio", { name: /Minor/ }).isDisabled(), true);
  await button("Start").click();
  await page.waitForSelector(".chart");
  assert.equal(await page.locator('.chart-line[data-part="bass"], .chart-line[data-part="chords"]').count(), 0);
  assert.equal(await page.locator('.chart-line[data-part="melody"]').count(), 4);
  assert.equal(await page.getByRole("checkbox", { name: /numbers|numerals/ }).count(), 1);
  await shot("week8-360");
  await clean("week 8");
  await context.close();
}

try {
  await longBar();
  await practice();
  await ownFile();
  await early();
  console.log(`song check passed (${design ? "shared design" : "offline fallback"})`);
} finally {
  await browser.close();
  server.close();
}
