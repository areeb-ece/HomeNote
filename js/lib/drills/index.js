// Every drill the app can run so far.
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
import { createRng } from "../rng.js";
import { paramsOf } from "./contract.js";

const LIST = [homeNote, endsHome, degreeId, degreeSeq, singDegree, singPattern, echo, refCold, rhythmTap, fretFind, staffRead, spellScale, keySignature];
export const DRILLS = new Map(LIST.map((d) => [d.id, d]));
export const drillOf = (id) => {
  const d = DRILLS.get(id);
  if (!d) throw new RangeError(`"${id}" can't be run yet`);
  return d;
};
/** A question from nothing but its drill, its params and its seed. */
export const makeQuestion = (id, params, seed) => drillOf(id).make(paramsOf(id, params), createRng(seed));
