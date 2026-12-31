import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as R from "../js/lib/numeral.js";

const data = (f) => JSON.parse(fs.readFileSync(new URL(`../spec/data/${f}`, import.meta.url), "utf8"));
const ref = data("reference-answers.json"), theory = data("theory.json"), progressions = data("progressions.json").progressions;

test("progressions match the reference answers", () => {
  for (const [id, keys] of Object.entries(ref.numerals)) {
    const { chords } = progressions.find((p) => p.id === id);
    for (const [key, want] of Object.entries(keys)) assert.deepEqual(chords.map((c) => R.numeralChord(key, c).symbol), want, `${id} in ${key}`);
  }
});
test("every numeral in the data parses, shows and says", () => {
  // Any string shaped like a numeral, wherever it sits in the files.
  const shape = /^(sub)?[b#]?(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(°7|°|ø7|maj7|\+|7)?(@\d)?(\/[b#]?[IViv]+°?)?$/;
  const found = new Set();
  const walk = (x) => {
    if (typeof x === "string") { if (shape.test(x)) found.add(x); return; }
    if (!x || typeof x !== "object") return;
    for (const [k, v] of Object.entries(x)) { if (!Array.isArray(x) && shape.test(k)) found.add(k); walk(v); }
  };
  for (const f of ["progressions.json", "course.json", "tests.json", "theory.json"]) walk(data(f));
  assert.ok(found.size > 30, String([...found]));
  for (const n of found) {
    assert.doesNotThrow(() => R.parseNumeral(n), n);
    assert.ok(R.showNumeral(n).every((p) => p.text), n);
    assert.ok(R.sayNumeral(n), n);
    assert.ok(R.numeralChord("C", n).symbol, n);
  }
});
test("numerals are read into their parts", () => {
  assert.deepEqual(R.parseNumeral("bVI"), { acc: -1, n: 6, chord: "maj", bass: 1, of: null });
  assert.deepEqual(R.parseNumeral("V@3"), { acc: 0, n: 5, chord: "maj", bass: 3, of: null });
  assert.deepEqual(R.parseNumeral("V7/IV"), { acc: 0, n: 5, chord: "7", bass: 1, of: "IV" });
  assert.deepEqual(R.parseNumeral("subV7"), { acc: -1, n: 2, chord: "7", bass: 1, of: null });
  const kinds = { I: "maj", ii: "min", "vii°": "dim", "III+": "aug", Imaj7: "maj7", V7: "7", ii7: "m7", "viiø7": "m7b5", "vii°7": "dim7" };
  for (const [n, chord] of Object.entries(kinds)) assert.equal(R.parseNumeral(n).chord, chord, n);
});
test("chords are built and named", () => {
  assert.deepEqual(R.numeralChord("C", "V@3"), { root: "G", chord: "maj", notes: ["G", "B", "D"], bass: "B", symbol: "G/B" });
  assert.equal(R.numeralChord("A", "vii°").symbol, "G#°");
  assert.equal(R.numeralChord("C", "viiø7").symbol, "Bm7b5");
  assert.equal(R.numeralChord("C", "III+").symbol, "E+");
});
test("chords in a key follow the data", () => {
  assert.deepEqual(R.chordsInKey("C").map((c) => c.symbol), ["C", "Dm", "Em", "F", "G", "Am", "B°"]);
  assert.deepEqual(R.chordsInKey("A", "minor").map((c) => c.symbol), ["Am", "B°", "C", "Dm", "Em", "F", "G"]);
  assert.deepEqual(R.chordsInKey("C", "major", true).map((c) => c.symbol), ["Cmaj7", "Dm7", "Em7", "Fmaj7", "G7", "Am7", "Bm7b5"]);
  assert.deepEqual(R.chordsInKey("C").map((c) => c.numeral), theory.chordsInKey.major);
});
test("jobs ignore inversions and sevenths", () => {
  assert.deepEqual(R.jobOf("iii", "major"), ["home", "tension"]);
  assert.deepEqual(R.jobOf("V@3", "major"), ["tension"]);
  assert.deepEqual(R.jobOf("V7", "minor"), ["tension"]);
  assert.deepEqual(R.jobOf("viiø7", "major"), ["tension"]);
  assert.deepEqual(R.jobOf("v", "minor"), ["tension"]);
  assert.deepEqual(R.jobOf("bVII", "minor"), ["away", "tension"]);
  assert.deepEqual(R.jobOf("ii7", "major"), ["away"]);
  for (const [n, m] of [["bVII", "major"], ["V/V", "major"], ["subV7", "major"], ["IV", "minor"], ["I", "dorian"]]) assert.throws(() => R.jobOf(n, m), RangeError, n);
});
test("numerals are shown with superscripts and said in words", () => {
  const sup = (text) => ({ text, sup: true });
  const shown = {
    "V@3": [{ text: "V" }, sup("6")], "I@5": [{ text: "I" }, sup("6/4")], ii7: [{ text: "ii" }, sup("7")], bVI: [{ text: "♭VI" }],
    "viiø7": [{ text: "vii" }, sup("ø7")], "vii°": [{ text: "vii°" }], "V/V": [{ text: "V/V" }],
    "V7/IV": [{ text: "V" }, sup("7"), { text: "/IV" }], subV7: [{ text: "subV" }, sup("7")],
  };
  for (const [n, want] of Object.entries(shown)) assert.deepEqual(R.showNumeral(n), want, n);
  const said = {
    "V@3": "five, third in the bass", bVI: "flat six", ii: "two minor", "vii°": "seven diminished",
    "viiø7": "seven half-diminished seventh", "V/V": "five of five", V7: "five seventh", Imaj7: "one major seventh",
    subV7: "substitute five seventh",
  };
  for (const [n, want] of Object.entries(said)) assert.equal(R.sayNumeral(n), want, n);
});
test("what can't be read is refused, by name", () => {
  for (const bad of ["", "VIII", "Ii", "I°", "iiø", "ii+", "imaj7", "V@2", "V@7", "IV/V", "V/x", "V/V/V", "subV", "bsubV7", "V7b9", "one"]) {
    assert.throws(() => R.parseNumeral(bad), (e) => e instanceof RangeError && e.message.includes(`"${bad}"`), bad);
  }
  assert.throws(() => R.showNumeral("V7@3"), RangeError);
  assert.throws(() => R.sayNumeral("V7@3"), RangeError);
  assert.throws(() => R.numeralChord("H", "I"), RangeError);
  assert.throws(() => R.chordsInKey("A", "minor", true), RangeError);
  assert.throws(() => R.chordsInKey("A", "lydian"), RangeError);
});
