// Practice: five groups of drills, and any drill free of the schedule. What is answered here
// counts toward review.
import { h, icon } from "../ui.js";
import { ask, bed, field, key, p, q, rows, tell, unseen } from "../keys.js";
import { DRILLS } from "../lib/drills/index.js";
import { drillInfo } from "../lib/drills/contract.js";
import { createPicker } from "../lib/session/choose.js";
import { groupOf, GROUPS, offer, opensIn, pairDrill, pairTitle, paramsNow, reached } from "../lib/session/practice.js";
import { tuneEvents, tunesBy } from "../lib/gen/tune.js";
import { plainMusic } from "../lib/music-text.js";
import { holdKey } from "./bits.js";
import { questions } from "./blocks.js";
import { openMic } from "./mic.js";
import { lookUp } from "./reference.js";
import { NOTES } from "./song-file.js";

/** The pedal on Practice and on How you're doing: the pair mixed up most, or the last drill used. */
export function offerPedal(ctx) {
  const o = offer(ctx.store.state.saved, Date.now());
  return o && { label: o.label, go: true, run: () => ctx.go("practice", { drillId: o.id }) };
}

export default {
  id: "practice",
  title: "Practice",
  mount(screen, ctx) {
    const id = ctx.params.drillId, top = [ctx.nav("practice")];
    if (id === "tunes") return tunes(screen, ctx, top);
    if (id) return drill(screen, ctx, id, top);
    screen.show({
      top, stage: h("div", { class: "pad" }, unseen("Practice"), rows(GROUPS.map(([group, label]) => ({ label, href: `#/drills/${group}` })), { huge: true })),
      keys: bed(2, [key("Tunes to play", { href: "#/practice/tunes" }), key("How you’re doing", { href: "#/progress" })], "low"), pedal: offerPedal(ctx),
    });
    return undefined;
  },
};

/** Tunes from the course to hear and play back, and a home note to play them over. */
function tunes(screen, ctx, top) {
  const list = tunesBy(ctx.store.state.saved.position.week), held = [];
  const one = (label, name, start) => { const k = holdKey(label, async (done) => { for (const o of held) if (o !== k) o.quiet(); return start(done); }); k.setAttribute("aria-label", name); held.push(k); return k; };
  const drones = NOTES.map((n) => one(plainMusic(n), `Hold ${plainMusic(n)}`, () => ctx.sound.drone([`${n}2`])));
  const row = (t) => { const k = one(t.title, t.title, (onEnd) => ctx.sound.play(tuneEvents(t), { onEnd })); k.className = ""; return { node: k }; };
  screen.show({
    top, pedal: null, keys: bed(3, drones, "many"),
    stage: h("div", { class: "pad say" }, h("h1", { text: list.length ? "Play along" : "Hold a home note" }), p(list.length ? "Hear a tune, then find it on your instrument. The keys hold a home note under it." : "Play over it and listen for the notes that settle. Tunes come later in the course."), list.length ? rows(list.map(row), { close: true }) : null),
  });
  return () => { for (const k of held) k.quiet(); };
}

