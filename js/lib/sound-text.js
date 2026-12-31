// The notation lessons use for what they play (docs/04-audio.md section 1): tokens separated by
// spaces, one after another, each with an optional ":beats". Times come out in seconds.

import { midi } from "./note.js";

const TOKEN = /^([^:]+)(?::(\d+(?:\.\d+)?|\.\d+))?$/;

/** "C4+E4:2 r X" → [{ notes, hit, rest, beats }]. */
export function parseSound(text) {
  if (typeof text !== "string") throw new RangeError("sound text has to be a string");
  return text.split(/\s+/).filter(Boolean).map((token) => {
    const m = TOKEN.exec(token), beats = m && m[2] != null ? +m[2] : 1;
    if (!m || !(beats > 0)) throw new RangeError(`"${token}" is not a sound`);
    const rest = m[1] === "r", hit = /^[Xxg]$/.test(m[1]) ? m[1] : null;
    const notes = rest || hit ? null : m[1].split("+");
    notes?.forEach(midi); // a sounding note needs a readable name and an octave
    return { notes, hit, rest, beats };
  });
}

/** The same as timed events. With click, a tick on every whole beat until the end. */
export function soundEvents(text, { bpm = 96, click = false } = {}) {
  if (!(bpm > 0)) throw new RangeError(`${bpm} is not a tempo`);
  const spb = 60 / bpm, events = [];
  let beats = 0;
  for (const s of parseSound(text)) {
    if (!s.rest) events.push({ t: beats * spb, dur: s.beats * spb, ...(s.hit ? { hit: s.hit } : { notes: s.notes }) });
    beats += s.beats;
  }
  if (click) for (let b = 0; b < beats; b++) events.push({ t: b * spb, dur: spb, hit: b % 4 ? "x" : "X", sound: "click" });
  return { events: events.sort((a, b) => a.t - b.t), seconds: beats * spb, beats };
}
