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

// The few icons there are. Most things say what they are in words.
const ICONS = {
  tick: "M1 8.6 3.2 6.4 6.2 9.4 12.8 2.6 15 4.8 6.2 13.8z",
  pause: "M3 2h3.6v12H3zM9.4 2H13v12H9.4z",
  down: "M1.5 5.5 3.3 3.7 8 8.4l4.7-4.7 1.8 1.8L8 12z",
  more: "M1 3h14v2H1zM1 7h14v2H1zM1 11h14v2H1z",
};
export function icon(name) {
  const svg = document.createElementNS(SVGNS, "svg"), path = document.createElementNS(SVGNS, "path");
  for (const [k, v] of Object.entries({ class: "ico", viewBox: "0 0 16 16", "aria-hidden": "true", focusable: "false" })) svg.setAttribute(k, v);
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

/** The sign is drawn by the stylesheet, so the text of the page only ever holds its spoken word. */
const sign = (ch) => h("span", { class: "acc", "aria-hidden": "true", "data-sign": { "𝄫": "♭♭", "𝄪": "×" }[ch] ?? ch });
/**
 * A sentence with its ♭ ♯ ♮ shown as signs and said as words ("E♭ major" is read as
 * "E flat major"). Data written in ascii goes through plainMusic first.
 */
export function noteText(text) {
  const draw = (part) => musicParts(part).map((p) => (p.sign ? [sign(p.sign), h("span", { class: "sr-only", text: p.word })] : p.text));
  // A line may break beside a sign, which would leave the "m" of a chord on a line of its own.
  return h("span", { class: "note-text" }, text.split(/(\s+)/).map((word) => (/[♭♯]/.test(word) && /\S[♭♯]|[♭♯]\S/.test(word) ? h("span", { class: "one-word" }, draw(word)) : draw(word))));
}
/** Course text, with its accidentals as signs. */
export const say = (text) => noteText(plainMusic(text));
