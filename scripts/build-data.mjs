// Turns spec/data/*.json into js/lib/content/*.js, because the page's security policy
// doesn't let it fetch anything. Run after every change to the data: npm run build:data
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FROM = path.join(ROOT, "spec/data"), TO = path.join(ROOT, "js/lib/content");
const SKIP = new Set(["reference-answers.json"]); // only the tests use these

/** File name → module text, for every data file the app uses. */
export function modules() {
  const out = {};
  for (const f of fs.readdirSync(FROM).filter((f) => f.endsWith(".json") && !SKIP.has(f)).sort()) {
    const data = JSON.parse(fs.readFileSync(path.join(FROM, f), "utf8"));
    out[f.replace(".json", ".js")] = `// Generated from spec/data/${f} by npm run build:data. Don't edit.\nexport default ${JSON.stringify(data, null, 1)};\n`;
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(TO, { recursive: true });
  const all = modules();
  for (const f of fs.readdirSync(TO)) if (!all[f]) fs.rmSync(path.join(TO, f));
  for (const [f, text] of Object.entries(all)) fs.writeFileSync(path.join(TO, f), text);
  console.log(`Wrote ${Object.keys(all).length} files to js/lib/content/`);
}
