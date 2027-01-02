// Note names, letter by letter.
import { bed, big, marked } from "../../keys.js";
import { createInput, answerKey } from "./shared.js";
import { entry } from "./entry.js";
import { LETTERS } from "../../lib/note.js";

// One step flatter or sharper, never past a double.
const bend = (step) => (name) => {
  const acc = name.length - 1, now = name[1] === "b" ? -acc : acc;
  const next = Math.max(-2, Math.min(2, now + step));
  return name[0] + (next < 0 ? "b" : "#").repeat(Math.abs(next));
};

export function notes(pub, env) {
  const input = createInput(env, "notes"), { count, accidentals } = pub.input;
  const oneTap = count === 1 && !accidentals;
  const box = oneTap ? null : entry(input, { count, label: "Your notes", what: "notes", commit: (list) => input.done(list) });
  const press = (l) => (box ? box.push(l) : input.done([l]));
  const letters = new Map([...LETTERS].map((l) => [l, answerKey(input, big(l), () => press(l), { data: { key: l } })]));
  const flat = answerKey(input, big("♭"), () => box.change(bend(-1)), { name: "flat" }), sharp = answerKey(input, big("♯"), () => box.change(bend(1)), { name: "sharp" });
  input.beds.append(...[bed(7, [...letters.values()], "letters"), box ? bed(accidentals ? 3 : 1, [...(accidentals ? [flat, sharp] : []), box.undoKey], "row2") : null].filter(Boolean));
  if (box) input.stage.append(box.el);
  // "b" flattens the last note when there is one; with nothing entered, or with Shift, it is B.
  input.keys((e) => {
    if (accidentals && e.key === "b" && box.list.length) { flat.click(); return true; }
    if (accidentals && e.key === "#") { sharp.click(); return true; }
    const letter = e.key.length === 1 && letters.get(e.key.toUpperCase());
    if (letter) { letter.click(); return true; }
    return box ? box.key(e) : false;
  });
  return {
    input, err: box?.err,
    reveal({ wanted, given, result }) {
      const want = [wanted].flat(), mine = [given ?? []].flat();
      return { under: marked(want.map((w, i) => ({ was: w, yours: mine[i] ?? null, right: result?.notes?.[i]?.right ?? mine[i] === w }))) };
    },
  };
}
