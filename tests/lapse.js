/* Browser helpers for whole sessions: a time-lapse, in which every clock in the page runs many
 * times faster, sound included, and a student who answers from inside the page. The page never
 * shows an answer, so the test server's copy of run.js is changed to hand the question over. */

/** Runs in the page before anything else. */
export function lapse(speed) {
  const now0 = performance.now.bind(performance), date0 = Date.now(), t0 = now0(), RealDate = Date;
  let ahead = 0;
  const fast = (t) => t0 + (t - t0) * speed + ahead;
  window.__jump = (ms) => { ahead += ms; };
  window.__skip = 0; // extra milliseconds, to jump a day
  performance.now = () => fast(now0());
  window.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(Date.now()); } static now() { return date0 + fast(now0()) - t0 + window.__skip; } };
  const st = window.setTimeout.bind(window), si = window.setInterval.bind(window);
  window.__later = st;
  window.setTimeout = (fn, ms = 0, ...a) => st(fn, ms / speed, ...a);
  window.setInterval = (fn, ms = 0, ...a) => si(fn, Math.max(4, ms / speed), ...a);
  const stamp = Object.getOwnPropertyDescriptor(Event.prototype, "timeStamp").get;
  Object.defineProperty(Event.prototype, "timeStamp", { get() { return fast(stamp.call(this)); } });
  // The one-sample silence that wakes a phone's audio doesn't count as started.
  // A sound card with nothing behind it, on the same fast clock.
  window.__started = [];
  const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} });
  const node = (more) => ({ connect() {}, disconnect() {}, ...more });
  const zero = fast(now0());
  window.AudioContext = class {
    state = "running"; sampleRate = 8000; destination = node(); baseLatency = 0;
    get currentTime() { return (fast(now0()) - zero) / 1000; }
    getOutputTimestamp() { return { contextTime: this.currentTime, performanceTime: performance.now() }; }
    resume() { return Promise.resolve(); }
    createGain() { return node({ gain: param() }); }
    createDynamicsCompressor() { return node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }); }
    createBuffer(c, length, rate) { const data = new Float32Array(1); return { length, duration: length / rate, getChannelData: () => ({ set() {}, ...data }) }; }
    createBufferSource() { return node({ playbackRate: param(), start(at) { if (this.buffer.length > 1) window.__started.push(at); }, stop() {}, onended: null }); }
  };
}

/** Serves run.js with one line more, which only the test can see the effect of. */
export const expose = (page) => page.route("**/js/lib/session/run.js", async (route) => {
  const got = await route.fetch(), text = await got.text();
  const body = text.replace("begin(at) { ", "begin(at) { window.__question = question; window.__begun = at; ");
  if (body === text) throw new Error("run.js has changed: begin(at) isn't where the test looks for it");
  await route.fulfill({ response: got, body });
});

