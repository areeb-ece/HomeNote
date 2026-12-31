// A list of events as one line of samples, for the WAV file. Lengths, seeds, fades and hit levels
// follow js/audio/bank.js and player.js, so the file sounds like the app.
import { hz } from "../note.js";
import { renderChord, renderHit, renderNote } from "../synth/render.js";

const STEP = 0.25, RELEASE = 0.06, KNEE = 0.75, CEILING = 0.98, MASTER = 0.8;
const HIT = { g: 0.35, x: 0.75, X: 1 };
const seedOf = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/**
 * @param {{ t: number, dur: number, notes?: string[], hit?: string, sound?: string, gain?: number }[]} events
 * @param {number} seconds the length of the piece; the last tails ring on after it
 * @param {{ onProgress?: (done: number) => void, breathe?: () => Promise<void> }} [opts]
 * @returns {Promise<Float32Array>}
 */
export async function mixDown(events, seconds, sampleRate, { onProgress, breathe } = {}) {
  const out = new Float32Array(Math.round((seconds + 0.5) * sampleRate)), cache = new Map();
  for (let n = 0; n < events.length; n++) {
    const e = events[n], id = e.sound ?? "keys";
    const held = e.notes ? Math.max(1, Math.ceil(e.dur / STEP - 1e-6)) * STEP : 0;
    const key = e.notes ? `${id}|${e.notes.join("+")}|${held}|${sampleRate}|0` : `hit|${e.sound}|${sampleRate}|0`;
    let data = cache.get(key);
    if (!data) {
      data = !e.notes ? renderHit(e.sound, sampleRate, seedOf(key))
        : e.notes.length > 1 ? renderChord(id, e.notes.map(hz), held, sampleRate, seedOf(key))
          : renderNote(id, hz(e.notes[0]), held, sampleRate, seedOf(key));
      cache.set(key, data);
      if (breathe) await breathe();
      onProgress?.((n + 1) / events.length);
    }
    const start = Math.round(e.t * sampleRate), gain = MASTER * (e.gain ?? 1) * (e.notes ? 1 : HIT[e.hit] ?? 1);
    // A note lets go just after its written end.
    const stop = e.notes ? Math.round((e.dur + RELEASE) * sampleRate) : data.length;
    const fade = Math.round(RELEASE * sampleRate), length = Math.min(data.length, stop, out.length - start);
    for (let i = 0; i < length; i++) out[start + i] += data[i] * gain * (e.notes && i > stop - fade ? Math.max(0, stop - i) / fade : 1);
  }
  // Soft limit: loud peaks are rounded off and nothing passes the ceiling.
  for (let i = 0; i < out.length; i++) {
    const v = Math.abs(out[i]);
    if (v > KNEE) out[i] = Math.sign(out[i]) * (KNEE + (CEILING - KNEE) * Math.tanh((v - KNEE) / (CEILING - KNEE)));
  }
  onProgress?.(1);
  return out;
}
