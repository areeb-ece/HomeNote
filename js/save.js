// The saved document in localStorage. Written half a second after a change and when the page
// goes away. If what is there can't be read, it is never written over.
import { newState } from "./lib/state/schema.js";
import { readState } from "./lib/state/migrate.js";

export const KEY = "homenote.v1";
const WAIT = 500;

const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

/** @returns {{ state: object, error?: string, message?: string, raw?: string }} state is a new one when there was nothing, or nothing readable. */
export function load() {
  const raw = read();
  if (raw === null) return { state: newState() };
  const got = readState(raw);
  return got.state ? got : { state: newState(), ...got, raw };
}

/**
 * Keeps the store's `saved` key on disk.
 * @param {object} store from store.js
 * @param {{ onProblem(message: string): void, blocked?: boolean }} opts blocked: leave the disk alone (unreadable data)
 */
export function keepSaved(store, { onProblem, blocked = false }) {
  let timer = 0, last = null, told = false;
  const write = () => {
    clearTimeout(timer); timer = 0;
    if (blocked) return;
    const text = JSON.stringify(store.state.saved);
    if (text === last) return;
    try { localStorage.setItem(KEY, text); last = text; told = false; } catch {
      if (!told) { told = true; onProblem("Your progress can't be saved in this browser. Download a backup from Settings before you close the tab."); }
    }
  };
  store.on((_, dirty) => { if (dirty.has("saved") && !timer) timer = setTimeout(write, WAIT); });
  addEventListener("pagehide", write);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") write(); });
  // Another tab saved: take its version, so this one can't put old progress back later.
  addEventListener("storage", (e) => {
    if (blocked || e.key !== KEY || e.newValue === null) return;
    const got = readState(e.newValue);
    if (got.state) { clearTimeout(timer); timer = 0; last = e.newValue; store.set("saved", got.state); }
  });
  return { write, unblock() { blocked = false; last = null; } };
}
