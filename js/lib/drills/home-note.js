// A short phrase, then three notes. Which one is home?
//
// The phrase's first and last notes are always among the three, and home is the first note, the
// last note or neither about equally often, so remembering where it started or stopped doesn't
// find home. The relative key's home is never offered: that would be a fair answer too.
import { question, single, explain, keysFor } from "./contract.js";
import { phrase, degreesOf, stepDegree, halfStepsOf, keysThatFit, placeHome, melodyEvents } from "../gen/melody.js";
import { degreeNote } from "../theory.js";
import { named, noteChoices } from "./ref-notes.js";
import { midi, pitchClass, placeAbove, nameOf } from "../note.js";

export const id = "home-note";
const BPM = 100, GAP = 0.6, EACH = 0.8;
const mod7 = (s) => ((s % 7) + 7) % 7;
const RELATIVE = { major: 5, minor: 2 };

// With nameIt there are no notes to choose from: home is to be named, from the notes known by heart.
export const items = (p) => p.modes.map((m) => `home:${m}${p.nameIt ? ":name" : ""}`);

export function make(p, rng) {
  const mode = p.item ? p.item.split(":")[1] : rng.pick(p.modes), key = rng.pick(keysFor(p, mode));
  const degrees = degreesOf(mode), aside = RELATIVE[mode === "major" ? "major" : "minor"];
  const endsHome = rng.chance(p.endsHome), startsHome = !endsHome && rng.chance(0.5);
  let notes, half;
  do {
    const start = startsHome ? rng.pick([0, 0, 7]) : rng.pick([2, 4, -3]);
    const end = endsHome ? rng.pick([0, 0, 7]) : rng.pick([1, 3, 4, 6, -1, -3].filter((s) => mod7(s) !== mod7(start)));
    notes = phrase(rng, { start, end });
    half = halfStepsOf(notes, degrees);
  } while (keysThatFit(half) !== 1 || !notes.slice(1, -1).some((n) => mod7(n.step) === 0));
  const home = placeHome(key, half), melody = melodyEvents(notes, { home, degrees, bpm: BPM, sound: p.sound });
  if (p.nameIt) {
    const end = (2 * 4 * 60) / BPM, last = melody.at(-1);
    return question(id, rng, {
      itemKey: `home:${mode}:name`, wanted: named(pitchClass(home)), key: { root: key, mode }, options: null, home, melody, carry: midi(last.notes[0]),
      sound: { events: melody, seconds: end }, clock: end, show: { nameIt: true }, input: { kind: "choices", columns: 3, options: noteChoices() },
    });
  }
  const chosen = [...new Set([0, mod7(notes[0].step), mod7(notes[notes.length - 1].step)])];
  while (chosen.length < p.candidates) chosen.push(rng.pick([0, 1, 2, 3, 4, 5, 6].filter((s) => s !== aside && !chosen.includes(s))));
  const low = midi(home) - rng.int(0, 11), at = (2 * 4 * 60) / BPM + GAP;
  const options = rng.shuffle(chosen).map((step) => ({ degree: degrees[step], note: placeAbove(nameOf(degreeNote(key, degrees[step])), low) }));
  const events = [...melody, ...options.map((o, i) => ({ t: at + i * EACH, dur: EACH * 0.8, notes: [o.note], sound: p.sound ?? "keys" }))];
  return question(id, rng, {
    itemKey: `home:${mode}`, wanted: String(options.findIndex((o) => o.degree === "1")), key: { root: key, mode }, options, melody,
    sound: { events, seconds: at + options.length * EACH }, clock: at + (options.length - 1) * EACH,
    input: { kind: "choices", options: ["First", "Second", "Third", "Fourth"].slice(0, options.length).map((label, i) => ({ id: String(i), label })) },
  });
}
export function grade(q, given) {
  const right = given === q.wanted;
  if (!q.options) return single(q, given, right, { explain: explain(id, right ? "right" : "named", { home: q.key.root }) });
  const result = single(q, given, right, { explain: explain(id, right ? "right" : "wrong", { home: q.key.root }) });
  Object.assign(result.parts[0], { wanted: "1", given: q.options[+given]?.degree ?? null });
  return result;
}
/** The phrase again, resting on the note in question. */
export function hear(q, given) {
  const end = q.melody.reduce((t, e) => Math.max(t, e.t + e.dur), 0);
  if (!q.options) return { right: [...q.melody, { t: end, dur: 1.6, notes: [q.home], sound: q.melody[0].sound }], given: null };
  const rest = (i) => [...q.melody, { t: end, dur: 1.6, notes: [q.options[+i].note], sound: q.melody[0].sound }];
  return { right: rest(q.wanted), given: given != null && given !== q.wanted ? rest(given) : null };
}
