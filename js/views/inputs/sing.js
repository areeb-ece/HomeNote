// Sing a number against the key.
import { h } from "../../ui.js";
import { createInput, button, status, selfMark, micLevel, markOn, markKey } from "./shared.js";
import { createTracker } from "../../lib/listen/track.js";

const PATIENCE = 6, TAIL = 0.25;
const WEAK = "I can't hear you clearly. Try again nearer the mic, or mark yourself.";

/** Without a mic: hear the answer after singing, then say how close it was. */
export function byEar(input, env, box, played = false) {
  const ask = () => {
    box.replaceChildren(selfMark((given) => input.done(given)));
    box.querySelector("button")?.focus({ preventScroll: true });
  };
  if (played) return ask();
  const go = button("I've sung it. Play the answer", async () => {
    go.setAttribute("aria-disabled", "true");
    // whether or not it could be played, the person can still say how they did
    try { await env.hearAnswer(); } finally { if (!input.locked) ask(); }
  }, { cls: "answer-key" });
  box.replaceChildren(go);
}
export function selfKeys(input) {
  input.keys((e) => {
    const b = /^[1-3]$/.test(e.key) && input.el.querySelectorAll("[data-self]")[+e.key - 1];
    if (b) b.click();
    return !!b;
  });
}
export function revealSelf(input, given, result) {
  const b = input.el.querySelector(`[data-self="${given?.self}"]`);
  if (b) markKey(b, !!result?.right, result?.right ? "your answer, right" : "your answer, not matched");
}

export function sing(pub, env) {
  const input = createInput(env, "sing");
  const box = h("div", { class: "input-body" }), verdict = h("p", { class: "input-verdict", role: "status" });
  input.el.append(box, verdict);
  selfKeys(input);
  let soundEnd = Infinity, tracker = createTracker(), since = null, stop = null, stopWatch = null, level = null;

  function quit() {
    stop?.();
    stopWatch?.();
    level?.destroy();
    level?.remove();
    stop = stopWatch = level = null;
  }
  input.onLock(quit);
  input.onDestroy(quit);

  function listen() {
    const said = status("Wait for the sound.");
    level = micLevel(env.mic);
    box.replaceChildren(said, level);
    const weak = () => {
      quit();
      said.say(WEAK);
      const answer = h("div", { class: "input-body" });
      box.replaceChildren(said, button("Try again", () => { tracker = createTracker(); since = null; listen(); }), answer);
      byEar(input, env, answer);
    };
    stopWatch = input.every(500, () => { if (env.mic.isOpen === false) weak(); });
    stop = input.listen((frame) => {
      if (frame.t < soundEnd + TAIL) return;
      since ??= frame.t;
      tracker.push({ ...frame, t: frame.t * 1000 });
      const now = tracker.state();
      if (now.status === "held") return input.done({ hz: now.hz, ms: now.ms });
      if (now.status === "moving") since = frame.t;
      if (frame.t - since >= PATIENCE) return weak();
      said.say(now.status === "moving" ? "Steady. Hold it." : "Sing and hold it.");
    });
  }

  if (env.mic) listen(); else byEar(input, env, box);
  return {
    input,
    start(handle) {
      soundEnd = handle ? handle.startTime + handle.seconds : -Infinity;
      tracker = createTracker();
      since = null;
    },
    reveal({ given, result }) {
      input.lock();
      if (given?.self) return revealSelf(input, given, result);
      if (!given) return;
      const cents = result?.cents;
      const how = result?.right ? "Matched" : cents == null ? "Not matched" : `${Math.abs(cents)} cents ${cents > 0 ? "high" : "low"}`;
      box.replaceChildren();
      verdict.textContent = how;
      markOn(verdict, !!result?.right);
    },
  };
}
