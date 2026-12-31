// Plays timed events. A 25 ms timer hands the audio clock everything due soon, each at its exact
// time, so a late timer never moves a note. It knows nothing about the cold check: pitched sound
// is refused unless the caller holds the key given at creation, which only index.js has.

import { hitOf } from "./bank.js";

const TICK = 25; // ms
const AHEAD = 0.1, AHEAD_HIDDEN = 1.5; // seconds; hidden pages get slow timers
const LATE = 0.1; // later than this, a note is left out
const FADE = 0.005;
const RELEASE = 0.06; // a note lets go over this long after its written end, so a line doesn't sound chopped
const STOP = 0.015; // ramp to silence
const REMARK = 30; // seconds between "still sounding" notes, in case the tab is closed mid-drone

export const isPitched = (events) => events.some((e) => e.notes?.length);

/**
 * @param {{ audio: object, bank: object, key?: symbol, onPitched?: () => void,
 *   timers?: { setInterval: Function, clearInterval: Function }, doc?: Document, perf?: { now(): number } }} opts
 */
export function createPlayer({ audio, bank, key, onPitched = () => {}, timers = globalThis, doc = globalThis.document, perf = globalThis.performance }) {
  const live = new Set(), subs = new Set();
  let timer = null, ids = 0, main = null;

  const time = () => audio.context.currentTime;
  const guard = (given) => {
    if (!key || given !== key) throw new Error("Pitched sound has to go through js/audio/index.js, which holds the cold check.");
  };
  const playing = () => [...live].filter((p) => !p.done).map(({ id, kind, pitched }) => ({ id, kind, pitched }));
  const changed = () => { const list = playing(); for (const fn of subs) fn(list); };

  // One sound at an exact time. end trims it, with a short fade so the cut doesn't click.
  function start(p, buffer, at, { gain = 1, end = Infinity, loop = false, fadeIn = 0, fadeOut = FADE } = {}) {
    const ctx = audio.context, src = ctx.createBufferSource(), vol = ctx.createGain();
    src.buffer = buffer;
    src.loop = loop;
    const natural = loop ? Infinity : at + buffer.duration, stop = Math.min(end, natural);
    vol.gain.setValueAtTime(fadeIn ? 0 : gain, at);
    if (fadeIn) vol.gain.linearRampToValueAtTime(gain, at + fadeIn);
    if (end < natural) {
      vol.gain.setValueAtTime(gain, Math.max(at, stop - fadeOut));
      vol.gain.linearRampToValueAtTime(0, stop);
    }
    src.connect(vol);
    vol.connect(p.bus);
    const node = { src, at, end: stop };
    p.nodes.add(node);
    src.onended = () => { p.nodes.delete(node); vol.disconnect(); };
    src.start(at);
    if (stop < Infinity) { src.stop(stop); p.lastEnd = Math.max(p.lastEnd, stop); }
  }

  function position(p) {
    if (p.done) return null;
    const at = Math.max(0, time() - p.startTime);
    return p.loop ? at % p.seconds : Math.min(at, p.seconds);
  }

  function open(kind, { pitched = false, seconds = Infinity, delay = 0.02, ...rest }) {
    const ctx = audio.ensure(), bus = ctx.createGain();
    bus.connect(audio.input);
    const p = { id: ++ids, kind, pitched, seconds, bus, nodes: new Set(), done: false, startTime: ctx.currentTime + delay, lastEnd: 0, marked: ctx.currentTime, ...rest };
    p.handle = { id: p.id, startTime: p.startTime, seconds, stop: () => stop(p), position: () => position(p) };
    live.add(p);
    if (pitched) onPitched();
    return p;
  }

  function begin(p) {
    timer ??= timers.setInterval(tick, TICK);
    changed();
    step(p);
    return p.handle;
  }

  function stop(p) {
    if (!live.delete(p)) return;
    const now = time(), was = p.done;
    p.done = true;
    p.bus.gain.cancelScheduledValues(now);
    p.bus.gain.setValueAtTime(1, now);
    p.bus.gain.linearRampToValueAtTime(0, now + STOP);
    // A source stopped before its start time never sounds.
    for (const node of p.nodes) node.src.stop(now + STOP + 0.001);
    idle();
    if (was) return;
    if (p.pitched) onPitched();
    changed();
  }

  function idle() {
    if (live.size || timer === null) return;
    timers.clearInterval(timer);
    timer = null;
  }

  function schedule(p, now, horizon) {
    while (p.next < p.events.length) {
      const e = p.events[p.next], at = p.startTime + p.cycle * p.seconds + e.t;
      if (at >= horizon) return;
      if (at >= now - LATE) {
        const from = Math.max(at, now);
        if (e.notes) start(p, bank.get(e, p.sound), from, { gain: p.gain * (e.gain ?? 1), end: Math.max(at + e.dur, from + 2 * FADE) + RELEASE, fadeOut: RELEASE });
        else if (e.hit) start(p, bank.get(e), from, { gain: p.gain * (e.gain ?? 1) * hitOf(e).gain });
      }
      if (++p.next === p.events.length && p.loop) { p.next = 0; p.cycle++; }
    }
  }

  // Clicks are counted from an anchor, so a tempo change keeps the place in the beat.
  const clickTime = (p, n) => p.anchorTime + (n - p.anchorClick) * p.interval;
  function clicks(p, now, horizon) {
    for (let at; (at = clickTime(p, p.next)) < horizon; p.next++) {
      if (at < now - LATE) continue;
      const beat = (p.next % p.perBar) * p.every, hit = beat ? "x" : "X";
      start(p, bank.get({ hit, sound: "click" }), Math.max(at, now));
      p.beats.push({ beat, at });
    }
    while (p.beats.length && p.beats[0].at <= now) { const b = p.beats.shift(); p.onBeat?.(b.beat, b.at); }
  }

  function step(p) {
    const now = time(), horizon = now + (doc?.hidden ? AHEAD_HIDDEN : AHEAD);
    if (!p.done) {
      if (p.events) schedule(p, now, horizon);
      if (p.interval) clicks(p, now, horizon);
      if (p.onTick && now >= p.startTime) p.onTick(position(p));
      if (p.pitched && now - p.marked >= REMARK) { p.marked = now; onPitched(); }
      // A loop, a drone and a metronome never reach this.
      if (!p.done && !p.loop && now >= p.startTime + p.seconds && !(p.next < p.events?.length)) {
        p.done = true;
        if (p.pitched) onPitched();
        changed();
        p.onEnd?.();
      }
    }
    // Kept until its last tail has died, so stopAll can still reach it.
    if (p.done && now >= p.lastEnd && live.delete(p)) p.bus.disconnect();
  }

  function tick() {
    for (const p of [...live]) if (live.has(p)) step(p);
    idle();
  }
  doc?.addEventListener?.("visibilitychange", tick);

  // What the speakers are playing now, as { contextTime, performanceTime }.
  function stamp() {
    const ctx = audio.context, ts = ctx.getOutputTimestamp?.();
    if (ts && ts.contextTime > 0 && ts.performanceTime > 0) return ts;
    return { contextTime: ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0), performanceTime: perf.now() };
  }

  return {
    /**
     * @param {Array<object>} events times in seconds from 0
     * @param {{ sound?: string, gain?: number, loop?: boolean, seconds?: number, onEnd?: () => void,
     *   onTick?: (position: number) => void, delay?: number, main?: boolean }} [opts]
     * @param {symbol} [given] the key, needed for pitched events
     */
    play(events, { sound = "keys", gain = 1, loop = false, seconds, onEnd, onTick, delay = 0.05, main: isMain = true } = {}, given) {
      const pitched = isPitched(events);
      if (pitched) guard(given);
      const list = [...events].sort((a, b) => a.t - b.t);
      const length = seconds ?? list.reduce((end, e) => Math.max(end, e.t + e.dur), 0);
      if (isMain && main) stop(main);
      const p = open(isMain ? "main" : "sound", { pitched, seconds: length, delay, events: list, next: 0, cycle: 0, sound, gain, loop: loop && list.length > 0 && length > 0, onEnd, onTick });
      if (isMain) main = p;
      return begin(p);
    },
    /** Held until stopped. */
    drone(notes, { sound = "pad", gain = 1 } = {}, given) {
      guard(given);
      const buffer = bank.loop(notes, sound), p = open("drone", { pitched: true });
      start(p, buffer, p.startTime, { gain, loop: true, fadeIn: 0.3 });
      return begin(p);
    },
    /**
     * bpm counts the beats of beatsPerBar; clicksPerBar clicks fewer of them (6/8 in two).
     * onBeat(beat, audioTime) is told as each click sounds; beat counts from 0 in the bar.
     */
    metronome({ bpm, beatsPerBar = 4, clicksPerBar = beatsPerBar, onBeat }) {
      const every = beatsPerBar / clicksPerBar;
      const spacing = (tempo) => {
        if (!(tempo > 0)) throw new RangeError(`${tempo} is not a tempo`);
        return (every * 60) / tempo;
      };
      const interval = spacing(bpm), p = open("metronome", { interval, every, perBar: clicksPerBar, next: 0, anchorClick: 0, beats: [], onBeat });
      p.anchorTime = p.startTime;
      begin(p);
      return {
        ...p.handle,
        setBpm(tempo) {
          const next = spacing(tempo), now = time();
          if (p.done) return;
          if (now > p.anchorTime) {
            p.anchorClick += (now - p.anchorTime) / p.interval;
            p.anchorTime = now;
            // Clicks already handed to the audio clock at the old tempo are taken back.
            for (const node of p.nodes) if (node.at > now) { node.src.stop(now); p.nodes.delete(node); }
            p.beats = p.beats.filter((b) => b.at <= now);
            p.next = Math.max(0, Math.ceil(p.anchorClick - 1e-9));
          }
          p.interval = next;
          step(p);
        },
      };
    },
    noise(seconds = Infinity, { gain = 1 } = {}) {
      const ctx = audio.ensure(), buffer = bank.get({ hit: "x", sound: "noise" });
      const p = open("noise", { seconds, delay: 0.02 });
      start(p, buffer, p.startTime, { gain, loop: true, fadeIn: FADE, end: Math.max(ctx.currentTime, p.startTime + seconds) });
      return begin(p);
    },
    stopAll() { for (const p of [...live]) stop(p); },
    subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
    /** Audio time → the performance.now() at which it is heard. */
    audioTimeToPerformance(t) { const s = stamp(); return s.performanceTime + (t - s.contextTime) * 1000; },
    /** A performance.now() or event.timeStamp → the audio time being heard then. */
    performanceToAudio(ms) { const s = stamp(); return s.contextTime + (ms - s.performanceTime) / 1000; },
  };
}
