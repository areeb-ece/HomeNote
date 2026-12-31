/* The section map in a real browser, mounted in the real page so the CSP and themes apply, with
 * a real question and a fake clock: by touch on a phone, by keyboard on a laptop. Saves
 * test-results/screenshots/form-*.png.
 *   node tests/form-check.js          (DESIGN_DIR as for browser-check.js) */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { serve, ROOT, BASE_PATH } from "./serve.js";

const { chromium } = await import("playwright").catch(() => createRequire(import.meta.url)("playwright"));
const SHOTS = path.join(ROOT, "test-results", "screenshots");
const { server, origin, design } = await serve();
const base = origin + BASE_PATH;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
fs.mkdirSync(SHOTS, { recursive: true });

async function harness(base) {
  const load = (f) => import(base + "js/" + f);
  const [{ sections }, drills, drill, contract] = await Promise.all(["views/inputs/sections.js", "lib/drills/index.js", "lib/drills/form-map.js", "lib/drills/contract.js"].map(load));
  if (!drills.DRILLS.has(drill.id)) drills.DRILLS.set(drill.id, drill);
  if (!document.querySelector('link[href$="css/form.css"]')) {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: base + "css/form.css" });
    await new Promise((done) => { link.onload = done; document.head.append(link); });
  }
  const T = (window.T = { clock: 0, commits: [], seen: 0 });
  // the player's own handler: it must never see a key the input has used
  document.addEventListener("keydown", (e) => { if (!e.defaultPrevented) T.seen++; });
  T.mount = (params, seed) => {
    T.input?.destroy();
    const q = (T.q = drills.makeQuestion("form-map", params, seed));
    T.commits = [];
    T.clock = 0;
    const made = sections(contract.publicPart(q), { sound: { now: () => T.clock }, latencyMs: 0, commit: (a) => T.commits.push(a) });
    T.input = made.input;
    T.start = () => made.start({ startTime: 0, seconds: q.sound.seconds });
    T.reveal = (given = T.commits[0]) => {
      const result = drill.grade(q, given);
      made.reveal({ wanted: q.wanted, given, result });
      return result;
    };
    document.getElementById("view").replaceChildren(made.input.el);
    return { wanted: q.wanted, barSeconds: q.input.barSeconds, seconds: q.sound.seconds, html: made.input.el.outerHTML };
  };
}

async function open(viewport, theme, more = {}) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce", ...more });
  if (theme === "light" && !design) await context.addInitScript(() => localStorage.setItem("homenote.theme", "light"));
  const page = await context.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  await page.goto(base);
  await page.waitForSelector("#view h1");
  if (design) await page.evaluate((t) => window.SiteDesign.set({ theme: t, motion: false }), theme);
  await page.evaluate(harness, base);
  await page.evaluate(() => document.fonts.ready);
  const clean = async (what) => {
    assert.deepEqual(errors, [], `${what}: script errors`);
    assert.deepEqual(await page.evaluate(() => window.__csp), [], `${what}: CSP violations`);
    const [scroll, wide] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(scroll <= wide + 1, `${what} scrolls sideways: ${scroll} > ${wide}`);
    const clipped = await page.$$eval(".input button", (all) => all.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.outerHTML));
    assert.deepEqual(clipped, [], `${what}: clipped buttons`);
  };
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `form-${name}${design ? "-design" : ""}.png`), fullPage: true });
  const at = (clock) => page.evaluate((c) => { T.clock = c; }, clock).then(() => page.waitForTimeout(80));
  const commits = () => page.evaluate(() => T.commits);
  return { page, context, clean, shot, at, commits };
}

/** Marks, with one start a bar late and the last one left out, so the reveal has both kinds. */
const plan = (wanted) => wanted.slice(1).map((s, i, all) => ({ ...s, start: s.start + (i === 0 ? 1 : i === all.length - 1 ? 3 : 0) }));

