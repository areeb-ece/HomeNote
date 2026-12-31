// The one AudioContext. It is made and resumed from inside a press, because browsers refuse
// sound otherwise. Everything plays into `input`, which has a limiter after it.

const WAIT = 1000; // resume() never settles when the browser says no, so give up after this

/** @returns {{ readonly context: AudioContext|null, readonly input: AudioNode|null, readonly available: boolean, ensure(): AudioContext|null, unlock(): Promise<boolean> }} */
export function createAudio({ AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext } = {}) {
  let context = null, input = null, failed = !AudioContextClass;

  function ensure() {
    if (failed || (context && context.state !== "closed")) return context;
    try {
      context = new AudioContextClass({ latencyHint: "interactive" });
      input = context.createGain();
      input.gain.value = 0.8;
      const limit = context.createDynamicsCompressor();
      for (const [name, value] of Object.entries({ threshold: -3, knee: 0, ratio: 20, attack: 0.003, release: 0.1 })) limit[name].value = value;
      input.connect(limit);
      limit.connect(context.destination);
      // Older iOS only unlocks when something is started inside the press.
      const silent = context.createBufferSource();
      silent.buffer = context.createBuffer(1, 1, context.sampleRate);
      silent.connect(context.destination);
      silent.start(0);
    } catch {
      context = input = null;
      failed = true;
    }
    return context;
  }

  /** Call straight from the press, before any await. Also wakes an "interrupted" or suspended context. */
  function unlock() {
    const ctx = ensure();
    if (!ctx) return Promise.resolve(false);
    if (ctx.state === "running") return Promise.resolve(true);
    return new Promise((done) => {
      const settle = () => { clearTimeout(timer); done(ctx.state === "running"); };
      const timer = setTimeout(settle, WAIT);
      ctx.resume().then(settle, settle);
    });
  }

  return {
    get context() { return context; },
    get input() { return input; },
    get available() { return !failed; },
    ensure,
    unlock,
  };
}
