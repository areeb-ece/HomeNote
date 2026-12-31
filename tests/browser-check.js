/* End-to-end check in a real browser (needs Playwright: `npm i --no-save playwright@1.56.1`).
 * Serves the site at /HomeNote/ as GitHub Pages does and asserts: no script errors, no
 * Content Security Policy violations, no request leaves the page's own files, no sideways
 * scrolling at laptop or phone width; every screen opens from the navigation and from a
 * typed address; Back returns to the screen before; focus moves to the page's content;
 * the More menu works by keyboard; the title never changes; storage can be missing.
 * Screenshots go to test-results/screenshots/.
 *
 * The shared theme, settings panel and night sky live in the portfolio repo
 * (areeb-ece.github.io, public/design/). Without them the page must fall back to its own
 * copy (assets/design/) and its light/dark button, which is what runs by default. To
 * check the real thing:
 *   DESIGN_DIR=../areeb-ece.github.io/public/design npm run test:browser */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { serve, ROOT, BASE_PATH } from "./serve.js";
import { newState } from "../js/lib/state/schema.js";
import { checkLessons } from "./lesson-check.js";

// Playwright from this folder's node_modules, or a machine-wide install.
const { chromium } = await import("playwright").catch(() => createRequire(import.meta.url)("playwright"));

const SHOTS = path.join(ROOT, "test-results", "screenshots");
const { server, origin, design } = await serve();
const base = origin + BASE_PATH;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
fs.mkdirSync(SHOTS, { recursive: true });

const frame = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
// Someone who has been here before, so the first run doesn't take over every screen.
const known = JSON.stringify({ ...newState(), setUp: true });
async function open(viewport, init, more = {}) {
  const context = await browser.newContext({ viewport, ...more });
  if (init) await context.addInitScript(init);
  await context.addInitScript((text) => { try { localStorage.getItem("homenote.v1") ?? localStorage.setItem("homenote.v1", text); } catch { /* storage is off in one check */ } }, known);
  const page = await context.newPage();
  const errors = [], outside = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("request", (r) => { if (!r.url().startsWith(origin) && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) outside.push(r.url()); });
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(e.violatedDirective + " " + e.blockedURI));
  });
  await page.goto(base);
  await page.waitForSelector("#view h1");
  // Hold the sky still: nothing checked here moves, and its drift repaints every frame.
  if (design) await page.evaluate(() => window.SiteDesign?.set({ motion: false }));
  await frame(page);
  const clean = async (what) => {
    assert.deepEqual(errors, [], `${what}: script errors`);
    assert.deepEqual(await page.evaluate(() => window.__csp), [], `${what}: CSP violations`);
    assert.deepEqual(outside, [], `${what}: requests leaving the site`);
    const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(wide[0] <= wide[1] + 1, `${what} scrolls sideways: ${wide}`);
  };
  return { page, context, clean };
}

// name → [heading, address]
const SCREENS = {
  today: ["Today", "#/"], practice: ["Practice", "#/practice"], song: ["Song lab", "#/song"], sketch: ["Sketchpad", "#/sketch"],
  course: ["Course", "#/course"], reference: ["Reference", "#/reference"], progress: ["Progress", "#/progress"], settings: ["Settings", "#/settings"],
};
const TYPED = { session: ["Cold note", "#/session"], lesson: ["Beat, bar and 4/4 time", "#/lesson/w01-1"], drill: ["Name the scale note", "#/practice/degree-id"], start: ["Start here", "#/start"], unknown: ["Today", "#/nowhere"] };
const BOTTOM = ["today", "practice", "song", "course"];

const heading = (page, text) => page.waitForFunction((t) => document.querySelector("#view h1")?.textContent === t, text);
const focused = (page) => page.evaluate(() => document.activeElement?.id);
const titled = async (page) => assert.equal(await page.title(), "Home Note", "the title never changes");

