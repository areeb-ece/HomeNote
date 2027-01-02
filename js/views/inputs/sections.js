// Map the sections: the bars of the song on the stage, and a letter for each place a new
// section starts. Pick a bar and press its letter, or press a letter as the music gets there.
import { h, icon } from "../../ui.js";
import { bed, big } from "../../keys.js";
import { createInput, answerKey } from "./shared.js";

const LINE = 4;
const barsText = (start, end) => (end - start === 1 ? `Bar ${start + 1}` : `Bars ${start + 1} to ${end}`);

export function sections(pub, env) {
  const input = createInput(env, "sections"), { bars, barSeconds, letters } = pub.input;
  let list = [{ start: 0, letter: letters[0] }], past = [], picked = null, now = -1, zero = null, length = 0, stopClock = null, roving = 0;
  const said = h("p", { class: "sr-only", role: "status" }), err = h("p", { class: "err", role: "alert" });
  const at = (bar) => list.findLast((s) => s.start <= bar);

  const cells = Array.from({ length: bars }, (_, i) => h("button", { type: "button", "data-bar": i, on: { click: () => choose(i) } }, h("span", { text: String(i + 1) }), h("b")));
  const grid = h("div", { class: "barmap", role: "group", "aria-label": "Bars of the song", "data-solid": "" }, cells);
  const elapsed = () => (zero === null ? -1 : env.sound.now() - zero - (env.latencyMs ?? 0) / 1000);
  const playing = () => zero !== null && elapsed() < length;

  function choose(bar) { if (!input.locked) { picked = picked === bar ? null : bar; roving = bar; draw(); } }
  function give(letter) {
    if (!input.live) return;
    // With no bar picked, the nearer bar line to now, so a press half a bar early or late still lands on it.
    const bar = picked ?? (playing() ? Math.min(bars - 1, Math.max(0, Math.round(elapsed() / barSeconds))) : null);
    if (bar === null) { err.textContent = "Pick the first bar of a section, then its letter."; return; }
    const was = list, rest = list.filter((s) => s.start !== bar), before = rest.findLast((s) => s.start < bar);
    // The letter that is already going on there takes the start away again.
    list = before?.letter === letter ? rest : [...rest, { start: bar, letter }].sort((a, b) => a.start - b.start);
    past.push(was);
    said.textContent = list === rest ? `No section starts at bar ${bar + 1}.` : `Section ${letter} starts at bar ${bar + 1}.`;
    picked = null;
    err.textContent = "";
    draw();
  }
  function undo() { if (!input.live || !past.length) return; list = past.pop(); picked = null; said.textContent = "Undone."; draw(); }
  function draw() {
    cells.forEach((cell, i) => {
      const s = at(i), starts = s.start === i;
      cell.toggleAttribute("data-start", starts);
      cell.setAttribute("aria-pressed", String(picked === i));
      cell.setAttribute("aria-label", `Bar ${i + 1}, ${starts ? `section ${s.letter} starts here` : `in section ${s.letter}`}`);
      cell.lastChild.textContent = starts ? s.letter : "";
      cell.tabIndex = i === roving ? 0 : -1;
    });
  }
  function head() {
    const t = zero === null ? -1 : env.sound.now() - zero, bar = t >= 0 && t < length ? Math.floor(t / barSeconds) : -1;
    if (bar === now) return;
    cells[now]?.removeAttribute("aria-current");
    cells[bar]?.setAttribute("aria-current", "true");
    if (bar >= 0 && bar % LINE === 0) cells[bar].scrollIntoView({ block: "nearest" });
    now = bar;
  }
  const halt = () => { stopClock?.(); stopClock = null; zero = null; head(); };
  const extra = [...letters.map((l) => answerKey(input, big(l), () => give(l), { data: { key: l } })), answerKey(input, "Undo", undo)];
  input.beds.append(...[bed(extra.length, extra, "low"), env.replayKey && ((k) => k && bed(1, [k], "row2"))(env.replayKey())].filter(Boolean));
  input.stage.append(h("div", { class: "pad" }, grid, said));
  input.pedal = { label: "Check", go: true, run() { if (list.length < 2) err.textContent = "Mark where a second section starts."; else input.done(list.map(({ start, letter }) => ({ start, letter }))); } };
  draw();
  input.keys((e) => {
    const cell = e.target.closest?.("[data-bar]"), by = cell && { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -LINE, ArrowDown: LINE, Home: -bars, End: bars }[e.key];
    if (by) { roving = Math.min(bars - 1, Math.max(0, +cell.dataset.bar + by)); draw(); cells[roving].focus(); return true; }
    const letter = e.key.length === 1 && letters.find((l) => l === e.key.toUpperCase());
    if (letter) { give(letter); return true; }
    if (e.key === "Backspace") { undo(); return true; }
    return false;
  });
  input.onLock(halt);

  return {
    input, err, keeps: true,
    // Marking goes on while it plays, so the stage stays in sight.
    listenTo: 0,
    line: h("p", { class: "p", text: "Pick the first bar of a section, then its letter. There are 2 to 4 different sections." }),
    start(handle) {
      if (!handle || input.locked) return;
      stopClock?.();
      zero = handle.startTime;
      length = handle.seconds;
      stopClock = input.every(50, () => (env.sound.now() - zero >= length ? halt() : head()));
    },
    reveal({ given, result }) {
      const { sections: marked, extra: added } = result, mine = Array.isArray(given) ? given : null, ends = marked.map((s, i) => marked[i + 1]?.start ?? bars);
      const yours = (s) => (!mine ? "" : s.right ? [icon("tick"), h("span", { class: "sr-only", text: "right" })] : s.boundary ? `yours ${mine.find((g) => g.start === s.givenStart).letter}` : "start not marked");
      return { under: h("div", { class: "pad" }, h("table", { class: "res" }, h("tbody", null,
        marked.map((s, i) => h("tr", null, h("th", { scope: "row", text: barsText(s.start, ends[i]) }), h("td", { text: s.letter }), h("td", { "data-ok": s.right ? "" : null }, yours(s)))),
        (mine ? added : []).map((bar) => h("tr", null, h("th", { scope: "row", text: `Bar ${bar + 1}` }), h("td", { text: "–" }), h("td", { text: "no section starts here" })))))) };
    },
  };
}
