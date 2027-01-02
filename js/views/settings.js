// Settings: a list of places, each with one thing to decide. The instrument, the microphone
// and the tap timing are also screens of the first visit.
import { h } from "../ui.js";
import { ask, bed, big, key, p, rows, toggle, word } from "../keys.js";
import { darkSwitch } from "../dark.js";
import { SOUNDS } from "../lib/synth/render.js";
import { SESSION_MINUTES, newState } from "../lib/state/schema.js";
import { readState, outline } from "../lib/state/migrate.js";
import { dayOf } from "../lib/date.js";
import { calibration } from "./calibrate.js";
import { micLevel } from "./inputs/shared.js";
import { openMic } from "./mic.js";
import { pickMinutes } from "./today.js";

const change = (ctx, part) => ctx.store.patch("saved", { settings: { ...ctx.store.state.saved.settings, ...part } });

/** Guitar or keyboard, as two keys. then(): after one is pressed. */
export const instrumentKeys = (ctx, redraw) => {
  const { instrument } = ctx.store.state.saved.settings;
  return bed(2, [["guitar", "Guitar"], ["keyboard", "Keyboard"]].map(([id, label]) => key(label, { pressed: id === instrument, data: { instrument: id }, run: () => { change(ctx, { instrument: id }); redraw(id); } })));
};
export const leftHanded = (ctx) => (ctx.store.state.saved.settings.instrument === "guitar" ? toggle("Left-handed fretboard", ctx.store.state.saved.settings.leftHanded, (on) => change(ctx, { leftHanded: on })) : null);

/** The microphone's switch, with a level to see it work. @returns {{ nodes, stop }} */
export function micSetting(ctx) {
  const { store, sound } = ctx, status = h("div", { role: "status" });
  let level = null;
  const stop = () => { level?.destroy(); level = null; status.replaceChildren(); sound.mic.close(); };
  const mic = toggle("Listen with the microphone", store.state.saved.settings.mic, async (on) => {
    stop();
    if (!on) { change(ctx, { mic: false }); return true; }
    store.state.micTold = false;
    const open = await openMic(ctx);
    if (!open) return false;
    change(ctx, { mic: true });
    level = micLevel(open);
    status.replaceChildren(p("Sing or play something. The line should grow."), level);
    return true;
  });
  return { nodes: [mic, status, toggle("I use headphones", store.state.saved.settings.headphones, (on) => change(ctx, { headphones: on }))], stop };
}

const back = (ctx) => ({ label: "Done", go: true, run: () => ctx.go("settings") });
const PARTS = {
  instrument(screen, ctx, top) {
    const draw = (focus) => { screen.show({ top, focus: focus ? "none" : "heading", stage: ask("Which instrument do you play?", leftHanded(ctx)), keys: instrumentKeys(ctx, draw), pedal: back(ctx) }); if (focus) screen.beds.querySelector(`[data-instrument="${focus}"]`)?.focus({ preventScroll: true }); };
    draw();
  },
  minutes(screen, ctx, top) {
    const draw = (focus) => {
      const { minutes } = ctx.store.state.saved.settings;
      screen.show({
        top, focus: focus ? "none" : "heading", stage: ask("How long is a usual day?", p("You can pick another length for one day on Today.")), pedal: back(ctx),
        keys: bed(5, SESSION_MINUTES.map((m) => key([big(String(m)), m === minutes ? word("min") : null].filter(Boolean), { pressed: m === minutes, name: `${m} minutes a day`, data: { minutes: m }, run: () => { change(ctx, { minutes: m }); pickMinutes(ctx.store, null); draw(m); } })), "minutes low"),
      });
      if (focus) screen.beds.querySelector(`[data-minutes="${focus}"]`)?.focus({ preventScroll: true });
    };
    draw();
  },
  sound(screen, ctx, top) {
    let off = null;
    const main = () => {
      const mic = micSetting(ctx), { settings } = ctx.store.state.saved;
      off = mic.stop;
      screen.show({
        top, keys: bed(1, [key("Measure tap timing", { run: timing })], "low"), pedal: back(ctx),
        stage: h("div", { class: "pad" }, h("h1", { text: "Sound and microphone" }), h("section", { class: "group" }, p("It hears you sing and play. The sound stays in this tab and is never saved."), mic.nodes),
          h("section", { class: "group" }, h("h2", { text: "Sounds in drills" }), h("div", { class: "toggles" }, SOUNDS.map((s) => toggle(s.name, !settings.sounds.includes(s.id), (on) => { const rest = ctx.store.state.saved.settings.sounds.filter((x) => x !== s.id); change(ctx, { sounds: on ? rest : [...rest, s.id] }); }))))),
      });
    };
    const timing = () => { off?.(); off = calibration(screen, ctx, { top, done: { label: "Done", run: () => { off?.(); main(); } } }); };
    main();
    return () => off?.();
  },
  backup: (screen, ctx, top) => backup(screen, ctx, top),
};

