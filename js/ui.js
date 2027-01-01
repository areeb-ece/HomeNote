// Small DOM helpers. Nothing here writes a style attribute: sizes and positions go
// through el.style.setProperty, as in the other tools.
import { musicParts, plainMusic } from "./lib/music-text.js";

export { plainMusic };
const SVGNS = "http://www.w3.org/2000/svg";

function put(el, props) {
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.setAttribute("class", v);
    else if (k === "text") el.textContent = v;
    else if (k === "on") for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === "vars") for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val);
    else if (k in el && !k.includes("-") && typeof v !== "string") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
}
function kids(el, list) {
  for (const c of list.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
/** h("div", { class: "x", on: { click } }, child, "text", [more]) */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  put(el, props);
  return kids(el, children);
}
export const clear = (el) => { el.replaceChildren(); return el; };

// One stroked icon set, drawn here rather than borrowed from text glyphs.
const ICONS = {
  play: { d: "M8 5.5v13l11-6.5z", fill: true },
  pause: { d: "M8.5 5.5v13M15.5 5.5v13" },
  prev: { d: "M7 5.5v13M18 5.5l-9 6.5 9 6.5z" },
  next: { d: "M17 5.5v13M6 5.5l9 6.5-9 6.5z" },
  close: { d: "M6.5 6.5l11 11M17.5 6.5l-11 11" },
  more: { d: "M6 12h.01M12 12h.01M18 12h.01", w: 3 },
  check: { d: "M5 12.5l4.5 4.5L19 7" },
  minus: { d: "M6 12h12" },
  plus: { d: "M6 12h12M12 6v12" },
  home: { d: "M4 12l8-7 8 7M6.5 10.5V19h11v-8.5" },
  skip: { d: "M5.5 5.5l9 6.5-9 6.5zM18 5.5v13" },
  repeat: { d: "M6 11V9.5A2.5 2.5 0 018.5 7H18M15 4l3 3-3 3M18 13v1.5a2.5 2.5 0 01-2.5 2.5H6M9 20l-3-3 3-3" },
  mic: { d: "M12 4a2.5 2.5 0 012.5 2.5v5a2.5 2.5 0 01-5 0v-5A2.5 2.5 0 0112 4zM6.5 11.5a5.5 5.5 0 0011 0M12 17v3M9 20h6" },
  note: { d: "M10 17.5V5l8 3M10 17.5a3 2.5 0 11-6 0 3 2.5 0 016 0z" },
};
export function icon(name) {
  const i = ICONS[name], svg = document.createElementNS(SVGNS, "svg"), path = document.createElementNS(SVGNS, "path");
  for (const [k, v] of Object.entries({ class: "ico", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": i.w ?? 1.8, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false" })) svg.setAttribute(k, v);
  path.setAttribute("d", i.d);
  if (i.fill) path.setAttribute("fill", "currentColor");
  svg.append(path);
  return svg;
}

// One menu for the whole page: a popover, so Escape and a click elsewhere close it and
// it sits above everything without a z-index. Whichever button opened it owns it.
let pop = null, list = null, owner = null;
function menuEl() {
  if (pop) return pop;
  list = h("ul", { class: "sd-nav" });
  pop = h("div", { class: "menu", role: "menu", popover: "auto" }, list);
  document.body.append(pop);
  pop.addEventListener("toggle", (e) => {
    const isOpen = e.newState === "open";
    owner?.setAttribute("aria-expanded", String(isOpen));
    if (!isOpen && pop.contains(document.activeElement)) owner?.focus();
  });
  pop.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    const all = [...list.querySelectorAll("button:not(:disabled)")], i = all.indexOf(document.activeElement);
    const next = e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length;
    all[next]?.focus();
    e.preventDefault();
  });
  return pop;
}
/**
 * Makes button open a menu. items() is called each time and returns
 * [{ label, run, checked?, current?, disabled? }]; a checked value (true or false)
 * makes the item a tick box, and current marks the page you are on.
 */
