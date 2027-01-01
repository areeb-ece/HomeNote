/* The Sketchpad in a real browser: a sketch made by touch on a phone and by keyboard on a
 * laptop, played, kept over a reload, exported and deleted. Fails on any script error, CSP
 * violation or sideways scroll. Screenshots go to test-results/screenshots/sketch-*.png. */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { serve, ROOT, BASE_PATH } from "./serve.js";
import { newState } from "../js/lib/state/schema.js";
import { dayOf } from "../js/lib/date.js";

const { chromium } = await import("playwright").catch(() => createRequire(import.meta.url)("playwright"));
const SHOTS = path.join(ROOT, "test-results", "screenshots");
fs.mkdirSync(SHOTS, { recursive: true });
const { server, origin, design } = await serve();
const base = origin + BASE_PATH, KEY = "homenote.v1";
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

async function open(viewport, theme, more = {}) {
  const saved = newState();
  saved.setUp = true;
  saved.ref.skippedOn = dayOf(Date.now());
  saved.position = { week: 6, day: 1, part: 1 };
  saved.pieces = [{ id: "n1", kind: "notes", week: 6, at: 1, text: "Idea: start on the fifth." }];
  const context = await browser.newContext({ viewport, acceptDownloads: true, ...more });
  await context.addInitScript(([k, t, look]) => {
    localStorage.getItem(k) ?? localStorage.setItem(k, t);
    localStorage.setItem("homenote.theme", look);
    localStorage.getItem("design.settings") ?? localStorage.setItem("design.settings", JSON.stringify({ theme: look === "light" ? "light" : "dark", motion: false }));
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(e.violatedDirective + " " + e.blockedURI));
  }, [KEY, JSON.stringify(saved), theme]);
  const page = await context.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(e.stack));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(base + "#/sketch");
  await page.waitForSelector("#view h1");
  const clean = async (what) => {
    assert.deepEqual(errors, [], `${what}: script errors`);
    assert.deepEqual(await page.evaluate(() => window.__csp), [], `${what}: CSP violations`);
    const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(wide[0] <= wide[1] + 1, `${what} scrolls sideways: ${wide}`);
  };
  const sketch = async () => { await page.waitForTimeout(700); return JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)).pieces.find((p) => p.kind === "sketch"); };
  const button = (name, exact = true) => page.getByRole("button", { name, exact });
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `sketch-${name}.png`), fullPage: true });
  return { context, page, clean, sketch, button, shot };
}
const saveFile = async (page, button) => {
  const [file] = await Promise.all([page.waitForEvent("download"), button.click()]);
  return { name: file.suggestedFilename(), head: fs.readFileSync(await file.path()).subarray(0, 4).toString() };
};

/* ── a phone, by touch ── */
async function phone() {
  const { context, page, clean, sketch, button, shot } = await open({ width: 360, height: 780 }, "dark", { hasTouch: true, isMobile: true });
  await shot("360-empty-list");
  await button("New sketch").tap();
  await page.waitForSelector(".sk-grid svg line", { state: "attached" });
  // a tap in the grid: x as a share of the time, y as a row from the top
  const cell = async (share, row) => {
    await page.locator(".sk-grid").first().scrollIntoViewIfNeeded();
    const box = await page.locator(".sk-grid > svg").boundingBox(), at = { x: 48 + (box.width - 50) * share, y: 18 + 28 * row + 14 };
    await page.locator(".sk-grid > svg").tap({ position: at });
  };
  await cell(0.02, 10);
  await cell(0.15, 8);
  await cell(0.27, 6);
  assert.equal((await sketch()).melody.length, 3);
  await cell(0.02, 10);
  await button("Longer").tap();
  assert.equal((await sketch()).melody[0].len, 1, "a note stops at the next one");
  await cell(0.27, 6);
  await button("Longer").tap();
  assert.equal((await sketch()).melody[2].len, 2);
  await shot("360-melody");
  await button("Tab view").tap();
  await shot("360-tab");
  await button("Tab view").tap();
  await page.getByRole("tab", { name: "Chords" }).tap();
  await page.locator(".sk-pick").filter({ hasText: /^Ione/ }).tap();
  await page.locator(".sk-pick").filter({ hasText: /^Vfive/ }).first().tap();
  assert.deepEqual((await sketch()).chords.map((c) => c.numeral), ["I", "V"]);
  await shot("360-chords");
  await page.getByRole("tab", { name: "Drums" }).tap();
  await cell(0.02, 2);
  await cell(0.27, 1);
  await cell(0.02, 0);
  assert.deepEqual((await sketch()).drums.map((d) => d.sound).sort(), ["hat", "kick", "snare"]);
  await shot("360-drums");
  await button("Play").tap();
  await button("Stop").waitFor();
  await page.waitForFunction(() => document.querySelector(".d-playhead:not([data-off])"));
  // editing while it plays carries on playing
  await cell(0.52, 2);
  await button("Stop").tap();
  await button("Play").waitFor();
  await button("Undo").tap();
  assert.equal((await sketch()).drums.length, 3);
  await button("Redo").tap();
  assert.equal((await sketch()).drums.length, 4);
  await page.locator(".sk-settings summary").tap();
  await page.getByLabel("Meter", { exact: true }).selectOption("7/8");
  assert.equal((await sketch()).meter, "7/8");
  await page.getByRole("tab", { name: "Melody" }).tap();
  await shot("360-seven-eight");
  await button("Undo").tap();
  await page.getByLabel("Key", { exact: true }).selectOption("Eb");
  assert.equal((await sketch()).melody[0].note, "F4", "D4 moved up with the key");
  await clean("phone editor");
  await page.reload();
  await page.waitForSelector(".sk-grid svg line", { state: "attached" });
  assert.equal((await sketch()).melody.length, 3, "kept over a reload");
  await page.locator(".sk-top a").tap();
  await page.waitForSelector(".sk-item");
  await shot("360-list");
  await page.locator(".sk-item").tap();
  await button("Delete sketch").tap();
  await button("Yes, delete").tap();
  await page.waitForSelector("#view h1:not(.sr-only)");
  assert.equal(await sketch(), undefined);
  await clean("phone list");
  await context.close();
}

