// Taps from Space, Enter (or the keys given) or a press on the pad, as audio times. The event's own time stamp is
// used, so a busy page doesn't make anyone look late.

const KEYS = new Set([" ", "Enter"]);

/**
 * @param {{ target: Element, toAudioTime: (ms: number) => number|null, latencyMs?: number }} opts
 *   toAudioTime is createSound's; latencyMs comes from calibration. keys: the keys that tap.
 */
export function createTaps({ target, toAudioTime, latencyMs = 0, keys: own = KEYS }) {
  const wanted = new Set(own);
  // Keys go to whatever has focus, so they are caught on the way down from the document.
  const keys = target.ownerDocument ?? target, subs = new Set(), down = new Set();
  let times = [], running = false;

  function tap(event) {
    const heard = toAudioTime(event.timeStamp);
    if (heard === null) return;
    const t = heard - latencyMs / 1000;
    times.push(t);
    for (const fn of subs) fn(t);
  }
  // Holding back the default stops Space scrolling and either key pressing a focused button.
  function keydown(event) {
    if (!running || !wanted.has(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    event.stopPropagation?.(); // the player takes Space as "play again"
    down.add(event.key);
    if (!event.repeat) tap(event);
  }
  // Some browsers click the button on the way up, even for a key still down at stop().
  function keyup(event) {
    if (!down.delete(event.key)) return;
    event.preventDefault();
    if (!running && !down.size) keys.removeEventListener("keyup", keyup, true);
  }
  function pointerdown(event) {
    if (running && !(event.button > 0)) tap(event);
  }

  function halt() {
    running = false;
    keys.removeEventListener("keydown", keydown, true);
    target.removeEventListener("pointerdown", pointerdown);
  }

  return {
    start() {
      times = [];
      running = true;
      keys.addEventListener("keydown", keydown, true);
      keys.addEventListener("keyup", keyup, true);
      target.addEventListener("pointerdown", pointerdown);
    },
    stop() {
      halt();
      if (!down.size) keys.removeEventListener("keyup", keyup, true);
      return [...times];
    },
    onTap(fn) { subs.add(fn); return () => subs.delete(fn); },
    destroy() {
      halt();
      down.clear();
      subs.clear();
      keys.removeEventListener("keyup", keyup, true);
    },
  };
}
