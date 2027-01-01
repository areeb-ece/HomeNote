// A sketch as a Standard MIDI File, format 1: a tempo track, then melody, chords, bass, drums.
import { midi } from "../note.js";
import { keySign, meterOf, parts } from "../sketch.js";

const PPQ = 480;
const DRUMS = { kick: 36, snare: 38, hat: 42, hatOpen: 46 };
const TRACKS = [
  { id: "melody", name: "Melody", channel: 0 },
  { id: "chords", name: "Chords", channel: 1, program: 0 },
  { id: "bass", name: "Bass", channel: 2, program: 33 },
  { id: "drums", name: "Drums", channel: 9 },
];
const bytes = (n, count) => Array.from({ length: count }, (_, i) => (n >>> (8 * (count - 1 - i))) & 255);
function variable(n) {
  const out = [n & 127];
  while ((n >>>= 7)) out.unshift((n & 127) | 128);
  return out;
}
const chars = (text) => [...new TextEncoder().encode(text)];
const meta = (type, data) => [0xff, type, ...variable(data.length), ...data];
const chunk = (id, data) => [...chars(id), ...bytes(data.length, 4), ...data];
/** [{ tick, data, order }] → a track chunk with delta times. */
function track(events) {
  const out = [];
  let last = 0;
  for (const e of [...events].sort((a, b) => a.tick - b.tick || a.order - b.order)) {
    out.push(...variable(e.tick - last), ...e.data);
    last = e.tick;
  }
  out.push(0, ...meta(0x2f, []));
  return chunk("MTrk", out);
}

/** @returns {Uint8Array} */
export function sketchToMidi(sketch) {
  const meter = meterOf(sketch.meter), [count, unit] = meter.meter.split("/").map(Number);
  const perBeat = (PPQ * 4) / unit;
  // bpm counts the written unit, so eighth-note meters have two beats to the quarter.
  const perQuarter = Math.round((60e6 / sketch.bpm) * (unit / 4));
  const click = unit === 4 ? 24 : count % 3 === 0 ? 36 : 12;
  const at0 = (data) => ({ tick: 0, order: 0, data });
  const head = track([
    at0(meta(3, chars(sketch.title))),
    at0(meta(0x51, bytes(perQuarter, 3))),
    at0(meta(0x58, [count, Math.log2(unit), click, 8])),
    at0(meta(0x59, [keySign(sketch.key, sketch.mode) & 255, sketch.mode === "minor" ? 1 : 0])),
  ]);
  const all = parts(sketch);
  const rest = TRACKS.map(({ id, name, channel, program }) => {
    const voice = id === "melody" ? (sketch.sound === "guitar" ? 27 : 0) : program;
    const events = [at0(meta(3, chars(name)))];
    if (voice != null) events.push(at0([0xc0 | channel, voice]));
    for (const p of all) {
      if (p.track !== id) continue;
      const key = p.drum ? DRUMS[p.drum] : midi(p.note);
      if (key == null) continue;
      const on = Math.round(p.at * perBeat), off = Math.max(on + 1, Math.round((p.at + p.len) * perBeat));
      // Offs sort before ons on the same tick, so a repeated note starts again.
      events.push({ tick: on, order: 2, data: [0x90 | channel, key, id === "chords" ? 64 : 90] }, { tick: off, order: 1, data: [0x80 | channel, key, 0] });
    }
    return track(events);
  });
  return new Uint8Array([...chunk("MThd", [...bytes(1, 2), ...bytes(1 + TRACKS.length, 2), ...bytes(PPQ, 2)]), ...head, ...rest.flat()]);
}
