// Nine chords: four that settle a major key, then five that stay there or make a new home.
import theory from "../content/theory.js";
import { numeralChord } from "../numeral.js";
import { degreeNote, hasDoubles } from "../theory.js";
import { pitchClass } from "../note.js";

const FIRST = [["I", "IV", "V", "I"], ["I", "ii", "V", "I"], ["I", "vi", "V", "I"], ["I", "iii", "V", "I"]];
const OLD = ["ii", "iii", "IV", "V", "vi"];
const NEW = { major: ["ii", "iii", "IV", "vi"], minor: ["iv", "bIII", "bVI", "bVII"] };
const JUMP = {
  major: [["I", "IV", "I", "V", "I"], ["I", "vi", "IV", "V", "I"], ["IV", "I", "ii", "V", "I"], ["IV", "V", "I", "V", "I"]],
  minor: [["i", "iv", "i", "V", "i"], ["i", "bVI", "iv", "V", "i"], ["iv", "V", "i", "V", "i"], ["iv", "i", "iv", "V", "i"]],
};
const PLAIN = [["ii", "V", "I", "V", "I"], ["vi", "V", "I", "V", "I"], ["IV", "V", "vi", "V", "I"], ...JUMP.major];
// The same shapes with a chord from outside that goes where it should, so it proves nothing.
const BORROWED = [["V/V", "V", "I", "V", "I"], ["I", "IV", "V/V", "V", "I"], ["V/V", "V", "V/V", "V", "I"], ["I", "V/vi", "vi", "V", "I"],
  ["V/vi", "vi", "IV", "V", "I"], ["I", "V/ii", "ii", "V", "I"], ["IV", "V/ii", "ii", "V", "I"]];
const MODE = { 5: "major", 4: "major", 6: "minor", 2: "minor" };

const tones = (key, numeral) => numeralChord(key, numeral).notes.map(pitchClass).join();
/** Whether every key this one can move to is a usual one, and nothing needs a double sharp or flat. */
function usable(key) {
  const plainly = (root, list) => list.every((n) => !hasDoubles(numeralChord(root, n).notes));
  return plainly(key, [...OLD, "V/V", "V/vi", "V/ii"]) && Object.entries(MODE).every(([t, mode]) => {
    const root = degreeNote(key, t);
    return theory.naming[mode === "major" ? "drillKeysMajor" : "drillKeysMinor"].includes(root) && plainly(root, [...NEW[mode], "V"]);
  });
}
export const startKeys = theory.naming.drillKeysMajor.filter(usable);

/**
 * @param {string} target "stay", or the old key's degree the new home is on
 * @returns {{ key: string, first: string[], second: string[], newKey: { root: string, mode: string }, how: string, pivot: string|null }}
 *   second is written in the new key.
 */
export function keyChange(rng, target, { key = rng.pick(startKeys) } = {}) {
  const first = rng.pick(FIRST);
  if (target === "stay") return { key, first, second: rng.pick(rng.chance(0.5) ? BORROWED : PLAIN), newKey: { root: key, mode: "major" }, how: "stay", pivot: null };
  const mode = MODE[target], root = degreeNote(key, target), newKey = { root, mode }, home = mode === "major" ? "I" : "i";
  if (rng.chance(0.5)) {
    // A chord both keys own, though not the one just heard.
    const shared = new Set(OLD.map((n) => tones(key, n)));
    const pivot = rng.pick(NEW[mode].filter((n) => shared.has(tones(root, n))));
    return { key, first, second: [pivot, "V", rng.pick([home, mode === "major" ? "vi" : "bVI"]), "V", home], newKey, how: "pivot", pivot };
  }
  // Opening on the old I again would hide the jump.
  const second = rng.pick(JUMP[mode].filter((s) => tones(root, s[0]) !== tones(key, "I")));
  return { key, first, second, newKey, how: "jump", pivot: null };
}
