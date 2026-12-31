// Play a phrase back: into the mic, or on the fretboard or piano on screen.
import { h, block, clear } from "../../ui.js";
import { createInput, button, status, srOnly, micLevel, toMidi } from "./shared.js";
import { entry, slotRow } from "./slots.js";
import { necks, keyboards } from "./neck.js";
import { midiAt } from "../../lib/guitar.js";
import { createOnsets, notesFrom } from "../../lib/listen/onset.js";
import { detectPitch } from "../../lib/listen/pitch.js";

const SETTLE = 1.2; // seconds of nothing new before a full phrase is taken as finished
const PATIENCE = 6; // seconds without a note before saying it can't be heard
const TAIL = 0.25; // the app's own sound dying away
const RATES = [8000, 16000, 22050, 32000, 44100, 48000, 88200, 96000];
const UNHEARD = "I couldn't hear that clearly. Start again nearer the mic, or use the screen.";
const NOTHING = "Nothing heard yet. Play nearer the mic, or use the screen.";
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

export function play(pub, env) {
  const input = createInput(env, "play"), { count } = pub.input;
  const guitar = env.settings.instrument !== "keyboard";
  const body = h("div", { class: "input-body" });
  input.el.append(body);
  let screen = !env.mic, soundEnd = Infinity, parts = null;

  function onScreen() {
    const box = entry(input, count, "Notes you've played", (list) => input.done({ notes: list }));
    const pick = ({ note, midi, string, fret }) => {
      if (box.list.length >= count) return;
      env.sound.play([{ t: 0, dur: 0.6, notes: [note] }], { main: false, sound: "keys" });
      box.push(midi ?? midiAt(string, fret));
    };
    // the boxes count notes; they don't name them
    const fill = box.row.fill;
    box.row.fill = (list) => { fill(list); for (const li of box.row.children) if (li.hasAttribute("data-filled")) li.replaceChildren(h("span", { class: "input-dot" }), srOnly("note played")); };
    box.row.fill(box.list);
    const board = guitar ? necks(input, { maxFret: 5, leftHanded: env.settings.leftHanded, pick }) : keyboards(input, { octaves: 2, pick });
    body.append(box.row, board, box.actions);
    parts = { key: (e) => box.key(e), row: box.row };
  }

  function byMic() {
    const row = slotRow(count, "Notes heard");
    const said = status("Wait for the phrase.");
    const level = micLevel(env.mic);
    let take, lastNew = null, heardCount = 0, stop = null;
    const again = button("Start again", () => { reset(); });
    const enough = button("That's it", () => finish(true), { cls: "sd-btn sd-primary" });
    function paint(n) {
      [...row.children].forEach((li, i) => {
        li.toggleAttribute("data-filled", i < n);
        li.toggleAttribute("data-next", i === n);
        li.replaceChildren(i < n ? h("span", { class: "input-dot" }) : "", srOnly(i < n ? "note heard" : "empty"));
      });
      block(enough, n ? "" : "Nothing heard yet");
      block(again, n ? "" : "Nothing to clear");
    }
    function reset() {
      take = transcriber();
      lastNew = null;
      heardCount = 0;
      paint(0);
      said.say("Your turn. Play it back.");
    }
    function finish(asked) {
      const { notes, attempts } = take.read();
      // fewer notes than strikes means some were too faint or muddy to name
      if (notes.length < count && attempts > notes.length) { if (asked) said.say(UNHEARD); return; }
      if (!notes.length) return;
      input.done({ notes: notes.map((n) => toMidi(n.hz)) });
    }
    take = transcriber();
    paint(0);
    let waited = true;
    stop = input.listen((frame) => {
      if (frame.t < soundEnd + TAIL) { waited = true; return; }
      if (waited) { waited = false; lastNew = frame.t; if (!heardCount) said.say("Your turn. Play it back."); }
      take.push(frame);
      const { notes } = take.read();
      const n = Math.min(notes.length, count);
      if (notes.length !== heardCount) { heardCount = notes.length; lastNew = frame.t; paint(n); if (n) said.say(`${n} of ${count} heard.`); }
      if (notes.length >= count && frame.t - lastNew >= SETTLE) finish(false);
      else if (notes.length < count && frame.t - lastNew >= PATIENCE) {
        // thinking between notes is fine; only say something when a note got lost or none came
        const { attempts } = take.read();
        if (attempts > notes.length) said.say(UNHEARD); else if (!notes.length) said.say(NOTHING);
      }
    });
    body.append(row, level, said, h("div", { class: "actions input-actions" }, again, enough));
    const off = () => { stop(); level.destroy(); };
    input.onDestroy(off);
    parts = { key: () => false, row, off };
  }

  function build() {
    parts?.off?.();
    clear(body);
    if (screen) onScreen(); else byMic();
    if (env.mic) {
      const what = guitar ? "fretboard" : "piano";
      body.append(button(screen ? "Use the mic" : `Use the ${what} on screen`, () => { screen = !screen; build(); }, { cls: "sd-btn sd-ghost input-swap" }));
    }
  }

  input.onLock(() => {
    parts?.off?.();
    // the neck or keys stay to be read; what was only for listening goes
    for (const el of body.querySelectorAll(screen ? ".input-swap" : ".input-swap, .meter, .input-status, .input-actions")) el.remove();
  });
  input.keys((e) => parts?.key(e) ?? false);
  build();
  return {
    input,
    start(handle) {
      soundEnd = handle ? handle.startTime + handle.seconds : -Infinity;
    },
    reveal({ given, result }) {
      input.lock();
      if (!result?.notes) return;
      // the phrase as numbers: what was played, and what it should have been where it differs
      const row = slotRow(result.notes.length, "Your phrase");
      row.mark(result.notes);
      if (parts?.row) parts.row.replaceWith(row); else body.prepend(row);
    },
  };
}
