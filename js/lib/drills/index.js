// Every drill the app can run.
import * as degreeId from "./degree-id.js";
import * as degreeSeq from "./degree-seq.js";
import * as homeNote from "./home-note.js";
import * as endsHome from "./ends-home.js";
import * as singDegree from "./sing-degree.js";
import * as singPattern from "./sing-pattern.js";
import * as echo from "./echo.js";
import * as refCold from "./ref-cold.js";
import * as rhythmTap from "./rhythm-tap.js";
import * as fretFind from "./fret-find.js";
import * as staffRead from "./staff-read.js";
import * as spellScale from "./spell-scale.js";
import * as keySignature from "./key-signature.js";
import * as stepLeap from "./step-leap.js";
import * as intervalKey from "./interval-key.js";
import * as intervalFree from "./interval-free.js";
import * as chordQuality from "./chord-quality.js";
import * as inversionId from "./inversion-id.js";
import * as bassMove from "./bass-move.js";
import * as progressionId from "./progression-id.js";
import * as cadenceId from "./cadence-id.js";
import * as modeId from "./mode-id.js";
import * as lineFollow from "./line-follow.js";
import * as dictation from "./dictation.js";
import * as refDetect from "./ref-detect.js";
import * as refName from "./ref-name.js";
import * as intervalName from "./interval-name.js";
import * as intervalBuild from "./interval-build.js";
import * as spellChord from "./spell-chord.js";
import * as chordsOfKey from "./chords-of-key.js";
import * as romanLabel from "./roman-label.js";
import * as chordJob from "./chord-job.js";
import * as tellingNote from "./telling-note.js";
import * as voiceLead from "./voice-lead.js";
import * as outsideDetect from "./outside-detect.js";
import * as outsideName from "./outside-name.js";
import * as keyChange from "./key-change.js";
import * as phraseMemory from "./phrase-memory.js";
import * as formMap from "./form-map.js";
import * as rhythmId from "./rhythm-id.js";
import * as polyTap from "./poly-tap.js";
import * as explain from "./explain.js";
import { createRng } from "../rng.js";
import { paramsOf } from "./contract.js";

const LIST = [homeNote, endsHome, degreeId, degreeSeq, singDegree, singPattern, echo, refCold, rhythmTap, fretFind, staffRead, spellScale, keySignature,
  stepLeap, intervalKey, intervalFree, chordQuality, inversionId, bassMove, progressionId, cadenceId, modeId, lineFollow, dictation, refDetect, refName,
  intervalName, intervalBuild, spellChord, chordsOfKey, romanLabel, chordJob, tellingNote, voiceLead,
  outsideDetect, outsideName, keyChange, phraseMemory, formMap, rhythmId, polyTap, explain];
export const DRILLS = new Map(LIST.map((d) => [d.id, d]));
export const drillOf = (id) => {
  const d = DRILLS.get(id);
  if (!d) throw new RangeError(`"${id}" can't be run yet`);
  return d;
};
/** A question from nothing but its drill, its params and its seed. */
export const makeQuestion = (id, params, seed) => drillOf(id).make(paramsOf(id, params), createRng(seed));