export default {
  id: "settings",
  title: "Settings",
  mount(screen, ctx) {
    const top = [ctx.nav("settings")], { part } = ctx.params, { settings } = ctx.store.state.saved;
    if (part) { if (Object.hasOwn(PARTS, part)) return PARTS[part](screen, ctx, top); ctx.go("settings"); return undefined; }
    screen.show({
      top, keys: [], pedal: null,
      stage: h("div", { class: "pad" }, h("h1", { class: "sr-only", text: "Settings" }), rows([
        { node: h("div", { class: "row" }, darkSwitch()), li: { class: "only-narrow" } }, { label: "Look it up", href: "#/reference", li: { class: "only-narrow" } },
        { label: "Your instrument", href: "#/settings/instrument" }, { label: "Sound and microphone", href: "#/settings/sound" }, { label: "Minutes a day", href: "#/settings/minutes" },
        { node: h("div", { class: "row" }, toggle("Go on by itself", settings.goOn, (on) => change(ctx, { goOn: on }))) },
        { label: "Back up or restore", href: "#/settings/backup" }, { label: "New to this? Start here", href: "#/start" },
      ])),
    });
    return undefined;
  },
};

/** A file to keep, a file to come back from, and a clean start. Nothing is replaced unasked. */
function backup(screen, ctx, top) {
  const { store } = ctx, note = h("p", { class: "p", role: "status" });
  const download = () => {
    store.patch("saved", { lastBackupAt: Date.now() });
    const url = URL.createObjectURL(new Blob([JSON.stringify(store.state.saved)], { type: "application/json" })), a = h("a", { href: url, download: `home-note-${dayOf(Date.now())}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e4);
    note.textContent = "Saved to your downloads.";
  };
  const file = h("input", { type: "file", accept: "application/json,.json", class: "sr-only", id: "restoreFile", tabindex: "-1", "aria-hidden": "true" });
  const main = (said = "") => {
    note.textContent = said;
    screen.show({
      top, stage: [ask("Your progress is only in this browser.", p("A backup file keeps it safe, and moves it to another device."), note), file],
      keys: bed(2, [key("Restore from a file", { run: () => file.click() }), key("Start over", { run: reset })], "low"), pedal: { label: "Download a backup", go: true, run: download },
    });
  };
  const place = (saved) => { const o = outline(saved); return [`Week ${o.week}, day ${o.day}`, `${o.sessions} ${o.sessions === 1 ? "session" : "sessions"}`, `${o.cards} ${o.cards === 1 ? "card" : "cards"}`, `${o.charts + o.pieces} songs and sketches`]; };
  file.addEventListener("change", async () => {
    const [f] = file.files;
    file.value = "";
    if (!f) return;
    const got = readState(await f.text());
    if (!got.state) { note.textContent = `${got.message} Nothing was changed.`; return; }
    const here = place(store.state.saved), there = place(got.state);
    screen.show({
      stage: h("div", { class: "pad say" }, h("h1", { text: "Replace what is here with the file?" }), h("table", { class: "res versus" }, h("thead", null, h("tr", null, h("th", { scope: "col", text: "Here now" }), h("th", { scope: "col", text: "In the file" }))), h("tbody", null, here.map((t, i) => h("tr", null, h("td", { text: t }), h("td", { text: there[i] })))))),
      keys: bed(1, [key("Replace with the file", { run: () => { store.set("saved", got.state); main("Restored."); } })], "low"), pedal: { label: "Keep what is here", go: true, run: () => main() },
    });
  });
  const reset = () => screen.show({
    stage: ask("Erase everything?", p("Your place in the course, your cards, songs and every score go. Download a backup first if you might want them.")),
    keys: bed(1, [key("Erase everything", { run: () => { store.set("saved", newState()); ctx.go("start"); } })], "low"), pedal: { label: "Keep it", go: true, run: () => main() },
  });
  main();
}
