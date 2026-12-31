// Start-up: the navigation, and whichever view the address names.
import { createStore } from "./store.js";
import { startRouter, routeTo } from "./router.js";
import { attachMenu, clear, h } from "./ui.js";
import { load, keepSaved } from "./save.js";
import { createSound } from "./audio/index.js";
import { askForCheck } from "./views/gate-dialog.js";
import today from "./views/today.js";
import session from "./views/session.js";
import lesson from "./views/lesson.js";
import practice from "./views/practice.js";
import songLab from "./views/song-lab.js";
import sketchpad from "./views/sketchpad.js";
import courseMap from "./views/course-map.js";
import reference from "./views/reference.js";
import progress from "./views/progress.js";
import settings from "./views/settings.js";
import firstRun from "./views/first-run.js";

const VIEWS = Object.fromEntries([today, session, lesson, practice, songLab, sketchpad, courseMap, reference, progress, settings, firstRun].map((v) => [v.id, v]));
/** The destinations behind "More" on a narrow screen. */
const MORE = ["sketch", "reference", "progress", "settings"];

const root = document.documentElement;
const main = document.getElementById("view");
const more = document.getElementById("btnMore");
const links = document.querySelectorAll("a[data-route]");

// saved: the document that is written to disk. Everything else is for this visit only.
const got = load();
const store = createStore({ saved: got.state });
const disk = keepSaved(store, { onProblem: (message) => notice(message), blocked: !!got.raw });
const go = (name, params) => { location.hash = routeTo(name, params); };
const sound = createSound({ store, ask: () => askForCheck(ctx), onProblem: (message) => notice(message) });
const ctx = { store, go, sound, notice };

let unmount = null, first = true, current = "today";

function show({ name, params }) {
  if (typeof unmount === "function") unmount();
  sound.stopAll();
  current = name;
  clear(main);
  unmount = VIEWS[name].mount(main, { ...ctx, params });
  for (const a of links) {
    if (a.dataset.route === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  }
  if (MORE.includes(name)) more.setAttribute("aria-current", "true"); else more.removeAttribute("aria-current");
  // Always the same, so a tab or history list can never give an answer away.
  document.title = "Home Note";
  if (first) { first = false; return; }
  scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

attachMenu(more, () => MORE.map((name) => ({ label: VIEWS[name].title, current: name === current, run: () => go(name) })));

// A link to "#view" would be read as an address, so the skip link is a button.
document.getElementById("skip").addEventListener("click", () => main.focus());

// Offline there's no settings panel, so a light/dark button stands in.
if (!window.SiteDesign) {
  const btn = document.getElementById("btnTheme");
  const name = () => (btn.textContent = root.dataset.theme === "light" ? "Dark" : "Light");
  btn.hidden = false;
  name();
  btn.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    // Stored as a bare string, because js/theme.js reads it before any module loads.
    try { localStorage.setItem("homenote.theme", root.dataset.theme); } catch (e) { /* this visit only */ }
    name();
  });
}

/** A line above the page that stays until it is dealt with. */
function notice(message, ...buttons) {
  const box = h("div", { class: "sd-callout sd-warn notice", role: "status" }, h("p", { text: message }), buttons.length ? h("div", { class: "actions" }, buttons) : null);
  main.before(box);
  return box;
}
// Progress that can't be read may be the only copy, so it is never written over unasked.
if (got.raw) {
  const save = h("a", { class: "sd-btn", download: "home-note-unreadable.json", href: URL.createObjectURL(new Blob([got.raw], { type: "application/json" })), text: "Download it" });
  const again = h("button", { class: "sd-btn", type: "button", text: "Start over without it" });
  const box = notice(got.message + " What you do now won't be saved until you choose.", save, again);
  again.addEventListener("click", () => { disk.unblock(); store.touch("saved"); box.remove(); main.focus(); });
}

startRouter({ onRoute: show });
