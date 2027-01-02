// Play a phrase back: into the mic, or on the fretboard or piano on screen.
import { h } from "../../ui.js";
import { bed, marked } from "../../keys.js";
import { createInput, answerKey, micLevel, silence, toMidi } from "./shared.js";
import { neck, keyboard } from "./neck.js";
import { midiAt } from "../../lib/guitar.js";
import { createOnsets, notesFrom } from "../../lib/listen/onset.js";
import { detectPitch } from "../../lib/listen/pitch.js";

const SETTLE = 1.2; // seconds of nothing new before a full phrase is taken as finished
const PATIENCE = 6; // seconds without a note before saying it can't be heard
const TAIL = 0.25; // the app's own sound dying away
const RATES = [8000, 16000, 22050, 32000, 44100, 48000, 88200, 96000];
const KEEP = 3000; // frames, about a minute

/**
 * Onsets and pitches into notes. The mic's frames don't say their sample rate, so it is worked
 * out from the first pitched one, and the frames before it are replayed.
 */
function transcriber() {
  let onsets = [], frames = [], waiting = [], find = null;
  function begin(rate) {
    find = createOnsets({ sampleRate: rate });
    for (const f of waiting) onsets.push(...find(f.samples, f.t));
    waiting = [];
  }
  return {
    push(frame) {
      const { t, hz, clarity, db, samples } = frame;
      frames.push({ t, hz, clarity, db });
      if (frames.length > KEEP) { frames.shift(); onsets = onsets.filter((o) => o >= frames[0].t); }
      if (find) onsets.push(...find(samples, t));
      else {
        waiting.push({ t, samples: Float32Array.from(samples) });
        if (waiting.length > 100) waiting.shift();
        let rate = frame.sampleRate ?? null;
        const probe = !rate && hz > 0 && clarity >= 0.9 ? detectPitch(samples, 48000).hz : null;
        if (probe) { const about = (48000 * hz) / probe; rate = RATES.reduce((a, b) => (Math.abs(b - about) < Math.abs(a - about) ? b : a)); }
        if (rate) begin(rate);
      }
    },
    /** { notes, attempts }: attempts is how many times something was struck. */
    read: () => ({ notes: notesFrom({ onsets, frames }), attempts: onsets.length }),
  };
}

/** A dot for every note still to come, filled as they arrive. They count; they don't name. */
function dots(count) {
  const el = h("div", { class: "dots", role: "img" });
  el.fill = (n) => { el.setAttribute("aria-label", `${n} of ${count} notes`); el.replaceChildren(...Array.from({ length: count }, (_, i) => h("i", { "data-on": i < n ? "" : null }))); };
  el.fill(0);
  return el;
}

export function play(pub, env) {
  const input = createInput(env, "play"), { count } = pub.input, guitar = env.settings.instrument !== "keyboard", row = dots(count), err = h("p", { class: "err", role: "alert" });
  let screen = !env.mic, soundEnd = Infinity, offs = [], list = [];
  const quit = () => { for (const off of offs.splice(0)) off(); };
  const swap = () => (env.mic ? answerKey(input, screen ? "Use the microphone" : guitar ? "Use the fretboard" : "Use the piano", () => { screen = !screen; build(); }) : null);
  const under = (...keys) => { const all = [...keys, env.replayKey?.(), swap()].filter(Boolean); return bed(all.length, all, "row2"); };

  function onScreen() {
    list = [];
    row.fill(0);
    const pick = ({ note, midi, string, fret }) => {
      if (!input.live || list.length >= count) return;
      env.sing(note);
      list.push(midi ?? midiAt(string, fret));
      err.textContent = "";
      row.fill(list.length);
    };
    const undo = answerKey(input, "Undo", () => { list.pop(); row.fill(list.length); });
    input.beds.replaceChildren(guitar ? neck({ maxFret: 5, leftHanded: env.settings.leftHanded, pick }) : keyboard({ octaves: 2, pick }), under(undo));
    input.stage.replaceChildren(row);
    input.pedal = { label: "Check", go: true, run() { const left = count - list.length; if (left) err.textContent = `${left} more ${left === 1 ? "note" : "notes"} to play.`; else input.done({ notes: [...list] }); } };
    input.keyBack = () => { list.pop(); row.fill(list.length); };
  }

  function byMic() {
    const level = micLevel(env.mic);
    let take = transcriber(), lastNew = null, heard = 0;
    const from = () => (soundEnd === Infinity ? undefined : soundEnd + TAIL);
    const lost = (why) => { quit(); env.mute(why, { again: build, self: () => { screen = true; build(); }, label: guitar ? "Use the fretboard" : "Use the piano" }); };
    function finish(asked) {
      const { notes, attempts } = take.read();
      // fewer notes than strikes means some were too faint or muddy to name
      if (notes.length < count && attempts > notes.length) { if (asked) lost("unclear"); return; }
      if (!notes.length) { if (asked) err.textContent = "Nothing heard yet. Play nearer the microphone."; return; }
      input.done({ notes: notes.map((n) => toMidi(n.hz)) });
    }
    row.fill(0);
    input.stage.replaceChildren(row, level);
    input.beds.replaceChildren(under(answerKey(input, "Start again", () => { take = transcriber(); heard = 0; lastNew = null; row.fill(0); })));
    input.pedal = { label: "That’s it", go: true, run: () => finish(true) };
    offs.push(level.destroy, silence(env.mic, () => { if (!heard) lost("silent"); }, from), input.listen((frame) => {
      if (!(frame.t >= soundEnd + TAIL)) return;
      lastNew ??= frame.t;
      take.push(frame);
      const { notes, attempts } = take.read(), n = Math.min(notes.length, count);
      if (notes.length !== heard) { heard = notes.length; lastNew = frame.t; err.textContent = ""; row.fill(n); }
      if (notes.length >= count && frame.t - lastNew >= SETTLE) finish(false);
      // thinking between notes is fine; only say something when a note got lost
      else if (notes.length < count && frame.t - lastNew >= PATIENCE && attempts > notes.length) lost("unclear");
    }));
  }
  function build() { quit(); input.keyBack = null; if (screen) onScreen(); else byMic(); input.changed(); }
  input.onLock(quit);
  input.onDestroy(quit);
  input.keys((e) => { if (e.key !== "Backspace" || !input.keyBack) return false; input.keyBack(); return true; });
  build();
  return {
    input, err,
    start(handle) { soundEnd = handle ? handle.startTime + handle.seconds : -Infinity; },
    // the phrase as numbers: what it was, and what was played where it differs
    reveal: ({ result }) => (result?.notes ? { under: marked(result.notes.map((n) => ({ was: n.wanted ?? null, yours: n.given ?? null, right: n.right }))) } : {}),
  };
}
