// Addresses are hashes ("#/practice/intervals"), so the browser's Back button leaves a
// screen rather than the app. Parsing is pure; only startRouter touches the window.

const PLAIN = ["today", "session", "practice", "song", "sketch", "course", "reference", "progress", "settings", "start"];
/** Screens that take one more segment, and what it is called. */
const DETAIL = { lesson: "id", practice: "drillId", song: "id", sketch: "id", unit: "id", drills: "group", progress: "part", reference: "part", settings: "part" };

const today = () => ({ name: "today", params: {} });
const decode = (s) => { try { return decodeURIComponent(s); } catch (e) { return ""; } };

/** "#/lesson/w01-1" → { name: "lesson", params: { id: "w01-1" } }. Anything unknown is Today. */
export function parseRoute(hash) {
  const parts = String(hash ?? "").replace(/^#?\/?/, "").replace(/\/$/, "").split("/");
  const [name, arg, ...rest] = parts;
  if (rest.length) return today();
  if (arg === undefined) return PLAIN.includes(name) ? { name, params: {} } : today();
  const key = Object.hasOwn(DETAIL, name) && DETAIL[name], value = decode(arg);
  return key && value ? { name, params: { [key]: value } } : today();
}

/** The hash for a screen. Today is "#/", and so is anything that isn't a screen. */
export function routeTo(name, params = {}) {
  const value = Object.hasOwn(DETAIL, name) ? params[DETAIL[name]] : undefined;
  if (value) return `#/${name}/${encodeURIComponent(value)}`;
  return name !== "today" && PLAIN.includes(name) ? `#/${name}` : "#/";
}

/** Calls onRoute(route) now and on every change of hash. Returns a function that stops. */
export function startRouter({ onRoute }) {
  const go = () => onRoute(parseRoute(location.hash));
  addEventListener("hashchange", go);
  go();
  return () => removeEventListener("hashchange", go);
}
