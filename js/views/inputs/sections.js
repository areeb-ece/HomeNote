// Map the sections: a strip of bars to mark while the music plays, and a list to tidy afterwards.
import { h, icon, block, isBlocked } from "../../ui.js";
import { createInput, button, status, srOnly } from "./shared.js";

const WIDE = "(min-width: 1000px)";
const barsText = (s, end) => (end - s.start === 1 ? `Bar ${s.start + 1}` : `Bars ${s.start + 1}-${end}`);

export function sections(pub, env) {
  const input = createInput(env, "sections"), { bars, barSeconds, letters } = pub.input;
  let next = 1, zero = null, length = 0, now = -1, stopClock = null, roving = 0;
  let list = [{ id: 0, start: 0, letter: letters[0] }];
  const said = status(), why = h("p", { class: "input-status", role: "status" });
  const at = (bar) => list.findLast((s) => s.start <= bar);
  const endOf = (i) => list[i + 1]?.start ?? bars;

  /* ── changes ── */
  const freeLetter = (before) => letters.find((l) => !list.some((s) => s.letter === l)) ?? letters.find((l) => l !== before);
  function add(bar) {
    const s = { id: next++, start: bar, letter: freeLetter(at(bar).letter) };
    list = [...list, s].sort((a, b) => a.start - b.start);
    said.say(`Section ${s.letter} starts at bar ${bar + 1}.`);
    draw();
  }
  function remove(s) {
    list = list.filter((x) => x !== s);
    said.say(`Start at bar ${s.start + 1} removed.`);
    draw(`bar-${s.start}`);
  }
  function move(s, by) {
    const i = list.indexOf(s), to = s.start + by;
    if (to <= list[i - 1].start || to >= endOf(i)) return;
    s.start = to;
    said.say(`Section ${s.letter} now starts at bar ${to + 1}.`);
    draw();
  }
  function setLetter(s, letter) {
    s.letter = letter;
    said.say(`${barsText(s, endOf(list.indexOf(s)))}: section ${letter}.`);
    draw();
  }
  function toggle(bar) {
    roving = bar;
    if (bar === 0) { said.say("Bar 1 always starts a section."); draw(); return; }
    const s = list.find((x) => x.start === bar);
    if (s) remove(s); else add(bar);
  }

  /* ── the strip and the playhead ── */
  const cells = Array.from({ length: bars }, (_, i) => h("button", { type: "button", class: "form-bar", "data-id": `bar-${i}`, "data-bar": i, on: { click: () => { if (!input.locked) toggle(i); } } },
    h("span", { class: "form-num", "aria-hidden": "true", text: String(i + 1) }), h("span", { class: "form-letter", "aria-hidden": "true" })));
  const strip = h("div", { class: "form-strip", role: "group", "aria-label": "Bars of the song. Press a bar to start a section there." }, cells);
  const elapsed = () => (zero === null ? -1 : env.sound.now() - zero - (env.latencyMs ?? 0) / 1000);
  const playing = () => zero !== null && elapsed() < length;
  const big = button("New section", press, { cls: "sd-btn form-new" });
  function press() {
    if (!playing()) { said.say("The music isn't playing. Press a bar below instead."); return; }
    // the nearer bar line, so a press half a bar early or late still lands on it
    const bar = Math.min(bars - 1, Math.max(0, Math.round(elapsed() / barSeconds)));
    if (list.some((s) => s.start === bar)) said.say(`Bar ${bar + 1} already starts a section.`);
    else add(bar);
  }
  function head() {
    const t = zero === null ? -1 : env.sound.now() - zero, bar = t >= 0 && t < length ? Math.floor(t / barSeconds) : -1;
    if (bar !== now) {
      cells[now]?.removeAttribute("aria-current");
      cells[bar]?.setAttribute("aria-current", "true");
      now = bar;
    }
    block(big, playing() && !input.locked ? "" : "The music isn't playing");
  }
  const halt = () => { stopClock?.(); stopClock = null; zero = null; head(); };
  function start(handle) {
    if (!handle || input.locked) return;
    stopClock?.();
    zero = handle.startTime;
    length = handle.seconds;
    stopClock = input.every(50, () => (env.sound.now() - zero >= length ? halt() : head()));
    head();
  }

  /* ── the list of sections ── */
  const rows = h("ol", { class: "form-rows", "aria-label": "Your sections" });
  function row(s, i) {
    const name = barsText(s, endOf(i)), low = name.toLowerCase();
    const small = (id, label, pic, run) => button(null, run, { cls: "sd-btn form-small", pic, "data-id": `${id}-${s.id}`, "aria-label": label });
    const seg = h("div", { class: "sd-seg", role: "group", "aria-label": `Letter for ${low}` }, letters.map((l) =>
      h("button", { type: "button", "data-id": `${l}-${s.id}`, "aria-pressed": String(s.letter === l), text: l, on: { click: () => { if (!input.locked) setLetter(s, l); } } })));
    const earlier = i && small("earlier", `Start ${low} a bar earlier`, "prev", () => move(s, -1));
    const later = i && small("later", `Start ${low} a bar later`, "next", () => move(s, 1));
    if (earlier) {
      block(earlier, s.start - 1 <= list[i - 1].start ? "Another section starts there" : "");
      block(later, s.start + 1 >= endOf(i) ? "Another section starts there" : "");
    }
    const tools = i ? h("div", { class: "form-moves" }, earlier, later, small("remove", `Remove the start of ${low}`, "close", () => remove(s))) : "";
    return h("li", { class: "form-row" }, h("div", { class: "form-row-head" }, h("span", { text: name }), tools), seg);
  }
  function draw(focus) {
    const had = input.el.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    cells.forEach((cell, i) => {
      const s = at(i), starts = s.start === i;
      cell.toggleAttribute("data-start", starts);
      cell.toggleAttribute("data-edge", starts || i % (matchMedia(WIDE).matches ? 16 : 8) === 0);
      cell.setAttribute("aria-pressed", String(starts));
      cell.setAttribute("aria-label", `Bar ${i + 1}, ${starts ? `section ${s.letter} starts here` : `in section ${s.letter}`}`);
      cell.lastChild.textContent = starts ? s.letter : "";
      cell.tabIndex = i === roving ? 0 : -1;
    });
    rows.replaceChildren(...list.map(row));
    block(check, list.length > 1 ? "" : "Mark where a second section starts");
    why.textContent = "";
    // the pressed control was rebuilt, or its whole row is gone
    if (had) (input.el.querySelector(`[data-id="${had}"]`) ?? input.el.querySelector(`[data-id="${focus}"]`))?.focus({ preventScroll: true });
  }

  const check = h("button", { type: "button", class: "sd-btn sd-primary", text: "Check" });
  check.addEventListener("click", () => {
    if (input.locked) return;
    if (isBlocked(check)) { why.textContent = check.title + "."; return; }
    input.done(list.map(({ start: s, letter }) => ({ start: s, letter })));
  });
  const note = h("p", { class: "lead", text: "There are 2 to 4 different sections." });
  const actions = h("div", { class: "actions input-actions" }, check);
  input.el.append(note, big, said, strip, rows, why, actions);
  draw();
  head();

  input.keys((e) => {
    const cell = e.target.closest?.(".form-bar"), control = e.target.closest?.("button, a, summary");
    if (cell && input.el.contains(cell)) {
      const wide = matchMedia(WIDE).matches ? 16 : 8, by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -wide, ArrowDown: wide, Home: -bars, End: bars }[e.key];
      if (by) {
        cells[roving].tabIndex = -1;
        roving = Math.min(bars - 1, Math.max(0, +cell.dataset.bar + by));
        cells[roving].tabIndex = 0;
        cells[roving].focus();
        return true;
      }
    }
    if (e.key === "n" || e.key === "N") { press(); return true; }
    if (e.key !== " " && e.key !== "Enter") return false;
    // a focused button does its own job; the player would take Space from it
    if (control) {
      if (e.key !== " " || !input.el.contains(control)) return false;
      control.click();
      return true;
    }
    if (!playing()) return false;
    press();
    return true;
  });
  input.onLock(halt);

  /* ── the reveal ── */
  function picture(starts, marks = new Map()) {
    return h("div", { class: "form-strip", "aria-hidden": "true" }, Array.from({ length: bars }, (_, i) => {
      const s = starts.find((x) => x.start === i), mark = marks.get(i);
      return h("span", { class: "form-bar", "data-start": s ? "" : null, "data-mark": mark === undefined ? null : mark ? "right" : "wrong" },
        h("span", { class: "form-num", text: s || i % 8 === 0 ? String(i + 1) : "" }), h("span", { class: "form-letter" }, s?.letter ?? "", mark === undefined ? "" : icon(mark ? "check" : "close")));
    }));
  }
  function reveal({ wanted, given, result }) {
    input.lock();
    const { sections: marked, extra } = result, mine = Array.isArray(given) ? [...given].sort((a, b) => a.start - b.start) : null;
    const words = (s) => (s.right ? "Right" : !s.boundary ? "Start not marked" : `Wrong letter, you gave ${mine.find((g) => g.start === s.givenStart).letter}`);
    const ends = marked.map((s, i) => marked[i + 1]?.start ?? bars);
    const lines = marked.map((s, i) => h("li", { class: "input-chip form-line", "data-mark": s.right ? "right" : "wrong" },
      icon(s.right ? "check" : "close"), h("b", { text: `${barsText(s, ends[i])}: ${s.letter}` }), h("span", { text: mine ? words(s) : "" })));
    const spoken = mine?.map((s) => `${s.letter} from bar ${s.start + 1}`).join(", ");
    const added = mine ? extra.map((bar) => h("li", { class: "input-chip form-line", "data-mark": "wrong" }, icon("close"), h("b", { text: `Bar ${bar + 1}` }), h("span", { text: "No section starts here" }))) : [];
    const own = mine && [h("h3", { class: "input-ask", text: "Yours" }), picture(mine, new Map(extra.map((b) => [b, false]))), srOnly(spoken)];
    const song = [h("h3", { class: "input-ask", text: "The song" }), picture(wanted, new Map(marked.map((s) => [s.start, s.right]))), h("ol", { class: "form-lines", "aria-label": "The song's sections" }, lines)];
    for (const el of [note, big, said, strip, rows, why, actions]) el.remove();
    input.el.append(...[own, added.length ? h("ol", { class: "form-lines", "aria-label": "Extra starts" }, added) : null, song].flat().filter(Boolean));
  }
  return { input, start, reveal };
}
