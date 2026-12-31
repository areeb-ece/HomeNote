// What a question says before it is answered: what to do, in the words of the course, and
// whatever may be seen. It gets the public part of a question and nothing else.
import { h } from "../ui.js";
import { say } from "./bits.js";
import { drillInfo } from "../lib/drills/contract.js";
import { showNumeral, sayNumeral } from "../lib/numeral.js";
import { staff } from "./draw/staff.js";

const big = (...parts) => h("p", { class: "ask-big" }, parts), line = (text) => h("p", { class: "lead" }, say(text));
/** A numeral with its small raised figures, read out in words. */
export const numeral = (text) => h("span", { class: "numeral" }, h("span", { "aria-hidden": "true" }, showNumeral(text).map((p) => (p.sup ? h("sup", { text: p.text }) : say(p.text)))), h("span", { class: "sr-only", text: sayNumeral(text) }));

// Any key with this signature draws it; the major one always exists.
const SIGNED = { "#": ["C", "G", "D", "A", "E", "B", "F#"], b: ["C", "F", "Bb", "Eb", "Ab", "Db", "Gb"] };
const signature = ({ sign, count }) => staff({ items: [], clef: "treble", key: `${SIGNED[sign][count]} major`, label: `${count} ${sign === "#" ? "sharp" : "flat"}${count === 1 ? "" : "s"}` });
const bare = (note) => note.replace(/\d/g, "");

const PROMPTS = {
  "sing-degree": (s, ask) => [line(ask), big(say(s.degree))],
  "fret-find": (s) => [line(s.string ? "Find this note on the string named below." : "Find this note on the keys."), big(say(s.note))],
  "staff-read": (s, ask) => [line(ask), staff({ items: [{ notes: [s.note], beats: 4 }], clef: s.clef, label: "One note on a staff" })],
  "spell-scale": (s) => [line(`Write the ${s.scale} scale on ${s.root}.`)],
  "key-signature": (s) => (s.ask === "key" ? [line(`Which ${s.mode} key has this signature?`), signature(s.signature)] : [line(`What is in the key signature of ${s.key} ${s.mode}?`)]),
  echo: (s, ask) => [line(`${ask} It is in ${s.key} ${s.mode}.`)],
  "line-follow": (s) => [line(s.line === "top" ? "Follow the highest line. Type it in numbers." : "Follow the bass. Type it in numbers.")],
  "interval-name": (s, ask) => [line(ask), big(say(bare(s.low)), " up to ", say(bare(s.high))), staff({ items: [{ notes: [s.low], beats: 2 }, { notes: [s.high], beats: 2 }], clef: "treble", label: "The two notes on a staff" })],
  "interval-build": (s) => [line(`Which note is a ${s.name} ${s.direction === "down" ? "below" : "above"} this one?`), big(say(bare(s.note)))],
  "spell-chord": (s) => [line(`Spell this chord: ${s.root} ${s.chord}.`)],
  "chords-of-key": (s) => [line(`Write the chords of ${s.key} ${s.mode} in order.`)],
  "roman-label": (s) => [line(`These chords are in ${s.key} ${s.mode}. What are their numerals?`), h("ol", { class: "chord-row" }, s.symbols.map((c) => h("li", null, say(c))))],
  "chord-job": (s) => [line(`In ${s.key} ${s.mode}, what is the job of the marked chord?`), h("ol", { class: "chord-row" }, s.chain.map((c, i) => h("li", { "aria-current": i === s.at ? "true" : null }, numeral(c))))],
  "telling-note": (s) => [line(`Which note makes ${s.scale} what it is?`)],
  "home-note": (s, ask) => [line(s.nameIt ? "Find home, then name the note." : ask)],
  explain: (s, ask) => (s.point ? [h("h3", { text: s.title }), line(s.task), h("p", { class: "sd-note" }, say(s.model)), h("div", { class: "sd-callout" }, h("span", { class: "sd-callout-title", text: "Can you tick this?" }), h("p", null, say(s.point)))] : [line(ask), h("p", { class: "lead" }, h("b", null, say(s.title)))]),
  "voice-lead": (s) => [line("The marks show one chord. Place the next one with the least movement."), big(say(s.from.symbol), " to ", say(s.to.symbol))],
};
export function prompt({ drillId, show }) {
  const { ask } = drillInfo(drillId);
  return PROMPTS[drillId]?.(show, ask) ?? [line(ask)];
}
