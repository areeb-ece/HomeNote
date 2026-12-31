// Any drill, free of the schedule. What is answered here counts toward review.
import { h, clear } from "../ui.js";
import drills from "../lib/content/drills.js";
import { DRILLS } from "../lib/drills/index.js";
import { drillInfo } from "../lib/drills/contract.js";
import { createPicker } from "../lib/session/choose.js";
import { weekDrills, weekRhythms, firstWeek, withInstrument } from "../lib/session/course.js";
import { isPoly, patternOf } from "../lib/rhythm.js";
import { say } from "./bits.js";
import { questions } from "./blocks.js";
import { openMic } from "./mic.js";

const GROUPS = [["ear", "Ear"], ["sing", "Sing"], ["rhythm", "Rhythm"], ["instrument", "Instrument"], ["written", "Written"]];
/** These have no list of their own in the weeks: they come with the patterns of the rhythm block. */
const BY_RHYTHM = new Set(["rhythm-tap", "poly-tap"]);
const opens = (id) => (id === "rhythm-tap" ? 1 : firstWeek(id));
/** The newest version of a drill the person has reached, or the first one there is. */
function paramsNow(id, saved) {
  if (id === "rhythm-tap") return { patterns: [...new Set(Array.from({ length: saved.position.week }, (_, i) => weekRhythms(i + 1, saved)).flat())].filter((r) => !isPoly(patternOf(r))) };
  for (let w = saved.position.week; w > 0; w--) { const d = weekDrills(w, saved).find((x) => x.drill === id); if (d) return d.params; }
  return withInstrument(id, {}, saved.settings);
}
const when = (id, saved) => (opens(id) > saved.position.week ? `From week ${opens(id)}` : "Later this week");
const reached = (id, saved) => (BY_RHYTHM.has(id) && opens(id) <= saved.position.week) || saved.unlocked.includes(id) || Array.from({ length: saved.position.week }, (_, i) => i + 1).some((w) => weekDrills(w, saved).some((d) => d.drill === id));

export default {
  id: "practice",
  title: "Practice",
  mount(el, ctx) {
    const { store } = ctx, { saved } = store.state, id = ctx.params.drillId;
    if (id) return drillScreen(el, ctx, id);
    el.append(h("h1", { text: "Practice" }));
    for (const [family, title] of GROUPS) {
      const list = drills.drills.filter((d) => d.family === family && DRILLS.has(d.id));
      if (!list.length) continue;
      el.append(h("h2", { text: title }), h("ul", { class: "sd-nav drills" }, list.map((d) => h("li", null, h("a", { href: `#/practice/${d.id}` }, h("span", { text: d.name }), reached(d.id, saved) ? null : h("span", { class: "sd-tag", text: when(d.id, saved) }))))));
    }
  },
};

function drillScreen(el, ctx, id) {
  const { store } = ctx, { saved } = store.state, info = DRILLS.has(id) && GROUPS.some(([f]) => f === drillInfo(id).family) ? drillInfo(id) : null;
  el.append(h("p", { class: "sd-note" }, h("a", { href: "#/practice", text: "Practice" })));
  if (!info) { el.append(h("h1", { text: "No such drill" })); return undefined; }
  const box = h("div", { class: "stack" });
  let off = null, mic = null, alive = true;
  el.append(h("h1", { text: info.name }), box);
  const ready = (score = null) => {
    off?.(); off = null;
    const params = paramsNow(id, store.state.saved), fields = [];
    /** A list with this week's own setting always in it. Gives null while that one is chosen. */
    const choice = (label, name, options, value, now = value) => {
      const all = options.some(([v]) => v === value) ? options : [[value, now], ...options], s = h("select", { class: "sd-select", id: name }, all.map(([v, t]) => h("option", { value: v, text: t })));
      s.value = value;
      fields.push(h("div", { class: "sd-field" }, h("label", { class: "sd-label", for: name, text: label }), s));
      return () => (s.value === value ? null : s.value);
    };
    const set = (name) => params[name] ?? info.params[name];
    const how = choice("Questions", "pCount", [["10", "10"], ["20", "20"], ["0", "Until I stop"]], "10");
    const degrees = Array.isArray(info.params.degrees) ? choice("Notes", "pDegrees", [["1,3,5", "1 3 5"], ["1,2,3,4,5", "1 to 5"], ["1,2,3,4,5,6,7", "1 to 7"]], set("degrees").join(","), set("degrees").join(" ")) : null;
    const keys = "keys" in info.params ? choice("Keys", "pKeys", [["one-per-day", "One key today"], ["two-per-day", "Two keys today"], ["random", "Any key"]], String(set("keys")), [set("keys")].flat().join(" ")) : null;
    const bpm = info.params.bpm ? choice("Speed", "pBpm", [["50", "Slow"], ["60", "Medium"], ["80", "Fast"]], String(set("bpm")), `${set("bpm")} BPM`) : null;
    clear(box).append(...(score ? [h("p", { class: "lead", text: `${score.right} of ${score.asked} right.` })] : [h("p", null, say(info.intro))]),
      ...(reached(id, store.state.saved) ? [] : [ h("div", { class: "sd-callout sd-warn" }, h("p", { text: `${opens(id) > store.state.saved.position.week ? `The course gets here in week ${opens(id)}.` : "The course gets here later this week."} You can try it now, but the lessons before it make it easier.` }))]),
      h("div", { class: "fields" }, fields), h("div", { class: "actions" }, h("button", { type: "button", class: "sd-btn sd-primary", text: score ? "Again" : "Start", on: { click: async () => {
        const p = { ...params, ...(degrees?.() && { degrees: degrees().split(",") }), ...(keys?.() && { keys: keys() }), ...(bpm?.() && { bpm: +bpm() }) }, count = +(how() ?? 10);
        if (store.state.saved.settings.mic) mic = await openMic(ctx);
        if (alive) go(p, count);
      } } })));
  };
  const go = (params, count) => {
    const picker = createPicker({ saved: () => store.state.saved, now: Date.now, seed: (Math.random() * 2 ** 31) | 0, drills: [{ drill: id, params }] }), tally = { right: 0, asked: 0 };
    const place = h("div", { class: "stack" });
    let stopped = false;
    const finish = () => ready(tally.asked ? tally : null);
    clear(box).append(place, h("div", { class: "actions" }, h("button", { type: "button", class: "sd-btn", text: "Stop here", on: { click: () => { stopped = true; finish(); } } })));
    off = questions(place, { ...ctx, mic: () => mic }, picker, { intro: false, enough: (n) => stopped || (count > 0 && n >= count), onResult: (r) => { tally.asked++; if (r.right) tally.right++; }, onEnd: finish });
  };
  ready();
  return () => { alive = false; off?.(); ctx.sound.mic.close(); };
}
