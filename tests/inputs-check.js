/* The answer inputs in a real browser, mounted in the real page so the CSP and themes apply,
 * with real questions and a fake sound card and mic. Checks that keys and touch commit what
 * grade() reads, once; that nothing in the page differs before the answer between two questions
 * that look the same; that destroy() leaves nothing behind; tap timing against a fake clock;
 * and the mic paths, fed with rendered notes. Saves test-results/screenshots/input-*.png.
 *   node tests/inputs-check.js          (DESIGN_DIR as for browser-check.js) */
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

// Runs in the page: window.T holds one mounted input at a time.
async function harness(base) {
  const load = (f) => import(base + "js/" + f);
  const [{ inputFor }, drills, contract, render, { detectPitch }, note] = await Promise.all(
    ["views/inputs/index.js", "lib/drills/index.js", "lib/drills/contract.js", "lib/synth/render.js", "lib/listen/pitch.js", "lib/note.js"].map(load));
  // drills that drills/index.js may not list yet
  for (const id of ["rhythm-id", "poly-tap", "phrase-memory"]) if (!drills.DRILLS.has(id)) drills.DRILLS.set(id, await load(`lib/drills/${id}.js`));
  const link = document.getElementById("view");
  const SR = 48000, HOP = 1104, SIZE = 4096;
  const T = (window.T = { clock: 0, listeners: new Set(), commits: [], played: [], keysSeen: 0 });
  const mic = {
    isOpen: true,
    listen(fn) { T.listeners.add(fn); return () => T.listeners.delete(fn); },
    level: () => -30,
  };
  const sound = {
    now: () => T.clock,
    toAudioTime: () => T.clock,
    play: async (events) => { T.played.push(...events); return { stop() {} }; },
  };
  // the player's own handler: it must never see a key an input has used
  document.addEventListener("keydown", (e) => { if (!e.defaultPrevented) T.keysSeen++; });

  T.question = (id, params, seed) => drills.makeQuestion(id, params, seed);
  T.pub = (q) => contract.publicPart(q);
  /** An input for a public part written by hand, for drills that aren't built yet. */
  T.mountPub = (pub, settings = {}) => {
    T.input?.destroy();
    T.commits = [];
    T.input = inputFor(pub, { settings: { instrument: "guitar", leftHanded: false, headphones: true, ...settings }, sound, mic: null, commit: (a) => T.commits.push(a) });
    link.replaceChildren(T.input.el);
  };
  T.mount = (id, params = {}, seed = 1, { mic: withMic = false, settings = {}, latencyMs = 0 } = {}) => {
    T.input?.destroy();
    const q = T.question(id, params, seed);
    T.q = q;
    T.commits = [];
    T.played = [];
    T.clock = 0;
    T.input = inputFor(contract.publicPart(q), {
      settings: { instrument: "guitar", leftHanded: false, headphones: true, ...settings },
      sound, mic: withMic ? mic : null, latencyMs,
      commit: (a) => T.commits.push(a),
      hearAnswer: async () => { T.heard = (T.heard ?? 0) + 1; },
    });
    link.replaceChildren(T.input.el);
    return q;
  };
  T.grade = (answer = T.commits[0]) => drills.drillOf(T.q.drillId).grade(T.q, answer);
  T.reveal = (given = T.commits[0]) => {
    const result = drills.drillOf(T.q.drillId).grade(T.q, given);
    T.input.reveal({ wanted: T.q.wanted, given, result });
    return result;
  };

  // Rendered notes through the real pitch detector, as the mic would hand them over.
  T.sing = (notes, { gap = 0.6, lead = 0.4, tail = 2, voice = "keys", dur = 0.45 } = {}) => {
    const total = Math.round((lead + notes.length * gap + tail) * SR), out = new Float32Array(total);
    notes.forEach((n, i) => {
      if (n == null) return;
      const part = render.renderNote(voice, note.midiToHz(n), dur, SR, 3 + i), at = Math.round((lead + i * gap) * SR);
      for (let k = 0; k < part.length && at + k < total; k++) out[at + k] += part[k];
    });
    return out;
  };
  /** Feed samples as overlapping frames, the last sample of the first at audio time `from`. */
  T.feed = (samples, from = T.clock) => {
    for (let end = SIZE; end <= samples.length; end += HOP) {
      const frame = samples.slice(end - SIZE, end);
      const t = from + end / SR;
      T.clock = t;
      const got = { t, ...detectPitch(frame, SR), samples: frame };
      for (const fn of [...T.listeners]) fn(got);
    }
  };
  T.midi = note.midi;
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
  await page.evaluate(harness, base);
  await page.evaluate(() => document.fonts.ready);
  const clean = async (what) => {
    // the drawings redraw to their width a frame after they are put in
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    assert.deepEqual(errors, [], `${what}: script errors`);
    assert.deepEqual(await page.evaluate(() => window.__csp), [], `${what}: CSP violations`);
    const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(wide[0] <= wide[1] + 1, `${what} scrolls sideways: ${wide}`);
    // a neck may use the sheet's side padding, so the sheet's edges are the limit
    const inner = await page.$$eval(".input .draw", (all) => {
      const sheet = document.getElementById("view").getBoundingClientRect();
      return all.filter((e) => { const r = e.getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 || r.left < sheet.left || r.right > sheet.right; })
        .map((e) => `${e.className} ${e.scrollWidth}>${e.clientWidth}`);
    });
    assert.deepEqual(inner, [], `${what}: a drawing scrolls or leaves the sheet`);
  };
  return { page, context, clean };
}