/* ── a laptop, by keyboard ── */
async function laptop() {
  const { context, page, clean, sketch, button, shot } = await open({ width: 1440, height: 900 }, "light");
  await button("New sketch").focus();
  await page.keyboard.press("Enter");
  await page.waitForSelector(".sk-grid svg line", { state: "attached" });
  await page.locator(".sk-grid").focus();
  for (const k of ["Enter", "ArrowRight", "ArrowUp", "Enter", "ArrowRight", "ArrowUp", "Enter", "ArrowRight", "Enter", "Delete"]) await page.keyboard.press(k);
  assert.deepEqual((await sketch()).melody.map((n) => [n.at, n.note]), [[0, "C4"], [1, "D4"], [2, "E4"]]);
  // select, then move it with the arrows
  for (const k of ["ArrowLeft", "Enter", "ArrowUp", "Escape"]) await page.keyboard.press(k);
  assert.equal((await sketch()).melody[2].note, "F4");
  assert.match(await page.locator("[aria-live]").textContent(), /F 4, bar 1 beat 3/);
  await page.keyboard.press("Control+z");
  assert.equal((await sketch()).melody[2].note, "E4");
  await page.getByRole("tab", { name: "Melody" }).focus();
  await page.keyboard.press("ArrowRight");
  await page.locator(".sk-pick").first().focus();
  for (let i = 0; i < 2; i++) await page.keyboard.press("Enter");
  assert.equal((await sketch()).chords.length, 2);
  await shot("1440-chords");
  await page.getByRole("tab", { name: "Chords" }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.locator(".sk-grid").focus();
  for (const k of ["ArrowDown", "ArrowDown", "Enter", "ArrowUp", "ArrowUp", "Enter"]) await page.keyboard.press(k);
  assert.equal((await sketch()).drums.length, 2);
  await shot("1440-drums");
  await page.getByRole("tab", { name: "Melody" }).click();
  await page.getByLabel("Show notes outside the key").check();
  await page.locator(".sk-grid").focus();
  for (const k of ["ArrowUp", "ArrowRight", "ArrowRight", "ArrowRight", "Enter"]) await page.keyboard.press(k);
  await page.locator(".sk-settings summary").click();
  await shot("1440-melody");
  await button("Play").focus();
  await page.keyboard.press("Enter");
  await button("Stop").waitFor();
  await page.keyboard.press("Enter");
  const mid = await saveFile(page, button("MIDI file"));
  assert.deepEqual([mid.head, mid.name.endsWith(".mid")], ["MThd", true]);
  const wav = await saveFile(page, button("WAV file"));
  assert.deepEqual([wav.head, wav.name.endsWith(".wav")], ["RIFF", true]);
  await clean("laptop editor");
  await context.close();
}

const started = Date.now();
try {
  await phone();
  await laptop();
  console.log(`sketch check passed (${design ? "shared design" : "offline design"}, ${Math.round((Date.now() - started) / 1000)} s)`);
} finally {
  await browser.close();
  server.close();
}
