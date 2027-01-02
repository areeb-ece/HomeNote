// What stands on the stage and what lies under the felt, in the shapes every screen shares.
import { h, icon, say } from "./ui.js";

/** A heading at the foot of the stage, with what belongs under it. Short ones alone are set larger. */
export function ask(title, ...more) {
  const rest = more.flat().filter(Boolean);
  return h("div", { class: "pad say", "data-big": typeof title === "string" && title.length <= 24 && !rest.length ? "" : null }, h("h1", null, typeof title === "string" ? say(title) : title), rest);
}
/** The same when the heading is the whole message: "Right.", "Done for now". */
export const tell = (title, ...more) => { const el = ask(title, ...more); el.setAttribute("data-big", ""); return el; };
export const q = (text) => h("p", { class: "q" }, typeof text === "string" ? say(text) : text);
export const p = (text) => h("p", { class: "p" }, typeof text === "string" ? say(text) : text);
export const small = (text) => h("p", { class: "small quiet" }, typeof text === "string" ? say(text) : text);
export const unseen = (title) => h("h1", { class: "sr-only" }, say(title));
export const link = (text, run, props = {}) => (typeof run === "string" ? h("a", { class: "link", href: run, ...props }, text) : h("button", { type: "button", class: "link", ...props, on: { click: run } }, text));

/**
 * One key. Until it is live it is disabled; once it is not wanted it can be aria-disabled.
 * @param {string|Node|(string|Node)[]} label
 * @param {{ run?(el: HTMLElement): void, name?, pressed?: boolean, off?: boolean, gap?: boolean, data?: object, kind?: string }} [o]
 */
export function key(label, { run, name, pressed, off, gap, data, kind, href, title } = {}) {
  const props = { class: ["key", gap && "gap", kind].filter(Boolean).join(" "), "aria-label": name, "aria-pressed": pressed === undefined ? null : String(pressed), title, ...Object.fromEntries(Object.entries(data ?? {}).map(([k, v]) => [`data-${k}`, v])) };
  const inner = [label].flat().map((x) => (typeof x === "string" ? say(x) : x));
  if (href) return h("a", { ...props, href }, inner);
  return h("button", { type: "button", ...props, disabled: !!off, on: run ? { click: (e) => { if (e.currentTarget.getAttribute("aria-disabled") !== "true") run(e.currentTarget); } } : null }, inner);
}
export const big = (text) => h("b", null, typeof text === "string" ? say(text) : text);
export const word = (text) => h("small", null, typeof text === "string" ? say(text) : text);

/** A row of keys, n across. kind: low, tall, nums, many, letters, minutes, pick3. */
export function bed(n, keys, kind = "") {
  const kinds = kind.split(" ").filter(Boolean), flags = kinds.filter((k) => k === "low" || k === "tall");
  return h("div", { class: ["bed", ...kinds.filter((k) => !flags.includes(k))].join(" "), "data-low": flags.includes("low") ? "" : null, "data-tall": flags.includes("tall") ? "" : null, vars: { "--n": String(n) } }, keys);
}
/** Keys in one row up to four, otherwise three across on a phone and six on a laptop. */
export const row = (keys, kind = "") => (keys.length <= 4 ? bed(keys.length || 1, keys, `${keys.length === 3 ? "pick3 " : ""}${kind}`) : bed(3, keys, `many ${kind}`));

/**
 * The seven numbers. Short felt tabs mark the whole steps, so the two half steps show, but
 * only where the key is known to be major: elsewhere they would be a hint.
 * @param {{ press(n: string): void, off?: boolean, tabs?: boolean }} o
 */
export const numbers = ({ press, off = false, tabs = true, label = (n) => n, name }) => bed(7, ["1", "2", "3", "4", "5", "6", "7"].map((n) => key(big(label(n)), { run: () => press(n), off, gap: tabs && n !== "3" && n !== "7", data: { key: n }, name: name?.(n) })), "nums");
/** The numbers again, small, over what can be heard. */
export const split = (top, under) => h("div", { class: "split", "data-rows": top ? "two" : "one" }, top, under);

/** What was right and what was given, standing on the felt over their keys. For the eye only: the sentence above says it. */
export function standing({ was, yours = null, lean = null, n = 7, labels = {} }) {
  const at = (x) => +String(x).replace(/\D/g, ""), a = at(was), b = yours === null ? null : at(yours), apart = b === null ? 0 : b - a;
  const fig = (x, o) => h("div", { class: "fig", "data-was": o.was ? "" : null, "data-yours": o.was ? null : "", "data-lean": o.was ? lean : null, "data-wide": String(x).length > 2 ? "" : null, "data-edge": String(x).length > 1 && at(x) >= n ? "" : null, vars: { "--at": String(at(x)) } }, b !== null && h("i", { text: o.was ? "it was" : "yours" }), h("b", null, say(labels[x] ?? String(x))));
  return h("div", { class: "stand", "aria-hidden": "true", "data-tight": b !== null && Math.abs(apart) < 3 && [was, yours].some((x) => String(x).length > 1) ? "" : null, "data-near": b === null ? null : apart === 0 ? "same" : apart === 1 ? "left" : apart === -1 ? "right" : null, vars: { "--n": String(n) } }, fig(was, { was: true }), b !== null && fig(yours, { was: false }));
}

