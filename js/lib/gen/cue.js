// The key cue: four chords that tell the ear where home is. It is the same length in every
// key and in minor, so its length says nothing.
import { voiceAll } from "./voicing.js";

const CHORDS = { major: ["I", "IV", "V", "I"], minor: ["i", "iv", "V", "i"] };
const BEAT = 0.6, GAP = 0.4;
/** When the first note after the cue starts. */
export const CUE_SECONDS = 4 * BEAT + GAP;

export function cueEvents(key, mode = "major") {
  return voiceAll(key, CHORDS[mode === "major" ? "major" : "minor"]).flatMap(({ bass, upper }, i) => [
    { t: i * BEAT, dur: BEAT, notes: [bass], sound: "keys", gain: 0.6 },
    { t: i * BEAT, dur: BEAT, notes: upper, sound: "keys", gain: 0.6 },
  ]);
}