/** One drill, or one held to the two things in a mix-up's key. */
function drill(screen, ctx, id, top) {
  const { store } = ctx, pair = id.includes(">") ? pairDrill(id, store.state.saved) : null, drillId = pair?.drill ?? id;
  if (!DRILLS.has(drillId) || !groupOf(drillId)) {
    screen.show({ top, stage: ask("There is no such drill"), keys: [], pedal: { label: "Back to Practice", go: true, run: () => ctx.go("practice") } });
    return undefined;
  }
  const info = drillInfo(drillId), group = groupOf(drillId), base = pair?.params ?? paramsNow(drillId, store.state.saved);
  const name = pair ? pairTitle(id) : info.name, chosen = { count: 10 }, holding = new Set();
  let off = null, mic = null, alive = true, lid = null;
  const context = { ...ctx, mic: () => mic, onHold: (fn) => { holding.add(fn); return () => holding.delete(fn); } };

  function first(score = null) {
    off?.();
    off = null;
    const { saved } = store.state, week = opensIn(drillId, saved), early = !pair && !reached(drillId, saved);
    const warning = early && `${week ? `The course gets here in week ${week}` : "The course gets here later this week"}. You can try it now, but the lessons before it make it easier.`;
    screen.show({
      top, stage: score ? tell(`${score.right} of ${score.asked} right`) : ask(name, p(info.intro), warning && p(warning)),
      keys: bed(2, [key("Change", { name: "Change how it is set", run: change }), key(GROUPS.find((g) => g[0] === group)[1], { name: `Back to ${GROUPS.find((g) => g[0] === group)[1]}`, href: `#/drills/${group}` })], "low"),
      pedal: { label: score ? "Again" : "Start", go: true, run: start },
    });
  }

  /** What can be changed: how many questions, and the settings this drill has. */
  function change() {
    const fields = [], set = (x) => base[x] ?? info.params[x];
    /** A list with this week's own setting always in it. */
    const choice = (of, label, options, value, now = value) => {
      const all = options.some(([v]) => v === value) ? options : [[value, now], ...options], f = field(label, { options: all, value: chosen[of] ?? value });
      fields.push([of, f, value]);
    };
    choice("count", "Questions", [["10", "10"], ["20", "20"], ["0", "Until I stop"]], "10");
    if (!pair && Array.isArray(info.params.degrees)) choice("degrees", "Notes", [["1,3,5", "1 3 5"], ["1,2,3,4,5", "1 to 5"], ["1,2,3,4,5,6,7", "1 to 7"]], set("degrees").join(","), plainMusic(set("degrees").join(" ")));
    if ("keys" in info.params) choice("keys", "Keys", [["one-per-day", "One key today"], ["two-per-day", "Two keys today"], ["random", "Any key"]], String(set("keys")), plainMusic([set("keys")].flat().join(" ")));
    if (info.params.bpm) choice("bpm", "Speed", [["50", "Slow"], ["60", "Medium"], ["80", "Fast"]], String(set("bpm")), `${set("bpm")} BPM`);
    screen.cover([h("div", { class: "pad say" }, h("h1", { text: "Change the drill" }), h("div", { class: "fields" }, fields.map(([, f]) => f.el)))], { label: "Done", alone: true, run() { for (const [of, f, value] of fields) chosen[of] = of !== "count" && f.input.value === value ? undefined : f.input.value; } });
  }
  const paramsChosen = () => ({ ...base, ...(chosen.degrees && { degrees: chosen.degrees.split(",") }), ...(chosen.keys && { keys: chosen.keys }), ...(chosen.bpm && { bpm: +chosen.bpm }) });

  async function start() {
    ctx.sound.unlock();
    if (store.state.saved.settings.mic) mic = await openMic(ctx);
    if (!alive) { mic?.close(); return; }
    const count = +chosen.count, picker = createPicker({ saved: () => store.state.saved, now: Date.now, seed: (Math.random() * 2 ** 31) | 0, drills: [{ drill: drillId, params: paramsChosen() }], pace: !pair });
    const tally = { right: 0, asked: 0 };
    const finish = () => first(tally.asked ? tally : null);
    const bar = () => screen.setTop(h("div", { class: "bar0" }, h("p", { class: "count" }, h("span", { class: "sr-only", text: "Question " }), count ? `${Math.min(count, tally.asked + 1)} of ${count}` : String(tally.asked + 1)), h("button", { type: "button", class: "icon", "aria-label": "Pause", on: { click: () => pause(finish) } }, icon("pause"))));
    off = questions(screen, context, picker, { intro: false, enough(n) { if (!count || n < count) bar(); return count > 0 && n >= count; }, onResult(r) { tally.asked++; if (r.right) tally.right++; }, onEnd: finish });
  }
  function pause(finish) {
    if (lid) return;
    for (const fn of [...holding]) fn(true);
    ctx.sound.stopAll();
    const close = () => { lid?.pop(); lid = null; };
    const resume = () => { close(); for (const fn of [...holding]) fn(false); };
    lid = ctx.shell.push({ onEscape: resume });
    lid.show({ top: [], stage: tell("Paused", q(name)), keys: bed(2, [key("Look it up", { run: () => lookUp(ctx) }), key("Stop here", { run: () => { close(); finish(); } })]), pedal: { label: "Go on", go: true, run: resume } });
  }
  first();
  return () => { alive = false; off?.(); ctx.sound.mic.close(); };
}
