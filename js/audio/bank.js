// Renders notes and hits into AudioBuffers and keeps them, least recently used thrown out first.
// Lengths are rounded up so the cache is hit often; the player trims each note to its own length.

import { hz } from "../lib/note.js";

const STEP = 0.25; // seconds
const SLICE = 12; // ms of rendering before letting the page breathe
// The drone's loop: rendered long, the loop taken after the attack and well before the release.
const DRONE = { render: 10, from: 1.5, length: 6, fade: 0.5, search: 0.1 };

const TAPS = { X: "tapAccent", x: "tap", g: "tapSoft" };
/** A hit event → { kind, gain }: which rendering it is, and how loud. */
export function hitOf({ hit, sound }) {
  if (sound === "click") return { kind: hit === "X" ? "clickAccent" : "click", gain: hit === "g" ? 0.5 : 1 };
  if (!sound || sound === "drum") return { kind: TAPS[hit], gain: 1 };
  return { kind: sound, gain: hit === "g" ? 0.35 : hit === "x" ? 0.75 : 1 };
}

const seedOf = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// A message, not a timer: timers are held back to 4 ms or more.
const breathe = () => new Promise((done) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => { port1.close(); done(); };
  port2.postMessage(0);
});

// A loop that joins itself without a click: the length is chosen where the wave best repeats,
// so the cross-fade adds two copies in phase and neither dips nor beats.
function seamless(data, rate) {
  const from = Math.round(DRONE.from * rate), fade = Math.round(DRONE.fade * rate);
  const middle = Math.round(DRONE.length * rate), reach = Math.round(DRONE.search * rate);
  if (from + middle + reach + fade > data.length) return data;
  const match = Math.min(4096, fade);
  let length = middle, best = -Infinity;
  for (let lag = middle - reach; lag <= middle + reach; lag++) {
    let dot = 0, power = 0;
    for (let i = from; i < from + match; i += 2) { dot += data[i] * data[i + lag]; power += data[i + lag] ** 2; }
    const score = dot / Math.sqrt(power || 1);
    if (score > best) { best = score; length = lag; }
  }
  const out = data.slice(from, from + length);
  for (let i = 0; i < fade; i++) out[i] = data[from + length + i] * (1 - i / fade) + out[i] * (i / fade);
  return out;
}

/**
 * @param {{ audio: object, render: object, maxSeconds?: number, pause?: () => Promise<void> }} opts
 *   render: the module js/lib/synth/render.js
 */
export function createBank({ audio, render, maxSeconds = 240, pause = breathe }) {
  const cache = new Map();
  let total = 0;

  function keep(key, make) {
    let buffer = cache.get(key);
    if (buffer) { cache.delete(key); cache.set(key, buffer); return buffer; }
    const ctx = audio.context, data = make(ctx.sampleRate, seedOf(key));
    buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.getChannelData(0).set(data);
    cache.set(key, buffer);
    total += buffer.duration;
    for (const [old, b] of cache) {
      if (total <= maxSeconds || old === key) break;
      cache.delete(old);
      total -= b.duration;
    }
    return buffer;
  }

  const tone = (sound, notes, seconds, rate, seed) => notes.length > 1
    ? render.renderChord(sound, notes.map(hz), seconds, rate, seed)
    : render.renderNote(sound, hz(notes[0]), seconds, rate, seed);

  // The cache key of an event and how to make it.
  function plan(event, sound) {
    const rate = audio.context.sampleRate, variant = event.seed ?? 0;
    if (!event.notes) {
      const { kind } = hitOf(event);
      return [`hit|${kind}|${rate}|${variant}`, (r, seed) => render.renderHit(kind, r, seed)];
    }
    const id = event.sound ?? sound, seconds = Math.max(1, Math.ceil(event.dur / STEP - 1e-6)) * STEP;
    return [`${id}|${event.notes.join("+")}|${seconds}|${rate}|${variant}`, (r, seed) => tone(id, event.notes, seconds, r, seed)];
  }

  return {
    get: (event, sound = "keys") => keep(...plan(event, sound)),
    /** A held sound that can be looped for as long as wanted. */
    loop: (notes, sound = "pad") => keep(`loop|${sound}|${notes.join("+")}|${audio.context.sampleRate}`,
      (rate, seed) => seamless(tone(sound, notes, DRONE.render, rate, seed), rate)),
    /** Render ahead, a slice at a time. Stops early once alive() says no. */
    async prepare(events, sound = "keys", alive = () => true) {
      let since = performance.now();
      for (const event of events) {
        if (!alive() || !audio.context) return;
        const [key, make] = plan(event, sound);
        if (cache.has(key)) continue;
        keep(key, make);
        if (performance.now() - since >= SLICE) { await pause(); since = performance.now(); }
      }
    },
  };
}