export function attachMenu(button, items) {
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-expanded", "false");
  button.addEventListener("click", () => {
    const el = menuEl();
    if (el.matches(":popover-open")) { const mine = owner === button; el.hidePopover(); if (mine) return; }
    owner = button;
    clear(list);
    for (const it of items()) {
      const b = h("button", { type: "button", role: it.checked == null ? "menuitem" : "menuitemcheckbox", "aria-checked": it.checked == null ? null : String(it.checked), disabled: !!it.disabled, "aria-current": it.current ? "page" : null },
        it.checked == null ? null : icon("check"), h("span", { text: it.label }));
      b.addEventListener("click", () => { el.hidePopover(); it.run(); });
      list.append(h("li", null, b));
    }
    el.showPopover();
    const r = button.getBoundingClientRect(), w = el.offsetWidth, ph = el.offsetHeight;
    el.style.setProperty("left", Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px");
    el.style.setProperty("top", (r.bottom + ph + 12 > innerHeight && r.top - ph - 4 > 0 ? r.top - ph - 4 : r.bottom + 4) + "px");
    list.querySelector("button:not(:disabled)")?.focus();
  });
}

// Neither site font has the accidental signs, so they are drawn. Sizes are in em,
// so they follow the text around them.
const SHARP = "M3.2 3v17M6.8 2v17M1.2 9l7.6-2M1.2 16l7.6-2";
const FLAT = "M2.5 2v18c3-1.5 5.5-3.5 5.5-6 0-2.8-3-3-5.5-.8";
const SIGNS = {
  "♭": { w: 10, d: FLAT },
  "♯": { w: 10, d: SHARP },
  "♮": { w: 10, d: "M3 2v14l5-1.5M7 6v15M3 9.5L7 8" },
  "𝄫": { w: 17, d: FLAT + "M9.5 2v18c3-1.5 5.5-3.5 5.5-6 0-2.8-3-3-5.5-.8" },
  "𝄪": { w: 10, d: "M2 8l6 6M8 8l-6 6M2 8h.01M8 8h.01M2 14h.01M8 14h.01" },
};
function sign(ch) {
  const s = SIGNS[ch], svg = document.createElementNS(SVGNS, "svg"), path = document.createElementNS(SVGNS, "path");
  for (const [k, v] of Object.entries({ class: "acc", viewBox: `0 0 ${s.w} 22`, fill: "none", stroke: "currentColor", "stroke-width": 1.7, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false" })) svg.setAttribute(k, v);
  // On the element itself: a button gives every icon in it a fixed size.
  svg.style.setProperty("width", `${(s.w / 22).toFixed(3)}em`);
  svg.style.setProperty("height", "1em");
  path.setAttribute("d", s.d);
  svg.append(path);
  return svg;
}
/**
 * A sentence with ♭ ♯ ♮ 𝄫 𝄪 drawn as shapes and said as words ("E♭ major" is read as
 * "E flat major"). Data written in ascii goes through plainMusic first.
 */
export function noteText(text) {
  const draw = (part) => musicParts(part).map((p) => (p.sign ? [sign(p.sign), h("span", { class: "sr-only", text: p.word })] : p.text));
  // A line may break beside a drawn sign, which would leave the "m" of a chord on a line of its own.
  return h("span", { class: "note-text" }, text.split(/(\s+)/).map((word) => (/[♭♯]/.test(word) && /\S[♭♯]|[♭♯]\S/.test(word) ? h("span", { class: "one-word" }, draw(word)) : draw(word))));
}

/** Storage that may be missing or blocked: reads give null, writes are dropped. */
export const storage = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode, or full */ } },
  remove(key) { try { localStorage.removeItem(key); } catch (e) { /* same */ } },
};

/**
 * Makes a radiogroup of buttons one tab stop: the checked one is in the Tab order, the
 * arrow keys (and Home/End) move to a neighbour and choose it, as a native radio group does.
 */
export function rovingRadios(group) {
  const radios = () => [...group.querySelectorAll('[role="radio"]:not(:disabled)')];
  const sync = () => {
    const all = radios(), on = all.find((b) => b.getAttribute("aria-checked") === "true") || all[0];
    for (const b of all) b.tabIndex = b === on ? 0 : -1;
  };
  group.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const all = radios(), i = all.indexOf(document.activeElement);
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (i < 0 || to == null) return;
    const b = all[(to + all.length) % all.length];
    b.focus();
    b.click();
    e.preventDefault();
  });
  new MutationObserver(sync).observe(group, { attributes: true, attributeFilter: ["aria-checked", "disabled"], subtree: true, childList: true });
  sync();
}

/** A button that can't be used right now but stays reachable: aria-disabled, and title says why ("" to enable). */
export function block(button, reason) {
  button.setAttribute("aria-disabled", String(!!reason));
  if (reason) button.title = reason; else button.removeAttribute("title");
}
export const isBlocked = (button) => button.getAttribute("aria-disabled") === "true";