async function phone() {
  const { page, context, clean, shot, at, commits } = await open({ width: 360, height: 780 }, "dark", { hasTouch: true, isMobile: true });
  const mount = (seed, p = { sections: 4, bars: 48 }) => page.evaluate(([a, b]) => T.mount(a, b), [p, seed]);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const first = await mount(3), other = await mount(4);
  assert.equal(other.html, first.html, "nothing about the answer is in the page");
  const { wanted, barSeconds } = await mount(3), bar = (i) => page.locator(`.form-bar[data-bar="${i}"]`);
  const big = button("New section");
  assert.equal(await big.getAttribute("aria-disabled"), "true", "not before the music");
  await page.evaluate(() => T.start());
  const marks = plan(wanted);
  // a press a little early or late goes to the nearer bar line
  for (const [i, m] of marks.entries()) {
    await at((m.start + (i % 2 ? -0.4 : 0.4)) * barSeconds);
    await big.tap();
    assert.equal(await bar(m.start).getAttribute("aria-pressed"), "true", `start at ${m.start}`);
  }
  assert.equal(await page.locator(".form-bar[aria-current]").count(), 1, "a playhead");
  await shot("playing-360");
  await at(9999);
  assert.equal(await page.locator(".form-bar[aria-current]").count(), 0);
  assert.equal(await big.getAttribute("aria-disabled"), "true", "not after the music");
  // after the music: a bar toggles, a row moves, letters are set
  await bar(2).tap();
  assert.equal(await page.locator(".form-row").count(), marks.length + 2);
  await bar(2).tap();
  assert.equal(await page.locator(".form-row").count(), marks.length + 1);
  const from = marks[0].start + 1;
  await button(`Start bars ${from}-${marks[1].start} a bar later`).tap();
  await button(`Start bars ${from + 1}-${marks[1].start} a bar earlier`).tap();
  await bar(2).tap();
  await button("Remove the start of bars 3-" + marks[0].start).tap();
  const rows = page.locator(".form-row");
  for (let i = 1; i < marks.length + 1; i++) await rows.nth(i).getByRole("button", { name: marks[i - 1].letter, exact: true }).tap();
  const small = await page.$$eval(".form-row button", (all) => all.filter((b) => b.getBoundingClientRect().height < 47).length);
  assert.equal(small, 0, "touch targets");
  await clean("editing");
  await shot("edit-360");
  await button("Check").tap();
  await button("Check").tap({ force: true });
  assert.equal((await commits()).length, 1);
  assert.deepEqual((await commits())[0].map((s) => s.start), [0, ...marks.map((m) => m.start)]);
  const result = await page.evaluate(() => T.reveal());
  assert.equal(result.right, false);
  assert.ok(await page.locator('.form-line[data-mark="right"]').count() > 0 && await page.locator('.form-line[data-mark="wrong"]').count() > 0);
  assert.equal(await page.locator(".form-strip").count(), 2);
  assert.equal(await page.locator(".form-new, .form-row").count(), 0);
  await clean("reveal");
  await shot("reveal-360");
  await context.close();
}

async function laptop() {
  const { page, context, clean, shot, at, commits } = await open({ width: 1440, height: 900 }, "light");
  const { wanted, barSeconds } = await page.evaluate(() => T.mount({ sections: 3, bars: 32 }, 11));
  const press = async (...keys) => { for (const k of keys) await page.keyboard.press(k); };
  await page.evaluate(() => T.start());
  const [one, two, ...rest] = wanted.slice(1);
  const keys = ["Space", "Enter", "n"];
  for (const [i, m] of [one, two, ...rest].filter(Boolean).entries()) {
    await at(m.start * barSeconds + 0.1);
    await press(keys[i % 3]);
  }
  assert.equal(await page.evaluate(() => T.seen), 0, "the player never saw those keys");
  assert.equal(await page.locator(".form-row").count(), wanted.length);
  await at(9999);
  await press("Space");
  assert.equal(await page.evaluate(() => T.seen), 1, "after the music Space is the player's again");
  // the strip is one Tab stop, walked with arrows
  await page.locator('.form-bar[data-bar="0"]').focus();
  await press("ArrowRight", "ArrowDown", "Enter");
  assert.equal(await page.locator('.form-bar[data-bar="17"]').getAttribute("aria-pressed"), wanted.some((s) => s.start === 17) ? "false" : "true");
  await press("Space");
  assert.equal(await page.evaluate(() => document.activeElement.dataset.bar), "17", "focus stays");
  // letters and moves by keyboard, keeping the focus where it was
  const rows = page.locator(".form-row");
  for (let i = 1; i < wanted.length; i++) {
    await rows.nth(i).getByRole("button", { name: wanted[i].letter, exact: true }).focus();
    await press(i % 2 ? "Space" : "Enter");
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-pressed")), "true");
  }
  await rows.nth(1).getByRole("button", { name: /later/ }).focus();
  await press("Enter", "Enter");
  await rows.nth(1).getByRole("button", { name: /earlier/ }).focus();
  await press("Space", "Space");
  await clean("keyboard");
  await shot("edit-1440");
  await page.getByRole("button", { name: "Check", exact: true }).focus();
  await press("Enter");
  assert.equal((await commits()).length, 1);
  assert.equal((await page.evaluate(() => T.reveal())).right, true, JSON.stringify(await commits()));
  assert.equal(await page.locator('.form-line[data-mark="wrong"]').count(), 0);
  await clean("right answer");
  await shot("reveal-1440");
  // time up: only the song
  await page.evaluate(() => { T.mount({ sections: 3, bars: 32 }, 11); T.reveal(undefined); });
  assert.equal(await page.locator(".form-strip").count(), 1);
  await clean("no answer");
  await context.close();
}

try {
  await phone();
  await laptop();
  console.log(`form check passed (${design ? "shared design" : "offline fallback"})`);
} finally {
  await browser.close();
  server.close();
}
