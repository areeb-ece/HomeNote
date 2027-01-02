// The player for the person's own song: loop and speed while charting, and the screens that
// lay a bar grid over it. The file stays in the tab; only the grid is kept.
import { h } from "../ui.js";
import { ask, bed, big, key, p, q } from "../keys.js";
import { createSongFile } from "../audio/song-file.js";
import { plainMusic } from "../lib/music-text.js";
import { MIN_TAPS, fitTaps, gridFrom, beatOf, nudge, setBeats, beatOne, barsOf, barSpan, snapToBars } from "../lib/bar-grid.js";
import { padKey } from "./inputs/tap.js";

const SVGNS = "http://www.w3.org/2000/svg";
export const NOTES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const NUDGE = 0.01, BEATS = [2, 3, 4, 6];
export const clock = (s) => { const n = Math.max(0, Math.floor(s + 1e-6)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };
const svg = (tag, attrs, ...kids) => { const el = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); el.append(...kids); return el; };

/**
 * @param {{ ctx: object, file: File, grid?: { first: number, bar: number, beats?: number }|null, latencyMs?: number,
 *   onGrid(grid: object|null): void, say(text: string): void }} o
 *   say: a line for the chart's own screen, when something can't be done
 */
export function songPlayer({ ctx, file, grid = null, latencyMs = 0, onGrid, say }) {
  const { sound, shell } = ctx, views = new Set(), playKeys = new Set(), loopKeys = new Set();
  let seconds = 0, marks = [0, 0], looping = false, taps = [], note = "C", droneOn = false, drone = null, droneTurn = 0, barPlaying = null, alive = true, peaks = "", layer = null;
  grid = grid && { beats: 4, ...grid };
  const song = createSongFile(file, { sound, onTime: (t) => { for (const v of views) v.time(t); }, onState: (on) => showPlaying(on), onEnd: () => showPlaying(false) });

  /* ── the picture: waveform, bar lines, and two markers for the loop ── */
  function picture({ handles = false } = {}) {
    const x = (t) => (seconds ? (t / seconds) * 600 : 0);
    const shade = svg("rect", { class: "song-shade", y: 0, height: 100 }), lines = svg("g", { class: "song-bars" }), head = svg("line", { class: "song-head", y1: 0, y2: 100, x1: 0, x2: 0 });
    const pic = svg("svg", { class: "song-picture", viewBox: "0 0 600 100", preserveAspectRatio: "none", "aria-hidden": "true" }, shade, svg("path", { class: "song-peaks", d: peaks }), lines, head), time = h("output", { class: "small" });
    const ends = handles ? ["Loop start", "Loop end"].map((label, i) => h("div", { class: "song-mark", role: "slider", tabindex: "0", "aria-label": label, "data-mark-at": i ? "end" : "start" })) : [];
    const timeAt = (e) => { const r = pic.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * seconds; };
    ends.forEach((el, i) => {
      el.addEventListener("pointerdown", (e) => { el.setPointerCapture(e.pointerId); e.preventDefault(); el.focus(); });
      el.addEventListener("pointermove", (e) => { if (el.hasPointerCapture(e.pointerId)) move(i, timeAt(e)); });
      el.addEventListener("keydown", (e) => {
        const step = e.shiftKey ? 0.1 : 1, to = { ArrowLeft: marks[i] - step, ArrowDown: marks[i] - step, ArrowRight: marks[i] + step, ArrowUp: marks[i] + step, PageDown: marks[i] - 10, PageUp: marks[i] + 10, Home: 0, End: seconds }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        move(i, to);
      });
    });
    pic.addEventListener("pointerdown", (e) => { taps = []; song.seek(timeAt(e)); });
    const view = {
      el: h("div", { class: "pad", "data-solid": "" }, h("div", { class: "song-wave" }, pic, ends), time),
      time(t) { head.setAttribute("x1", x(t)); head.setAttribute("x2", x(t)); time.textContent = `${clock(t)} of ${clock(seconds)}`; },
      draw() {
        shade.setAttribute("x", x(marks[0]));
        shade.setAttribute("width", Math.max(0, x(marks[1]) - x(marks[0])));
        shade.toggleAttribute("data-on", handles && looping);
        lines.replaceChildren(...(grid && seconds ? barsOf(grid, seconds).map(({ from }) => svg("line", { x1: x(from), x2: x(from), y1: 0, y2: 100 })) : []));
        ends.forEach((el, i) => {
          el.style.setProperty("--at", `${(seconds ? marks[i] / seconds : i) * 100}%`);
          for (const [k, v] of Object.entries({ "aria-valuemin": 0, "aria-valuemax": Math.floor(seconds), "aria-valuenow": Math.floor(marks[i]), "aria-valuetext": clock(marks[i]) })) el.setAttribute(k, v);
        });
      },
    };
    view.draw();
    view.time(song.time);
    return view;
  }
  const redraw = () => { for (const v of views) v.draw(); };
  function setLoop(on) {
    looping = on;
    song.setLoop(on ? marks[0] : null, on ? marks[1] : null);
    for (const k of loopKeys) k.setAttribute("aria-pressed", String(on));
    redraw();
  }
  function move(i, t) {
    const gap = Math.min(0.2, seconds);
    marks[i] = i ? Math.max(marks[0] + gap, Math.min(seconds, t)) : Math.max(0, Math.min(marks[1] - gap, t));
    setLoop(looping);
  }

  /* ── playing ── */
  function showPlaying(on) {
    if (!on) barPlaying = null;
    for (const k of playKeys) { k.setAttribute("aria-pressed", String(on)); k.replaceChildren(on ? "Pause" : "Play"); }
  }
  async function start() {
    if (!(await song.play()) || !alive) return;
    // Starting the file silences everything else, the drone too, so it is brought back.
    if (droneOn) startDrone();
  }
  const playKey = () => { const k = key(song.playing ? "Pause" : "Play", { pressed: song.playing, run: () => (song.playing ? song.pause() : start()) }); playKeys.add(k); return k; };
  /** One bar of the grid, round and round; the same bar again stops it. */
  function playBar(i) {
    if (!grid) { beat(); return; }
    if (barPlaying === i && song.playing) { song.pause(); return; }
    const { from, to } = barSpan(grid, i);
    if (from >= seconds) { say(`Bar ${i + 1} is past the end of the song.`); return; }
    say("");
    marks = [Math.max(0, from), Math.min(seconds, to)];
    setLoop(true);
    song.seek(marks[0]);
    barPlaying = i;
    if (!song.playing) start();
  }

  /* ── screens over the chart ── */
  /** put(spec) shows one; the song plays on underneath. */
  function open(build) {
    const s = shell.push({ onEscape: () => close() }), mine = new Set();
    layer = s;
    const close = () => { for (const v of mine) views.delete(v); playKeys.clear(); loopKeys.clear(); for (const k of outside) k(); layer = null; s.pop(); };
    const view = (o) => { const v = picture(o); views.add(v); mine.add(v); return v.el; };
    build({ screen: s, close, view });
  }
  // The chart's own keys have to keep up with the song too, once a screen over them has gone.
  const outside = [];

  const loopScreen = () => open(({ screen, close, view }) => {
    const on = key("Loop", { pressed: looping, run: () => setLoop(!looping) });
    loopKeys.add(on);
    screen.show({
      top: [], stage: [ask("Move the two markers around what you want to hear."), view({ handles: true })],
      keys: bed(3, [playKey(), on, key("Whole bars", { run() { if (!grid) { close(); beat(); return; } marks = snapToBars(grid, marks[0], marks[1], seconds); setLoop(true); } })], "pick3 low"), pedal: { label: "Done", go: true, run: close },
    });
  });

  function setGrid(next) { grid = next; redraw(); onGrid(grid); }
  /** Three screens: tap it, nudge it, and say which beat is the first. */
  function beat() {
    open(({ screen, close, view }) => {
      const say_ = h("p", { class: "p", role: "status" }), err = h("p", { class: "err", role: "alert" });
      const tapIt = () => {
        taps = [];
        const pad = padKey("Tap the beat"), count = () => { say_.textContent = taps.length ? `${Math.min(taps.length, MIN_TAPS)} of ${MIN_TAPS} taps` : ""; };
        const tap = () => {
          pad.flash();
          if (!song.playing) { err.textContent = "Press Play first, then tap on beat 1."; return; }
          err.textContent = "";
          // Where the song was when the finger landed, less the delay between sound and hearing.
          const t = song.time - (latencyMs / 1000) * song.speed, last = taps.at(-1);
          if (last !== undefined && (t <= last || t - last > 4)) taps = [];
          taps.push(t);
          count();
          const fit = fitTaps(taps);
          if (fit) setGrid(gridFrom(fit, grid?.beats ?? 4));
        };
        pad.addEventListener("pointerdown", tap);
        pad.addEventListener("click", (e) => { if (e.detail === 0) tap(); });
        count();
        err.textContent = "";
        screen.show({ top: [], stage: ask("Play the song and tap along.", p("Start on beat 1, then tap every beat."), say_, err), keys: [bed(1, [playKey()], "low"), bed(1, [pad], "pad1")], pedal: { label: "Next", go: true, run() { if (!grid) { err.textContent = `${MIN_TAPS - Math.min(taps.length, MIN_TAPS)} more taps, and the bar lines can be drawn.`; return; } line(); } } });
      };
      const line = () => {
        const bpm = h("p", { class: "p", role: "status" }), tell = () => { bpm.textContent = `${Math.round(60 / beatOf(grid))} beats a minute`; };
        tell();
        const beats = bed(4, BEATS.map((n) => key(big(String(n)), { pressed: grid.beats === n, name: `${n} beats in a bar`, run(el) { setGrid(setBeats(grid, n)); for (const k of el.parentNode.children) k.setAttribute("aria-pressed", String(k === el)); tell(); } })), "minutes low");
        screen.show({
          stage: [ask("Do the lines fall on the beat?", bpm, p("Nudge them if they are early or late, and pick how many beats a bar has.")), view()],
          keys: [beats, bed(4, [key("Earlier", { name: "Nudge earlier", run: () => setGrid(nudge(grid, -NUDGE)) }), key("Later", { name: "Nudge later", run: () => setGrid(nudge(grid, NUDGE)) }), playKey(), key("Tap again", { run: () => { setGrid(null); tapIt(); } })], "row2")],
          pedal: { label: "Next", go: true, run: first },
        });
      };
      const first = () => {
        const done = h("p", { class: "p", role: "status" }), pad = padKey("This is beat 1");
        const mark = () => { pad.flash(); setGrid(beatOne(grid, song.time - (latencyMs / 1000) * song.speed)); done.textContent = `Beat 1 is at ${clock(Math.max(0, grid.first))}.`; };
        pad.addEventListener("pointerdown", mark);
        pad.addEventListener("click", (e) => { if (e.detail === 0) mark(); });
        screen.show({ stage: [ask("Press it when you hear beat 1.", p("If the lines already start on beat 1, go on."), done), view()], keys: [bed(2, [playKey(), key("Back", { run: line })], "low"), bed(1, [pad], "pad1")], pedal: { label: "Done", go: true, run: close } });
      };
      if (grid) line(); else tapIt();
    });
  }

  /* ── a home note to hum against ── */
  function stopDrone() { droneTurn++; drone?.stop(); drone = null; }
  async function startDrone() {
    stopDrone();
    const mine = droneTurn, got = await sound.drone([`${note}3`]);
    if (mine !== droneTurn || !alive) { got?.stop(); return; }
    drone = got;
    if (!got) droneOn = false;
  }
  const homeNote = () => open(({ screen, close }) => {
    const draw = () => bed(3, NOTES.map((n) => key(big(plainMusic(n)), { pressed: droneOn && n === note, run() { droneOn = !(droneOn && n === note); note = n; if (droneOn) startDrone(); else stopDrone(); screen.setKeys(draw()); } })), "many");
    screen.show({ top: [], stage: ask("Which note feels like home?", q("Hold one under the song and listen for the one that settles.")), keys: draw(), pedal: { label: "Done", go: true, run: close } });
  });

  // Any other sound in the app takes over from the file; its own drone plays along.
  const unsubscribe = sound.subscribe((list) => { if (list.some((x) => x.kind !== "drone")) song.pause(); });
  const ready = song.ready.then((info) => {
    if (!alive) return info;
    ({ seconds } = info);
    peaks = info.peaks.map((v, i) => `M${i + 0.5} ${50 - Math.max(1, v * 46)}V${50 + Math.max(1, v * 46)}`).join("");
    marks = [0, seconds];
    return info;
  });
  ready.catch(() => {});

  return {
    ready, beat, homeNote,
    /** The keys that go over the chart's own. more: what the last of them opens. */
    keys(nav, more) {
      const words = h("span", { text: "100%" }), range = h("input", { type: "range", min: "50", max: "100", step: "5", value: "100", "aria-label": "Speed" });
      const set = (to) => { taps = []; range.value = String(to); words.textContent = `${range.value}%`; song.setSpeed(range.value / 100); };
      range.addEventListener("input", () => set(+range.value));
      const row = h("div", { class: "bpm", hidden: true }, h("button", { type: "button", "aria-label": "Slower", text: "−", on: { click: () => set(+range.value - 5) } }), h("label", null, words, range), h("button", { type: "button", "aria-label": "Faster", text: "+", on: { click: () => set(+range.value + 5) } }));
      const own = playKey(), loop = key("Loop", { pressed: looping, run: loopScreen });
      loopKeys.add(loop);
      outside.push(() => { playKeys.add(own); loopKeys.add(loop); showPlaying(song.playing); loop.setAttribute("aria-pressed", String(looping)); });
      return [bed(5, [own, key("This bar", { run: () => playBar(nav.bar) }), loop, key("Speed", { pressed: false, run(el) { row.hidden = !row.hidden; el.setAttribute("aria-pressed", String(!row.hidden)); } }), key("More", { run: more }), row], "row2")];
    },
    destroy() {
      alive = false;
      layer?.pop();
      unsubscribe();
      stopDrone();
      song.destroy();
    },
  };
}
