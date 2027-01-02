// Scale numbers: the seven keys, and a short row under them for numbers with a flat or sharp.
import { bed, big, marked, numbers, split, standing } from "../../keys.js";
import { createInput, answerKey } from "./shared.js";
import { entry } from "./entry.js";

const SIGN = { b: "b", "-": "b", "#": "#", "=": "#" };
const order = (d) => Number(d.replace(/\D/g, "")) * 3 + (d.startsWith("b") ? -1 : d.startsWith("#") ? 1 : 0);
/** Which way a number leans, if the course says it goes anywhere. */
export const leanOf = (line) => /\b(?:leans?|wants|pulls|pushes|presses)\b[^.]*?\b(down|up)\b/.exec(line)?.[1] ?? null;

export function degrees(pub, env) {
  const input = createInput(env, "degrees"), { count, waitSec } = pub.input;
  const options = [...pub.input.options].sort((a, b) => order(a) - order(b));
  const box = count ? entry(input, { count, label: "Your numbers", what: "numbers", commit: (list) => input.done(list) }) : null;
  const press = (d) => { if (!options.includes(d)) return; if (box) box.push(d); else if (input.live) input.done(d); };

  // Each number has one key. With a flat and a plain 3 both on offer, the plain one has it.
  const at = (n) => options.find((d) => d === n) ?? options.find((d) => d.endsWith(n)) ?? null;
  const main = new Map(["1", "2", "3", "4", "5", "6", "7"].map((n) => [n, at(n)])), others = options.filter((d) => ![...main.values()].includes(d));
  // A natural 3 with nothing altered is a major key, so the half steps may show.
  const tabs = options.includes("3") && options.every((d) => /^\d$/.test(d));
  const pad = numbers({ press: (n) => press(main.get(n) ?? n), tabs, label: (n) => main.get(n) ?? n });
  for (const k of pad.children) { const d = main.get(k.dataset.key); if (d) { k.dataset.answer = ""; k.dataset.key = d; } else k.disabled = true; }
  const extra = [...others.map((d) => answerKey(input, big(d), () => press(d), { data: { key: d } })), ...(box ? [env.replayKey?.(), box.undoKey] : [])].filter(Boolean);
  input.beds.append(...[pad, extra.length ? bed(extra.length, extra, "row2") : null].filter(Boolean));
  if (box) input.stage.append(box.el);

  let sign = "";
  input.keys((e) => {
    if (SIGN[e.key]) { sign = SIGN[e.key]; return true; }
    if (/^[0-9]$/.test(e.key)) { const d = sign + e.key, ok = options.includes(d); sign = ""; if (ok) press(d); return ok; }
    if (e.key !== "Shift") sign = "";
    return box ? box.key(e) : false;
  });
  return {
    input, err: box?.err,
    /** Seconds into the sound before which nothing may be entered: a phrase to hold in the head. */
    waitSec,
    reveal({ wanted, given, result }) {
      if (box) return { under: marked(wanted.map((w, i) => ({ was: w, yours: given?.[i] ?? null, right: given?.[i] === w }))) };
      const mine = given !== undefined && given !== wanted ? given : null;
      return {
        under: standing({ was: wanted, yours: mine, lean: leanOf(result.explain) }),
        // Afterwards the same numbers can be pressed, to hear any of them.
        keys: (under) => split(env.hearAs ? numbers({ tabs, label: (n) => main.get(n) ?? n, press: (n) => env.hearAs(main.get(n) ?? n) }) : null, under),
      };
    },
  };
}
