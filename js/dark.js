// The one appearance setting: a switch named "Dark". js/theme.js has already set the page.
import { h } from "./ui.js";

const theme = window.HomeNoteTheme, root = document.documentElement;
const system = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : system.matches);
const all = new Set();
const sync = () => { for (const el of all) { if (el.isConnected || !el.seen) el.setAttribute("aria-checked", String(isDark())); else all.delete(el); el.seen ||= el.isConnected; } };
system.addEventListener("change", sync);
// another tab, or another of the sites
addEventListener("storage", (e) => { if (e.key === "design.settings") { theme.apply(theme.read()); sync(); } });

export function darkSwitch() {
  const el = h("button", { type: "button", class: "switch", role: "switch", "aria-checked": String(isDark()), on: { click: () => { theme.choose(isDark() ? "light" : "dark"); sync(); } } }, h("span", { class: "track" }), "Dark");
  all.add(el);
  return el;
}
