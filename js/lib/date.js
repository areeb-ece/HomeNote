// Days as "2026-12-31" text in the person's own time zone, so "today" means what they
// would say it means, and a clock change can't move a review by a day.

const pad = (n) => String(n).padStart(2, "0");
/** A time in milliseconds → its local day. */
export const dayOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const noon = (day) => { const [y, m, d] = day.split("-").map(Number); return Date.UTC(y, m - 1, d, 12); };
export const addDays = (day, n) => new Date(noon(day) + n * 864e5).toISOString().slice(0, 10);
/** Whole days from one day to another. */
export const daysBetween = (from, to) => Math.round((noon(to) - noon(from)) / 864e5);
export const isDay = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && addDays(x, 0) === x;