/** What has been entered so far, standing on the felt. */
export function words(list, { bars = false, caret = false, large = false, at = null, label = "Your answer", role = null } = {}) {
  const shown = (x) => (typeof x === "string" ? x : (x.querySelector("[aria-hidden]") ?? x).textContent);
  const n = list.reduce((sum, x) => sum + Math.max(1, shown(x).length), 0);
  return h("div", { class: "words", "data-big": large && n <= 9 ? "" : null, "data-many": n + list.length / 2 > 22 ? "more" : n + list.length / 2 > 11 ? "yes" : null, role, "aria-label": role ? label : null },
    list.map((x, i) => [i > 0 && bars ? h("span", { class: "bl", "aria-hidden": "true" }) : null, h("span", { "data-empty": x === "" ? "" : null, "aria-current": at === i ? "true" : null }, x === "" ? "\u00a0" : typeof x === "string" ? say(x) : x)]), caret && h("span", { class: "caret", "aria-hidden": "true" }));
}

/**
 * Two lined-up rows: what it was, complete, and under it what you wrote.
 * @param {{ was: string|null, yours: string|null, right: boolean }[]} cols was null: an extra one
 */
export function marked(cols, { size = null, spoken = (x) => x, all = cols.every((c) => c.right) } = {}) {
  const th = (t) => h("th", { scope: "row", text: t });
  // Sizes are in ems of the row: a long answer is smaller, and a longer one is two tables.
  const wide = (em, pad) => cols.reduce((sum, c) => sum + Math.max(1, String(c.was ?? "extra").length, String(c.yours ?? "").length) * em + pad, 0);
  if (!size && cols.length > 4 && wide(0.62, 0.48) > 9.5) {
    const half = Math.ceil(cols.length / 2);
    return h("div", { class: "cmps" }, marked(cols.slice(0, half), { size: "small", spoken, all }), marked(cols.slice(half), { size: "small", spoken, all }));
  }
  const kind = size ?? (wide(0.62, 0.55) > 5.6 ? "small" : null);
  const yours = (c) => {
    if (c.yours === null || c.yours === "") return h("td", null, h("span", { "aria-hidden": "true", text: "–" }), h("span", { class: "sr-only", text: "nothing written" }));
    if (c.right) return h("td", { "data-ok": "" }, icon("tick"), h("span", { class: "sr-only" }, say(spoken(c.yours)), ", right"));
    return h("td", null, say(c.yours), h("span", { class: "sr-only", text: c.was === null ? ", extra" : ", not right" }));
  };
  return h("div", { class: "cmpw" }, h("table", { class: "cmp", "data-size": kind }, h("tbody", null,
    h("tr", null, th(all ? "" : "it was"), cols.map((c) => h("td", null, c.was === null ? h("span", { class: "small", text: "extra" }) : say(c.was)))),
    all ? null : h("tr", { "data-yours": "" }, th("yours"), cols.map(yours)))));
}

/** A plain list whose rows go somewhere. Each: { label, note?, href? | run?, on?: boolean }. */
export const rows = (list, { close = false, huge = false, two = false, name } = {}) => h("ul", { class: huge ? "rows huge" : "rows", "aria-label": name, "data-close": close ? "" : null, "data-two": two ? "" : null }, list.filter(Boolean).map((r) => {
  const inner = [h("span", null, typeof r.label === "string" ? say(r.label) : r.label), r.note && h("small", null, typeof r.note === "string" ? say(r.note) : r.note)], current = r.on ? "true" : null;
  return h("li", r.li ?? null, r.node ?? (r.href ? h("a", { href: r.href, "aria-current": current }, inner) : r.run ? h("button", { type: "button", "aria-pressed": r.on === undefined ? null : String(r.on), on: { click: r.run } }, inner) : h("div", { class: "row" }, inner)));
}));

/** Something that is on or off, in the shape of the light and dark switch. set() may give a promise of what it came to. */
export function toggle(label, on, set) {
  const el = h("button", { type: "button", class: "switch", role: "switch", "aria-checked": String(on), on: { click: async () => {
    const next = el.getAttribute("aria-checked") !== "true";
    el.setAttribute("aria-checked", String(next));
    if ((await set(next)) === false) el.setAttribute("aria-checked", String(!next));
  } } }, h("span", { class: "track" }), h("span", null, label));
  return el;
}

/** A labelled field. Returns { el, input, fail(text) }. */
export function field(label, { area = false, value = "", lines = 3, type = "text", options = null, hidden = false, ...props } = {}) {
  const id = `f${++ids}`, err = h("p", { class: "err", id: `${id}e`, role: "alert" });
  const shared = { id, class: "text", "aria-label": hidden ? label : null, ...props };
  const input = options ? h("select", shared, options.map(([v, t]) => h("option", { value: String(v), text: t }))) : area ? h("textarea", { ...shared, class: null, rows: String(lines) }) : h("input", { ...shared, type });
  if (!options || value !== "") input.value = String(value);
  const ok = () => { err.textContent = ""; input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby"); };
  input.addEventListener("input", ok);
  return { el: h("div", { class: "field" }, hidden ? null : h("label", { for: id, text: label }), input, err), input, ok, fail(text) { err.textContent = text; input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", err.id); input.focus(); } };
}
let ids = 0;

/** Keys 1 to 9 press the keys of a row in order, wherever the focus is. Returns a function that stops. */
export function pressWithNumbers(beds, find = ".key") {
  const down = (e) => {
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key) || !beds.offsetParent || e.target.matches?.("input, textarea, select")) return;
    const b = [...beds.querySelectorAll(find)][e.key - 1];
    if (!b || b.disabled) return;
    e.preventDefault();
    b.click();
  };
  document.addEventListener("keydown", down);
  return () => document.removeEventListener("keydown", down);
}
