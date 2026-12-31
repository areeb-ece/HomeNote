import { h, clear } from "../ui.js";
import { SOUNDS } from "../lib/synth/render.js";
import { SESSION_MINUTES, newState } from "../lib/state/schema.js";
import { readState, outline } from "../lib/state/migrate.js";
import { dayOf } from "../lib/date.js";
import { calibration } from "./calibrate.js";
import { openMic } from "./mic.js";
import { micLevel } from "./inputs/shared.js";

/** The mic switch and its check, also part of the first run. */
export function micSetting(el, ctx) {
  const { store, sound } = ctx, status = h("div", { class: "stack", role: "status" }), set = (part) => store.patch("saved", { settings: { ...store.state.saved.settings, ...part } });
  let level = null;
  const stop = () => { level?.destroy(); level = null; sound.mic.close(); };
  const check = h("input", { type: "checkbox", id: "useMic" });
  check.checked = store.state.saved.settings.mic;
  check.addEventListener("change", async () => {
    stop(); clear(status);
    if (!check.checked) { set({ mic: false }); return; }
    store.state.micTold = false;
    const mic = await openMic(ctx);
    if (!mic) { check.checked = false; return; }
    set({ mic: true });
    level = micLevel(mic);
    status.append(h("p", { text: "Sing or play something. The bar should move." }), level, h("div", { class: "actions" }, h("button", { type: "button", class: "sd-btn", text: "It works", on: { click: () => { stop(); clear(status); } } })));
  });
  const phones = h("input", { type: "checkbox", id: "phones" });
  phones.checked = store.state.saved.settings.headphones;
  phones.addEventListener("change", () => set({ headphones: phones.checked }));
  el.append(h("label", { class: "sd-check check-row" }, check, "Listen with the microphone"), h("p", { class: "sd-note", text: "It hears you sing and play. The sound stays in this tab and is never saved." }), status, h("label", { class: "sd-check check-row" }, phones, "I use headphones"));
  return stop;
}
const segmented = (label, options, value, set) => {
  const group = h("div", { class: "sd-seg", role: "group", "aria-label": label }, options.map(([v, text]) => h("button", { type: "button", "aria-pressed": String(v === value), text, on: { click: (e) => { set(v); for (const b of group.children) b.setAttribute("aria-pressed", String(b === e.currentTarget)); } } })));
  return h("div", { class: "sd-field" }, h("span", { class: "sd-label", text: label }), group);
};
/** Guitar or keyboard, also part of the first run. */
export const instrumentSetting = (ctx) => segmented("Instrument", [["guitar", "Guitar"], ["keyboard", "Keyboard"]], ctx.store.state.saved.settings.instrument, (instrument) => ctx.store.patch("saved", { settings: { ...ctx.store.state.saved.settings, instrument } }));

export default {
  id: "settings",
  title: "Settings",
  mount(el, ctx) {
    const { store } = ctx, set = (part) => store.patch("saved", { settings: { ...store.state.saved.settings, ...part } }), { settings } = store.state.saved;
    const left = h("input", { type: "checkbox" });
    left.checked = settings.leftHanded;
    left.addEventListener("change", () => set({ leftHanded: left.checked }));
    const mic = h("div", { class: "stack" }), taps = h("div", { class: "stack" });
    const sounds = SOUNDS.map((s) => {
      const box = h("input", { type: "checkbox" });
      box.checked = !settings.sounds.includes(s.id);
      box.addEventListener("change", () => { const off = store.state.saved.settings.sounds.filter((x) => x !== s.id); set({ sounds: box.checked ? off : [...off, s.id] }); });
      return h("label", { class: "sd-check check-row" }, box, s.name);
    });
    el.append(h("h1", { text: "Settings" }),
      h("section", { class: "stack" }, instrumentSetting(ctx), h("label", { class: "sd-check check-row" }, left, "Left-handed fretboard"), segmented("Minutes a session", SESSION_MINUTES.map((m) => [m, String(m)]), settings.minutes, (minutes) => set({ minutes }))),
      h("section", { class: "stack" }, h("h2", { text: "Microphone" }), mic),
      h("section", { class: "stack" }, h("h2", { text: "Tap timing" }), h("p", { text: "Sound reaches you a little late, most of all over Bluetooth. Measure it once for each pair of headphones or speakers." }), taps),
      h("section", { class: "stack" }, h("h2", { text: "Sounds in drills" }), h("div", { class: "checks" }, sounds)),
      backup(ctx));
    const ends = [micSetting(mic, ctx), calibration(taps, ctx)];
    return () => { for (const end of ends) end(); };
  },
};

function backup(ctx) {
  const { store } = ctx, note = h("div", { class: "stack", role: "status" });
  const button = (text, run, cls = "sd-btn") => h("button", { type: "button", class: cls, text, on: { click: run } });
  const download = () => {
    store.patch("saved", { lastBackupAt: Date.now() });
    const url = URL.createObjectURL(new Blob([JSON.stringify(store.state.saved)], { type: "application/json" })), a = h("a", { href: url, download: `home-note-${dayOf(Date.now())}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e4);
    note.textContent = "Saved to your downloads.";
  };
  const file = h("input", { type: "file", accept: "application/json,.json", class: "sr-only", id: "restoreFile", tabindex: "-1" });
  const place = (saved) => { const o = outline(saved); return h("ul", { class: "facts" }, h("li", { text: `Week ${saved.position.week}, day ${saved.position.day}` }), h("li", { text: `${o.sessions ?? saved.sessions.length} sessions, ${o.cards ?? saved.cards.length} cards` })); };
  const replace = (saved, done) => { store.set("saved", saved); clear(note).append(h("p", { text: done })); };
  file.addEventListener("change", async () => {
    const [f] = file.files;
    file.value = "";
    if (!f) return;
    const got = readState(await f.text());
    if (!got.state) { note.textContent = `${got.message} Nothing was changed.`; return; }
    clear(note).append(h("p", { text: "In this browser now:" }), place(store.state.saved), h("p", { text: "In the file:" }), place(got.state),
      h("div", { class: "actions" }, button("Replace with the file", () => replace(got.state, "Restored."), "sd-btn sd-primary"), button("Keep what is here", () => clear(note))));
  });
  const reset = () => clear(note).append(h("p", { text: "This erases your place in the course, your cards and every score. Download a backup first if you might want them." }), h("div", { class: "actions" }, button("Erase everything", () => { replace(newState(), "Erased."); ctx.go("start"); }, "sd-btn sd-danger"), button("Keep it", () => clear(note))));
  return h("section", { class: "stack" }, h("h2", { text: "Your progress" }), h("p", { text: "It is kept in this browser only. A backup file also moves it to another device." }),
    h("div", { class: "actions" }, button("Download a backup", download), button("Restore from a file", () => file.click()), button("Start over", reset)), file, note);
}
