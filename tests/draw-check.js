/* The music drawings in a real browser: a gallery of examples imported into the real page,
 * so the real CSP and themes apply. Asserts no script errors or CSP violations, labels on
 * every drawing, no note names in attributes, text no smaller than 11px, no sideways
 * scrolling of the page, and that the fretboard and piano inputs work by keyboard and
 * touch. Saves test-results/screenshots/draw-*.png.
 *   node tests/draw-check.js          (DESIGN_DIR as for browser-check.js) */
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

// Runs in the page.
async function gallery(base) {
  const load = (f) => import(base + "js/" + f);
  const [{ staff }, { fretboard }, { piano }, { roll }, { rhythmGrid }, guitar, rhythm, sound, layout] = await Promise.all([
    ...["staff", "fretboard", "piano", "roll", "rhythm-grid"].map((n) => load(`views/draw/${n}.js`)),
    load("lib/guitar.js"), load("lib/rhythm.js"), load("lib/sound-text.js"), load("lib/layout.js"),
  ]);
  const view = document.getElementById("view");
  view.replaceChildren();
  window.__picked = [];
  const made = (window.__made = {});
  const add = (id, title, el) => {
    const box = document.createElement("section");
    box.id = `g-${id}`;
    const h = document.createElement("h2");
    h.textContent = title;
    h.style.setProperty("font-size", "var(--fs-2)");
    box.append(h, el);
    view.append(box);
    made[id] = el;
  };
  const q = (...notes) => notes.map((n) => ({ notes: n.split(" "), beats: 1 }));
  const n = (notes, beats = 1, more) => ({ notes: notes.split(" "), beats, ...more });
  const bar = { bar: true };

  add("scale", "C major scale", staff({ label: "C major scale", meter: "4/4", items: [...q("C4", "D4", "E4", "F4"), bar, ...q("G4", "A4", "B4", "C5"), bar] }));
  add("key", "F major, with accidentals", staff({ label: "F major", key: "F major", meter: "4/4", items: [...q("F4", "A4", "B4", "Bb4"), bar, ...q("B4", "B4", "F#4", "F4"), bar, n("G#5", 2), n("Eb4", 2), bar] }));
  add("keys", "Key signatures: B major, G flat major bass", (() => {
    const d = document.createElement("div");
    d.append(staff({ label: "C sharp major", key: "C# major", items: q("C#5", "B#4", "Fx4".replace("x", "##"), "F#4") }), staff({ label: "C flat major, bass", clef: "bass", key: "Cb major", items: q("Cb3", "Eb3", "Bbb2", "Gb2") }));
    return d;
  })());
  add("chords", "Chords and seconds", staff({ label: "Chords", meter: "4/4", highlight: 1, items: [n("C4 E4 G4"), n("C4 D4 G4"), n("F4 G4 C5"), n("C5 D5 E5"), bar, n("C#4 E#4 G#4 B#4", 2), n("Bb4 C5 Eb5 Gb5", 2), bar, n("D4 F4 A4", 4)] }));
  add("beams", "Eighths, sixteenths, triplets", staff({ label: "Beamed notes", meter: "4/4", items: [
    n("C5", .5), n("D5", .5), n("E4", .25), n("F4", .25), n("G4", .25), n("A4", .25), n("B4", .5), n("G5", .25), n("A5", .25), n("A4", .25), n("B4", .5), n("C5", .25), bar,
    n("C4", 1 / 3), n("E4", 1 / 3), n("G4", 1 / 3), n("C5", 2 / 3), n("A4", 1 / 3), n("G4", 1.5), n("F4", .5), bar,
    n("E5", .75), n("D5", .25), { rest: true, beats: .5 }, n("C5", .5), { rest: true, beats: 1 }, { rest: true, beats: .25 }, n("B4", .25), n("A4", .5), bar,
    n("G4", 2.5), n("A3", .5), n("C6", .5), n("B3", .5), bar, { rest: true, beats: 4 }, bar, n("E4", 2, { tie: true }), n("E4", 2), bar,
    n("F4 A4", 1 / 3), { rest: true, beats: 1 / 3 }, n("B4", 1 / 3), n("D5", 2 / 3), n("C5", 2 / 3), n("B4", 2 / 3), { rest: true, beats: 2 }, { rest: true, beats: .5 }, n("D4", .5), bar] }));
  add("six", "Six eight", staff({ label: "Six eight", meter: "6/8", key: "D major", items: [n("D4", .5), n("E4", .5), n("F#4", .5), n("A4", .5), n("B4", .5), n("C#5", .5), bar, n("D5", 1.5), n("A4", 1), n("F#4", .5), bar] }));
  add("guitar", "Guitar staff (treble 8) and bass", (() => {
    const d = document.createElement("div");
    d.append(staff({ label: "Guitar", clef: "treble8", items: [...q("E3", "A3", "D4", "G4"), n("E3 B3 E4 G#4 B4 E5", 4)] }), staff({ label: "Bass", clef: "bass", items: [...q("E2", "G2", "D3", "A3"), n("C3 E3 G3", 2), n("C4", 2)] }));
    return d;
  })());

  const shape = guitar.majorShape(5).map((p) => ({ ...p, text: String(p.degree), kind: p.degree === 1 ? "home" : "note" }));
  add("shape", "w03-3: the movable shape at fret 5", fretboard({ label: "Scale shape", marks: shape, ...layout.fretWindow(shape) }));
  const triads = [[5, 5, 3, 0], [9, 8, 8, 1], [12, 13, 12, 2]].flatMap(([g, b, e], k) => [[3, g], [2, b], [1, e]].map(([string, fret], i) => ({ string, fret, kind: [["home", "chord", "chord"], ["chord", "chord", "home"], ["chord", "home", "chord"]][k][i], text: [["1", "3", "5"], ["3", "5", "1"], ["5", "1", "3"]][k][i] })));
  add("triads", "w10-3: triad shapes", fretboard({ label: "Triad shapes", marks: triads, from: 3, to: 13 }));
  add("lefty", "Left-handed, open C chord", fretboard({ label: "Open chord, left handed", leftHanded: true, from: 0, to: 5, marks: [{ string: 5, fret: 3, text: "C", kind: "home" }, { string: 4, fret: 2, text: "E" }, { string: 3, fret: 0, text: "G" }, { string: 2, fret: 1, text: "C", kind: "home" }, { string: 1, fret: 0, text: "E" }] }));
  const kinds = ["home", "note", "chord", "outside", "ghost", "right", "wrong"];
  add("kinds", "Mark kinds, with and without text", fretboard({ label: "Kinds", from: 0, to: 7, marks: kinds.flatMap((kind, i) => [{ string: 2, fret: i + 1, kind, text: ["1", "2", "♭3", "F♯", "B♭", "5", "7"][i] }, { string: 5, fret: i + 1, kind }]) }));

  add("triad", "Piano: C major and marks", piano({ label: "Piano triad", from: "C4", to: "B5", marks: [{ note: "C4", text: "C", kind: "home" }, { note: "E4", text: "E", kind: "chord" }, { note: "G4", text: "G", kind: "chord" }, { note: "Bb4", text: "B♭", kind: "outside" }, { note: "C#5", kind: "ghost" }, { note: "E5", kind: "right" }, { note: "F#5", kind: "wrong" }] }));
  const lesson = (text) => sound.soundEvents(text, { bpm: 96 });
  const w10 = lesson("C4+E4+G4:1 E4+G4+C5:1 G4+C5+E5:2");
  add("roll", "Roll: w10-3", roll({ label: "Three triads", events: w10.events, seconds: w10.seconds, playhead: true }));
  const w30 = lesson("C5+C3:1 C5:.5 C3:.5 C5:1 C5+C3:1 C5:.5 C3:.5 C5:1");
  add("roll2", "Roll: w30-2 as two tracks with drums", roll({ label: "Two parts", tracks: [{ id: "a", label: "Upper" }, { id: "b", label: "Lower" }], seconds: w30.seconds, home: "C",
    events: [...w30.events.flatMap((e) => e.notes.map((note) => ({ ...e, notes: [note], track: note === "C5" ? "a" : "b" }))), ...[0, 1, 2, 3].map((i) => ({ t: i * .625, dur: .3, hit: i % 2 ? "g" : "x", track: "a" }))] }));
  made.roll.setTime(1.2);

  for (const id of ["r02a", "r10a", "r25a", "r26a", "r06a", "r13b", "r30a", "r30b"]) add(id, `Rhythm ${id}`, rhythmGrid({ label: `Rhythm ${id}`, pattern: rhythm.patternOf(id) }));
  made.r02a.setStep(4);
  made.r30a.setStep(3);

  add("pickfret", "Input: fretboard", fretboard({ label: "Choose a place", from: 0, to: 12, onPick: (p) => window.__picked.push(p) }));
  add("pickpiano", "Input: piano", piano({ label: "Choose a key", onPick: (p) => window.__picked.push(p) }));
}

