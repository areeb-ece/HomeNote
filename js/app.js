// Start-up: the shell, and whichever screen the address names.
import { createStore } from "./store.js";
import { startRouter, routeTo } from "./router.js";
import { h } from "./ui.js";
import { load, keepSaved } from "./save.js";
import { createSound } from "./audio/index.js";
import { createShell } from "./shell.js";
import { nav } from "./nav.js";
import { askForCheck } from "./views/gate.js";
import today from "./views/today.js";
import session from "./views/session.js";
import lesson from "./views/lesson.js";
import practice from "./views/practice.js";
import drills from "./views/drills.js";
import songLab from "./views/song-lab.js";
import sketchpad from "./views/sketchpad.js";
import courseMap from "./views/course-map.js";
import unit from "./views/unit.js";
import reference from "./views/reference.js";
import progress from "./views/progress.js";
import settings from "./views/settings.js";
import firstRun from "./views/first-run.js";

const VIEWS = Object.fromEntries([today, session, lesson, practice, drills, songLab, sketchpad, courseMap, unit, reference, progress, settings, firstRun].map((v) => [v.id, v]));
const app = document.getElementById("view");

// saved: the document that is written to disk. Everything else is for this visit only.
const got = load();
const store = createStore({ saved: got.state });
const disk = keepSaved(store, { onProblem: (message) => notice(message), blocked: !!got.raw });
const go = (name, params) => { location.hash = routeTo(name, params); };
const shell = createShell(app, { goesOn: () => store.state.saved.settings.goOn !== false });
const sound = createSound({ store, ask: () => askForCheck(ctx), onProblem: (message) => notice(message) });
const ctx = { store, go, sound, notice, shell, nav: (on) => nav(store.state.saved, on) };

let unmount = null;
function show({ name, params }) {
  if (typeof unmount === "function") unmount();
  unmount = null;
  sound.stopAll();
  // Always the same, so a tab or history list can never give an answer away.
  document.title = "Home Note";
  const screen = shell.fresh();
  unmount = VIEWS[name].mount(screen, { ...ctx, params });
}

/** A line above the page that stays until it is dealt with. */
function notice(message, ...buttons) {
  const close = h("button", { type: "button", class: "link", text: "All right", on: { click: () => box.remove() } });
  const box = h("div", { class: "notice", role: "status" }, h("p", { text: message }), h("div", { class: "links" }, buttons.length ? buttons : close));
  app.append(box);
  return box;
}
// Progress that can't be read may be the only copy, so it is never written over unasked.
if (got.raw) {
  const save = h("a", { class: "link", download: "home-note-unreadable.json", href: URL.createObjectURL(new Blob([got.raw], { type: "application/json" })), text: "Download it" });
  const again = h("button", { class: "link", type: "button", text: "Start over without it" });
  const box = notice(got.message + " What you do now won't be saved until you choose.", save, again);
  again.addEventListener("click", () => { disk.unblock(); store.touch("saved"); box.remove(); shell.screen.focusHeading(); });
}

startRouter({ onRoute: show });
