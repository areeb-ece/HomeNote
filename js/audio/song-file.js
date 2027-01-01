// The person's own audio file, played by an <audio> element from this tab's memory: looped,
// slowed without changing pitch, and never stored. Revoked and freed by destroy().

export const MAX_SECONDS = 15 * 60;
const PEAKS = 600, DECODE_RATE = 8000, HEARD = 10000; // a low rate is plenty for a picture and saves memory
const CANT = "This browser can't play that file. Try an MP3, M4A or WAV file.";
const LONG = "That file is longer than 15 minutes, so it isn't opened. Choose a shorter one.";
const plain = (message) => Object.assign(new Error(message), { plain: true });

function peaksOf(buffer) {
  const data = buffer.getChannelData(0), size = data.length / PEAKS, out = new Array(PEAKS).fill(0);
  for (let i = 0; i < PEAKS; i++) for (let k = Math.floor(i * size), end = Math.floor((i + 1) * size); k < end; k++) out[i] = Math.max(out[i], Math.abs(data[k]));
  const top = Math.max(...out) || 1;
  return out.map((v) => v / top);
}

/**
 * @param {File} file
 * @param {{ sound: object, onTime?(t: number): void, onEnd?(): void, onState?(playing: boolean): void }} o
 */
export function createSongFile(file, { sound, onTime = () => {}, onEnd = () => {}, onState = () => {} }) {
  const url = URL.createObjectURL(file), audio = new Audio();
  let loop = null, frame = 0, marked = 0, turn = 0, dead = false;
  audio.preload = "auto";
  audio.preservesPitch = audio.webkitPreservesPitch = true;
  const loaded = new Promise((done, fail) => {
    audio.addEventListener("loadedmetadata", done, { once: true });
    audio.addEventListener("error", () => fail(plain(CANT)), { once: true });
  });
  audio.src = url;

  const ready = loaded.then(async () => {
    // Asked before decoding, which holds the whole song in memory.
    if (audio.duration > MAX_SECONDS && Number.isFinite(audio.duration)) throw plain(LONG);
    const buffer = await new OfflineAudioContext(1, 1, DECODE_RATE).decodeAudioData(await file.arrayBuffer());
    if (buffer.duration > MAX_SECONDS) throw plain(LONG);
    return { seconds: Number.isFinite(audio.duration) ? audio.duration : buffer.duration, peaks: peaksOf(buffer) };
  }).catch((e) => { destroy(); throw e.plain ? e : plain(CANT); });

  function back() {
    if (loop && !audio.paused && audio.currentTime >= loop[1]) audio.currentTime = loop[0];
  }
  function watch() {
    cancelAnimationFrame(frame);
    if (audio.paused || dead) return;
    back();
    if (performance.now() - marked >= HEARD) { marked = performance.now(); sound.heard(); }
    onTime(audio.currentTime);
    frame = requestAnimationFrame(watch);
  }
  // Frames stop in a hidden tab; this still comes round.
  audio.addEventListener("timeupdate", () => { back(); onTime(audio.currentTime); });
  audio.addEventListener("pause", () => { if (dead) return; sound.heard(); onState(false); });
  audio.addEventListener("ended", () => {
    if (dead) return;
    if (loop) { audio.currentTime = loop[0]; audio.play().then(() => { onState(true); watch(); }, () => {}); return; }
    onEnd();
  });

  async function play() {
    const mine = ++turn;
    // The same door as every other sound, straight from the press.
    if (!(await sound.outside()) || mine !== turn || dead) return false;
    if (loop && (audio.currentTime < loop[0] - 0.05 || audio.currentTime >= loop[1] - 0.05)) audio.currentTime = loop[0];
    try { await audio.play(); } catch { return false; }
    if (dead) return false;
    marked = performance.now();
    sound.heard();
    onState(true);
    watch();
    return true;
  }
  function destroy() {
    if (dead) return;
    dead = true;
    turn++;
    cancelAnimationFrame(frame);
    if (!audio.paused) sound.heard();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    URL.revokeObjectURL(url);
  }

  return {
    ready,
    play,
    pause() { turn++; audio.pause(); },
    seek(t) { audio.currentTime = Math.max(0, Math.min(audio.duration || t, t)); onTime(audio.currentTime); },
    setSpeed(speed) { audio.defaultPlaybackRate = audio.playbackRate = Math.max(0.5, Math.min(1, speed)); },
    setLoop(from, to = null) { loop = from === null || to === null ? null : [from, to]; },
    get time() { return audio.currentTime; },
    get playing() { return !audio.paused; },
    get speed() { return audio.playbackRate; },
    destroy,
  };
}
