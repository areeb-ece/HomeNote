// Text and marks have to stay readable in every theme of the shared palette (the copy in
// assets/design/ is the master's), including the mixed colours our own components use.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { contrast, mixSrgb } from "../js/lib/colour.js";

const css = fs.readFileSync(new URL("../assets/design/tokens.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

const declarations = (body) => Object.fromEntries([...body.matchAll(/([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));

const themes = [...css.matchAll(/(?::root, |:root\[data-theme="[\w-]+"\], )\[data-theme="([\w-]+)"\] \{([^}]*)\}/g)].map((m) => ({ name: m[1], vars: declarations(m[2]) }));

const MIX = /^color-mix\(in srgb, var\((--[\w-]+)\) (\d+)%, var\((--[\w-]+)\)\)$/;
const mixes = declarations(/:root, \[data-theme\] \{([^}]*)\}/.exec(css)[1]);
const lightMixes = declarations(/:root\[data-scheme="light"\] \{([^}]*)\}/.exec(css)[1]);

/** A theme's colours with the shared mixes worked out, as the browser would. */
function colours({ vars }) {
  const c = { ...vars };
  const all = { ...mixes, ...(vars["color-scheme"] === "light" ? lightMixes : {}) };
  for (const [name, value] of Object.entries(all)) {
    const m = MIX.exec(value), alias = /^var\((--[\w-]+)\)$/.exec(value);
    if (m) c[name] = mixSrgb(c[m[1]], c[m[3]], Number(m[2]) / 100);
    else if (alias) c[name] = c[alias[1]];
  }
  return c;
}

// [foreground, ground, the ratio it needs]
const PAIRS = [
  // text the master promises
  ["--ink", "--card", 4.5], ["--ink-2", "--card", 4.5], ["--ink-3", "--card", 4.5], ["--ink-3", "--sheet", 4.5], ["--ink-3", "--bg", 4.5],
  ["--accent", "--sheet", 4.5], ["--accent-ink", "--accent", 4.5],
  // body text on the sheet, and the headings and links on it and on the ground
  ["--ink", "--sheet", 4.5], ["--ink-2", "--sheet", 4.5], ["--ink", "--bg", 4.5], ["--ink-2", "--bg", 4.5],
  // the answer key: at rest, chosen or current (--tint), marked right and wrong
  ["--ink", "--card-hover", 4.5], ["--ink", "--tint", 4.5], ["--ink", "--tint-ok", 4.5], ["--ink", "--tint-danger", 4.5],
  ["--field-line", "--sheet", 3], ["--field-line", "--card", 3],
  ["--accent", "--tint", 3], ["--accent", "--card", 3], ["--accent", "--bg", 3],
  ["--ok-ink", "--sheet", 3], ["--ok-ink", "--tint-ok", 3], ["--danger-ink", "--sheet", 3], ["--danger-ink", "--tint-danger", 3],
  // the time bar and the meter: the fill against its track, the track's edge against the sheet
  ["--accent", "--field", 3], ["--field-line", "--field", 3],
  // the drawings: text in marks, staff and key lines, outlines of the mark kinds
  ["--sheet", "--ink", 4.5], ["--ink", "--tint-warn", 4.5], ["--ink", "--sheet", 4.5],
  ["--warn-ink", "--sheet", 3], ["--warn-ink", "--tint-warn", 3], ["--ink-3", "--sheet", 3],
  // focus ring
  ["--ring", "--sheet", 3], ["--ring", "--bg", 3],
];

test("there are themes to check", () => {
  assert.ok(themes.length >= 15, `found ${themes.length} themes`);
  assert.ok(themes.some((t) => t.name === "dark") && themes.some((t) => t.name === "light"));
});

for (const theme of themes) {
  test(`text and marks are readable in the ${theme.name} theme`, () => {
    const c = colours(theme);
    for (const [fg, bg, need] of PAIRS) {
      assert.match(c[fg] ?? "", /^#[0-9a-f]{6}$/i, `${fg} is a colour`);
      assert.match(c[bg] ?? "", /^#[0-9a-f]{6}$/i, `${bg} is a colour`);
      const ratio = contrast(c[fg], c[bg]);
      assert.ok(ratio >= need, `${fg} ${c[fg]} on ${bg} ${c[bg]} is ${ratio.toFixed(2)}:1, needs ${need}`);
    }
  });
}

test("the mix matches CSS color-mix in srgb", () => {
  assert.equal(mixSrgb("#000000", "#FFFFFF", 0.25), "#BFBFBF");
  assert.equal(mixSrgb("#FF0000", "#0000FF", 0.5), "#800080");
});
