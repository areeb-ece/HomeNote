// One chord brings a note from outside the key, on top: which scale number is it?
import { question, single, explain, keysFor, lastPart } from "./contract.js";
import { chordSound, following, sameDegree } from "../gen/progression.js";
import { positions, voice } from "../gen/voicing.js";
import { numeralChord } from "../numeral.js";
import { degreeHalfSteps, degreeNote } from "../theory.js";
import { midi, nameOf, pitchClass } from "../note.js";

export const id = "outside-name";
const CUE = 0.55, GAP = 0.4, EACH = 1.2, AT = 4 * CUE + GAP, PLAIN = ["I", "ii", "iii", "IV", "V", "vi"];
const FROM = { b2: ["bII"], b3: ["bVI", "bIII"], "#4": ["V/V"], b5: ["V/V"], b6: ["iv", "bVI", "bII"], b7: ["bVII", "V7/IV"] };
const NEXT = { bII: ["I", "V"], bIII: ["IV"], "V/V": ["V"], iv: ["I"], bVI: ["V"], bVII: ["I", "IV"], "V7/IV": ["IV"] };
export const items = (p) => p.degrees.map((d) => `outn:${d}`);

const shapes = (chord) => positions(chord.notes.slice(-3).map(nameOf));
const top = (notes) => midi(notes.at(-1));
const moved = (a, b) => a.reduce((sum, n) => sum + Math.min(...b.map((m) => Math.abs(midi(n) - midi(m)))), 0);

/** Upper notes with the outside one (at `at`) highest, lowest or between, among the four tops. */
function voicings(rng, chords, at, note, before) {
  const side = rng.pick(["high", "low", "mid"]), others = chords.map((_, i) => i).filter((i) => i !== at);
  const mid = rng.pick([[1, 1, -1], [1, -1, 1], [-1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]]);
  const want = others.map((_, k) => (side === "high" ? -1 : side === "low" ? 1 : mid[k]));
  const fits = (i, tone, sign) => shapes(chords[i]).filter((s) => Math.sign(top(s) - tone) === sign);
  const mine = shapes(chords[at]).filter((s) => pitchClass(s.at(-1)) === pitchClass(note));
  const ok = mine.filter((s) => others.every((i, k) => fits(i, top(s), want[k]).length));
  const chosen = rng.pick(ok.length ? ok : mine);
  return chords.map((c, i) => {
    if (i !== at) { const list = fits(i, top(chosen), want[others.indexOf(i)]); before = (list.length ? list : shapes(c)).sort((a, b) => moved(a, before) - moved(b, before))[0]; } else before = chosen;
    return { bass: voice(c).bass, upper: before };
  });
}

export function make(p, rng) {
  const itemKey = p.item ?? rng.pick(items(p)), wanted = lastPart(itemKey), key = rng.pick(keysFor(p));
  const chord = rng.pick(FROM[wanted]), at = rng.int(1, 2), names = [rng.chance(0.6) ? "I" : rng.pick(PLAIN.slice(1))];
  for (let i = 1; i < 4; i++) names.push(i === at ? chord : rng.pick(i === at + 1 ? NEXT[chord] : following(names[i - 1], PLAIN, "major")));
  const cue = chordSound(key, ["I", "IV", "V", "I"], { each: CUE, sound: p.sound });
  const voices = voicings(rng, names.map((n) => numeralChord(key, n)), at, degreeNote(key, wanted), cue.voices.at(-1).upper);
  const events = [...cue.events, ...voices.flatMap(({ bass, upper }, i) => [
    { t: AT + i * EACH, dur: EACH, notes: [bass], sound: "bass", gain: 0.55 },
    { t: AT + i * EACH, dur: EACH, notes: upper, sound: p.sound ?? "keys", gain: 0.55 },
  ])];
  const options = [...p.degrees].sort((a, b) => degreeHalfSteps(a) - degreeHalfSteps(b)).map((d) => ({ id: d, label: d }));
  return question(id, rng, {
    itemKey, wanted, chord, at, chords: names, voices, home: cue.voices.at(-1), key: { root: key, mode: "major" }, replays: p.replays,
    sound: { events, seconds: AT + 4 * EACH }, clock: AT + (at + 1) * EACH, input: { kind: "choices", columns: 3, options },
  });
}
export function grade(q, given) {
  const right = typeof given === "string" && sameDegree(given, q.wanted);
  return single(q, given ?? null, right, { explain: explain(id, right ? "right" : "wrong", { degree: q.wanted, chord: q.chord, plain: q.wanted.slice(1), way: q.wanted[0] === "#" ? "above" : "below" }) });
}
const play = (t, { bass, upper }) => [{ t, dur: EACH, notes: [bass], sound: "bass", gain: 0.55 }, { t, dur: EACH, notes: upper, sound: "keys", gain: 0.55 }];
const alone = (t, note) => ({ t, dur: EACH, notes: [note], sound: "keys", gain: 0.7 });
/** The chord, where it goes, then its top note; theirs is home and the note they named. */
export function hear(q, given) {
  const tone = q.voices[q.at].upper.at(-1), right = [...play(0, q.voices[q.at]), ...play(EACH, q.voices[q.at + 1]), alone(2 * EACH, tone)];
  if (!q.input.options.some((o) => o.id === given) || sameDegree(given, q.wanted)) return { right, given: null };
  const name = nameOf(degreeNote(q.key.root, given));
  const near = [2, 3, 4, 5, 6].map((o) => name + o).sort((a, b) => Math.abs(midi(a) - midi(tone)) - Math.abs(midi(b) - midi(tone)))[0];
  return { right, given: [...play(0, q.home), alone(EACH, near)] };
}
