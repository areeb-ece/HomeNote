// What a question says before it is answered: what to do, in the words of the course, and
// whatever may be seen. It gets the public part of a question and nothing else.
import { h } from "../ui.js";
import { say } from "./bits.js";
import { p, q, words } from "../keys.js";
import { drillInfo } from "../lib/drills/contract.js";
import { staff } from "./draw/staff.js";
import { numeralFace } from "./inputs/numerals.js";
import { stringName } from "./inputs/neck.js";

// Any key with this signature draws it; the major one always exists.
const SIGNED = { "#": ["C", "G", "D", "A", "E", "B", "F#"], b: ["C", "F", "Bb", "Eb", "Ab", "Db", "Gb"] };
const signature = ({ sign, count }) => staff({ items: [], clef: "treble", key: `${SIGNED[sign][count]} major`, label: `${count} ${sign === "#" ? "sharp" : "flat"}${count === 1 ? "" : "s"}` });
const bare = (note) => note.replace(/\d/g, "");
const pic = (el) => h("div", { class: "pad" }, el);

/** Each gives [heading, what goes under it on the stage, whether that stands on the felt]. */
const PROMPTS = {
  "sing-degree": (s) => [`Sing ${s.degree} and hold it`, [], [words([s.degree], { large: true })]],
  "sing-pattern": (s, ask) => [ask],
  "fret-find": (s) => [s.string ? `Find ${s.note} on the ${stringName(s.string).replace(/ \(.*/, "")}` : `Find ${s.note}`],
  "staff-read": (s, ask) => [ask, [], [pic(staff({ items: [{ notes: [s.note], beats: 4 }], clef: s.clef, label: "One note on a staff" }))]],
  "spell-scale": (s) => [`Write the ${s.scale} scale on ${s.root}.`],
  "key-signature": (s) => (s.ask === "key" ? [`Which ${s.mode} key has this signature?`, [], [pic(signature(s.signature))]] : [`What is in the key signature of ${s.key} ${s.mode}?`]),
  echo: (s, ask) => [ask, [p(`It is in ${s.key} ${s.mode}.`)]],
  "line-follow": (s) => [s.line === "top" ? "Follow the highest line. Type it in numbers." : "Follow the bass. Type it in numbers."],
  "interval-name": (s) => [`${bare(s.low)} up to ${bare(s.high)}: which interval?`, [], [pic(staff({ items: [{ notes: [s.low], beats: 2 }, { notes: [s.high], beats: 2 }], clef: "treble", label: "The two notes on a staff" }))]],
  "interval-build": (s) => [`Which note is a ${s.name} ${s.direction === "down" ? "below" : "above"} ${bare(s.note)}?`],
  "spell-chord": (s) => [`Spell this chord: ${s.root} ${s.chord}.`],
  "chords-of-key": (s) => [`Write the chords of ${s.key} ${s.mode} in order.`],
  "roman-label": (s) => [`In ${s.key} ${s.mode}, what are these chords' numerals?`],
  "chord-job": (s) => [`In ${s.key} ${s.mode}, what is the job of the marked chord?`, [], [words(s.chain.map(numeralFace), { at: s.at })]],
  "telling-note": (s) => [`Which note makes ${s.scale} what it is?`],
  "home-note": (s, ask) => [s.nameIt ? "Find home, then name the note." : ask],
  explain: (s, ask) => (s.point ? ["Can you tick this?", [q(s.point), p(`${s.title}: ${s.task}`), h("p", { class: "small quiet" }, say(s.model))]] : [s.title, [p(ask)]]),
  "voice-lead": (s) => [`Move ${s.from.symbol} to ${s.to.symbol} with the least movement.`, [p("The outlined places are the shape you're on. Put a dot on each of the top three strings, even one that stays.")]],
};
/** @returns {{ title: string, more: Node[], under: Node[] }} under: stands at the foot of the stage, by the keys */
export function prompt({ drillId, show }) {
  const { ask } = drillInfo(drillId), [title, more = [], under = []] = PROMPTS[drillId]?.(show, ask) ?? [ask];
  return { title, more, under };
}