/** Runs in the page: window.__student finds keys and the pedal, and answers any kind of question. */
export async function answerer() {
  const wait = (ms) => new Promise((r) => (window.__later ?? setTimeout)(r, ms));
  const { midi, pitchClass } = await import(new URL("js/lib/note.js", document.baseURI));
  const SEC = 1000, OPEN = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
  const screen = () => [...document.querySelectorAll(".in")].find((el) => !el.hidden);
  const ready = (b) => b.offsetParent && !b.disabled && b.getAttribute("aria-disabled") !== "true";
  const all = (sel) => [...screen().querySelectorAll(sel)];
  const text = (b) => { const moment = b.querySelector(".in-a-moment"); return (moment ? b.textContent.replace(moment.textContent, "") : b.textContent).trim(); };
  const find = (want) => all("button, a").find((b) => ready(b) && (typeof want === "string" ? text(b) === want : want.test(text(b))));
  const press = (want) => { const b = find(want); if (b) b.click(); return !!b; };
  const pedal = () => screen().querySelector(".pedal"), title = () => screen().querySelector("h1")?.textContent ?? "";
  const key = (k) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  const on = (name, value) => { const b = screen().querySelector(`.beds [data-${name}="${CSS.escape(value)}"]`); if (!b) throw new Error(`no key with ${name} ${value}`); b.click(); };
  const at = () => (performance.now() - window.__begun) / SEC;
  const spell = (n) => { key(n[0] === "B" ? "B" : n[0].toLowerCase()); for (const c of n.slice(1)) key(c); };
  /** The pitch class of a place on the neck or a piano key. */
  const pitchOf = (b) => (b.dataset.midi ? +b.dataset.midi % 12 : (OPEN[b.dataset.string] + +b.dataset.place) % 12);
  /** The pedal takes no notice for a moment after its words change, so press until it does. */
  const through = (label) => () => { press(label); return !pedal() || text(pedal()) !== label; }, check = through("Check");

  const answers = {
    choices(q, right) { on("choice", q.input.options.find((o) => (o.id === q.wanted || !!q.jobs?.includes(o.id)) === right).id); },
    numerals(q, right) { for (const n of q.wanted) on("key", right ? n : q.input.options.find((o) => o !== n)); return check; },
    chordNames(q, right) {
      for (const c of q.wanted) { const [, name, type] = /^([A-G][b#]*)(.*)$/.exec(c); spell(right ? name : name[0]); if (right ? type : !type) key(type === "m" ? "m" : "o"); }
      return check;
    },
    shape(q, right) { q.wanted.frets.forEach((f, i) => screen().querySelector(`.neck button[data-string="${3 - i}"][data-place="${right || i ? f : (f + 1) % 12}"]`).click()); return check; },
    async chart(q, right) {
      for (const [i, bar] of q.wanted.entries()) for (const part of q.parts) {
        press(new RegExp(`^(Bar )?${i + 1}$`));
        screen().querySelector(`.bars [data-bar="${i}"][data-part="${part}"]`).click();
        for (const v of right ? bar[part] : bar[part].map(() => (part === "chords" ? (q.input.mode === "minor" ? "iv" : "ii") : "7"))) {
          if (part === "chords") on("key", v); else { on("key", v.at(-1)); for (const a of v.slice(0, -1)) on("key", a); }
        }
      }
      return check;
    },
    degrees(q, right) { for (const d of right ? [q.wanted].flat() : [q.wanted].flat().map((d) => q.input.options.find((o) => o !== d))) on("key", d); return q.input.count ? check : null; },
    notes(q, right) { for (const n of [q.wanted].flat()) spell(right ? n : n[0] === "A" ? "B" : "A"); return q.input.count > 1 || q.input.accidentals ? check : null; },
    sections(q, right) { for (const { start, letter } of right ? q.wanted.slice(1) : [{ start: 1, letter: "B" }]) { screen().querySelector(`.barmap [data-bar="${start}"]`).click(); on("key", letter); } return check; },
    async explain(q, right) {
      if (q.input.ask === "point") { press(right ? "Yes, I could show it" : "Not yet"); return null; }
      for (let i = 0; i < 400 && !all('input[type="checkbox"]').length; i++) { press("Compare"); await wait(4); }
      if (right) for (const t of all('input[type="checkbox"]')) t.click();
      return through("Done");
    },
    sing: (q, right) => () => { press("I’ve sung it"); return press(right ? "Matched" : "Far off"); },
    singAlong: (q, right) => () => press(right ? "Matched" : "Far off"),
    async tapping(q, right) {
      // A frame is half a second at this speed, so each tap carries the moment it is meant for.
      // The app reads that moment, so that a busy page doesn't make anyone look late.
      const { kind } = q.input, hands = kind === "twoTaps" ? q.wanted.map((list, i) => list.map((w) => [w, "fj"[i]])).flat().sort((a, b) => a[0] - b[0])
        : kind === "tap" ? q.wanted.map((w) => [w, " "]) : right === q.wanted.length > 0 ? (q.wanted.length ? q.wanted : [{ from: 1 }]).map((r) => [r.from + 0.4, " "]) : [];
      for (const [w, k] of right || kind === "listenTap" ? hands : hands.filter((_, i) => i % 2)) {
        while (at() < w - 0.4) await wait(1);
        const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
        Object.defineProperty(e, "timeStamp", { value: window.__begun + w * SEC });
        (document.activeElement ?? document.body).dispatchEvent(e);
      }
      return null;
    },
    async places(q, right) {
      press(/^Use the (fretboard|piano)$/);
      for (const w of q.input.kind === "play" ? q.melody.map((e) => midi(e.notes[0]) % 12) : [pitchClass(q.wanted)]) {
        all(".neck button:not([aria-hidden]), .piano button").find((c) => ready(c) && pitchOf(c) === (right ? w : (w + 1) % 12)).click();
        await wait(1);
      }
      return q.input.kind === "play" ? check : null;
    },
  };
  /** Answers the question on the screen, once the sound is over, and waits until it's marked. */
  async function answer(q, right) {
    const { kind } = q.input, taps = ["tap", "twoTaps", "listenTap"].includes(kind);
    if (!taps) while (q.sound && (!window.__begun || at() < (["singAlong", "chart"].includes(kind) ? 0 : Math.max(q.sound.seconds, q.input.waitSec ?? 0) + 0.12))) await wait(2);
    // Played with its answer, there is nothing to answer.
    for (let i = 0; i < 20; i++) { if (pedal() && text(pedal()) === "Next") return; await wait(1); }
    // Some keys stay shut until a silence is over.
    for (let i = 0; i < 500 && screen().querySelector(".beds [data-answer]:disabled"); i++) await wait(2);
    const then = await (taps ? answers.tapping : ["fretboard", "piano", "play"].includes(kind) ? answers.places : answers[kind])(q, right);
    if (then) for (let i = 0; i < 4000 && !then(); i++) await wait(4);
  }
  return (window.__student = { wait, screen, find, press, pedal, title, text, key, at, answer, ready });
}

/**
 * Plays one session from inside the page until it is over.
 * skill: how often it answers right. full: does every block; otherwise skips all but Main (or Song),
 * and cuts a mixed day short. Needs answerer() first.
 */
export async function student({ skill = 1, full = false, until = "end" }) {
  const { wait, screen, find, press, pedal, title, text, answer } = window.__student;
  const log = []; let asked = null, idle = 0, marked = 0, part = "", seen = "";
  const SIDE = ["Cold note", "Recall", "Ear", "Rhythm", "Play and write", "Write", "Quiz", "Exit"];
  for (let guard = 0; guard < 60000; guard++) {
    await wait(4);
    if (!location.hash.startsWith("#/session")) return { log, ended: false, gone: location.hash };
    const name = screen().querySelector(".strip [data-now], .strip .sr-only") && [...screen().querySelectorAll(".strip .sr-only")].map((el) => el.textContent).find((t) => t.endsWith(", now"))?.slice(0, -5);
    if (name) part = name;
    if (title() === "Done for now") return { log, ended: true };
    if (until !== "end" && part === until) return { log, ended: false };
    // The day's cold note, at the start or past midnight in the middle of whatever is going on.
    if (press("Skip today")) { log.push("cold"); await wait(20); continue; }
    const main = !SIDE.includes(part);
    if (!full && !main && part && screen().querySelector('[aria-label="Pause"]')) {
      screen().querySelector('[aria-label="Pause"]').click();
      await wait(4);
      if (!press("Skip this part")) return { log, stuck: `no way past ${part}` };
      log.push(`skip ${part}`);
      await wait(8);
      continue;
    }
    const q = window.__question, input = screen().querySelector(".input, .input-keys, .writing");
    if (q && input && asked !== q) {
      asked = q;
      log.push(q.drillId);
      try { await answer(q, Math.random() < skill); } catch (e) { return { log, stuck: `${q.drillId}: ${e.message}`, screen: screen().innerText.slice(0, 300) }; }
      idle = 0;
      continue;
    }
    const go = pedal(), label = go && text(go);
    // Enough of a mixed day: its time runs out while an answer is on the page. Tests show none.
    if (!full && main && /^(Right|Not this time|Right sound)/.test(title()) && title() !== seen && ++marked === 4) window.__jump(36e5);
    seen = title();
    if (press("Finish without a card") || press("Knew it")) { idle = 0; continue; }
    const typed = screen().querySelector('[aria-label="Your answer"]');
    if (typed && label === "Check") { typed.value = "C"; typed.dispatchEvent(new Event("input", { bubbles: true })); go.click(); idle = 0; continue; }
    if (label && !["Hear it again", "Check", "Stop", "Play it now"].includes(label)) { go.click(); idle = 0; continue; }
    if (++idle > 4000) return { log, stuck: screen().innerText.slice(0, 600), now: { drill: q?.drillId, asked: asked === q, part, label } };
  }
  return { log, stuck: "too long" };
}