const RHYTHM = { patterns: ["r02a"] };
const NAMES_PUB = { drillId: "chords-of-key", input: { kind: "chordNames", count: 7, qualities: ["", "m", "°"] }, show: { key: "A", mode: "major", numerals: ["I", "ii", "iii", "IV", "V", "vi", "vii°"] } };
const CHORDS = ["A", "Bm", "C#m", "D", "E", "F#m", "G#°"];
const SHAPE_PUB = { drillId: "voice-lead", input: { kind: "shape", maxFret: 15, start: { frets: [5, 5, 3] } }, show: {} };
const marked = (chords) => ({ notes: chords.map((given, i) => ({ wanted: CHORDS[i], given, right: given === CHORDS[i] })) });
const WIDE_NUMERALS = ["I", "ii", "V7", "vi", "I@5", "bVII", "V/vi", "V/V"];
const SEQ = { pattern: ["1", "3", "5", "3", "1"], bpm: 72 };
const POLY = { patterns: ["r30a"] }, POLY_LONG = { patterns: ["r30c"] };
// a catch-the-outside-note question and its result, by hand: eight chords of two seconds after a cue
const LISTEN_PUB = { drillId: "outside-detect", input: { kind: "listenTap", from: 3, seconds: 19 }, show: {} };
const HEARD = {
  bars: 8, each: 2, chords: ["I", "vi", "V/V", "V", "I", "V/vi", "vi", "I"], wrong: [9.6],
  regions: [{ from: 7, to: 9, labels: ["V/V"], tapped: true }, { from: 13, to: 15, labels: ["V/vi"], tapped: false }],
};
try {
  const { page, context, clean } = await open({ width: 360, height: 800 }, "dark", { hasTouch: true });
  const run = (fn, arg) => page.evaluate(fn, arg);
  const mount = (...a) => run((a) => T.mount(...a), a);
  const commits = () => run(() => T.commits);
  const grade = () => run(() => T.grade());
  const press = async (...keys) => { for (const k of keys) await page.keyboard.press(k); };
  const once = async (what) => assert.equal((await commits()).length, 1, `${what}: committed ${(await commits()).length} times`);
  const right = async (what) => { await once(what); assert.equal((await grade()).right, true, `${what}: graded wrong: ${JSON.stringify(await commits())}`); };
  const seen = () => run(() => T.keysSeen);
  const tapButton = (name) => page.getByRole("button", { name, exact: true }).first().tap();

  // choices, by key and by touch
  for (const id of ["home-note", "ends-home", "key-signature"]) {
    let q = await mount(id, {}, 4);
    const at = q.input.options.findIndex((o) => o.id === q.wanted);
    const before = await seen();
    await press(String(at + 1), String(((at + 1) % q.input.options.length) + 1));
    await right(id);
    assert.equal((await seen()) - before, 1, "only the key pressed after the answer reaches the player");
    assert.equal(await page.locator('.input button:not([aria-disabled="true"])').count(), 0, "locked");
    await run(() => T.reveal());
    assert.equal(await page.locator('.input [data-mark="right"]').count(), 1);
    q = await mount(id, {}, 4);
    await page.locator(".input .answer-key").nth((at + 1) % q.input.options.length).tap();
    await once(id);
    await run(() => T.reveal());
    assert.equal(await page.locator('.input [data-mark="wrong"]').count(), 1);
    assert.equal(await page.locator('.input [data-mark="right"]').count(), 1);
    await clean(id);
  }

  // shortcuts keep out of dialogs and text fields, and leave modified keys alone
  await mount("ends-home", {}, 4);
  await press("Control+1", "Alt+1");
  await run(() => { const d = document.createElement("dialog"); d.id = "d"; document.body.append(d); d.showModal(); });
  await press("1", "Escape");
  await run(() => { document.getElementById("d").remove(); const i = document.createElement("input"); i.id = "i"; document.body.append(i); i.focus(); });
  await press("1");
  await run(() => document.getElementById("i").remove());
  assert.deepEqual(await commits(), []);

  // named answers in three columns
  for (const id of ["interval-key", "ref-name", "chord-quality", "inversion-id"]) {
    const q = await mount(id, {}, 4);
    const at = q.input.options.findIndex((o) => o.id === q.wanted);
    if (q.input.columns === 3 && q.input.options.length > 2) {
      const tops = await page.$$eval(".input-choices .answer-key", (all) => all.slice(0, 3).map((b) => Math.round(b.getBoundingClientRect().top)));
      assert.equal(new Set(tops).size, 1, `${id}: three to a row`);
    }
    const clipped = await page.$$eval(".input-choices .answer-key", (all) => all.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
    assert.deepEqual(clipped, [], `${id}: clipped labels`);
    if (at < 9) await press(String(at + 1));
    else await page.locator(".input .answer-key").nth(at).tap();
    await right(id);
    await run(() => T.reveal());
    assert.equal(await page.locator('.input [data-mark="right"]').count(), 1, id);
    await mount(id, {}, 4);
    await page.locator(".input .answer-key").nth((at + 1) % q.input.options.length).tap();
    await once(id);
    await run(() => T.reveal());
    assert.equal(await page.locator('.input [data-mark="wrong"]').count(), 1, id);
    await clean(id);
  }

  // numerals: a loop entered slot by slot
  {
    let q = await mount("progression-id", {}, 3);
    const names = () => page.$$eval(".input-keypad .answer-key", (all) => all.map((b) => b.querySelector(".input-numeral > .sr-only").textContent));
    const key = (numeral) => page.locator(".input-keypad .answer-key").nth(order.indexOf(numeral));
    const order = await run(async (base) => {
      const { parseNumeral } = await import(base + "js/lib/numeral.js");
      return [...T.q.input.options].sort((a, b) => parseNumeral(a).n - parseNumeral(b).n);
    }, base);
    assert.equal((await names()).length, order.length);
    for (const n of q.wanted) await key(n).tap();
    assert.deepEqual(await commits(), [], "not before Check");
    await tapButton("Check");
    await right("progression-id touch");
    await run(() => T.reveal());
    assert.equal(await page.locator('.input-slot[data-mark="right"]').count(), q.wanted.length);
    // by number key, with one undone and Enter to check
    q = await mount("progression-id", {}, 3);
    const digit = await run(async (base) => {
      const { parseNumeral } = await import(base + "js/lib/numeral.js");
      return T.q.wanted.map((w) => String(parseNumeral(w).n));
    }, base);
    await press("1", "Backspace", ...digit, "Enter");
    await once("progression-id keys");
    assert.deepEqual((await commits())[0], q.wanted);
    // wide numerals, eight slots, in fours
    const wide = { drillId: "progression-id", input: { kind: "numerals", options: WIDE_NUMERALS, count: 8 }, show: {} };
    await run((p) => T.mountPub(p), wide);
    assert.match((await names()).join("|"), /^one\|one, fifth in the bass\|two minor\|five seventh\|six minor\|flat seven\|/);
    assert.match((await names()).at(-2), /five of five|five of six/);
    for (let i = 0; i < 8; i++) await page.locator(".input-keypad .answer-key").nth(i).tap();
    const rows = await page.$$eval(".input-slot", (all) => all.map((b) => Math.round(b.getBoundingClientRect().top)));
    assert.equal(new Set(rows).size, 2, "eight slots sit in two rows");
    const tight = await page.$$eval(".input-slot, .input-keypad .answer-key", (all) => all.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
    assert.deepEqual(tight, [], "numerals fit");
    await tapButton("Check");
    await once("numerals eight");
    await run(() => T.input.reveal({ wanted: [...T.commits[0]].reverse(), given: T.commits[0], result: {} }));
    assert.equal(await page.locator('.input-slot[data-mark="wrong"]').count(), 8);
    assert.equal(await page.locator(".input-slot .input-was").count(), 8);
    await clean("numerals");
  }

  // chord names
  {
    const mountNames = () => run((p) => T.mountPub(p), NAMES_PUB);
    const before = () => run(() => T.input.el.outerHTML);
    await mountNames();
    const first = await before();
    await mountNames();
    assert.equal(await before(), first);
    assert.equal(await page.locator(".input-cap").count(), 7);
    // by keys: Shift+B is a B, b flattens, # sharpens, m and o set the type
    await press("a", "Shift+B", "m", "c", "#", "m", "d", "e", "f", "#", "m", "g", "#", "o");
    assert.deepEqual(await commits(), []);
    await press("Enter");
    await once("chordNames keys");
    assert.deepEqual((await commits())[0], CHORDS);
    await run((r) => T.input.reveal({ wanted: null, given: T.commits[0], result: r }), marked(CHORDS));
    assert.equal(await page.locator('.input-slot[data-mark="right"]').count(), 7);
    // flats, doubles, and a type taken off again
    await mountNames();
    await press("e", "b", "b", "b", "m", "m", "0", "o");
    assert.match(await page.locator(".input-slot").first().textContent(), /E double flat$/);
    await press("#", "#", "#", "#", "b");
    assert.match(await page.locator(".input-slot").first().textContent(), /E sharp/);
    // by touch
    await mountNames();
    for (const c of CHORDS) {
      await tapButton(c[0]);
      if (c.includes("#")) await tapButton("Sharp");
      if (c.endsWith("m")) await tapButton("minor");
      if (c.endsWith("°")) await tapButton("diminished");
    }
    await tapButton("Undo");
    await tapButton("G");
    await tapButton("Sharp");
    await tapButton("Flat");
    await tapButton("Check");
    await once("chordNames touch");
    const given = (await commits())[0];
    assert.deepEqual(given, [...CHORDS.slice(0, 6), "G"]);
    await run((r) => T.input.reveal({ wanted: null, given: T.commits[0], result: r }), marked(given));
    assert.equal(await page.locator('.input-slot[data-mark="wrong"]').count(), 1);
    assert.equal(await page.locator('.input-slot[data-mark="right"]').count(), 6);
    await clean("chordNames");
  }

  // a shape on the top three strings
  {
    const mountShape = (settings) => run(({ p, settings }) => T.mountPub(p, settings), { p: SHAPE_PUB, settings });
    const hit = (string, fret) => page.locator(`.input .draw-hit[data-string="${string}"][data-place="${fret}"]`);
    const check = () => page.getByRole("button", { name: "Check" });
    for (const leftHanded of [false, true]) {
      await mountShape({ leftHanded });
      const first = await run(() => T.input.el.innerHTML);
      await mountShape({ leftHanded });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      assert.equal(await page.locator(".input .draw-hit").count(), 3 * 16, "only the top three strings answer");
      assert.equal(await page.locator(".input .draw-hit[data-from]").count(), 3);
      assert.ok(first.includes("G string, fret 5, where you start"));
      // tapping a string's neck area below the three does nothing
      const box = await page.locator(".input .draw-fret").first().boundingBox();
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height - 40);
      assert.equal(await page.locator('.input .draw-hit[aria-pressed="true"]').count(), 0);
      await hit(3, 5).tap();
      await hit(2, 7).tap();
      await hit(2, 6).tap();
      await check().tap({ force: true });
      assert.deepEqual(await commits(), [], "blocked until three dots");
      await hit(1, 14).tap();
      assert.equal(await page.locator('.input .draw-hit[aria-pressed="true"]').count(), 3);
      assert.match(await page.locator(".input [role=status]").textContent(), /high E string, fret 14/);
      await check().tap();
      await once("shape touch");
      assert.deepEqual((await commits())[0], { frets: [5, 6, 14] });
      await run(() => T.input.reveal({ wanted: null, given: T.commits[0], result: { right: false, frets: [5, 5, 3] } }));
      assert.equal(await page.locator('.input .draw-hit[data-mark="wrong"]').count(), 2);
      assert.equal(await page.locator('.input .draw-hit[data-mark="right"]').count(), 3);
      assert.match(await page.locator(".input [role=status]").textContent(), /Wrong\. A nearest shape: G string fret 5, B string fret 5, high E string fret 3\./);
      await clean(`shape left ${leftHanded}`);
    }
    // by keyboard: the tab stop starts on the lowest of the three strings, and arrows stay on them
    await mountShape({});
    await page.locator('.input .draw-fret >> nth=0').locator('button[tabindex="0"]').focus();
    await press("ArrowRight", "ArrowRight", "ArrowRight", "Enter", "ArrowUp", "Enter", "ArrowUp", "ArrowUp", "Enter", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown");
    assert.equal(await run(() => document.activeElement.dataset.string), "3", "arrows stop at the third string");
    assert.deepEqual(await commits(), []);
    await check().focus();
    await press("Enter");
    await once("shape keys");
    assert.deepEqual((await commits())[0], { frets: [3, 3, 3] });
    await run(() => T.input.reveal({ wanted: null, given: T.commits[0], result: { right: true, frets: [5, 5, 3] } }));
    assert.equal(await page.locator('.input .draw-hit[data-mark="right"]').count(), 3);
    await clean("shape");
    for (const p of [NAMES_PUB, SHAPE_PUB]) {
      await run((p) => { T.mountPub(p); T.input.destroy(); }, p);
      const had = await seen();
      await press("a", "Enter", "Backspace");
      assert.equal((await seen()) - had, 3, `${p.drillId}: keys`);
    }
  }

  // numbers: one, several, and flats
  {
    let q = await mount("degree-id", {}, 2);
    await press(q.wanted);
    await right("degree-id");
    q = await mount("degree-id", { mode: "minor", degrees: ["1", "b3", "5"], item: "deg:minor:b3" }, 2);
    await press("3");
    assert.deepEqual(await commits(), [], "a plain 3 isn't offered in minor");
    await press("b", "3");
    await right("degree-id flat");
    q = await mount("degree-seq", {}, 7);
    await press(...q.wanted.slice(0, 2), "Enter", "7", "Backspace");
    for (const d of q.wanted.slice(2)) await press(d);
    assert.deepEqual(await commits(), []);
    await press("Enter");
    await right("degree-seq");
    // by touch, with a mistake undone
    await mount("degree-seq", {}, 7);
    await tapButton("1");
    await tapButton("Undo");
    for (const d of q.wanted) await tapButton(d);
    await tapButton("Check");
    await right("degree-seq touch");
    await run(() => T.reveal());
    assert.equal(await page.locator('.input-slot[data-mark="right"]').count(), q.wanted.length);
    // Enter on a focused number after the last box checks, and isn't a second press
    await mount("degree-seq", {}, 7);
    for (const d of q.wanted.slice(0, -1)) await press(d);
    await page.locator(".input-keypad .answer-key", { hasText: q.wanted.at(-1) }).focus();
    await press("Enter", "Enter");
    await right("degree-seq Enter");
    await clean("degrees");
  }

  // note names
  {
    let q = await mount("staff-read", {}, 3);
    await press(q.wanted.toLowerCase());
    await right("staff-read");
    q = await mount("staff-read", { accidentals: true, item: "staff:Bb4" }, 3);
    await press("b", "b");
    assert.deepEqual(await commits(), []);
    await press("Enter");
    await right("staff-read Bb");
    q = await mount("spell-scale", { item: "scale:major:Bb" }, 3);
    const type = async (name) => { await press(name[0] === "B" ? "Shift+B" : name[0].toLowerCase()); for (const s of name.slice(1)) await press(s === "#" ? "#" : "b"); };
    for (const n of q.wanted) await type(n);
    await press("Enter");
    await right("spell-scale");
    await run(() => T.reveal());
    assert.equal(await page.locator('.input-slot[data-mark="right"]').count(), 7);
    // the opposite sign takes one away, and a double is as far as it goes
    await mount("spell-scale", { item: "scale:major:C" }, 3);
    await press("e", "b", "b", "b");
    assert.match(await page.locator(".input-slot").first().textContent(), /double flat/);
    await press("#", "#", "#", "#", "#");
    assert.match(await page.locator(".input-slot").first().textContent(), /double sharp/);
    await run(() => T.reveal(["C", "D", "E", "F", "G", "A", "Bb"]));
    assert.equal(await page.locator('.input-slot[data-mark="wrong"]').count(), 1);
    await mount("spell-scale", { item: "scale:major:C" }, 3);
    for (const n of "CDEFGA") await tapButton(n);
    await tapButton("B");
    await tapButton("Flat");
    await tapButton("Sharp");
    await tapButton("Check");
    await right("spell-scale touch");
    await clean("notes");
  }

  // fretboard: any row in a fret's column is the asked string
  {
    let q = await mount("fret-find", { item: "fret:5:D" }, 1);
    assert.equal(await page.locator(".input .draw-fret").count(), 2, "two necks on a phone");
    await page.locator('.input .draw-hit[data-place="5"]').first().tap();
    assert.deepEqual(await commits(), [{ string: 5, fret: 5 }]);
    await right("fret-find tap");
    await page.locator('.input .draw-hit[data-place="3"]').first().tap({ force: true });
    await once("fret-find locked");
    await run(() => T.reveal());
    await mount("fret-find", { item: "fret:5:D" }, 1);
    // the tab stop starts on the asked string
    await page.locator('.input .draw-fret >> nth=0').locator('button[tabindex="0"]').focus();
    await press("ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight", "Enter");
    assert.deepEqual(await commits(), [{ string: 5, fret: 5 }]);
    await mount("fret-find", { item: "fret:5:D" }, 1);
    await page.locator('.input .draw-hit[data-place="7"]').first().tap();
    await run(() => T.reveal());
    assert.ok(await page.locator('.input .draw-hit[data-mark="wrong"]').count() === 1 && await page.locator('.input .draw-hit[data-mark="right"]').count() === 1);
    // by mic: a ringing note is waited out, then the held one counts
    q = await mount("fret-find", { item: "fret:5:D" }, 1, { mic: true });
    await run(() => { T.input.start(null); T.feed(T.sing([T.midi("D3")], { voice: "guitar", dur: 1 }), 0); });
    await right("fret-find mic");
    assert.equal(await run(() => T.listeners.size), 0, "stops listening once answered");
    await clean("fretboard");
  }

  // piano
  {
    await mount("fret-find", { instrument: "keyboard", item: "fret:keys:F#" }, 1);
    await page.getByRole("button", { name: "black key 3" }).tap();
    await right("piano tap");
    await run(() => T.reveal());
    await mount("fret-find", { instrument: "keyboard", item: "fret:keys:F#" }, 1, { mic: true });
    await run(() => { T.input.start(null); T.feed(T.sing([T.midi("F#3")], { dur: 1 }), 0); });
    await right("piano mic");
    await clean("piano");
  }

  // play it back, by mic
  {
    const phrase = () => T.q.melody.map((e) => T.midi(e.notes[0]));
    for (const seed of [5, 8]) {
      await mount("echo", {}, seed, { mic: true });
      await run(`(() => {
        T.input.start({ startTime: 0, seconds: 2 });
        // the app's own phrase, which must not be taken as the answer
        T.feed(T.sing([50, 52, 54], {}), 0);
      })()`);
      assert.deepEqual(await commits(), [], "it doesn't hear the app");
      await run(`(() => { T.feed(T.sing((${phrase})(), {}), 6); })()`);
      await right(`echo mic ${seed}`);
    }
    // too faint: nothing is committed and it says so
    await mount("echo", {}, 5, { mic: true });
    await run(() => { T.input.start(null); T.feed(T.sing([null], { tail: 8 }), 0); });
    assert.deepEqual(await commits(), []);
    assert.match(await page.locator(".input").textContent(), /Nothing heard yet/);
    // some notes, then "Start again" and "That's it"
    await run(`(() => { T.feed(T.sing((${phrase})().slice(0, 2), { tail: 0.5 }), 20); })()`);
    assert.match(await page.locator(".input").textContent(), /2 of 3 heard/);
    await tapButton("Start again");
    assert.equal(await page.locator(".input-slot[data-filled]").count(), 0);
    await run(`(() => { T.feed(T.sing((${phrase})().slice(0, 2), { tail: 0.5 }), 30); })()`);
    await tapButton("That's it");
    await once("echo That's it");
    assert.equal(await page.locator(".input-actions, .input .meter, .input-status").count(), 0, "nothing left to press");
    await run(() => T.reveal());
    assert.equal(await page.locator(".input-slot[data-mark]").count(), 3);

    // on screen: frets sound and count, without naming the notes
    await mount("echo", {}, 5);
    const places = await run(() => T.q.melody.map((e) => {
      const want = T.midi(e.notes[0]) % 12;
      // strings 6 to 1, open notes E2 A2 D3 G3 B3 E4
      for (const [string, open] of [[4, 50], [3, 55], [2, 59], [5, 45], [6, 40], [1, 64]]) for (let fret = 0; fret <= 5; fret++) if ((open + fret) % 12 === want) return [string, fret];
    }));
    for (const [string, fret] of places) await page.getByRole("button", { name: `string ${string}, ${fret ? `fret ${fret}` : "open"}` }).tap();
    assert.equal(await run(() => T.played.length), places.length);
    assert.equal(await page.locator(".input-dot").count(), places.length);
    await press("Backspace");
    assert.equal(await page.locator(".input-dot").count(), places.length - 1);
    await page.getByRole("button", { name: `string ${places.at(-1)[0]}, ${places.at(-1)[1] ? `fret ${places.at(-1)[1]}` : "open"}` }).tap();
    await press("Enter");
    await right("echo screen");
    // keyboard players get keys, and the mic can be swapped for them
    await mount("echo", {}, 5, { mic: true, settings: { instrument: "keyboard" } });
    await tapButton("Use the piano on screen");
    assert.equal(await run(() => T.listeners.size), 0, "no listening while playing on screen");
    assert.equal(await page.locator(".input .draw-piano").count(), 2);
    await clean("play");
    await tapButton("Use the mic");
    assert.equal(await run(() => T.listeners.size), 2);
  }

  // tapping, against a fake clock
  {
    const q = await mount("rhythm-tap", RHYTHM, 1, { latencyMs: 50 });
    const { from, seconds } = q.input;
    const at = async (t) => { await run((t) => { T.clock = t; }, t); };
    await run(() => T.input.start({ startTime: 10, seconds: T.q.sound.seconds }));
    await at(10.5);
    await press("Space"); // during the model: not part of the answer
    await page.waitForFunction(() => document.querySelector(".input [role=status]").textContent === "Listen");
    for (const [i, w] of q.wanted.entries()) {
      await at(10 + w + 0.05); // the latency is taken off again
      if (i % 3 === 0) await press("Space");
      else if (i % 3 === 1) await press("Enter");
      else await page.locator(".input-pad").dispatchEvent("pointerdown");
      if (i === 0) {
        await page.waitForFunction(() => document.querySelector(".input [role=status]").textContent === "Your turn");
        assert.equal(await page.locator(".input [data-current]").count(), 1, "the grid follows");
        assert.equal(await page.locator(".input-pad").getAttribute("data-flash"), "");
      }
    }
    assert.ok(seconds > from);
    await at(10 + seconds + 0.3);
    await page.waitForFunction(() => T.commits.length === 1);
    await right("rhythm-tap");
    const given = (await commits())[0];
    assert.equal(given.length, q.wanted.length);
    given.forEach((t, i) => assert.ok(Math.abs(t - q.wanted[i]) < 1e-6, `tap ${i}: ${t} for ${q.wanted[i]}`));
    await run(() => T.reveal());
    assert.equal(await page.locator(".input-chip").count(), q.wanted.length);
    assert.equal(await page.locator('.input-chip[data-timing="on time"]').count(), q.wanted.length);
    // early, late, missed and extra each say so
    await mount("rhythm-tap", RHYTHM, 1);
    await run(() => T.reveal(T.q.wanted.map((w, i) => (i === 0 ? w - 0.06 : i === 1 ? w + 0.06 : w)).filter((_, i) => i !== 2).concat(T.q.wanted[0] - 0.14)));
    for (const how of ["early", "late", "missed"]) assert.equal(await page.locator(`.input-chip[data-timing="${how}"]`).count(), 1, how);
    assert.match(await page.locator(".input-taps").textContent(), /1 extra tap/);
    await clean("tap");
  }

  // drawn rhythms to choose between: by number and by touch, with the counts read out
  {
    const q = await mount("rhythm-id", {}, 5);
    assert.equal(await page.locator(".input .draw-rhythm").count(), 4);
    for (const [i, key] of (await page.locator(".input .answer-key").all()).entries()) assert.match(await key.locator("svg").getAttribute("aria-label"), new RegExp(`^Choice ${i + 1}: hits on (bar 1: )?\\d`));
    const tops = await page.$$eval(".input .answer-key", (all) => all.map((b) => Math.round(b.getBoundingClientRect().top)));
    assert.equal(new Set(tops).size, 4, "one to a row on a phone");
    await press(q.wanted, "1");
    await right("rhythm-id keys");
    await run(() => T.reveal());
    assert.equal(await page.locator('.input [data-mark="right"]').count(), 1);
    await clean("rhythm-id");
    await mount("rhythm-id", {}, 5);
    await page.locator(".input .answer-key").nth(Number(q.wanted) % 4).tap();
    await once("rhythm-id touch");
    await run(() => T.reveal());
    assert.equal(await page.locator('.input [data-mark="wrong"]').count(), 1);
    await clean("rhythm-id wrong");
  }

  // numbers that have to wait: nothing can be entered until the silence is over
  {
    const q = await mount("phrase-memory", {}, 4);
    const line = () => page.locator(".input [role=status]").textContent();
    const filled = () => page.locator(".input-slot[data-filled]").count();
    const keypad = page.locator(".input-keypad .answer-key");
    await press(q.wanted[0]);
    assert.equal(await filled(), 0, "not before the sound starts");
    await run(() => T.input.start({ startTime: 10, seconds: T.q.sound.seconds }));
    assert.equal(await line(), "Hold it in your head");
    assert.equal(await page.locator(".input .time-bar").isVisible(), false, "no bar while it plays");
    await run(() => { T.clock = 10 + T.q.input.waitSec - 4; });
    await page.waitForFunction(() => document.querySelector(".input .time-bar").style.getPropertyValue("--time") === "50%");
    assert.equal(await page.locator(".input .time-bar").isVisible(), true);
    await press(q.wanted[0], "Enter");
    await keypad.first().tap({ force: true });
    await tapButton("Check").catch(() => {});
    assert.equal(await filled(), 0);
    assert.equal(await keypad.first().getAttribute("aria-disabled"), "true");
    await run(() => { T.clock = 10 + T.q.input.waitSec + 0.1; });
    await page.waitForFunction(() => document.querySelector(".input [role=status]").textContent === "Your turn");
    assert.equal(await page.locator(".input .time-bar").isVisible(), false);
    for (const d of q.wanted) for (const k of d) await press(k);
    await press("Enter");
    await right("phrase-memory");
    await run(() => T.reveal());
    assert.equal(await page.locator('.input-slot[data-mark="right"]').count(), q.wanted.length);
    await clean("phrase-memory");
  }

  // tap when you hear it: every tap is a dot, and it commits by itself
  {
    const mountListen = () => run((p) => T.mountPub(p), LISTEN_PUB);
    const at = (t) => run((t) => { T.clock = t; }, t);
    await mountListen();
    const first = await run(() => T.input.el.outerHTML);
    await mountListen();
    assert.equal(await run(() => T.input.el.outerHTML), first);
    await run(() => T.input.start({ startTime: 10, seconds: 19 }));
    await at(11);
    await press("Space"); // during the cue
    assert.equal(await page.locator(".input-dot").count(), 0);
    const had = await seen();
    await at(18);
    await press("Space");
    await at(19.6);
    await press("Enter");
    await at(22);
    await page.locator(".input-pad").dispatchEvent("pointerdown");
    assert.equal(await page.locator(".input-dot").count(), 3);
    assert.match(await page.locator(".input-strip .sr-only").textContent(), /^3 taps$/);
    assert.equal(await seen(), had, "Space and Enter don't reach the player");
    assert.equal(await page.locator(".input-pad").getAttribute("data-flash"), "");
    assert.equal(await page.locator(".input .numeral, .input-bar").count(), 0, "nothing about bars before the answer");
    await at(10 + 19.3);
    await page.waitForFunction(() => T.commits.length === 1);
    await once("listenTap");
    assert.deepEqual((await commits())[0].map((t) => +t.toFixed(3)), [8, 9.6, 12]);
    await run((r) => T.input.reveal({ wanted: null, given: T.commits[0], result: r }), HEARD);
    assert.equal(await page.locator(".input-bar").count(), 8);
    assert.equal(await page.locator(".input-bar[data-outside]").count(), 2);
    assert.equal(await page.locator('.input-bar[data-mark="right"]').count(), 1);
    assert.equal(await page.locator('.input-tick[data-mark="right"]').count(), 2);
    assert.equal(await page.locator('.input-tick[data-mark="wrong"] .ico').count(), 1);
    assert.match(await page.locator(".input-bar[data-outside]").first().textContent(), /Bar 3: .*five of five.*outside, heard/);
    await clean("listenTap");
    // no taps is an answer too
    await mountListen();
    await run(() => T.input.start({ startTime: 0, seconds: 19 }));
    await at(20);
    await page.waitForFunction(() => T.commits.length === 1);
    assert.deepEqual(await commits(), [[]]);
    await clean("listenTap silent");
  }

  // two hands: a key or a pad each, and both at once
  {
    const q = await mount("poly-tap", POLY, 1, { latencyMs: 50 });
    const { from, seconds } = q.input;
    const at = (t) => run((t) => { T.clock = t; }, t);
    await run(() => T.input.start({ startTime: 10, seconds: T.q.sound.seconds }));
    await at(10.2);
    await press("f", "j"); // during the model
    const had = await seen();
    await press("Space");
    assert.equal(await seen(), had, "Space doesn't start the sound again");
    const times = q.wanted.flatMap((list, hand) => list.map((w) => [w, hand])).sort((a, b) => a[0] - b[0]);
    const count = [0, 0];
    for (const [w, hand] of times) {
      await at(10 + w + 0.05);
      if (count[hand]++ % 2) await page.locator(".input-hands .input-pad").nth(hand).dispatchEvent("pointerdown");
      else await press(hand ? "j" : "Shift+F");
    }
    await page.waitForFunction(() => document.querySelector(".input [role=status]").textContent === "Your turn");
    assert.ok(await page.locator(".input [data-current]").count(), "the grid follows");
    assert.ok(seconds > from);
    await at(10 + seconds + 0.3);
    await page.waitForFunction(() => T.commits.length === 1);
    await right("poly-tap");
    (await commits())[0].forEach((list, hand) => list.forEach((t, i) => assert.ok(Math.abs(t - q.wanted[hand][i]) < 1e-6)));
    await run(() => T.reveal());
    assert.equal(await page.locator(".input-chip").count(), q.wanted[0].length + q.wanted[1].length);
    await clean("twoTaps");
    // multi-touch: a finger on each pad at the same moment
    await mount("poly-tap", POLY, 1);
    await run(() => T.input.start({ startTime: 0, seconds: T.q.sound.seconds }));
    await run(() => { T.clock = T.q.input.from; });
    const cdp = await context.newCDPSession(page);
    const points = await page.$$eval(".input-hands .input-pad", (all) => all.map((b, id) => { b.scrollIntoView({ block: "center" }); return id; }).map((id) => { const r = all[id].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id }; }));
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await run(() => { T.clock = T.q.sound.seconds + 1; });
    await page.waitForFunction(() => T.commits.length === 1);
    assert.deepEqual((await commits())[0].map((l) => l.length), [1, 1]);
    // a long pattern gets a line for each hand
    await mount("poly-tap", POLY_LONG, 1);
    await run(() => T.reveal([T.q.wanted[0].slice(2).concat(0.5), T.q.wanted[1]]));
    assert.equal(await page.locator(".input-chip").count(), 0);
    assert.match(await page.locator(".input-taps [data-hand='0']").textContent(), /^\d+ of \d+ on time, 2 missed, 1 extra$/);
    assert.match(await page.locator(".input-taps [data-hand='1']").textContent(), /^28 of 28 on time$/);
    await clean("twoTaps long");
  }

  // singing
  {
    let q = await mount("sing-degree", {}, 6, { mic: true });
    await run(() => {
      T.input.start({ startTime: 0, seconds: 2 });
      T.feed(T.sing([T.midi(T.q.note)], { dur: 1.5, tail: 0.1, lead: 0 }), 0);
    });
    assert.deepEqual(await commits(), [], "not while the cue plays");
    await run(() => T.feed(T.sing([T.midi(T.q.note)], { dur: 2 }), 3));
    await right("sing mic");
    assert.ok((await commits())[0].ms >= 700);
    await run(() => T.reveal());
    assert.equal(await page.locator('.input-verdict[data-mark="right"]').count(), 1);
    // nothing to hear: after six seconds, mark yourself
    await mount("sing-degree", {}, 6, { mic: true });
    await run(() => { T.input.start(null); T.heard = 0; T.feed(T.sing([null], { tail: 7 }), 0); });
    assert.deepEqual(await commits(), []);
    assert.match(await page.locator(".input").textContent(), /can't hear you clearly/);
    await tapButton("I've sung it. Play the answer");
    assert.equal(await run(() => T.heard), 1);
    await tapButton("Matched");
    assert.deepEqual(await commits(), [{ self: "matched" }]);
    // without a mic
    await mount("sing-degree", {}, 6);
    await tapButton("I've sung it. Play the answer");
    await press("2");
    assert.deepEqual(await commits(), [{ self: "little" }]);
    await run(() => T.reveal());
    assert.equal(await page.locator('.input [data-self="little"][data-mark="wrong"]').count(), 1);
    await clean("sing");

    // sung along with the marker
    q = await mount("sing-pattern", SEQ, 2, { mic: true });
    await run(() => T.input.start({ startTime: 0, seconds: T.q.sound.seconds }));
    await run((s) => { T.clock = s; }, q.input.steps[1].t + 0.1);
    await page.waitForFunction(() => document.querySelector(".input [aria-current=step]") === document.querySelectorAll(".input-slot")[1]);
    await run(() => {
      const [a] = T.q.input.steps;
      T.feed(T.sing(T.q.notes.map((n) => T.midi(n)), { lead: a.t, gap: a.dur, dur: a.dur - 0.05, tail: 1, voice: "flute" }), 0);
    });
    await page.waitForFunction(() => T.commits.length === 1);
    await right("sing-pattern mic");
    await run(() => T.reveal());
    assert.equal(await page.locator('.input-slot[data-mark="right"]').count(), 5);
    // a note that was never heard isn't marked wrong: the person decides
    for (const [opts, silent] of [[{ mic: true }, true], [{ mic: true, settings: { headphones: false } }, false], [{}, false]]) {
      await mount("sing-pattern", SEQ, 2, opts);
      await run(() => { T.input.start({ startTime: 0, seconds: T.q.sound.seconds }); });
      if (!silent) assert.equal(await run(() => T.listeners.size), 0, "self-marked: the mic isn't read");
      await run(() => { T.clock = T.q.sound.seconds + 1; });
      await page.locator('.input [data-self="matched"]').tap();
      assert.deepEqual(await commits(), [{ self: "matched" }]);
    }
    await clean("singAlong");
  }

  // nothing tells two questions with the same public part apart
  {
    const cases = [["home-note", {}], ["ends-home", {}], ["degree-id", {}], ["degree-seq", {}], ["sing-degree", { degrees: ["3"] }], ["echo", { keys: ["C"] }],
      ["rhythm-tap", RHYTHM], ["fret-find", { item: "fret:5:D" }], ["fret-find", { instrument: "keyboard" }], ["sing-pattern", SEQ], ["staff-read", { accidentals: true }], ["spell-scale", { item: "scale:major:C" }],
      ["interval-key", {}], ["ref-name", {}], ["chord-quality", {}], ["inversion-id", {}], ["progression-id", {}],
      ["rhythm-id", { patterns: ["r29a"] }], ["poly-tap", POLY], ["phrase-memory", {}]];
    for (const [id, params] of cases) {
      for (const withMic of [false, true]) {
        const found = await run(({ id, params, withMic }) => {
          const by = new Map();
          for (let seed = 1; seed < 60; seed++) {
            const q = T.question(id, params, seed), pub = JSON.stringify(T.pub(q));
            const first = by.get(pub);
            if (!first) { by.set(pub, seed); continue; }
            const html = (s) => { T.mount(id, params, s, { mic: withMic }); return T.input.el.outerHTML; };
            return { a: html(first), b: html(seed) };
          }
          return null;
        }, { id, params, withMic });
        if (found) assert.equal(found.a, found.b, `${id} gives something away`);
        else assert.ok(["echo", "staff-read"].includes(id), `${id}: no two questions looked the same`);
      }
    }
    await clean("same page");
  }

  // destroy() takes every listener with it
  {
    for (const [id, params] of [["ends-home", {}], ["degree-seq", {}], ["spell-scale", {}], ["echo", {}], ["rhythm-tap", RHYTHM], ["sing-degree", {}], ["sing-pattern", SEQ], ["fret-find", {}], ["progression-id", {}], ["rhythm-id", {}], ["poly-tap", POLY], ["phrase-memory", {}]]) {
      await mount(id, params, 1, { mic: true });
      await run(() => { T.input.start(T.q.sound ? { startTime: 0, seconds: 1 } : null); T.input.destroy(); T.clock = 100; });
      assert.equal(await run(() => T.listeners.size), 0, `${id}: mic`);
      const before = await seen();
      await press("1", "c", "Enter", "Space", "Backspace");
      assert.equal((await seen()) - before, 5, `${id}: keys`);
      await page.waitForTimeout(80);
      assert.deepEqual(await commits(), [], id);
    }
    await run((p) => { T.mountPub(p); T.input.start({ startTime: 0, seconds: 19 }); T.input.destroy(); T.clock = 100; }, LISTEN_PUB);
    const had = await seen();
    await press("Space", "Enter", "f");
    assert.equal((await seen()) - had, 3, "listenTap: keys");
    await clean("destroyed");
  }
  await context.close();

  // every kind, as it is asked and as it is shown afterwards
  const SHOTLIST = {
    choices: ["key-signature", { modes: ["major"] }, 4, {}, (q) => q.input.options.find((o) => o.id !== q.wanted).id],
    degrees: ["degree-seq", {}, 7, {}, (q) => q.wanted.map((d, i) => (i === 1 ? "7" : d))],
    notes: ["spell-scale", { item: "scale:major:Bb" }, 3, {}, (q) => q.wanted.map((n, i) => (i === 3 ? "E" : n))],
    fretboard: ["fret-find", { item: "fret:5:D" }, 1, { mic: true }, () => ({ string: 5, fret: 7 })],
    piano: ["fret-find", { instrument: "keyboard", item: "fret:keys:F#" }, 1, {}, () => ({ midi: 62 })],
    play: ["echo", {}, 5, {}, () => ({ notes: [62, 63, 60] })],
    "play-mic": ["echo", {}, 5, { mic: true }, () => ({ notes: [62, 63, 60] })],
    tap: ["rhythm-tap", RHYTHM, 1, {}, (q) => q.wanted.map((w, i) => w + (i === 1 ? 0.06 : i === 2 ? -0.06 : 0)).filter((_, i) => i !== 3)],
    sing: ["sing-degree", {}, 6, { mic: true }, () => ({ hz: 190, ms: 800 })],
    singAlong: ["sing-pattern", SEQ, 2, {}, () => ({ notes: [null, null, null, null, null] })],
    columns: ["ref-name", {}, 4, {}, (q) => q.input.options.find((o) => o.id !== q.wanted).id],
    numerals: ["progression-id", {}, 3, {}, (q) => q.wanted.map((w, i) => (i === 1 ? q.input.options.find((o) => o !== w) : w))],
    rhythms: ["rhythm-id", { patterns: ["r02a", "r02b", "r02c"] }, 4, {}, (q) => q.input.options.find((o) => o.id !== q.wanted).id],
    "rhythms-long": ["rhythm-id", { patterns: ["r16a"] }, 2, {}, (q) => q.wanted],
    memory: ["phrase-memory", {}, 4, {}, (q) => q.wanted.map((d, i) => (i === 1 ? "7" : d))],
    twoTaps: ["poly-tap", POLY, 1, {}, (q) => [q.wanted[0].map((t, i) => t + (i === 1 ? 0.05 : 0)), q.wanted[1].slice(1)]],
    "twoTaps-long": ["poly-tap", POLY_LONG, 1, {}, (q) => [q.wanted[0].slice(2), q.wanted[1]]],
  };
  // Inputs whose drills come later: a public part by hand, and what is pressed before the shot.
  const PUBS = {
    chordNames: [NAMES_PUB, ["a", "Shift+B", "m", "c", "#", "m", "d", "e", "f", "#", "m", "g", "#", "o"], [...CHORDS.slice(0, 3), "D", "Eb", "F#m", "G#°"], null],
    shape: [SHAPE_PUB, [], { frets: [5, 6, 3] }, { right: false, frets: [5, 5, 3] }],
    listenTap: [LISTEN_PUB, [], [8, 9.6, 12], HEARD],
  };
  for (const [size, viewport] of [["360", { width: 360, height: 800 }], ["1440", { width: 1440, height: 900 }]]) {
    for (const [theme, name] of [["dark", "night"], ["light", "paper"]]) {
      const { page, context, clean } = await open(viewport, theme);
      for (const [kind, [id, params, seed, opts, answer]] of Object.entries(SHOTLIST)) {
        await page.evaluate((a) => T.mount(...a), [id, params, seed, opts]);
        const q = await page.evaluate(() => T.q);
        const shot = async (state) => {
          await clean(`${kind} ${state} ${name} ${size}`);
          const small = await page.$$eval(".input button", (all) => all.map((b) => [b, b.getBoundingClientRect()])
            .filter(([b, r]) => r.width > 0 && (r.height < 43.5 || r.width < (b.classList.contains("draw-hit") ? 24 : 43.5))).map(([b, r]) => `${b.className} ${b.textContent} ${r.width}x${r.height}`));
          assert.deepEqual(small, [], `${kind}: small targets`);
          await page.locator("#view").screenshot({ path: path.join(SHOTS, `input-${kind}-${size}-${name}${state === "after" ? "-revealed" : ""}.png`) });
        };
        await shot("before");
        await page.evaluate((g) => T.reveal(g), answer(q));
        await shot("after");
      }
      for (const [kind, [pub, typed, given, result]] of Object.entries(PUBS)) {
        await page.evaluate((p) => T.mountPub(p), pub);
        for (const k of typed) await page.keyboard.press(k);
        if (kind === "shape") for (const [s, f] of [[3, 5], [2, 6], [1, 3]]) await page.locator(`.input .draw-hit[data-string="${s}"][data-place="${f}"]`).click();
        const shot = async (state) => {
          await clean(`${kind} ${state} ${name} ${size}`);
          await page.locator("#view").screenshot({ path: path.join(SHOTS, `input-${kind}-${size}-${name}${state === "after" ? "-revealed" : ""}.png`) });
        };
        await shot("before");
        await page.evaluate(({ given, result }) => T.input.reveal({ wanted: null, given, result }), { given, result: result ?? marked(given) });
        await shot("after");
      }
      await context.close();
    }
  }
  console.log(`inputs check passed (${design ? "shared design" : "offline fallback"})`);
} finally {
  await browser.close();
  server.close();
}
