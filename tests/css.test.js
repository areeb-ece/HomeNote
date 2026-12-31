// css/style.css, css/draw.css, css/inputs.css, css/song.css, css/sketch.css and css/form.css use the master's tokens: no raw colours, sizes or durations of its own.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const source = read("css/style.css");
const drawings = read("css/draw.css") + read("css/inputs.css") + read("css/song.css") + read("css/sketch.css") + read("css/form.css");
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

// The one place raw values are allowed: the night and paper fallback, between two markers.
const FALLBACK = /\/\* fallback:[\s\S]*?\/\* end fallback \*\//;
const fallback = strip(FALLBACK.exec(source)?.[0] ?? "");
// Our own rules, without comments, font files, or the breakpoints in @media.
const own = strip(source.replace(FALLBACK, "") + drawings).replace(/url\([^)]*\)/g, "url()").replace(/@media[^{]*\{/g, "@media {");
const declarations = [...own.matchAll(/(?<=[{;]\s*)([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)].map((m) => ({ prop: m[1], value: m[2].trim() }));

const all = (test_) => declarations.filter(test_).map((d) => `${d.prop}: ${d.value}`);

test("the fallback block is there and matches the master", () => {
  assert.ok(fallback.includes("--bg"), "markers not found");
  const master = strip(read("assets/design/tokens.css"));
  for (const [selector, block] of [[':root, [data-theme="dark"]', /:root \{([^}]*)\}/], [':root[data-theme="light"], [data-theme="light"]', /:root\[data-theme="light"\] \{([^}]*)\}/]]) {
    const theirs = master.slice(master.indexOf(selector));
    const body = theirs.slice(0, theirs.indexOf("}"));
    for (const [, name, value] of block.exec(fallback)[1].matchAll(/([\w-]+):\s*([^;]+);/g)) {
      assert.ok(body.includes(`${name}: ${value};`), `${selector}: ${name} differs from the master`);
    }
  }
});

test("there are rules to check", () => {
  assert.ok(declarations.length > 100, `only ${declarations.length} declarations`);
});

test("no raw colours", () => {
  const named = /(?<![\w-])(white|black|red|green|blue|gray|grey|yellow|orange|purple|pink|silver|gold)(?![\w-])/i;
  assert.deepEqual(all((d) => /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i.test(d.value) || named.test(d.value)), []);
});

test("no raw sizes: only 0, 1px hairlines and percentages", () => {
  const length = /(?<![\w-])-?(\d*\.?\d+)(px|r?em|ex|ch|r?lh|pt|pc|cm|mm|in|q|[dsl]?v[wh]|vmin|vmax|cq\w+)\b/gi;
  const bad = (d) => {
    // the page is at least as tall as the window
    if (d.prop === "min-height" && /^100d?vh$/.test(d.value)) return false;
    return [...d.value.matchAll(length)].some(([, n, unit]) => Number(n) !== 0 && !(unit === "px" && Number(n) === 1));
  };
  assert.deepEqual(all(bad), []);
});

test("no raw durations", () => {
  assert.deepEqual(all((d) => /(?<![\w-])(\d*\.?\d+)(ms|s)\b/.test(d.value) && !/^0m?s$/.test(d.value)), []);
});

test("--ink-4 is for marks, never text", () => {
  assert.deepEqual(all((d) => d.prop === "color" && d.value.includes("--ink-4")), []);
});

test("every variable used is defined here or in the master", () => {
  const defined = new Set();
  for (const css of [source, drawings, read("assets/design/tokens.css"), read("assets/design/ui.css")]) {
    for (const m of strip(css).matchAll(/(--[\w-]+)\s*:/g)) defined.add(m[1]);
  }
  const used = [...strip(source + drawings).matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(used.filter((v) => !defined.has(v)))], []);
});

test("states are attributes, not classes", () => {
  const states = /\.(is-[\w-]+|active|selected|current|open|disabled|pressed|right|wrong|hidden)(?![\w-])/;
  assert.deepEqual([...own.matchAll(/([^{};]+)\{/g)].map((m) => m[1].trim()).filter((s) => states.test(s)), []);
});

test("no style attributes or inline code in the page", () => {
  const html = read("index.html").replace(/<!--[\s\S]*?-->/g, "");
  assert.doesNotMatch(html, /\sstyle\s*=|<style\b|\son\w+\s*=/i);
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) assert.ok(m[1].includes("src=") && !m[2].trim(), "inline script");
});
