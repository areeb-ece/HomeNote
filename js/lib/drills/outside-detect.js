// Eight chords, one a bar: tap when a note from outside the key comes in.
import theory from "../content/theory.js";
import { question, explain, keysFor, lastPart } from "./contract.js";
import { chordSound, following, isOutside } from "../gen/progression.js";
import { voice } from "../gen/voicing.js";
import { numeralChord } from "../numeral.js";

export const id = "outside-detect";
const BARS = 8, EACH = 1.3, REST = 0.8, LATE = 0.6;
const PLAIN = ["I", "ii", "iii", "IV", "V", "vi"];
// Places (0 is bar 1). Each list uses bars 2 to 7 equally, so no bar is more likely than another.
const PLACES = { 1: [[1], [2], [3], [4], [5], [6]], 2: [[1, 3], [2, 5], [4, 6], [1, 4], [2, 6], [3, 5], [1, 5], [2, 4], [3, 6]], 3: [[1, 3, 5], [2, 4, 6]] };
export const items = (p) => [...p.labels, "none"].map((l) => `outd:${l}`);
/** Even, but set here, so that "nothing outside" may come twice running. */
export const weight = () => 1;
const goesTo = (label) => theory.borrowed.find((b) => b.label === label).goesTo.split(" or ");

/** Bar 1 is I; each outside chord is followed by a chord it may go to. */
function fill(rng, placed) {
  const out = ["I"];
  for (let i = 1; i < BARS; i++) {
    const from = out[i - 1];
    // The end is usually home. After an outside chord it goes where that chord leads.
    const home = i === BARS - 1 && !isOutside(from) && rng.chance(0.7) && from !== "I";
    out.push(placed.get(i) ?? (home ? "I" : rng.pick(following(from, PLAIN, "major"))));
  }
  return out;
}
/** Where the outside chords go. Two that lead into each other (bVI bVII) may sit side by side. */
function place(rng, first, labels) {
  const pairs = labels.flatMap((a) => labels.filter((b) => goesTo(a).includes(b)).map((b) => [a, b]));
  const count = rng.weighted([1, 2, 3], [0.4, 0.4, 0.2]);
  const mine = pairs.filter((x) => x.includes(first));
  if (count > 1 && mine.length && rng.chance(0.3)) { const at = rng.int(1, BARS - 3); return new Map(rng.pick(mine).map((l, i) => [at + i, l])); }
  const names = rng.shuffle([first, ...Array.from({ length: count - 1 }, () => rng.pick(labels))]);
  return new Map(rng.pick(PLACES[count]).map((at, i) => [at, names[i]]));
}

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), first = lastPart(itemKey), key = rng.pick(keysFor(p));
  const chords = fill(rng, first === "none" ? new Map() : place(rng, first, p.labels));
  let before = null;
  // Always three upper notes, so a seventh chord isn't thicker than the rest.
  const events = chordSound(key, chords, { each: EACH, sound: p.sound }).events.map((e, i) => {
    if (i % 2 === 0) return e;
    const chord = numeralChord(key, chords[(i - 1) / 2]);
    before = voice({ ...chord, notes: chord.notes.slice(-3) }, before).upper;
    return { ...e, notes: before };
  });
  const wanted = [];
  chords.forEach((c, i) => {
    if (!isOutside(c)) return;
    const last = wanted.at(-1);
    if (i && isOutside(chords[i - 1])) { last.to = (i + 1) * EACH; last.labels.push(c); } else wanted.push({ from: i * EACH, to: (i + 1) * EACH, labels: [c] });
  });
  const seconds = BARS * EACH + REST;
  return question(id, rng, {
    itemKey, wanted, chords, key: { root: key, mode: "major" }, sound: { events, seconds }, clock: 0, replays: 0,
    input: { kind: "listenTap", from: 0, seconds },
  });
}
export function grade(q, given) {
  const taps = Array.isArray(given) ? given : [];
  const hits = (r, t) => t >= r.from - 1e-6 && t <= r.to + LATE + 1e-6;
  const regions = q.wanted.map((r) => ({ ...r, tapped: taps.some((t) => hits(r, t)) }));
  const wrong = taps.filter((t) => !q.wanted.some((r) => hits(r, t)));
  const missed = regions.filter((r) => !r.tapped);
  // Keeping still is an answer, but never having answered isn't.
  const right = Array.isArray(given) && !missed.length && !wrong.length;
  const parts = regions.length
    ? regions.flatMap((r) => r.labels.map((l) => ({ itemKey: `outd:${l}`, wanted: l, given: r.tapped ? l : null, right: r.tapped })))
    : [{ itemKey: "outd:none", wanted: "none", given: taps.length ? "tap" : Array.isArray(given) ? "none" : null, right }];
  const label = (missed[0] ?? regions[0])?.labels[0] ?? "";
  const note = theory.borrowed.find((b) => b.label === label)?.outside.join(" and ") ?? "";
  const why = !regions.length ? "none" : given === undefined ? "shown" : right ? "right" : missed.length && wrong.length ? "both" : wrong.length ? "extra" : "missed";
  return { right, spelling: false, parts, regions, wrong, bars: BARS, each: EACH, chords: q.chords, explain: explain(id, why, { label, note, n: regions.reduce((n, r) => n + r.labels.length, 0) }) };
}
/** The same eight bars again. */
export const hear = (q) => ({ right: q.sound.events, given: null });
