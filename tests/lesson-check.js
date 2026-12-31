/* Lessons and sound, in a real browser: called by browser-check.js. Every lesson opens and
 * both of its examples start; nothing pitched sounds before the cold check is dealt with;
 * leaving a screen is silent; the five steps work by keyboard; written answers are marked. */
import assert from "node:assert/strict";
import path from "node:path";
import content from "../js/lib/content/lessons.js";

/** Counts what the page plays: every source started, with its length. */
export const spy = () => {
  window.__started = [];
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (at, ...rest) {
    if (this.buffer?.length > 1) { const s = { at, len: this.buffer.duration }; window.__started.push(s); }
    return start.call(this, at, ...rest);
  };
};
const started = (page) => page.evaluate(() => window.__started.length);

export async function checkLessons({ open, base, shots, design, frame }) {
  const heading = (page, text) => page.waitForFunction((t) => document.querySelector("#view h1")?.textContent.includes(t), text);
  // the gate: a pitched press asks first, "Not now" stays silent, "Skip" lets it through
  {
    const { page, context, clean } = await open({ width: 360, height: 740 }, spy, { hasTouch: true, isMobile: true });
    await page.goto(base + "#/lesson/w01-1");
    await heading(page, "Beat");
    await page.getByRole("button", { name: "First" }).tap();
    await page.waitForFunction(() => window.__started.length > 0);
    assert.equal(await page.locator("dialog[open]").count(), 0, "clicks play without asking");
    await page.goto(base + "#/lesson/w01-3");
    await heading(page, "The 12 notes");
    await page.evaluate(() => (window.__started.length = 0));
    await page.getByRole("button", { name: "First" }).tap();
    await page.waitForSelector("dialog[open]");
    await page.getByRole("button", { name: "Not now" }).tap();
    await page.waitForTimeout(200);
    assert.equal(await started(page), 0, "nothing sounds after Not now");
    assert.equal(await page.getByRole("button", { name: "First" }).getAttribute("aria-pressed"), "false");
    await page.getByRole("button", { name: "First" }).tap();
    await page.getByRole("button", { name: "Skip today" }).tap();
    await page.waitForFunction(() => window.__started.length > 0);
    // the answer comes only after both have been heard
    assert.equal(await page.getByRole("button", { name: "Show the answer" }).isVisible(), false);
    await page.waitForFunction(() => document.querySelector('.answer-key[aria-pressed="true"]') === null, null, { timeout: 5000 });
    await page.getByRole("button", { name: "Second" }).tap();
    await page.getByRole("button", { name: "Show the answer" }).tap({ timeout: 5000 });
    await page.getByText("a half step", { exact: false }).first().waitFor();
    await page.waitForFunction(() => new Promise((r) => setTimeout(() => r(JSON.parse(localStorage.getItem("homenote.v1") ?? "{}").lastPitchedAt > 0), 100)));
    await clean("the gate");
    await context.close();
  }

  // every lesson: opens, both examples start, every step mounts
  {
    const skipped = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); window.__today = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
    const { page, context, clean } = await open({ width: 360, height: 740 }, spy);
    await page.evaluate(skipped);
    await page.evaluate(async (at) => {
      const { newState } = await import(at);
      const s = newState(); s.setUp = true; s.ref.skippedOn = window.__today;
      localStorage.setItem("homenote.v1", JSON.stringify(s));
      window.dispatchEvent(new StorageEvent("storage", { key: "homenote.v1", newValue: localStorage.getItem("homenote.v1") }));
    }, base + "js/lib/state/schema.js");
    for (const l of content.lessons) {
      await page.goto(base + `#/lesson/${l.id}`);
      await page.waitForFunction((id) => location.hash.endsWith(id) && document.querySelector("#view .keys-two"), l.id);
      for (const name of ["First", "Second"]) {
        await page.evaluate(() => (window.__started.length = 0));
        await page.getByRole("button", { name, exact: true }).click();
        await page.waitForFunction(() => window.__started.length > 0, null, { timeout: 5000 }).catch(() => { throw new Error(`${l.id}: ${name} doesn't start`); });
      }
      for (const step of ["Sing", "Play", "Name", "Write"]) {
        await page.locator(".sd-tabs").getByRole("button", { name: step, exact: true }).click();
        await page.waitForFunction((s) => document.querySelector("#view h2").textContent === s, step);
        await clean(`${l.id}, ${step}`);
      }
    }
    // leaving goes quiet
    await page.goto(base + "#/lesson/w03-1");
    await heading(page, "The major scale");
    await page.getByRole("button", { name: "First", exact: true }).click();
    await page.waitForFunction(() => window.__started.length > 0);
    await page.goto(base + "#/settings");
    await heading(page, "Settings");
    const n = await started(page);
    await page.waitForTimeout(700);
    assert.equal(await started(page), n, "nothing is scheduled after leaving");

    // a written answer: wrong name, wrong, right
    await page.goto(base + "#/lesson/w10-1");
    await heading(page, "Major and minor triads");
    await page.locator(".sd-tabs").getByRole("button", { name: "Write" }).click();
    for (const [text, said] of [["A Db E F Ab C", "Right sound, wrong name"], ["A C E F Ab C", "Not this time"], ["a c# e, f ab c", "That's right"]]) {
      await page.getByLabel("Your answer").fill(text);
      await page.keyboard.press("Enter");
      await page.getByText(said, { exact: false }).waitFor();
    }
    // a word explains itself
    await page.locator(".sd-tabs").getByRole("button", { name: "Name" }).click();
    await page.locator(".term").first().click();
    await page.waitForSelector(".term-tip:popover-open");
    await page.keyboard.press("Escape");
    await clean("lesson details");
    await context.close();
  }

  // pictures
  for (const [size, viewport] of [["360", { width: 360, height: 740 }], ["1440", { width: 1440, height: 900 }]]) for (const [theme, label] of [["dark", "night"], ["light", "paper"]]) {
    const { page, context, clean } = await open(viewport, theme === "light" && !design ? () => localStorage.setItem("homenote.theme", "light") : null, { reducedMotion: "reduce" });
    if (design) await page.evaluate((t) => window.SiteDesign.set({ theme: t, motion: false }), theme);
    const snap = async (name) => { await frame(page); await page.screenshot({ path: path.join(shots, `${name}-${size}-${label}${design ? "-design" : ""}.png`), fullPage: true }); };
    await page.goto(base + "#/lesson/w14-1");
    await heading(page, "Natural minor");
    await snap("lesson-hear");
    await page.locator(".sd-tabs").getByRole("button", { name: "Name" }).click();
    await snap("lesson-name");
    await page.locator(".sd-tabs").getByRole("button", { name: "Play" }).click();
    await page.getByRole("button", { name: "Show the notes" }).click();
    await snap("lesson-play");
    await page.locator(".sd-tabs").getByRole("button", { name: "Write" }).click();
    await page.getByLabel("Your answer").fill("C D D# F G Ab Bb Em");
    await page.keyboard.press("Enter");
    await snap("lesson-write");
    await page.goto(base + "#/course");
    await heading(page, "Course");
    await snap("course");
    await page.goto(base + "#/start");
    await heading(page, "Start here");
    await page.getByRole("button", { name: "Next" }).click();
    await snap("primer");
    await clean(`lesson pictures ${size} ${label}`);
    await context.close();
  }
}
