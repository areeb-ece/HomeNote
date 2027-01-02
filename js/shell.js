// The four parts every screen is made of: the stage, the felt, the keys and the pedal.
// A view never touches the page itself. It gets a screen and says what stands in each part:
//
//   screen.show({ top, stage, keys, pedal })   a part left out keeps what it has
//   pedal: { label, run, go, wait, tap }       go: it moves on, not only replays.
//                                              wait: seconds until it happens by itself
//
// shell.push() lays another screen over this one (a pause, an explained word, the check before
// the first sound). What is underneath stands still, and can still be written to, until pop().
import { h } from "./ui.js";

const GUARD = 250; // ms the pedal ignores presses after its words change
const FIELD = "input:not([type=button], [type=checkbox], [type=radio], [type=range]), textarea, select";
const now = () => performance.now();
const flat = (parts) => [parts].flat(Infinity).filter((p) => p != null && p !== false && p !== "");
let changedAt = -Infinity;

/**
 * @param {HTMLElement} app
 * @param {{ goesOn(): boolean }} o goesOn: whether anything may happen by itself
 */
export function createShell(app, { goesOn }) {
  const status = h("div", { class: "sr-only", role: "status", "aria-live": "polite", id: "say" });
  app.after(status);
  const screens = [];
  /** Read out once, even when it is the same words as last time. */
  const say = (text) => { status.textContent = ""; if (text) setTimeout(() => { status.textContent = text; }, 30); };

  function createScreen({ onEscape = null } = {}) {
    const top = h("header", { class: "top" }), stage = h("main", { class: "stage" }), rise = h("div", { class: "rise", "aria-hidden": "true" });
    const stud = h("span", { class: "stud", hidden: true }), felt = h("div", { class: "felt", "aria-hidden": "true" }, stud);
    const beds = h("div", { class: "beds", tabindex: "-1", role: "group", "aria-label": "Keys" }), ped = h("div", { class: "ped" });
    const words = h("span"), moment = h("span", { class: "in-a-moment", text: ", in a moment" }), pedal = h("button", { type: "button", class: "pedal" }, h("span", null, words, moment));
    const el = h("div", { class: "in" }, h("div", { class: "upper" }, top, stage, rise), felt, beds, ped);
    let uncover = null, spec = null, timer = 0, due = 0, held = false, gestures = null, gone = false;

    const stop = () => { clearTimeout(timer); timer = 0; };
    const fire = (byItself) => { const run = spec?.run; stop(); pedal.removeAttribute("data-wait"); run?.(byItself); };
    function arm(left, of) {
      stop();
      due = now() + left * 1000;
      if (held || !goesOn()) { pedal.removeAttribute("data-wait"); return; }
      pedal.style.setProperty("--wait", `${of}s`);
      pedal.style.setProperty("--gone", `${left - of}s`);
      pedal.setAttribute("data-wait", "");
      timer = setTimeout(() => fire(true), left * 1000);
    }
    /** null: no pedal, and the keys have its room. */
    function setPedal(next) {
      stop();
      const was = spec;
      spec = next;
      if (!next) { ped.replaceChildren(); return; }
      if (was?.label !== next.label) changedAt = now();
      words.textContent = next.label;
      pedal.toggleAttribute("data-go", !!next.go);
      pedal.title = next.title ?? (next.go ? "Enter" : "Space");
      pedal.removeAttribute("data-wait");
      if (pedal.parentNode !== ped) ped.replaceChildren(pedal);
      if (next.wait) arm(next.wait, next.wait);
    }
    const press = () => { if (!spec || now() - changedAt < GUARD) return false; fire(false); return true; };
    pedal.addEventListener("click", press);

    // Tap the stage for the pedal, swipe it left to go on, down to hear it again.
    const loose = (e) => !e.target.closest("button, a, input, textarea, select, label, summary, table, [data-solid]") && !String(getSelection());
    stage.addEventListener("click", (e) => { if (gestures && gestures.tap !== false && loose(e)) press(); });
    let from = null;
    stage.addEventListener("touchstart", (e) => { const t = e.touches[0]; from = gestures && e.touches.length === 1 && !e.target.closest("input, textarea, select, [data-solid]") ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (!from || !gestures) return;
      const t = e.changedTouches[0], x = t.clientX - from.x, y = t.clientY - from.y;
      from = null;
      const across = Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y), run = across ? gestures[x < 0 ? "left" : "right"] : y > 60 && y > 2 * Math.abs(x) && stage.scrollHeight <= stage.clientHeight + 1 ? gestures.down : null;
      if (!run) return;
      // A swipe that began on a word or a bar isn't also a press of it.
      e.preventDefault();
      run();
    });

    const screen = {
      el, stage, beds,
      /** @param {{ top?, stage?, keys?, pedal?, stud?: boolean, wide?: boolean, gestures?, focus?: "heading"|"keys"|"none"|HTMLElement, say?: string }} s */
      show(s) {
        if (gone) return;
        uncover?.(false);
        const inKeys = beds.contains(document.activeElement), inStage = stage.contains(document.activeElement);
        screen.listen(false);
        gestures = s.gestures ?? null;
        if (s.top !== undefined) top.replaceChildren(...flat(s.top));
        if (s.stage !== undefined) { stage.replaceChildren(...flat(s.stage)); stage.scrollTop = 0; }
        if (s.keys !== undefined) beds.replaceChildren(...flat(s.keys));
        el.toggleAttribute("data-wide-stage", !!s.wide);
        if (s.pedal !== undefined) setPedal(s.pedal);
        if (s.stud !== undefined || s.keys !== undefined) { stud.hidden = !(s.stud ?? !!beds.querySelector(".nums")); stud.removeAttribute("data-beat"); }
        const to = s.focus ?? "heading";
        if (to instanceof Node) to.focus({ preventScroll: true });
        else if (to === "heading") focusHeading();
        else if (to === "keys" && (inKeys || inStage || document.activeElement === document.body)) beds.focus({ preventScroll: true });
        if (s.say !== undefined) say(s.say);
      },
      setTop: (...nodes) => top.replaceChildren(...flat(nodes)),
      setKeys(...nodes) { const had = beds.contains(document.activeElement); beds.replaceChildren(...flat(nodes)); stud.hidden = !beds.querySelector(".nums"); if (had) beds.focus({ preventScroll: true }); },
      setPedal, press,
      get pedal() { return spec; },
      /** The felt up over the stage while a sound plays, and down when it is the person's turn. */
      listen(on) { el.toggleAttribute("data-listening", !!on); },
      /** The stud as a beat: a share of the way across the felt, or null. */
      beat(at) { stud.hidden = at === null; if (at === null) { stud.removeAttribute("data-beat"); return; } stud.setAttribute("data-beat", ""); stud.style.setProperty("--beat", `${(at * 100).toFixed(2)}%`); },
      say,
      /** Words that stand in for the stage until Close or Escape: a term's meaning, a list, a setting. */
      cover(nodes, { label = "Close", run = null, onClose = null, alone = false } = {}) {
        uncover?.(false);
        const back = document.activeElement, was = [...stage.childNodes], pedalWas = spec, escape = screen.onEscape, at = stage.scrollTop;
        const close = (restore = true) => {
          uncover = null;
          beds.hidden = false;
          screen.onEscape = escape;
          if (!restore) return;
          stage.replaceChildren(...was);
          stage.scrollTop = at;
          setPedal(pedalWas);
          if (back?.isConnected && back !== document.body) back.focus({ preventScroll: true }); else focusHeading();
          onClose?.();
        };
        stage.replaceChildren(...flat(nodes));
        stage.scrollTop = 0;
        // A sheet with settings of its own has the keys put away until it closes.
        beds.hidden = alone;
        setPedal({ label, go: true, run: () => { if (run?.() !== false) close(); } });
        uncover = close;
        screen.onEscape = () => close();
        focusHeading();
        return close;
      },
      hold(on) {
        if (on === held) return;
        held = on;
        if (on) { const left = (due - now()) / 1000; if (timer) { stop(); screen.left = Math.max(0.3, left); } else screen.left = 0; }
        else if (screen.left && spec) { arm(screen.left, spec.wait); screen.left = 0; }
      },
      left: 0,
      focusHeading,
      onEscape,
      destroy() { gone = true; stop(); el.remove(); },
    };
    function focusHeading() {
      const title = stage.querySelector("h1");
      if (!title) { beds.focus({ preventScroll: true }); return; }
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
    return screen;
  }

  const front = () => screens.at(-1);
  const shell = {
    say,
    get screen() { return front(); },
    /** A new page: everything laid over the old one goes with it. */
    fresh() {
      for (const s of screens.splice(0)) s.destroy();
      const s = createScreen();
      screens.push(s);
      app.prepend(s.el);
      return s;
    },
    push(o) {
      const under = front(), back = document.activeElement, s = createScreen(o);
      under.hold(true);
      under.el.hidden = true;
      screens.push(s);
      app.prepend(s.el);
      s.pop = () => {
        const at = screens.indexOf(s);
        if (at < 1) return;
        for (const over of screens.splice(at)) over.destroy();
        const now_ = front();
        now_.el.hidden = false;
        now_.hold(false);
        if (back?.isConnected && back !== document.body) back.focus({ preventScroll: true }); else now_.focusHeading();
      };
      return s;
    },
  };

  /** A key pressed on a button belongs to that button, but only if the person can see it is there. */
  const owned = (e, pedalToo) => { const b = e.target.closest?.("button, a, summary, [role=slider], input"); return !!b && b.matches(":focus-visible") && (pedalToo || !b.matches(".pedal")); };
  let spaced = false;
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const s = front();
    if (!s) return;
    if (e.key === "Escape" && s.onEscape) { e.preventDefault(); s.onEscape(); return; }
    const text = e.target.matches?.(FIELD);
    if (e.key === "Enter" && e.target.matches?.("input.text") && s.pedal?.go) { e.preventDefault(); if (!e.repeat) s.press(); return; }
    if (text || (e.key !== " " && e.key !== "Enter")) return;
    if (owned(e, true)) return;
    if (!s.pedal || (e.key === "Enter" && !s.pedal.go)) { if (e.key === " " && !e.target.closest?.("button, a, input")) e.preventDefault(); return; }
    e.preventDefault();
    if (e.key === " ") spaced = true;
    if (!e.repeat) s.press();
  });
  // Firefox presses a focused button when Space comes up, whatever was done with it going down.
  document.addEventListener("keyup", (e) => { if (e.key === " " && spaced) { spaced = false; e.preventDefault(); } });

  // With a phone's keyboard up, the page is what is left above it.
  const view = window.visualViewport;
  const fit = () => {
    const typing = !!document.activeElement?.matches?.(FIELD) && document.activeElement.inputMode !== "none" && innerHeight - view.height * view.scale > 120;
    app.toggleAttribute("data-typing", typing);
    if (typing) { app.style.setProperty("--app-h", `${Math.round(view.height)}px`); scrollTo(0, 0); document.activeElement.scrollIntoView({ block: "nearest" }); } else app.style.removeProperty("--app-h");
  };
  view?.addEventListener("resize", fit);
  return shell;
}
