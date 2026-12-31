// Hear a rhythm twice, then pick it among four written ones.
import { question, explain, lastPart } from "./contract.js";
import { patternOf, patternEvents } from "../rhythm.js";
import rhythms from "../content/rhythms.js";

export const id = "rhythm-id";
const pool = (p) => (Array.isArray(p.patterns) ? p.patterns : rhythms.patterns.filter((r) => !r.tempoMap).map((r) => r.id));
export const items = (p) => pool(p).map((r) => `rhyid:${r}`);

const HIT = /[Xxg]/;
/** Where the hits start: two patterns that agree on this sound the same. */
const starts = (steps) => Array.from(steps, (c) => (HIT.test(c) ? "|" : " ")).join("");
const fits = (a, b) => ["meter", "bars", "beatsPerBar", "stepsPerBeat"].every((k) => a[k] === b[k]) && String(a.grouping) === String(b.grouping);

// Takes the hit at i out: the note before rings on through, or there is silence.
function without(steps, i) {
  const out = [...steps], fill = i > 0 && steps[i - 1] !== "." && steps.includes("-") ? "-" : ".";
  out[i] = fill;
  for (let j = i + 1; out[j] === "-"; j++) out[j] = fill;
  return out.join("");
}
const put = (steps, i, c) => steps.slice(0, i) + c + steps.slice(i + 1);

// Every one-step change of a kind. The first hit is never touched, and nothing goes before it.
function changes(steps, kind) {
  const first = steps.search(HIT), out = [];
  for (let i = first + 1; i < steps.length; i++) {
    const hit = HIT.test(steps[i]);
    if (kind === "drop" && hit) out.push(without(steps, i));
    if (kind === "add" && !hit) out.push(put(steps, i, steps.includes("x") ? "x" : steps.match(HIT)[0]));
    if (kind !== "move" || !hit) continue;
    for (const to of [i - 1, i + 1]) {
      if (to <= first || to >= steps.length || HIT.test(steps[to])) continue;
      // earlier: the note rings on where it was; later: what was before it goes on
      const left = to < i ? put(steps, i, steps.includes("-") ? "-" : ".") : put(steps, i, steps[i - 1] !== "." && steps.includes("-") ? "-" : ".");
      out.push(put(left, to, steps[i]));
    }
  }
  return out;
}

/** A changed copy unlike every pattern in `taken`. Each kind of change is as likely as the next. */
function changed(rng, steps, taken) {
  const used = new Set(taken.map(starts));
  for (const kind of rng.shuffle(["move", "add", "drop"])) {
    const found = changes(steps, kind).filter((s) => !used.has(starts(s)));
    if (found.length) return rng.pick(found);
  }
  return null;
}

// Four patterns in which the right one isn't the odd one or the middle one. With another
// pattern of the list: two pairs, each a pattern and a changed copy. Without: two changes,
// made alone and together, so every one of the four is as near the rest as any other.
function four(rng, right, others) {
  const other = others.length ? rng.pick(others) : null;
  if (other) {
    const a = changed(rng, right.steps, [right.steps, other.steps]);
    const b = a && changed(rng, other.steps, [right.steps, other.steps, a]);
    if (b) return [{ steps: right.steps, id: right.id }, { steps: a, id: null }, { steps: other.steps, id: other.id }, { steps: b, id: null }];
  }
  for (let tries = 0; tries < 40; tries++) {
    const a = changed(rng, right.steps, [right.steps]), b = a && changed(rng, right.steps, [right.steps, a]);
    if (!b) break;
    // the second change on top of the first
    const both = [...a].map((c, i) => (b[i] !== right.steps[i] ? b[i] : c)).join("").replace(/(^|\.)-+/g, (m) => ".".repeat(m.length));
    if (new Set([right.steps, a, b, both].map(starts)).size === 4 && both.search(HIT) === right.steps.search(HIT))
      return [{ steps: right.steps, id: right.id }, { steps: a, id: null }, { steps: b, id: null }, { steps: both, id: null }];
  }
  // a pattern too full or too short for that: copies of copies
  const all = [right.steps];
  while (all.length < 4) all.push(changed(rng, rng.pick(all), all) ?? changed(rng, right.steps, all));
  return all.map((steps, i) => ({ steps, id: i ? null : right.id }));
}

const drawn = ({ meter, beatsPerBar, stepsPerBeat, grouping, bars }, steps) => ({ steps, meter, beatsPerBar, stepsPerBeat, ...(grouping && { grouping }), bars });

export function make(p, rng) {
  const list = pool(p), pattern = patternOf(p.item ? lastPart(p.item) : rng.pick(list));
  const others = list.map(patternOf).filter((o) => o.id !== pattern.id && fits(o, pattern) && starts(o.steps) !== starts(pattern.steps));
  const options = rng.shuffle(four(rng, pattern, others));
  const { events, seconds } = patternEvents(pattern, { countIn: 1, repeats: 2 });
  return question(id, rng, {
    itemKey: `rhyid:${pattern.id}`, wanted: String(options.findIndex((o) => o.id === pattern.id) + 1), replays: p.replays ?? null,
    sound: { events, seconds }, clock: seconds, ids: options.map((o) => o.id), pattern: pattern.id,
    input: { kind: "choices", options: options.map((o, i) => ({ id: String(i + 1), rhythm: drawn(pattern, o.steps) })) },
  });
}
// Mix-ups are counted between patterns of the course, so a changed copy counts for none.
export function grade(q, given) {
  const right = given === q.wanted, chosen = q.ids[Number(given) - 1] ?? null;
  return { right, spelling: false, parts: [{ itemKey: q.itemKey, wanted: q.pattern, given: chosen, right }], explain: explain(id, chosen == null ? "shown" : right ? "right" : "wrong") };
}
export function hear(q, given) {
  const once = (steps) => patternEvents({ ...patternOf(q.pattern), steps }).events;
  const chosen = given !== q.wanted && q.input.options.find((o) => o.id === given);
  return { right: once(patternOf(q.pattern).steps), given: chosen ? once(chosen.rhythm.steps) : null };
}
