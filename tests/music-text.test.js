import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { plainMusic, musicParts, spokenMusic } from "../js/lib/music-text.js";

const lessonData = JSON.parse(fs.readFileSync(new URL("../spec/data/lessons.json", import.meta.url), "utf8"));

const CASES = [
  // note names and chords
  ["Bb", "B♭"], ["F#", "F♯"], ["F#m", "F♯m"], ["C#dim7", "C♯dim7"], ["G#°", "G♯°"], ["Ebmaj7", "E♭maj7"],
  ["Abb", "A𝄫"], ["F##", "F𝄪"], ["D/F#", "D/F♯"], ["Bb7", "B♭7"], ["C#m;", "C♯m;"], ["E# and B#", "E♯ and B♯"],
  ["Bm7b5", "Bm7♭5"], ["C7#9", "C7♯9"], ["E7b9.", "E7♭9."], ["Bbm7b5", "B♭m7♭5"], ["Gbsus4", "G♭sus4"],
  ["Cb, B and Fb", "C♭, B and F♭"], ["(Db)", "(D♭)"], ["Eb-G-Bb", "E♭-G-B♭"], ["Db4+F4+Cb5:2", "D♭4+F4+C♭5:2"],
  ["F#'s third", "F♯'s third"], ["Spell Bm7b5 and Bdim7.", "Spell Bm7♭5 and Bdim7."], ["written m7b5.", "written m7♭5."],
  ["a 7#9 chord", "a 7♯9 chord"],
  // degrees and numerals
  ["b3", "♭3"], ["#4", "♯4"], ["bb7", "𝄫7"], ["##4", "𝄪4"], ["1 2 b3 4 5 b6 b7", "1 2 ♭3 4 5 ♭6 ♭7"], ["bVI", "♭VI"],
  ["bVI-bVII-I", "♭VI-♭VII-I"], ["bVII-bVI-V.", "♭VII-♭VI-V."], ["#iv°7", "♯iv°7"], ["(bVI)", "(♭VI)"], ["bII7", "♭II7"],
  ["bIIImaj7", "♭IIImaj7"], ["V/bVI", "V/♭VI"], ["bVI5.", "♭VI5."], ["#ivø7", "♯ivø7"], ["b9 and #11", "♭9 and ♯11"],
  // left alone
  ...["about", "Be", "bar", "b", "A b", "a b c", "Abbey Road", "Cab", "Abs", "bit by bit", "Bach", "Debt", "Gbit", "dB", "be 4",
    "bi-weekly", "bv", "Plan b.", "#hashtag", "C major", "sus4", "8 bars of 4/4", "Bebop", "Ebbing", "rib3"].map((s) => [s, s]),
];

for (const [from, to] of CASES) {
  test(`plainMusic: ${from}`, () => assert.equal(plainMusic(from), to));
}

test("running it twice changes nothing more", () => {
  for (const [, to] of CASES) assert.equal(plainMusic(to), to);
});

test("spoken text says the signs as words", () => {
  for (const [from, to] of [
    ["E♭ major", "E flat major"], ["F♯m", "F sharp m"], ["♭3", "flat 3"], ["(♭VI)", "(flat VI)"], ["𝄫7", "double flat 7"],
    ["F𝄪", "F double sharp"], ["B♮.", "B natural."], ["♭VI-♭VII", "flat VI-flat VII"], ["Bm7♭5", "Bm7 flat 5"],
    ["D/F♯", "D/F sharp"], ["♭ and ♯", "flat and sharp"], ["no signs", "no signs"],
  ]) assert.equal(spokenMusic(from), to);
});

test("the pieces put back together are the sentence", () => {
  const s = "From E♭ to F♯, then 𝄫 and 𝄪.";
  assert.equal(musicParts(s).map((p) => p.text ?? p.sign).join(""), s);
  assert.equal(musicParts(s).filter((p) => p.sign).length, 4);
});

