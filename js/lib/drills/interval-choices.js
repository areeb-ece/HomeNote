// What the interval drills share: their buttons and their names.
import { intervalOf, earInterval } from "../theory.js";
import { capital } from "./contract.js";

const ORDINAL = ["", "unison", "2nd", "3rd", "4th", "5th", "6th", "7th", "octave"];
const isTritone = (id) => intervalOf(id).semitones === 6;
/** By ear the two tritones are one thing. On paper they are two. */
export const heardAs = (id) => (isTritone(id) ? "tritone" : intervalOf(id).name);
const face = (id) => { const { name, letters } = intervalOf(id), kind = name.split(" ")[0]; return letters === 8 ? "Octave" : `${capital(kind)} ${ORDINAL[letters]}`; };
export function options(set, { ear }) {
  const ids = [...new Set(ear ? set.map(earInterval) : set)].sort((a, b) => intervalOf(a).semitones - intervalOf(b).semitones || intervalOf(a).letters - intervalOf(b).letters);
  return ids.map((id) => ({ id, label: ear && isTritone(id) ? "Tritone" : face(id) }));
}
export const size = (id) => { const n = intervalOf(id).semitones; return `${n} half step${n === 1 ? "" : "s"}`; };
