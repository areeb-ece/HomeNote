// A note on the staff: what is it called?
import { question, single, explain, lastPart } from "./contract.js";
import { LETTERS, midi, nameOf, octaveOf } from "../note.js";

export const id = "staff-read";
const place = (note) => octaveOf(note) * 7 + LETTERS.indexOf(note[0]);
const between = (from, to) => {
  const out = [];
  for (let p = place(from); p <= place(to); p++) out.push(LETTERS[p % 7] + Math.floor(p / 7));
  return out;
};
const signed = (note, sign) => note[0] + sign + note.slice(1);
// Only the ones that turn up in real keys.
const USUAL = new Set(["F#", "C#", "G#", "D#", "A#", "Bb", "Eb", "Ab", "Db", "Gb"]);

export function items(p) {
  const plain = between(p.from, p.to);
  const extra = p.accidentals ? plain.flatMap((n) => ["#", "b"].map((s) => signed(n, s))).filter((n) => USUAL.has(nameOf(n)) && midi(n) >= midi(p.from) && midi(n) <= midi(p.to)) : [];
  return [...plain, ...extra].map((n) => `staff:${n}`);
}
export function make(p, rng) {
  const note = lastPart(p.item ?? rng.pick(items(p)));
  return question(id, rng, {
    itemKey: `staff:${note}`, wanted: nameOf(note), input: { kind: "notes", count: 1, accidentals: Boolean(p.accidentals) }, show: { note, clef: p.clef },
  });
}
// Counted from the bottom line of the treble staff, E4.
const WHERE = ["line 1", "space 1", "line 2", "space 2", "line 3", "space 3", "line 4", "space 4", "line 5"];
export function grade(q, given) {
  const at = place(q.show.note) - (q.show.clef === "bass" ? place("G2") : place("E4"));
  const answer = Array.isArray(given) ? given[0] : given;
  return single(q, answer, answer === q.wanted, { explain: explain(id, WHERE[at] ? "on" : at < 0 ? "below" : "above", { note: q.wanted, where: WHERE[at] ?? "" }) });
}
