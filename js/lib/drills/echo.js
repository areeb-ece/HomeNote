// A phrase to play back on the instrument, or on the one drawn on screen.
import tunes from "../content/tunes.js";
import { question, explain, keysFor } from "./contract.js";
import { cueEvents, CUE_SECONDS } from "../gen/cue.js";
import { degreesOf, stepDegree, placeHome } from "../gen/melody.js";
import { degreeHalfSteps, degreeNote } from "../theory.js";
import { pitchClass, midi } from "../note.js";

export const id = "echo";
const BPM = 90, OPENING = 16; // beats of a tune: its first four bars of 4/4
const CHROMATIC = ["1", "b2", "2", "b3", "3", "4", "b5", "5", "b6", "6", "b7", "7"];

export const items = (p) => (p.source === "tunes" ? tunesFor(p).map((t) => `echo:${t.id}`) : [`echo:${p.length}`]);
const tunesFor = (p) => tunes.tunes.filter((t) => t.fromWeek <= (p.week ?? 5) && t.mode === p.mode);

/** The start of a tune, stopping at the end of the note that fills its fourth bar. */
export function opening(tune) {
  const out = [];
  let beat = 0;
  for (const word of tune.notes.split(" ")) {
    const [degree, beats] = word.split(":");
    if (beat >= OPENING + tune.pickupBeats) break;
    out.push({ degree, beat, beats: +beats });
    beat += +beats;
  }
  return out;
}
function generated(p, rng) {
  const degrees = degreesOf(p.mode), allowed = Array.from({ length: 8 }, (_, i) => i).filter((s) => p.degrees.includes(degrees[s % 7]));
  const steps = [rng.pick(allowed.filter((s) => s < 5))];
  while (steps.length < p.length) {
    const from = steps[steps.length - 1], near = allowed.filter((s) => s !== from && Math.abs(s - from) <= (rng.chance(0.65) ? 1 : 3));
    steps.push(rng.pick(near.length ? near : allowed.filter((s) => s !== from)));
  }
  return steps.map((s, i) => ({ degree: stepDegree(s, degrees), beat: i, beats: i === steps.length - 1 ? 2 : 1 }));
}

export function make(p, rng) {
  const key = rng.pick(keysFor(p, p.mode)), choice = p.source === "tunes" ? tunesFor(p) : null;
  const tune = choice && (p.item ? choice.find((t) => `echo:${t.id}` === p.item) : rng.pick(choice));
  const line = tune ? opening(tune) : generated(p, rng), home = placeHome(key, line.map((n) => degreeHalfSteps(n.degree)), 52, 81);
  const beat = 60 / BPM, end = line[line.length - 1];
  const melody = line.map((n) => ({ t: CUE_SECONDS + n.beat * beat, dur: n.beats * beat, notes: [degreeNote(home, n.degree)], sound: p.sound ?? "keys" }));
  return question(id, rng, {
    itemKey: tune ? `echo:${tune.id}` : `echo:${p.length}`, wanted: line.map((n) => n.degree.replace(/[,']/g, "")), key: { root: key, mode: p.mode }, melody,
    title: tune?.title ?? null, replays: p.replays,
    sound: { events: [...cueEvents(key, p.mode), ...melody], seconds: CUE_SECONDS + (end.beat + end.beats) * beat },
    input: { kind: "play", count: line.length }, show: { key, mode: p.mode },
  });
}
/** @param given { notes: number[] } MIDI numbers in the order played, or { self } */
export function grade(q, given) {
  const one = (right, value) => [{ itemKey: q.itemKey, wanted: q.wanted, given: value, right }];
  if (given?.self) { const right = given.self === "matched"; return { right, spelling: false, parts: one(right, null), notes: null, explain: "" }; }
  const root = pitchClass(q.key.root), played = (given?.notes ?? []).map((m) => (((m - root) % 12) + 12) % 12);
  const want = q.melody.map((e) => (midi(e.notes[0]) - root + 120) % 12), n = want.length;
  // The whole phrase may be tried more than once: the best run of the right length counts.
  let best = null;
  for (let from = 0; from === 0 || from + n <= played.length; from++) {
    const hits = want.filter((w, i) => played[from + i] === w).length;
    if (!best || hits > best.hits) best = { from, hits };
  }
  const notes = q.wanted.map((wanted, i) => { const h = played[best.from + i]; return { wanted, given: h == null ? null : CHROMATIC[h], right: h === want[i] }; });
  const right = best.hits === n;
  return { right, spelling: false, parts: one(right, notes.map((x) => x.given)), notes, explain: explain(id, right ? "right" : "wrong") };
}
export const hear = (q) => ({ right: q.melody.map((e) => ({ ...e, t: e.t - CUE_SECONDS })), given: null });
/** A test asks for one tune in several keys, so its questions share a tune and never a key. */
export function series(p, rng, count) {
  const keys = rng.shuffle(keysFor(p, p.mode)), item = p.source === "tunes" ? rng.pick(items(p)) : undefined;
  return Array.from({ length: count }, (_, i) => ({ ...p, ...(item && { item }), keys: [keys[i % keys.length]] }));
}
