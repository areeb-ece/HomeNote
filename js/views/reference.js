// Look it up: the notes and chords of a key, intervals, and the words the course explains.
// It opens from a paused session too, where it must not leave that session: then `inside` is set.
import { h } from "../ui.js";
import { ask, bed, big, field, key, link, p, q, rows, tell, word, words } from "../keys.js";
import theory from "../lib/content/theory.js";
import { chordsInKey, showNumeral } from "../lib/numeral.js";
import { chordSound } from "../lib/gen/progression.js";
import { earInterval, intervalNote, keyScale } from "../lib/theory.js";
import { nameOf, pitchClass } from "../lib/note.js";
import { terms } from "../lib/glossary.js";
import { plainMusic } from "../lib/music-text.js";
import { capital } from "../lib/drills/contract.js";
import { say } from "./bits.js";

// The key last looked at, for this visit only.
let root = "G", mode = "major";
const plainName = (n) => showNumeral(n).map((x) => x.text).join("");
const steps = (n) => (n === 0 ? "the same note" : `${n} half ${n === 1 ? "step" : "steps"}`);

const view = {
  id: "reference",
  title: "Look it up",
  /** ctx.inside(): goes back to the paused session. */
  mount(screen, ctx) {
    const { inside } = ctx, play = (events) => ctx.sound.play(events);
    const go = (part) => { if (inside) show(part); else ctx.go("reference", part ? { part } : {}); };
    const top = inside ? [h("div", { class: "bar0" }, link("Back to the session", inside))] : [ctx.nav("reference")];
    const more = (...list) => h("div", { class: "links" }, list.map(([text, part]) => link(text, () => go(part))));
    const show = (part) => ({ intervals, words: glossary, key: pickKey }[part] ?? chords)();

    /** The seven keys are the notes of the key. Pressing one shows the chord on it. */
    function chords(n = 1, sounding = false) {
      const chord = chordsInKey(root, mode)[n - 1], notes = chord.notes.map(nameOf), scale = keyScale(root, mode);
      const hear = () => play(chordSound(root, [chord.numeral], { each: 2 }).events);
      const gaps = scale.map((note, i) => mode === "major" ? i !== 2 && i !== 6 : i !== 1 && i !== 4);
      screen.show({
        top, focus: sounding ? "none" : "heading", say: sounding ? `${chord.symbol}: ${notes.join(" ")}` : undefined,
        stage: [ask([say(`${plainName(chord.numeral)} in ${root} ${mode} is ${chord.symbol}`)], more(["Change the key", "key"], ["Intervals", "intervals"], ["Words", "words"])), words(notes, { large: true })],
        keys: bed(7, scale.map((note, i) => key([big(String(i + 1)), word(plainMusic(nameOf(note)))], { pressed: i === n - 1, gap: gaps[i], data: { key: i + 1 }, run() { chords(i + 1, true); screen.beds.querySelector(`[data-key="${i + 1}"]`)?.focus({ preventScroll: true }); } })), "nums look"),
        pedal: { label: "Hear it", run: hear },
      });
    }
    function pickKey() {
      const list = [...theory.naming[mode === "major" ? "drillKeysMajor" : "drillKeysMinor"]].sort((a, b) => pitchClass(a) - pitchClass(b));
      const modes = bed(2, ["major", "minor"].map((m) => key(capital(m), { pressed: m === mode, run: () => { mode = m; if (!theory.naming[m === "major" ? "drillKeysMajor" : "drillKeysMinor"].includes(root)) root = m === "major" ? "C" : "A"; pickKey(); } })), "row2");
      screen.show({ top, focus: "keys", stage: ask("Which key?"), keys: [bed(3, list.map((k) => key(big(plainMusic(k)), { pressed: k === root, run: () => { root = k; go(null); } })), "many"), modes], pedal: { label: "Back", run: () => go(null) } });
    }
    function intervals(at = null) {
      const list = theory.intervals.filter((i) => i.semitones > 0 && i.semitones <= 12 && earInterval(i.id) === i.id), i = list.find((x) => x.id === at), pair = i && ["C4", intervalNote("C4", i.id)];
      const hear = () => play([{ t: 0, dur: 0.9, notes: [pair[0]], sound: "keys" }, { t: 0.9, dur: 0.9, notes: [pair[1]], sound: "keys" }, { t: 2, dur: 1.6, notes: pair, sound: "keys" }]);
      screen.show({
        top, focus: i ? "none" : "heading", say: i ? `${i.name}: ${steps(i.semitones)}` : undefined,
        stage: i ? [ask([say(capital(i.name))], q(`${capital(steps(i.semitones))}${i.hearAs ? `. In a key, like ${i.hearAs}` : ""}.`)), words(pair.map(nameOf), { large: true })] : ask("How far apart are two notes?", p("Press one to see it from C and hear it.")),
        keys: bed(3, list.map((x) => key(capital(x.name), { pressed: x.id === at, data: { interval: x.id }, run() { intervals(x.id); screen.beds.querySelector(`[data-interval="${x.id}"]`)?.focus({ preventScroll: true }); } })), "many"),
        pedal: i ? { label: "Hear it", run: hear } : { label: "Back", run: () => go(null) },
      });
    }
    function glossary() {
      const find = field("Find a word", { type: "search", autocomplete: "off" }), list = h("div", null), sorted = [...terms].sort((a, b) => a.term.localeCompare(b.term));
      const draw = () => {
        const text = find.input.value.trim().toLowerCase(), hits = sorted.filter((t) => t.term.toLowerCase().includes(text));
        // A word that only turns up in an explanation comes after the words themselves.
        const also = text.length > 2 ? sorted.filter((t) => !hits.includes(t) && t.meaning.toLowerCase().includes(text)) : [], all = [...hits, ...also];
        list.replaceChildren(all.length ? rows(all.map((t) => ({ label: capital(t.term), run: () => screen.cover([tell([say(capital(t.term))], q(t.meaning))]) })), { close: true, two: true }) : p("The course doesn’t explain that word."));
      };
      find.input.addEventListener("input", draw);
      draw();
      screen.show({ top, stage: h("div", { class: "pad" }, h("h1", { class: "sr-only", text: "Words" }), find.el, list), keys: [], pedal: { label: "Back", run: () => go(null) } });
    }
    show(ctx.params.part);
    return () => {};
  },
};
export default view;

/** Over whatever is paused, and back to it. */
export function lookUp(ctx) {
  const page = ctx.shell.push({ onEscape: () => end() }), stop = view.mount(page, { ...ctx, params: {}, inside: () => end() });
  const end = () => { stop?.(); ctx.sound.stopAll(); page.pop(); };
}
