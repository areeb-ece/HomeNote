// The dictation answer: hear the song in pieces, follow the routine, fill the chart, check it.
import { h, icon, block, isBlocked } from "../../ui.js";
import { say } from "../bits.js";
import { createInput } from "./shared.js";
import { chartEditor } from "../chart-editor.js";

const ROUTINE = [
  ["listen", "Listen three times"], ["beat", "Tap the beat"], ["home", "Hum home"], ["melody", "Melody in numbers"],
  ["bass", "Bass in numbers"], ["chords", "Chords in numerals"], ["instrument", "Then play it on your instrument"],
];

/** The routine as tick boxes. Steps for a line that isn't being written are left out. */
export function routineList(parts, done = [], onChange = () => {}) {
  const ticked = new Set(done);
  return h("fieldset", { class: "sd-fieldset song-routine" }, h("legend", { text: "Routine" }),
    h("div", { class: "song-steps" }, ROUTINE.filter(([id]) => !["bass", "chords"].includes(id) || parts.includes(id)).map(([id, label]) =>
      h("label", { class: "sd-check" }, h("input", { type: "checkbox", value: id, checked: ticked.has(id), on: { change: (e) => {
        if (e.target.checked) ticked.add(id); else ticked.delete(id);
        onChange([...ticked]);
      } } }), h("span", { text: label })))));
}

/** The part of a song's events between two times, slowed to speed (1 is as written). */
export function slice(events, from, to, speed = 1) {
  return events.filter((e) => (e.hit ? e.t >= from - 1e-6 && e.t < to - 1e-6 : e.t < to - 1e-6 && e.t + e.dur > from + 1e-6))
    .map((e) => ({ ...e, t: Math.max(0, e.t - from) / speed, dur: (e.hit ? e.dur : Math.min(e.t + e.dur, to) - Math.max(e.t, from)) / speed }));
}

/**
 * Buttons that play a stretch of the song. playPart(from, to, { speed, onEnd }) resolves to a
 * handle with stop(), or null when the sound was refused.
 */
function playControls(playPart, { bars, barSeconds, current }) {
  let handle = null, turn = 0, playing = null, slow = false, loop = false;
  const off = () => { turn++; handle?.stop(); handle = null; if (playing) set(playing, false); playing = null; };
  function set(b, on) {
    b.setAttribute("aria-pressed", String(on));
    b.querySelector(".slot")?.replaceChildren(icon(on ? "pause" : "play"));
  }
  async function run(span, button) {
    off();
    const mine = turn;
    playing = button;
    set(button, true);
    const go = async () => {
      const [from, to] = span();
      const got = await playPart(from, to, { speed: slow ? 0.7 : 1, onEnd: () => { if (mine !== turn) return; if (loop) go(); else off(); } });
      if (mine !== turn) { got?.stop(); return; }
      if (got) handle = got; else off();
    };
    await go();
  }
  const span = (first, count) => [first * barSeconds, Math.min(bars, first + count) * barSeconds];
  const play = (label, at) => {
    const b = h("button", { type: "button", class: "sd-btn", "aria-pressed": "false" }, h("span", { class: "slot" }, icon("play")), label);
    b.addEventListener("click", () => (playing === b ? off() : run(at(), b)));
    return b;
  };
  const toggle = (label, flip) => {
    const b = h("button", { type: "button", class: "sd-btn song-toggle", "aria-pressed": "false" }, icon("check"), label);
    b.addEventListener("click", () => b.setAttribute("aria-pressed", String(flip())));
    return b;
  };
  const el = h("div", { class: "song-play", role: "group", "aria-label": "Play the song" },
    play("This bar", () => { const i = current(); return () => span(i, 1); }),
    // the last bar has no next one, so the pair ends on it
    play("These two bars", () => { const i = Math.min(current(), Math.max(0, bars - 2)); return () => span(i, 2); }),
    play("All", () => () => span(0, bars)),
    toggle("Slow (70%)", () => (slow = !slow)), toggle("Loop", () => (loop = !loop)));
  return {
    el,
    stop: off,
    /** The small button on a bar: the same bar again stops it. */
    bar(i, button) { if (playing === button) off(); else run(() => span(i, 1), button); },
  };
}

/**
 * @param {object} pub publicPart(question)
 * @param {object} env as for every input, plus playPart. The Song lab also passes chartValue,
 *   onChart(value), routine and onRoutine(done) so that a half-filled chart is kept.
 */
export function chart(pub, env) {
  const input = createInput(env, "chart"), { parts, bars, sections, mode, barSeconds } = pub.input;
  let editor = null;
  const controls = env.playPart ? playControls(env.playPart, { bars, barSeconds, current: () => editor.bar() }) : null;
  const check = h("button", { type: "button", class: "sd-btn sd-primary", text: "Check" });
  const why = h("p", { class: "input-status", role: "status" });
  const written = (value) => value.some((bar) => parts.some((p) => bar[p].length));
  const sync = (value) => { block(check, written(value) ? "" : "Write something first"); why.textContent = ""; };
  editor = chartEditor({
    bars, sections, parts, mode, value: env.chartValue ?? [],
    onChange: (value) => { sync(value); env.onChart?.(value); },
    playBar: controls && ((i) => controls.bar(i, editor.el.querySelectorAll("[data-play]")[i])),
  });
  check.addEventListener("click", () => {
    if (isBlocked(check)) { why.textContent = check.title + "."; return; }
    input.done(editor.value());
  });
  sync(editor.value());
  const actions = h("div", { class: "actions input-actions" }, check);
  input.el.append(h("p", { class: "lead" }, say(`It is in ${pub.show.key} ${pub.show.mode}.`)), routineList(parts, env.routine, env.onRoutine),
    ...[controls?.el].filter(Boolean), editor.el, why, actions);
  input.onLock(() => editor.lock());
  input.onDestroy(() => { controls?.stop(); editor.destroy(); });
  return {
    input,
    reveal({ result }) {
      input.lock();
      editor.mark(result);
      actions.remove();
      why.remove();
      // Listening again is how mistakes get heard, so the play buttons stay live.
      for (const b of input.el.querySelectorAll(".song-play button, [data-play]")) b.removeAttribute("aria-disabled");
    },
  };
}
