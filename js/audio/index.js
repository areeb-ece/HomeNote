// The app's one object for sound. Views use this and nothing else in js/audio/: pitched sound
// only gets out through here, past the cold check.

import * as synth from "../lib/synth/render.js";
import { createAudio } from "./context.js";
import { createGate } from "./gate.js";
import { createBank } from "./bank.js";
import { createPlayer, isPitched } from "./player.js";
import { createMic } from "./mic.js";

const KEY = Symbol("pitched");
const NO_AUDIO = "This browser can't play sound, so open Home Note in a current browser.";
const BLOCKED = "The browser is holding the sound back, so press play again.";
const LOST = "The microphone was disconnected. Answer by hand, or open it again in Settings.";
const SOON = 1; // seconds of a piece rendered before it starts; the rest follows

/**
 * @param {{ store: object, ask: () => Promise<"done"|"skip"|"cancel">, onProblem?: (message: string) => void,
 *   AudioContextClass?: Function, render?: object, now?: () => number, timers?: object, doc?: Document,
 *   perf?: { now(): number } }} opts
 */
export function createSound({ store, ask, onProblem = () => {}, AudioContextClass, render = synth, now = Date.now, timers, doc, perf }) {
  const audio = createAudio({ AudioContextClass });
  const gate = createGate({ store, now, ask });
  const bank = createBank({ audio, render });
  const player = createPlayer({ audio, bank, key: KEY, onPitched: gate.note, timers, doc, perf });
  const mic = createMic({ audio, onLost: (why) => { if (why === "ended") onProblem(LOST); } });
  let generation = 0, turn = 0;

  // Has to be called straight from the press: it unlocks before anything is awaited.
  function press() {
    const unlocked = audio.unlock();
    if (!audio.available) onProblem(NO_AUDIO);
    return unlocked;
  }

  // Waits for the gate and the sound card. False when refused, blocked or cancelled meanwhile.
  async function ready(unlocked, pitched, stale) {
    if (!audio.available) return false;
    if (pitched && !(await gate.allow())) return false;
    if (stale()) return false;
    // The question may have taken minutes, long enough for a phone to suspend the sound.
    if (!(await unlocked) || audio.context.state !== "running") {
      if (!(await audio.unlock())) { if (!stale()) onProblem(BLOCKED); return false; }
    }
    return !stale();
  }

  return {
    async play(events, opts = {}) {
      const unlocked = press(), was = generation, mine = opts.main === false ? 0 : ++turn;
      const stale = () => was !== generation || (mine !== 0 && mine !== turn);
      if (!(await ready(unlocked, isPitched(events), stale))) return null;
      await bank.prepare(events.filter((e) => e.t < SOON), opts.sound, () => !stale());
      if (stale()) return null;
      const handle = player.play(events, opts, KEY);
      bank.prepare(events, opts.sound, () => !stale()).catch(console.error);
      return handle;
    },
    /**
     * The true note of a cold check, the one pitch allowed before the check is kept: marking
     * yourself needs it. Only the check itself calls this, once the person has sung.
     */
    async revealCold(note, seconds, { onEnd } = {}) {
      const unlocked = press(), was = generation;
      if (!(await unlocked) || was !== generation) { if (was === generation) onProblem(BLOCKED); return null; }
      return player.play([{ t: 0, dur: seconds, notes: [note], sound: "keys" }], { onEnd }, KEY);
    },
    async drone(notes, opts = {}) {
      const unlocked = press(), was = generation;
      if (!(await ready(unlocked, true, () => was !== generation))) return null;
      return player.drone(notes, opts, KEY);
    },
    metronome(opts) { press(); return audio.available ? player.metronome(opts) : null; },
    noise(seconds, opts) { press(); return audio.available ? player.noise(seconds, opts) : null; },
    /**
     * For sound that isn't made here, such as the person's own recording: the same door, straight
     * from the press. Call heard() while it plays, so the cold check knows about it.
     * @returns {Promise<boolean>} whether it may play
     */
    async outside() {
      press();
      generation++;
      player.stopAll();
      const was = generation;
      return (await gate.allow()) && was === generation;
    },
    heard: gate.note,
    /** Silence now, and drop whatever was still waiting to start. */
    stopAll() { generation++; player.stopAll(); },
    /** Render ahead. Does nothing before the first press, when there is no sound card yet. */
    prepare: (events, { sound } = {}) => bank.prepare(events, sound),
    subscribe: player.subscribe,
    now: () => audio.context?.currentTime ?? 0,
    unlock: audio.unlock,
    toAudioTime: (ms) => (audio.context ? player.performanceToAudio(ms) : null),
    toPerformanceTime: (t) => (audio.context ? player.audioTimeToPerformance(t) : null),
    sounds: render.SOUNDS,
    mic,
  };
}