async function walk(label, viewport, more) {
  const { page, context, clean } = await open(viewport, null, more);
  const narrow = viewport.width < 760;
  const press = (locator) => (more?.hasTouch ? locator.tap() : locator.click());
  assert.notEqual(await focused(page), "view", "focus isn't moved on first load");
  assert.equal(await page.locator(".topnav").isVisible(), !narrow);
  assert.equal(await page.locator(".botnav").isVisible(), narrow);
  await titled(page);

  // by the navigation
  let before = "Today";
  for (const [name, [title]] of [...Object.entries(SCREENS).slice(1), ["today", SCREENS.today]]) {
    const viaMore = narrow && !BOTTOM.includes(name);
    if (viaMore) {
      await press(page.locator("#btnMore"));
      await press(page.getByRole("menuitem", { name: title }));
    } else await press(page.locator(`${narrow ? ".botnav" : ".topnav"} a[data-route="${name}"]`));
    await heading(page, title);
    await page.waitForFunction(() => document.activeElement?.id === "view");
    const current = await page.locator(viaMore ? "#btnMore[aria-current]" : `${narrow ? ".botnav" : ".topnav"} a[aria-current="page"]`).count();
    assert.equal(current, 1, `${label}: ${name} is marked in the navigation`);
    await titled(page);
    await clean(`${label}, ${name}`);
    // Back goes to the screen before, and forward again
    await page.goBack();
    await heading(page, before);
    await page.goForward();
    await heading(page, title);
    assert.equal(await focused(page), "view", `${label}: focus after Back and forward`);
    before = title;
  }

  // by typing the address
  for (const [name, [title, hash]] of Object.entries({ ...SCREENS, ...TYPED })) {
    await page.goto(base + "#/settings");
    await heading(page, "Settings");
    await page.goto(base + hash);
    await heading(page, title);
    await titled(page);
    await clean(`${label}, typed ${name}`);
    // and as the first page loaded
    await page.reload();
    await heading(page, title);
  }

  // targets on the bottom bar are big enough for a thumb
  if (narrow) {
    const heights = await page.$$eval(".botnav > *", (all) => all.map((el) => el.getBoundingClientRect().height));
    assert.equal(heights.length, 5);
    assert.ok(heights.every((h) => h >= 48), `bottom bar items: ${heights}`);
  }

  // focus mode hides the navigation
  await page.evaluate(() => (document.documentElement.dataset.focusMode = ""));
  assert.equal(await page.locator(".topnav").isVisible(), false);
  assert.equal(await page.locator(".botnav").isVisible(), false);
  await context.close();
}

