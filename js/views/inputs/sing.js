// Sing a number against the key. With a microphone it is heard; without, you hear the answer
// afterwards and say how close you were.
import { createInput, selfKeys, micLevel, silence } from "./shared.js";
import { createTracker } from "../../lib/listen/track.js";

const PATIENCE = 6, TAIL = 0.25;

/** Hear the answer after singing, then the three marks. */
export function byEar(input, env, { played = false } = {}) {
  const mark = () => { if (input.locked) return; input.beds.replaceChildren(selfKeys((given) => input.done(given))); input.pedal = null; env.restage(null, "How close were you?"); input.changed(); };
  if (played) { mark(); return; }
  input.beds.replaceChildren();
  input.pedal = { label: "I’ve sung it", go: true, run: async () => {
    input.pedal = { label: "Hear it again", run: () => env.hearAnswer() };
    mark();
    // Whether or not it could be played, the person can still say how they did.
    await env.hearAnswer();
  } };
  input.changed();
}
export const numberMarks = (input) => input.keys((e) => {
  const b = /^[1-3]$/.test(e.key) && input.beds.querySelectorAll("[data-self]")[+e.key - 1];
  if (b) b.click();
  return !!b;
});
/** Listening has stopped without an answer: what to do next. why: "silent" or "unclear". */
export const unheard = (input, env, why, again) => env.mute(why, { again, self: () => byEar(input, env) });

export function sing(pub, env) {
  const input = createInput(env, "sing");
  numberMarks(input);
  let soundEnd = Infinity, offs = [];
  const quit = () => { for (const off of offs.splice(0)) off(); input.stage.replaceChildren(); };
  input.onLock(quit);
  input.onDestroy(quit);

  function listen() {
    quit();
    let tracker = createTracker(), since = null;
    const level = micLevel(env.mic), from = () => (soundEnd === Infinity ? undefined : soundEnd + TAIL);
    const weak = (why) => { quit(); unheard(input, env, why, listen); };
    input.stage.append(level);
    input.beds.replaceChildren();
    input.pedal = { label: "I’ll mark it myself", run: () => { quit(); byEar(input, env); } };
    offs.push(level.destroy, silence(env.mic, () => weak("silent"), from), input.every(500, () => { if (env.mic.isOpen === false) weak("silent"); }), input.listen((frame) => {
      if (!(frame.t >= soundEnd + TAIL)) return;
      since ??= frame.t;
      tracker.push({ ...frame, t: frame.t * 1000 });
      const now = tracker.state();
      if (now.status === "held") { input.done({ hz: now.hz, ms: now.ms }); return; }
      if (now.status === "moving") since = frame.t;
      if (frame.t - since >= PATIENCE) weak("unclear");
    }));
    input.changed();
  }
  if (env.mic) listen(); else byEar(input, env);
  return {
    input,
    start(handle) { soundEnd = handle ? handle.startTime + handle.seconds : -Infinity; },
    reveal({ given, result }) {
      const cents = result?.cents;
      return given?.self || cents == null || Math.abs(cents) < 1 ? {} : { small: `${Math.abs(cents)} cents ${cents > 0 ? "high" : "low"}.` };
    },
  };
}
