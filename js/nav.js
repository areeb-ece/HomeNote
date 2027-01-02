// The header outside a session. Places turn up as the course reaches them; their addresses
// work from the start.
import { h, icon } from "./ui.js";
import { darkSwitch } from "./dark.js";

/** The places a person has reached. The course asks for a song on the first project day. */
export const places = (saved) => [
  ["today", "Today", "#/"],
  saved.sessions.length > 0 && ["practice", "Practice", "#/practice"],
  (saved.position.week > 1 || saved.position.day >= 6 || saved.charts.length > 0 || saved.pieces.length > 0) && ["song", "Songs", "#/song"],
  ["course", "Course", "#/course"],
].filter(Boolean);

/** @param {string} on the place this screen belongs to */
export function nav(saved, on) {
  const a = (id, label, href, props = {}) => h("a", { href, "aria-current": id === on ? "page" : null, ...props }, label);
  return h("nav", { class: "nav", "aria-label": "Places" },
    h("span", { class: "word", text: "Home Note" }),
    places(saved).map(([id, label, href]) => a(id, label, href)),
    h("div", { class: "rest" },
      a("reference", "Look it up", "#/reference", { class: "wide" }), a("settings", "Settings", "#/settings", { class: "wide" }), h("span", { class: "wide" }, darkSwitch()),
      a("settings", icon("more"), "#/settings", { class: "icon narrow", "aria-label": "More" })));
}