// ── sentences from the lessons, checked by hand ──
const SENTENCES = [
  ["Play Ab on two different strings.", "Play A♭ on two different strings."],
  ["Some keys need flats rather than sharps. No major key mixes the two. F major needs its fourth note lowered, because the plain B would be a half step too far away, and that lowered note has to be some kind of B, so it is Bb.",
    "Some keys need flats rather than sharps. No major key mixes the two. F major needs its fourth note lowered, because the plain B would be a half step too far away, and that lowered note has to be some kind of B, so it is B♭."],
  ["Eb F G Ab Bb C D", "E♭ F G A♭ B♭ C D"],
  ["D E F# A (1 2 3 5)", "D E F♯ A (1 2 3 5)"],
  ["Writing Eb instead of D# in G augmented. The fifth above G must be some kind of D.", "Writing E♭ instead of D♯ in G augmented. The fifth above G must be some kind of D."],
  ["Natural minor: 1 2 b3 4 5 b6 b7.", "Natural minor: 1 2 ♭3 4 5 ♭6 ♭7."],
  ["The flat signs in bVI and bVII say where the chord sits compared with the major scale, not that the chord is \"flat\". Some books leave them out in minor keys. This course always writes them, so that bVII means the same place whichever kind of key you are in.",
    "The flat signs in ♭VI and ♭VII say where the chord sits compared with the major scale, not that the chord is \"flat\". Some books leave them out in minor keys. This course always writes them, so that ♭VII means the same place whichever kind of key you are in."],
  ["That note, b5, is a tritone from home and very tense. It's for passing through on the way to 4 or 5. The other blues sound is playing the minor b3 over a major chord. By the rules it should clash, and it does, and that rub is the sound of the blues.",
    "That note, ♭5, is a tritone from home and very tense. It's for passing through on the way to 4 or 5. The other blues sound is playing the minor ♭3 over a major chord. By the rules it should clash, and it does, and that rub is the sound of the blues."],
  ["Bend or slide from 4 to 5, and hear b5 on the way.", "Bend or slide from 4 to 5, and hear ♭5 on the way."],
  ["Their telling notes are 6 and b2.", "Their telling notes are 6 and ♭2."],
  ["Mixolydian: 1 2 3 4 5 6 b7.", "Mixolydian: 1 2 3 4 5 6 ♭7."],
  ["What is bVII in A?", "What is ♭VII in A?"],
  ["Minor-key loops tend to use the major chords the key contains, bVI, bVII and bIII, to keep the music strong while home stays dark. The step up from bVI to bVII to i sounds like climbing a staircase, and you will hear it across rock and metal.",
    "Minor-key loops tend to use the major chords the key contains, ♭VI, ♭VII and ♭III, to keep the music strong while home stays dark. The step up from ♭VI to ♭VII to i sounds like climbing a staircase, and you will hear it across rock and metal."],
  ["Dominant seventh: 1 3 5 b7 (0-4-7-10), pulling.", "Dominant seventh: 1 3 5 ♭7 (0-4-7-10), pulling."],
  ["Reading C7 as \"C with a major seventh\". Plain 7 means b7.", "Reading C7 as \"C with a major seventh\". Plain 7 means ♭7."],
  ["B D F A; B D F Ab", "B D F A; B D F A♭"],
  ["In C, to lean into Dm, play the V that Dm would have if it were home: A7. That chord contains C#, which isn't in C major, and your ear notices. The moment passes, Dm arrives, and you are still in C. The name V/ii is read \"five of two\".",
    "In C, to lean into Dm, play the V that Dm would have if it were home: A7. That chord contains C♯, which isn't in C major, and your ear notices. The moment passes, Dm arrives, and you are still in C. The name V/ii is read \"five of two\"."],
  ["Sing 4, #4, 5 as the chords move to V.", "Sing 4, ♯4, 5 as the chords move to V."],
  ["Minor also lends its big major chords. bVII you've already met in Mixolydian. bVI is more striking, since it changes two notes of the key at once.",
    "Minor also lends its big major chords. ♭VII you've already met in Mixolydian. ♭VI is more striking, since it changes two notes of the key at once."],
  ["Sing b6 b7 1.", "Sing ♭6 ♭7 1."],
  ["Which chord prepares a jump into Eb major?", "Which chord prepares a jump into E♭ major?"],
  ["The major chord on b2 sits a half step above home, and its pull downward is heavy and dark. Riffs that move by half steps around the root use the same tension.",
    "The major chord on ♭2 sits a half step above home, and its pull downward is heavy and dark. Riffs that move by half steps around the root use the same tension."],
  ["C and F#", "C and F♯"], ["Bb Db F", "B♭ D♭ F"], ["E A B; F Bb C", "E A B; F B♭ C"], ["Bb; Eb", "B♭; E♭"], ["B; D; F#", "B; D; F♯"],
];

test("sentences from the lessons come out as checked by hand", () => {
  assert.ok(SENTENCES.length >= 25);
  for (const [from, to] of SENTENCES) {
    assert.equal(plainMusic(from), to);
    assert.ok(strings(lessonData).some((s) => s.includes(from)), `not in lessons.json any more: ${from}`);
  }
});

// ── every string in the lessons ──
function strings(x, out = []) {
  if (typeof x === "string") out.push(x);
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (k !== "check") strings(v, out); // check is never shown
  return out;
}
const LESSONS = strings(lessonData);
const ascii = (s) => s.replaceAll("𝄫", "bb").replaceAll("𝄪", "##").replaceAll("♭", "b").replaceAll("♯", "#");

// A changed word, stripped of punctuation and split where notes are joined, must be a
// note or chord ("Bb4:.5", "C#dim7") or a degree or numeral ("b3", "bVII").
const QUALITY = "(?:maj|min|dim|aug|sus|add|m|°|ø|\\d|[b#](?=\\d))*";
const MUSIC = new RegExp(`^(?:[A-G](?:bb|##|b|#)?${QUALITY}(?::[\\d.]+)?|(?:m7|7)[b#](?:5|9|11|13)|(?:bb|##|b|#)(?:VII|VI|V|IV|III|II|I|vii|vi|iv|iii|ii|1[13]|[1-79])${QUALITY})$`);
const tokens = (s) => s.split(/[\s+\-/,;()"'–—]+/u).map((t) => t.replace(/^[.:?!]+|[.:?!]+$/g, "")).filter(Boolean);

test("no English word in any lesson is changed", () => {
  assert.ok(LESSONS.length > 1000, `only ${LESSONS.length} strings`);
  let changed = 0;
  for (const s of LESSONS) {
    const out = plainMusic(s);
    assert.equal(ascii(out), s, "only accidentals may change");
    const was = tokens(s), now = tokens(out);
    assert.equal(now.length, was.length);
    was.forEach((word, i) => {
      if (word === now[i]) return;
      changed++;
      assert.match(word, MUSIC, `"${word}" changed to "${now[i]}" in: ${s}`);
    });
    // and nothing that looks like an accidental is left behind
    assert.doesNotMatch(out, /(?<![\p{L}\p{N}])(?:[A-G](?:b|#)|(?:bb|b|#)(?=[1-7IV]))(?![\p{L}])/u, out);
  }
  assert.ok(changed > 200, `only ${changed} words changed`);
});
