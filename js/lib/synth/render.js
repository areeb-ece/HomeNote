// Every sound the app makes, as plain samples: no Web Audio, so it runs in Node and can be
// measured. The same arguments always give the same samples. Levels are set here, by measuring
// the finished note, so no sound is louder than another.

import { createRng } from "../rng.js";
import { drive, renderString } from "./string.js";
import { renderKeys } from "./keys.js";
import { renderFlute, renderOrgan, renderPad } from "./steady.js";
import { renderDrum } from "./drums.js";

const string = (kind) => (hz, length, sampleRate, rng) => renderString(kind, hz, length, sampleRate, rng);

// attack and release in seconds. Plucks and keys keep their own attack: the fade only removes a click.
const VOICES = {
  keys: { name: "Keys", sustained: false, voice: renderKeys, attack: 0.002, release: 0.15 },
  guitar: { name: "Clean guitar", sustained: false, voice: string("guitar"), attack: 0.001, release: 0.12 },
  driven: { name: "Driven guitar", sustained: false, voice: string("driven"), attack: 0.002, release: 0.1, mixed: true },
  bass: { name: "Bass", sustained: false, voice: string("bass"), attack: 0.002, release: 0.12 },
  organ: { name: "Organ", sustained: true, voice: renderOrgan, attack: 0.005, release: 0.06 },
  pad: { name: "Pad", sustained: true, voice: renderPad, attack: 0.08, release: 0.3 },
  flute: { name: "Flute", sustained: true, voice: renderFlute, attack: 0.04, release: 0.09 },
};

export const SOUNDS = Object.freeze(Object.entries(VOICES).map(([id, { name, sustained }]) => Object.freeze({ id, name, sustained })));

const RMS = 0.13, FROM = 0.02, TO = 0.52, KNEE = 0.75, CEILING = 0.9;

// Takes out any offset, fades both ends (the last sample is exactly zero) and sets the level.
function finish(buf, hold, { attack }, sampleRate) {
  const R = 1 - (2 * Math.PI * 20) / sampleRate;
  const rise = Math.round(attack * sampleRate), fall = buf.length - 1 - hold;
  let x1 = 0, y = 0;
  for (let i = 0; i < buf.length; i++) {
    y = buf[i] - x1 + R * y;
    x1 = buf[i];
    let v = y;
    if (i < rise) v *= i / rise;
    if (i > hold) v *= 0.5 + 0.5 * Math.cos((Math.PI * (i - hold)) / fall);
    buf[i] = v;
  }
  buf[buf.length - 1] = 0;
  return level(buf, hold, sampleRate);
}

// Scales to the common RMS over the first half second held, then rounds off any peak that would
// pass the ceiling.
function level(buf, hold, sampleRate) {
  let from = Math.round(FROM * sampleRate), to = Math.min(hold, Math.round(TO * sampleRate));
  if (to - from < from) { from = 0; to = buf.length; }
  let sum = 0;
  for (let i = from; i < to; i++) sum += buf[i] * buf[i];
  if (!(sum > 0)) return buf;
  const gain = RMS / Math.sqrt(sum / (to - from)), room = CEILING - KNEE;
  for (let i = 0; i < buf.length; i++) {
    let v = buf[i] * gain;
    if (v > KNEE) v = KNEE + room * Math.tanh((v - KNEE) / room);
    else if (v < -KNEE) v = -KNEE - room * Math.tanh((-v - KNEE) / room);
    buf[i] = v;
  }
  return buf;
}

function add(into, part, amount) {
  for (let i = 0; i < into.length; i++) into[i] += part[i] * amount;
}

/**
 * @param {string} sound one of the SOUNDS ids
 * @param {number[]} hzList the notes, sounding together
 * @param {number} seconds how long they are held; a release tail of at most 0.4 s follows
 * @returns {Float32Array}
 */
export function renderChord(sound, hzList, seconds, sampleRate, seed = 1) {
  if (!Object.hasOwn(VOICES, sound)) throw new RangeError(`There is no sound "${sound}"`);
  if (!hzList.length || !hzList.every((f) => f > 0 && f < sampleRate / 4)) throw new RangeError(`can't play ${hzList} Hz`);
  if (!(seconds > 0)) throw new RangeError(`can't hold a note for ${seconds} s`);
  const spec = VOICES[sound], hold = Math.round(seconds * sampleRate);
  const length = hold + Math.round(spec.release * sampleRate);
  const one = (f, i) => spec.voice(f, length, sampleRate, createRng(seed + i * 7919));
  let out;
  if (hzList.length === 1) out = one(hzList[0], 0);
  else {
    out = new Float32Array(length);
    const scale = 1 / Math.sqrt(hzList.length);
    // Strings that will be distorted are mixed as they are; other notes are levelled first.
    hzList.forEach((f, i) => add(out, spec.mixed ? one(f, i) : finish(one(f, i), hold, spec, sampleRate), scale));
  }
  if (spec.mixed) drive(out, sampleRate);
  return finish(out, hold, spec, sampleRate);
}

export const renderNote = (sound, hz, seconds, sampleRate, seed = 1) => renderChord(sound, [hz], seconds, sampleRate, seed);

/** An unpitched hit: click, clickAccent, tap, tapAccent, tapSoft, kick, snare, hat, hatOpen or noise (a 4 s loop). */
export const renderHit = (kind, sampleRate, seed = 1) => renderDrum(kind, sampleRate, createRng(seed));
