// The microphone. Opened only from a press, never played back, never recorded: each reading
// overwrites the last, and closing stops the tracks so the browser's light goes out.

import { detectPitch } from "../lib/listen/pitch.js";

const SIZE = 4096, POLL = 23; // samples, ms
const REASONS = { NotAllowedError: "denied", SecurityError: "denied", NotFoundError: "missing", OverconstrainedError: "missing", NotReadableError: "busy", AbortError: "busy" };

function rmsDb(samples) {
  let mean = 0, power = 0;
  for (const v of samples) mean += v / samples.length;
  for (const v of samples) power += (v - mean) ** 2;
  return 20 * Math.log10(Math.sqrt(power / samples.length) || 1e-10);
}

/**
 * @param {{ audio: object, mediaDevices?: MediaDevices, timers?: object,
 *   onLost?: (why: "ended"|"devices") => void }} opts audio is createAudio()'s object.
 *   "ended": the input is gone and the mic is closed. "devices": inputs or outputs changed
 *   (headphones pulled, say); it is still open and the caller decides.
 */
export function createMic({ audio, mediaDevices = globalThis.navigator?.mediaDevices, onLost = () => {}, timers = globalThis }) {
  const listeners = new Set(), samples = new Float32Array(SIZE);
  let stream = null, source = null, analyser = null, timer = null, heard = -1, opening = 0;

  const changed = () => onLost("devices");
  const ended = () => { close(); onLost("ended"); };

  function poll() {
    const t = audio.context.currentTime;
    // A suspended context would hand over the same sound again.
    if (!listeners.size || t === heard) return;
    heard = t;
    analyser.getFloatTimeDomainData(samples);
    const frame = { t, ...detectPitch(samples, audio.context.sampleRate), samples, sampleRate: audio.context.sampleRate };
    for (const fn of listeners) fn(frame);
  }

  function close() {
    opening++;
    if (timer !== null) timers.clearInterval(timer);
    mediaDevices?.removeEventListener?.("devicechange", changed);
    for (const track of stream?.getTracks() ?? []) { track.removeEventListener?.("ended", ended); track.stop(); }
    source?.disconnect();
    stream = source = analyser = timer = null;
    heard = -1;
    samples.fill(0);
  }

  /** Call straight from the press. Resolves { ok: true } or { ok: false, reason }. */
  async function open({ deviceId } = {}) {
    close();
    const mine = opening, no = (reason) => ({ ok: false, reason });
    if (!mediaDevices?.getUserMedia) return no("unsupported");
    const unlocked = audio.unlock(); // before any await, while the press still counts
    if (!audio.available) return no("unsupported");
    let got;
    try {
      got = await mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...(deviceId && { deviceId: { exact: deviceId } }) },
      });
      await unlocked;
      // close() or another open() while the browser was asking.
      if (mine !== opening) { for (const track of got.getTracks()) track.stop(); return no("cancelled"); }
      source = audio.context.createMediaStreamSource(got);
      analyser = audio.context.createAnalyser();
      analyser.fftSize = SIZE;
      source.connect(analyser); // and no further, so the room is never played back
    } catch (error) {
      for (const track of got?.getTracks() ?? []) track.stop();
      return no(REASONS[error?.name] ?? "unsupported");
    }
    stream = got;
    for (const track of stream.getTracks()) track.addEventListener?.("ended", ended);
    mediaDevices.addEventListener?.("devicechange", changed);
    timer = timers.setInterval(poll, POLL);
    return { ok: true };
  }

  return {
    open,
    close,
    get isOpen() { return stream !== null; },
    /** frame.t is audio seconds at the end of the window; frame.samples is reused, so don't keep it. */
    listen(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    /** Inputs as { id, label }. Labels are empty until the mic has been allowed once. */
    async devices() {
      const all = (await mediaDevices?.enumerateDevices?.()) ?? [];
      return all.filter((d) => d.kind === "audioinput").map((d) => ({ id: d.deviceId, label: d.label }));
    },
    /** Loudness now in dBFS, -200 when closed or silent. */
    level() {
      if (!analyser) return -200;
      analyser.getFloatTimeDomainData(samples);
      return rmsDb(samples);
    },
  };
}
