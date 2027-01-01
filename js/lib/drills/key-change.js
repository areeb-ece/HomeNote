// Did home move, and where to?
import { question, single, explain, lastPart, keysFor } from "./contract.js";
import { keyChange, startKeys } from "../gen/key-change.js";
import { voice } from "../gen/voicing.js";
import { numeralChord } from "../numeral.js";

export const id = "key-change";
const EACH = 1.05;
export const items = (p) => p.targets.map((t) => `kc:${t}`);
/** Staying weighs as much as all the moves together, so half the questions stay. */
export const weight = (itemKey, p) => (itemKey === "kc:stay" ? Math.max(1, p.targets.filter((t) => t !== "stay").length) : 1);

export function make(p, rng) {
  const moves = items(p).filter((k) => k !== "kc:stay"), stays = p.targets.includes("stay");
  const itemKey = p.item ?? (stays && (!moves.length || rng.chance(0.5)) ? "kc:stay" : rng.pick(moves)), wanted = lastPart(itemKey);
  const usual = Array.isArray(p.keys) ? keysFor(p).filter((k) => startKeys.includes(k)) : startKeys;
  const made = keyChange(rng, wanted, { key: rng.pick(usual.length ? usual : startKeys) });
  const chords = [...made.first.map((n) => numeralChord(made.key, n)), ...made.second.map((n) => numeralChord(made.newKey.root, n))];
  let before = null;
  const voices = chords.map((c) => { const v = voice(c, before); before = v.upper; return v; });
  const length = (i) => (i === voices.length - 1 ? 2 * EACH : EACH);
  const events = voices.flatMap(({ bass, upper }, i) => [
    { t: i * EACH, dur: length(i), notes: [bass], sound: "bass", gain: 0.55 },
    { t: i * EACH, dur: length(i), notes: upper, sound: p.sound ?? "keys", gain: 0.55 },
  ]);
  const order = [...p.targets].sort((a, b) => (b === "stay") - (a === "stay") || a - b);
  return question(id, rng, {
    itemKey, wanted, ...made, voices, key: { root: made.key, mode: "major" }, replays: p.replays,
    sound: { events, seconds: (voices.length + 1) * EACH }, clock: (voices.length - 1) * EACH,
    input: { kind: "choices", options: order.map((t) => ({ id: t, label: t === "stay" ? "Home stayed" : `Home moved to ${t}` })) },
  });
}
export function grade(q, given) {
  const right = given === q.wanted, stayed = q.wanted === "stay";
  const why = given === undefined && stayed ? "shown" : right ? (stayed ? "stay" : "moved") : stayed ? "wrongStay" : "wrong";
  return single(q, given ?? null, right, { explain: explain(id, why, { root: q.newKey.root, mode: q.newKey.mode, target: q.wanted }) });
}
/** The first home, a breath, then the last one. */
export function hear(q) {
  const play = (t, dur, { bass, upper }) => [{ t, dur, notes: [bass], sound: "bass", gain: 0.55 }, { t, dur, notes: upper, sound: "keys", gain: 0.55 }];
  return { right: [...play(0, 1, q.voices[0]), ...play(1.4, 1.4, q.voices.at(-1))], given: null };
}