async function open(viewport, theme, more = {}) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce", ...more });
  if (theme === "light" && !design) await context.addInitScript(() => localStorage.setItem("homenote.theme", "light"));
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(e.violatedDirective + " " + e.blockedURI));
  });
  await page.goto(base);
  await page.waitForSelector("#view h1");
  if (design) await page.evaluate((t) => window.SiteDesign.set({ theme: t, motion: false }), theme);
  await page.evaluate(gallery, base);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise((r) => setTimeout(r, 200)));
  const clean = async (what) => {
    assert.deepEqual(errors, [], `${what}: script errors`);
    assert.deepEqual(await page.evaluate(() => window.__csp), [], `${what}: CSP violations`);
    const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(wide[0] <= wide[1] + 1, `${what} scrolls sideways: ${wide}`);
  };
  return { page, context, clean };
}

try {
  for (const [size, viewport] of [["360", { width: 360, height: 800 }], ["1440", { width: 1440, height: 900 }]]) {
    for (const [theme, name] of [["dark", "night"], ["light", "paper"]]) {
      const { page, context, clean } = await open(viewport, theme);
      assert.equal(await page.getAttribute("html", "data-theme"), theme);
      // every drawing is labelled, hidden inside, and says no note names in its markup
      const found = await page.evaluate(() => {
        const out = { unlabelled: [], small: [], names: [] };
        for (const svg of document.querySelectorAll(".draw svg")) {
          if (svg.closest(".draw-legend")) continue;
          const named = svg.getAttribute("aria-label") || svg.closest("[role=group]")?.getAttribute("aria-label");
          if (!named || (svg.getAttribute("role") === "img" && svg.querySelector(":scope > g")?.getAttribute("aria-hidden") !== "true")) out.unlabelled.push(svg.closest("section").id);
          const vb = svg.viewBox.baseVal, scale = svg.getBoundingClientRect().width / vb.width;
          for (const t of svg.querySelectorAll("text")) if (+t.getAttribute("font-size") * scale < 11) out.small.push(t.textContent);
        }
        for (const el of document.querySelectorAll(".draw, .draw *")) for (const a of el.attributes) {
          if (/^(id|title|style|data-.*|aria-description)$/.test(a.name) && /(^|\s)[A-G](#|b|♯|♭)?\d?(\s|$)/.test(a.value)) out.names.push(`${a.name}=${a.value}`);
        }
        return out;
      });
      assert.deepEqual(found, { unlabelled: [], small: [], names: [] });
      await clean(`${name} at ${size}`);
      // the whole column, whatever its height
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width: viewport.width, height });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 150)));
      // in parts, so a person (or a model) can read them at full size
      const groups = { staff: ["scale", "key", "keys", "chords"], beams: ["beams", "six", "guitar"], neck: ["shape", "triads", "lefty", "kinds"], keys: ["triad", "roll", "roll2"], rhythm: ["r02a", "r10a", "r25a", "r26a", "r06a", "r13b", "r30a", "r30b"], input: ["pickfret", "pickpiano"] };
      for (const [part, ids] of Object.entries(groups)) {
        const a = await page.locator(`#g-${ids[0]}`).boundingBox(), b = await page.locator(`#g-${ids.at(-1)}`).boundingBox();
        const view = await page.locator("#view").boundingBox();
        await page.screenshot({ path: path.join(SHOTS, `draw-${part}-${size}-${name}.png`), clip: { x: view.x, y: a.y - 4, width: view.width, height: b.y + b.height - a.y + 8 } });
      }
      await context.close();
    }
  }

  // inputs by keyboard
  {
    const { page, context, clean } = await open({ width: 1440, height: 900 }, "dark");
    const picked = () => page.evaluate(() => window.__picked.splice(0));
    const active = () => page.evaluate(() => document.activeElement.getAttribute("aria-label"));
    const fret = page.locator("#g-pickfret");
    assert.equal(await fret.locator("button").count(), 6 * 13);
    assert.equal(await fret.locator('button[tabindex="0"]').count(), 1, "one tab stop");
    await fret.locator('button[tabindex="0"]').focus();
    assert.equal(await active(), "string 6, open");
    for (const key of ["ArrowRight", "ArrowRight", "ArrowRight", "ArrowUp"]) await page.keyboard.press(key);
    assert.equal(await active(), "string 5, fret 3");
    await page.keyboard.press("Enter");
    await page.keyboard.press("End");
    assert.equal(await active(), "string 5, fret 12");
    await page.keyboard.press("Space");
    assert.deepEqual(await picked(), [{ string: 5, fret: 3 }, { string: 5, fret: 12 }]);
    await page.evaluate(() => window.__made.pickfret.setMarks([{ string: 5, fret: 3, kind: "wrong" }, { string: 6, fret: 3, kind: "right", text: "1" }]));
    assert.equal(await fret.locator(".d-mark").count(), 2);
    assert.equal(await fret.getByRole("button", { name: "string 5, fret 3" }).getAttribute("aria-description"), "wrong");
    await page.evaluate(() => window.__made.pickfret.setMarks([]));
    assert.equal(await fret.locator(".d-mark, [aria-description]").count(), 0);

    const keys = page.locator("#g-pickpiano");
    assert.equal(await keys.locator("button").count(), 12);
    await keys.locator('button[tabindex="0"]').focus();
    assert.equal(await active(), "white key 1");
    await page.keyboard.press("ArrowRight");
    assert.equal(await active(), "black key 1");
    await page.keyboard.press("Enter");
    await page.keyboard.press("End");
    assert.equal(await active(), "white key 7");
    await page.keyboard.press("Enter");
    assert.deepEqual(await picked(), [{ note: "C#4", midi: 61 }, { note: "B4", midi: 71 }]);
    // a key's outline shows where the keyboard is
    await page.keyboard.press("ArrowLeft");
    await keys.screenshot({ path: path.join(SHOTS, "draw-focus.png") });
    // the playhead moves through the CSSOM and can be put away
    const x = () => page.evaluate(() => window.__made.roll.querySelector(".d-playhead").getBoundingClientRect().x);
    const before = await x();
    await page.evaluate(() => window.__made.roll.setTime(2));
    assert.ok((await x()) > before);
    await page.evaluate(() => window.__made.roll.setTime(null));
    assert.equal(await page.locator("#g-roll .d-playhead").isVisible(), false);
    // highlights follow
    await page.evaluate(() => { window.__made.chords.setHighlight(2); window.__made.r10a.setStep(3); });
    assert.equal(await page.locator("#g-chords [data-current]").count(), 1);
    assert.equal(await page.locator("#g-r10a [data-current]").count(), 1);
    await clean("keyboard");
    await context.close();
  }

  // inputs by touch at phone width
  {
    const { page, context, clean } = await open({ width: 360, height: 740 }, "dark", { hasTouch: true, isMobile: true });
    const small = await page.$$eval(".draw-hit", (all) => all.map((b) => b.getBoundingClientRect()).filter((r) => r.height < 43.5 || r.width < 24).length);
    assert.equal(small, 0, "touch targets are at least 44px tall");
    await page.getByRole("button", { name: "string 4, fret 2" }).tap();
    await page.getByRole("button", { name: "white key 3" }).tap();
    await page.getByRole("button", { name: "black key 2" }).tap();
    assert.deepEqual(await page.evaluate(() => window.__picked), [{ string: 4, fret: 2 }, { note: "E4", midi: 64 }, { note: "D#4", midi: 63 }]);
    // a tap far along the neck scrolls the neck, not the page
    await page.getByRole("button", { name: "string 1, fret 12" }).tap();
    await clean("touch");
    await context.close();
  }

  console.log(`draw check passed (${design ? "shared design" : "offline fallback"})`);
} finally {
  await browser.close();
  server.close();
}
