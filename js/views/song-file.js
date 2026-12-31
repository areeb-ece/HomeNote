// The player for the person's own song: waveform with loop markers, speed, the tapped bar grid
// and a drone. The file stays in the tab; only the grid is kept.
import { h, icon, block, isBlocked, plainMusic } from "../ui.js";
import { button } from "./inputs/shared.js";
import { createSongFile } from "../audio/song-file.js";
import { MIN_TAPS, fitTaps, gridFrom, beatOf, nudge, setBeats, beatOne, barsOf, barSpan, snapToBars } from "../lib/bar-grid.js";

const SVGNS = "http://www.w3.org/2000/svg";
const NOTES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const NUDGE = 0.01;
export const clock = (s) => { const n = Math.max(0, Math.floor(s + 1e-6)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };
const svg = (tag, attrs, ...kids) => { const el = document.createElementNS(SVGNS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); el.append(...kids); return el; };

/**
 * @param {{ sound: object, file: File, grid?: { first: number, bar: number, beats?: number }|null,
 *   latencyMs?: number, onGrid(grid: object|null): void }} o
 */
export function songPlayer({ sound, file, grid = null, latencyMs = 0, onGrid }) {
  let seconds = 0, marks = [0, 0], looping = false, taps = [], droneOn = false, drone = null, barPlaying = null, alive = true;
  grid = grid && { beats: 4, ...grid };
  const status = h("p", { class: "song-status", role: "status", text: "Opening the file…" });
  const song = createSongFile(file, { sound, onTime: (t) => showTime(t), onState: (on) => showPlaying(on), onEnd: () => showPlaying(false) });

  /* ── waveform and markers ── */
  const peaks = svg("path", { class: "song-peaks" }), shade = svg("rect", { class: "song-shade", y: 0, height: 100 });
  const lines = svg("g", { class: "song-bars" }), head = svg("line", { class: "song-head", y1: 0, y2: 100, x1: 0, x2: 0 });
  const picture = svg("svg", { class: "song-picture", viewBox: "0 0 600 100", preserveAspectRatio: "none", "aria-hidden": "true" }, shade, peaks, lines, head);
  const x = (t) => (seconds ? (t / seconds) * 600 : 0);
  const handles = ["Loop start", "Loop end"].map((label, i) => h("div", { class: "song-mark", role: "slider", tabindex: "0", "aria-label": label, "data-mark-at": i ? "end" : "start" }));
  const wave = h("div", { class: "song-wave" }, picture, handles);
  const time = h("output", { class: "song-time" });

  function showTime(t) {
    head.setAttribute("x1", x(t));
    head.setAttribute("x2", x(t));
    time.textContent = `${clock(t)} / ${clock(seconds)}`;
  }
  function showLoop() {
    handles.forEach((el, i) => {
      el.style.setProperty("--at", `${(seconds ? marks[i] / seconds : i) * 100}%`);
      for (const [k, v] of Object.entries({ "aria-valuemin": 0, "aria-valuemax": Math.floor(seconds), "aria-valuenow": Math.floor(marks[i]), "aria-valuetext": clock(marks[i]) })) el.setAttribute(k, v);
    });
    shade.setAttribute("x", x(marks[0]));
    shade.setAttribute("width", Math.max(0, x(marks[1]) - x(marks[0])));
    shade.toggleAttribute("data-on", looping);
    loop.setAttribute("aria-pressed", String(looping));
    song.setLoop(looping ? marks[0] : null, looping ? marks[1] : null);
  }
  function move(i, t) {
    const gap = Math.min(0.2, seconds);
    marks[i] = i ? Math.max(marks[0] + gap, Math.min(seconds, t)) : Math.max(0, Math.min(marks[1] - gap, t));
    showLoop();
  }
  const timeAt = (e) => { const r = picture.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * seconds; };
  handles.forEach((el, i) => {
    el.addEventListener("pointerdown", (e) => { el.setPointerCapture(e.pointerId); e.preventDefault(); el.focus(); });
    el.addEventListener("pointermove", (e) => { if (el.hasPointerCapture(e.pointerId)) move(i, timeAt(e)); });
    el.addEventListener("keydown", (e) => {
      const small = e.shiftKey ? 0.1 : 1;
      const to = { ArrowLeft: marks[i] - small, ArrowDown: marks[i] - small, ArrowRight: marks[i] + small, ArrowUp: marks[i] + small, PageDown: marks[i] - 10, PageUp: marks[i] + 10, Home: 0, End: seconds }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      move(i, to);
    });
  });
  picture.addEventListener("pointerdown", (e) => { taps = []; song.seek(timeAt(e)); });

  /* ── playing ── */
  const playPic = h("span", { class: "slot" }, icon("play")), playWord = h("span", { text: "Play" });
  const play = h("button", { type: "button", class: "sd-btn sd-primary" }, playPic, playWord);
  function showPlaying(on) {
    if (!on) barPlaying = null;
    playPic.replaceChildren(icon(on ? "pause" : "play"));
    playWord.textContent = on ? "Pause" : "Play";
  }
  async function start() {
    status.textContent = "";
    if (!(await song.play()) || !alive) return;
    // Starting the file silences everything else, the drone too, so it is brought back.
    if (droneOn) startDrone();
  }
  play.addEventListener("click", () => (song.playing ? song.pause() : start()));
  const loop = button("Loop", () => { looping = !looping; showLoop(); }, { cls: "sd-btn song-toggle", pic: "check", "aria-pressed": "false" });
  const snap = button("Loop these bars", () => { marks = snapToBars(grid, marks[0], marks[1], seconds); looping = true; showLoop(); });

  const speedOut = h("output", { class: "sd-num", text: "100%" });
  const speed = h("input", { type: "range", class: "sd-range", min: "50", max: "100", step: "5", value: "100" });
  speed.addEventListener("input", () => { taps = []; song.setSpeed(speed.value / 100); speedOut.textContent = `${speed.value}%`; });

  /* ── the bar grid ── */
  const tapped = h("p", { class: "song-status", role: "status" });
  const pad = h("button", { type: "button", class: "input-pad song-tap" }, "Tap the beat");
  function tap() {
    if (!song.playing) { tapped.textContent = "Press Play first, then tap on beat 1."; return; }
    // Where the song was when the finger landed, less the delay between sound and hearing.
    const t = song.time - (latencyMs / 1000) * song.speed, last = taps.at(-1);
    if (last !== undefined && (t <= last || t - last > 4)) taps = [];
    taps.push(t);
    pad.toggleAttribute("data-flash", true);
    setTimeout(() => pad.removeAttribute("data-flash"), 90);
    const fit = fitTaps(taps);
    if (fit) setGrid(gridFrom(fit, +beats.value));
    else tapped.textContent = `${taps.length} of ${MIN_TAPS} taps`;
  }
  pad.addEventListener("pointerdown", tap);
  pad.addEventListener("click", (e) => { if (e.detail === 0) tap(); });
  const beats = h("select", { class: "sd-select sd-small" }, [2, 3, 4, 6].map((n) => h("option", { value: String(n), text: String(n) })));
  beats.value = String(grid?.beats ?? 4);
  beats.addEventListener("change", () => { if (grid) setGrid(setBeats(grid, +beats.value)); });
  const earlier = button("Nudge earlier", () => setGrid(nudge(grid, -NUDGE))), later = button("Nudge later", () => setGrid(nudge(grid, NUDGE)));
  const one = button("This is beat 1", () => setGrid(beatOne(grid, song.time)));
  const again = button("Start the taps again", () => { taps = []; setGrid(null); });

  function showGrid() {
    const why = grid ? "" : "Tap the beat first";
    for (const b of [snap, earlier, later, one]) block(b, why);
    lines.replaceChildren(...(grid && seconds ? barsOf(grid, seconds).map(({ from }) => svg("line", { x1: x(from), x2: x(from), y1: 0, y2: 100 })) : []));
    tapped.textContent = grid ? `${Math.round(60 / beatOf(grid))} beats a minute. The dashed lines are bar lines.` : "Play the song, tap on beat 1 first, then on every beat.";
  }
  function setGrid(next) {
    grid = next;
    showGrid();
    onGrid(grid);
  }

  /* ── drone ── */
  const note = h("select", { class: "sd-select sd-small", "aria-label": "Drone note" }, NOTES.map((n) => h("option", { value: n, text: plainMusic(n) })));
  const droneBtn = button("Drone", () => { droneOn = !droneOn; droneBtn.setAttribute("aria-pressed", String(droneOn)); if (droneOn) startDrone(); else stopDrone(); }, { cls: "sd-btn song-toggle", pic: "check", "aria-pressed": "false" });
  let droneTurn = 0;
  function stopDrone() { droneTurn++; drone?.stop(); drone = null; }
  async function startDrone() {
    stopDrone();
    const mine = droneTurn, got = await sound.drone([`${note.value}3`]);
    if (mine !== droneTurn || !alive) { got?.stop(); return; }
    drone = got;
    if (!got) { droneOn = false; droneBtn.setAttribute("aria-pressed", "false"); }
  }
  note.addEventListener("change", () => { if (droneOn) startDrone(); });

  // Any other sound in the app takes over from the file; its own drone plays along.
  const unsubscribe = sound.subscribe((list) => { if (list.some((p) => p.kind !== "drone")) song.pause(); });

  const controls = h("div", { class: "stack" }, wave, time,
    h("div", { class: "actions" }, play, loop, snap),
    h("label", { class: "song-speed" }, h("span", { class: "sd-label", text: "Speed" }), speed, speedOut),
    h("section", { class: "panel" }, h("h2", { text: "Bar lines" }), pad, tapped,
      h("div", { class: "actions" }, earlier, later, one, again, h("label", { class: "song-inline" }, "Beats in a bar", beats))),
    h("div", { class: "actions" }, note, droneBtn));
  controls.hidden = true;
  const el = h("div", { class: "song-player" }, status, controls);

  const ready = song.ready.then((info) => {
    if (!alive) return info;
    ({ seconds } = info);
    peaks.setAttribute("d", info.peaks.map((v, i) => `M${i + 0.5} ${50 - Math.max(1, v * 46)}V${50 + Math.max(1, v * 46)}`).join(""));
    marks = [0, seconds];
    status.textContent = "";
    controls.hidden = false;
    showLoop();
    showTime(0);
    showGrid();
    return info;
  });
  ready.catch((e) => { if (alive) status.textContent = e.message; });

  return {
    el,
    ready,
    /** One bar of the grid, round and round; the same bar again stops it. */
    playBar(i) {
      if (!grid) { tapped.textContent = "Tap the beat first, then each bar can be played by itself."; tapped.scrollIntoView({ block: "nearest" }); return; }
      if (barPlaying === i && song.playing) { song.pause(); return; }
      const { from, to } = barSpan(grid, i);
      if (from >= seconds) { status.textContent = `Bar ${i + 1} is past the end of the song.`; return; }
      marks = [Math.max(0, from), Math.min(seconds, to)];
      looping = true;
      showLoop();
      song.seek(marks[0]);
      barPlaying = i;
      if (!song.playing) start();
    },
    destroy() {
      alive = false;
      unsubscribe();
      stopDrone();
      song.destroy();
    },
  };
}
