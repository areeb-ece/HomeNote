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

/**
 * Plays one session from inside the page until it is over.
 * skill: how often it answers right. full: does every block; otherwise skips all but Main (or Song),
 * and cuts a mixed day short.
 */
export async function student({ skill = 1, full = false, until = "end" }) {
  const wait = (ms) => new Promise((r) => window.__later(r, ms));
  const find = (text) => [...document.querySelectorAll("#view button, dialog[open] button")].find((b) => b.offsetParent && !b.disabled && b.getAttribute("aria-disabled") !== "true" && (typeof text === "string" ? b.textContent.trim() === text : text.test(b.textContent.trim())));
  const press = (text) => { const b = find(text); if (b) b.click(); return !!b; };
  const key = (k) => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  const log = []; let asked = null, idle = 0, marked = 0;
  const { midi, pitchClass } = await import(new URL("js/lib/note.js", document.baseURI)), { sayNumeral } = await import(new URL("js/lib/numeral.js", document.baseURI));
  const at = () => (performance.now() - window.__begun) / 1000, OPEN = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };
  /** The pitch class of a place on the neck or a key, from what it says to a screen reader. */
  const pitchOf = (b) => { const m = /string (\d), (?:fret (\d+)|.*open.*)/i.exec(b.getAttribute("aria-label") ?? ""); return m ? (OPEN[m[1]] + +(m[2] ?? 0)) % 12 : null; };

  const answers = {
    choices(q, right) { const ok = (o) => o.id === q.wanted || !!q.jobs?.includes(o.id), at = q.input.options.findIndex((o) => ok(o) === right); document.querySelectorAll(".input button")[at].click(); },
    numerals(q, right) {
      const keys = [...document.querySelectorAll(".input-keypad button")], keyOf = (n) => keys.find((b) => [...b.querySelectorAll(".sr-only")].at(-1).textContent === sayNumeral(n));
      for (const n of q.wanted) (right ? keyOf(n) : keys.find((b) => b !== keyOf(n))).click();
      return () => press("Check");
    },
    chordNames(q, right) {
      for (const c of q.wanted) { const [, letter, acc, type] = /^([A-G])([b#]*)(.*)$/.exec(c); key(letter === "B" ? "B" : letter.toLowerCase()); if (right) { for (const a of acc) key(a); if (type) key(type === "m" ? "m" : "o"); } else key(type ? "m" : "o"); }
      return () => press("Check");
    },
    shape(q, right) {
      q.wanted.frets.forEach((f, i) => document.querySelector(`.input [data-string="${3 - i}"][data-place="${right || i ? f : (f + 1) % 12}"]`).click());
      return () => press("Check");
    },
    chart(q, right) {
      q.wanted.forEach((bar, i) => { for (const part of q.parts) {
        document.querySelector(`.input [data-bar="${i}"][data-part="${part}"]`).click();
        for (const v of right ? bar[part] : bar[part].map(() => (part === "chords" ? "ii" : "7"))) {
          const on = (n) => document.querySelector(`.input .chart-keys [data-key="${CSS.escape(n)}"]`), acc = part === "chords" ? "" : /^[b#]*/.exec(v)[0], plain = v.slice(acc.length);
          if (part === "chords" && !on(plain.split("@")[0])) document.querySelector(".input [data-more]")?.click();
          (on(plain.split("@")[0]) ?? on("ii") ?? on("iv")).click();
          for (const a of acc) on(a).click();
        }
      } });
      return () => press("Check");
    },
    degrees(q, right) {
      const list = [q.wanted].flat(), out = right ? list : list.map((d) => q.input.options.find((o) => o !== d));
      for (const d of out) for (const c of d) key(c);
      if (q.input.count) return () => press("Check");
      return null;
    },
    notes(q, right) {
      const list = [q.wanted].flat(), out = right ? list : list.map((n) => (n[0] === "A" ? "B" : "A"));
      for (const n of out) { key(n[0] === "B" ? "B" : n[0].toLowerCase()); for (const c of n.slice(1)) key(c); }
      return () => press("Check");
    },
    sections(q, right) {
      for (const { start } of right ? q.wanted.slice(1) : [{ start: 1 }]) document.querySelector(`.input [data-bar="${start}"]`).click();
      if (right) q.wanted.forEach((s, i) => { [...document.querySelectorAll(".input .form-row")][i].querySelector(`[data-id^="${s.letter}-"]`).click(); });
      return () => press("Check");
    },
    explain(q, right) {
      if (q.show.point) return press(right ? /^Yes/ : "Not yet") && null;
      press("Compare");
      if (right) for (const t of document.querySelectorAll('.input input[type="checkbox"]')) t.click();
      return () => press("Done");
    },
    sing: () => (press(/^I've sung it/), () => press(/^Matched/)),
    singAlong: () => () => press(/^Matched/),
  };
  for (let guard = 0; guard < 60000; guard++) {
    await wait(4);
    const title = document.querySelector("#view h1")?.textContent;
    if (title === "Done for now") return { log, ended: true };
    if (until !== "end" && title === until) return { log, ended: false };
    if (!document.querySelector(".player-bar")) return { log, ended: false, gone: title };
    // Past midnight the new day's cold check is due, in the middle of whatever is going on.
    if (document.querySelector("dialog[open]") && press("Skip today")) { log.push("cold"); await wait(20); continue; }
    if (title === "Cold note") { if (press("Skip today")) { log.push("cold"); } continue; }
    // Of a project day, one part done is enough to count.
    if (!full && !["Main", "Song"].includes(title)) {
      const s = document.querySelector('#view button[aria-label="Skip this part"]');
      if (s?.offsetParent) { s.click(); log.push(`skip ${title}`); continue; }
    }
    const q = window.__question, input = document.querySelector(".input");
    if (q && input && asked !== q) {
      asked = q;
      const right = Math.random() < skill;
      log.push(q.drillId);
      if (["tap", "twoTaps", "listenTap"].includes(q.input.kind)) {
        // A frame is half a second at this speed, so each tap carries the moment it is meant for.
        // The app reads that moment, so that a busy page doesn't make anyone look late.
        const hands = q.input.kind === "twoTaps" ? q.wanted.map((list, i) => list.map((w) => [w, "fj"[i]])).flat().sort((a, b) => a[0] - b[0])
          : q.input.kind === "tap" ? q.wanted.map((w) => [w, " "]) : right === q.wanted.length > 0 ? (q.wanted.length ? q.wanted : [{ from: 1 }]).map((r) => [r.from + 0.4, " "]) : [];
        const taps = right || q.input.kind === "listenTap" ? hands : hands.filter((_, i) => i % 2);
        while (taps.length && at() < taps[0][0] - 0.4) await wait(1);
        for (const [w, k] of taps) {
          const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
          Object.defineProperty(e, "timeStamp", { value: window.__begun + w * 1000 });
          document.activeElement.dispatchEvent(e);
        }
        continue;
      }
      while (q.sound && at() < (["singAlong", "chart"].includes(q.input.kind) ? 0 : q.sound.seconds + 0.12)) await wait(2);
      if (q.input.kind === "fretboard" || q.input.kind === "play") {
        press(/on screen$/);
        const want = q.input.kind === "play" ? q.melody.map((e) => midi(e.notes[0]) % 12) : [pitchClass(q.wanted)];
        const cells = [...input.querySelectorAll("button")].filter((b) => pitchOf(b) !== null);
        window.__cells = cells.slice(0, 9).map((c) => c.getAttribute("aria-label"));
        for (const w of want) { cells.find((c) => pitchOf(c) === (right ? w : (w + 1) % 12))?.click(); await wait(1); }
        await wait(4); press("Check");
        continue;
      }
      // Some keypads stay shut until the silence is over.
      for (let i = 0; i < 500 && input.querySelector(".input-keypad [aria-disabled]"); i++) await wait(2);
      // Played with its answer, there is nothing to answer.
      if (!document.querySelector(".verdict") && find("Next") && !input.querySelector("button:not([aria-disabled])")) continue;
      const then = answers[q.input.kind](q, right);
      if (then) for (let i = 0; i < 4000 && !then(); i++) await wait(4);
      continue;
    }
    // Enough of a mixed day: its time runs out while an answer is on the page. Tests show none.
    if (!full && title === "Main" && document.querySelector(".verdict") && ++marked === 4) window.__jump(36e5);
    if (press("That's all for today") || press("Next") || press("Next note") || press("Start") || press(/^Next: /) || press("Finish the lesson") || press("Done") || press("Finish without a card") || press(/^Show the answer$/) || press("Knew it")) { idle = 0; continue; }
    if (++idle > 4000) return { log, stuck: document.querySelector("#view").innerText.slice(0, 600), cells: window.__cells, now: { drill: window.__question?.drillId, asked: asked === window.__question, since: Math.round(at()), seconds: window.__question?.sound?.seconds, input: document.querySelector(".input")?.outerHTML.slice(0, 500), started: window.__started.length } };
  }
  return { log, stuck: "too long" };
}