try {
  await walk("phone", { width: 360, height: 740 }, { hasTouch: true, isMobile: true });
  await walk("laptop", { width: 1440, height: 900 });

  // the narrowest width with the whole top bar
  {
    const { page, context, clean } = await open({ width: 760, height: 800 });
    const tops = await page.$$eval(".topnav a, .top .sd-wordmark", (all) => all.map((el) => el.getBoundingClientRect()).map((r) => Math.round(r.top + r.height / 2)));
    assert.ok(Math.max(...tops) - Math.min(...tops) <= 2, `the top bar wraps at 760px: ${tops}`);
    await clean("760px");
    await context.close();
  }

  // the More menu, by keyboard
  {
    const { page, context, clean } = await open({ width: 360, height: 740 });
    await page.focus("#btnMore");
    await page.keyboard.press("Enter");
    const active = () => page.evaluate(() => document.activeElement.textContent);
    await page.waitForSelector(".menu:popover-open");
    // the popover's toggle event, which sets this, comes after the menu is open
    await page.waitForSelector('#btnMore[aria-expanded="true"]');
    assert.equal(await active(), "Sketchpad");
    await page.keyboard.press("ArrowDown");
    assert.equal(await active(), "Reference");
    await page.keyboard.press("End");
    assert.equal(await active(), "Settings");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.activeElement?.id === "btnMore" && document.getElementById("btnMore").getAttribute("aria-expanded") === "false");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await heading(page, "Reference");
    await page.waitForFunction(() => document.activeElement?.id === "view");
    await frame(page);
    assert.equal(await focused(page), "view", "focus stays on the content after the menu closes");
    // the current screen is marked in the menu
    await page.click("#btnMore");
    assert.equal(await page.getByRole("menuitem", { name: "Reference" }).getAttribute("aria-current"), "page");
    await page.keyboard.press("Escape");
    // the skip button reaches the content
    await page.focus("#skip");
    await page.keyboard.press("Enter");
    assert.equal(await focused(page), "view");
    await clean("More menu");
    await context.close();
  }

  // offline: the light/dark button, which is remembered; with the shared design, its gear
  {
    const { page, context, clean } = await open({ width: 1440, height: 900 });
    if (design) {
      await page.waitForSelector("#designSettings");
      assert.equal(await page.locator("#btnTheme").isVisible(), false);
      assert.ok(await page.locator("body > .sky").count(), "the night sky");
    } else {
      assert.equal(await page.locator("#designSettings").count(), 0);
      await page.click("#btnTheme");
      assert.equal(await page.getAttribute("html", "data-theme"), "light");
      assert.equal(await page.textContent("#btnTheme"), "Dark");
      await page.reload();
      await page.waitForSelector("#view h1");
      assert.equal(await page.getAttribute("html", "data-theme"), "light");
    }
    // the master's scales arrived, one way or the other
    assert.ok(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--sp-4").trim()));
    await clean("theme");
    await context.close();
  }

  // localStorage missing altogether
  {
    const { page, context, clean } = await open({ width: 360, height: 740 }, () => {
      Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new DOMException("blocked", "SecurityError"); } });
    });
    await page.click('.botnav a[data-route="course"]');
    await heading(page, "Course");
    if (!design) {
      await page.click("#btnTheme");
      assert.equal(await page.getAttribute("html", "data-theme"), "light");
    }
    await clean("no storage");
    await context.close();
  }

  // progress is saved, and progress that can't be read is left alone until the person decides
  {
    const read = (page) => page.evaluate(() => localStorage.getItem("homenote.v1"));
    const { page, context, clean } = await open({ width: 360, height: 740 }, () => { if (!localStorage.getItem("homenote.v1")) localStorage.setItem("homenote.v1", '{"schema":1,"items":'); });
    await page.getByText("can't be read").waitFor();
    assert.equal(await read(page), '{"schema":1,"items":', "unreadable progress isn't written over");
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download it" }).click()]);
    assert.equal(fs.readFileSync(await file.path(), "utf8"), '{"schema":1,"items":');
    await page.getByRole("button", { name: "Start over" }).click();
    await page.waitForFunction(() => { try { return JSON.parse(localStorage.getItem("homenote.v1")).position.week === 1; } catch { return false; } });
    assert.equal(await page.locator(".notice").count(), 0);
    await page.reload();
    await heading(page, "Start here");
    assert.equal(await page.locator(".notice").count(), 0);
    await clean("unreadable progress");
    await context.close();
  }

  // drawn accidentals: shapes for the eye, words for a screen reader
  {
    const { page, context, clean } = await open({ width: 360, height: 740 }, null, { deviceScaleFactor: 4 });
    const got = await page.evaluate(async (at) => {
      const { noteText, plainMusic } = await import(at);
      const el = noteText(plainMusic("Eb major, F#, 𝄫 and ## or ♮"));
      el.id = "sample";
      document.getElementById("view").append(el);
      const boxes = [...el.querySelectorAll("svg")].map((s) => s.getBoundingClientRect());
      return { said: el.textContent, shapes: boxes.length, drawn: boxes.every((r) => r.width > 3 && r.height > 10), hidden: el.querySelectorAll('svg[aria-hidden="true"]').length };
    }, base + "js/ui.js");
    assert.deepEqual(got, { said: "E flat major, F sharp, double flat and ## or natural", shapes: 4, drawn: true, hidden: 4 });
    await page.locator("#sample").screenshot({ path: path.join(SHOTS, "accidentals.png") });
    await clean("accidentals");
    await context.close();
  }

  await checkLessons({ open, base, shots: SHOTS, design, frame });

  // pictures of Today, night and paper, at both widths
  for (const [size, viewport] of [["360", { width: 360, height: 740 }], ["1440", { width: 1440, height: 900 }]]) {
    for (const [theme, label] of [["dark", "night"], ["light", "paper"]]) {
      // no motion, so no colour is caught halfway between two themes
      const saved = theme === "light" ? () => localStorage.setItem("homenote.theme", "light") : null;
      const { page, context, clean } = await open(viewport, design ? null : saved, { reducedMotion: "reduce" });
      if (design) await page.evaluate((t) => window.SiteDesign.set({ theme: t, motion: false }), theme);
      assert.equal(await page.getAttribute("html", "data-theme"), theme);
      await frame(page);
      await page.screenshot({ path: path.join(SHOTS, `today-${size}-${label}${design ? "-design" : ""}.png`) });
      await clean(`${label} at ${size}`);
      await context.close();
    }
  }
  console.log(`browser check passed (${design ? "shared design" : "offline fallback"})`);
} finally {
  await browser.close();
  server.close();
}
