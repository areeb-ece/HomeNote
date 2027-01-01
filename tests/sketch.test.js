// The Sketchpad's engine: timing, roles, edits, transposing, the MIDI bytes and the WAV mix.
import test from "node:test";
import assert from "node:assert/strict";
import * as sk from "../js/lib/sketch.js";
import { sketchToMidi } from "../js/lib/export/midi.js";
import { mixDown } from "../js/lib/export/mix.js";
import { parseNumeral } from "../js/lib/numeral.js";
import { newState, problemWith } from "../js/lib/state/schema.js";
import { midi } from "../js/lib/note.js";

const fresh = (more) => ({ ...sk.newSketch({ week: 6, id: "s1" }), ...more });
const full = () => fresh({
  melody: [{ at: 0, len: 1, note: "E4" }, { at: 1, len: 0.5, note: "D4" }, { at: 15, len: 4, note: "C4" }],
  chords: [{ at: 0, len: 4, numeral: "I" }, { at: 4, len: 4, numeral: "I" }],
  drums: [{ at: 0, sound: "kick" }, { at: 1, sound: "snare" }, { at: 1, sound: "hatOpen" }],
});

test("a new sketch is one the saved file accepts", () => {
  assert.equal(problemWith({ ...newState(), pieces: [sk.newSketch({ week: 6, id: "s" })] }), "");
});

test("events: seconds in 4/4 and 7/8, cut at the end", () => {
  const { events, seconds } = sk.sketchEvents(full());
  assert.equal(seconds, 16 * (60 / 90));
  const long = events.find((e) => e.notes?.[0] === "C4" && e.sound === "keys" && e.gain === 0.6);
  assert.ok(Math.abs(long.t + long.dur - seconds) < 1e-9);
  assert.deepEqual(events.filter((e) => e.hit).map((e) => e.sound), ["kick", "snare", "hatOpen"]);
  // the chords bring a bass note until there is a bass line
  assert.ok(events.some((e) => e.sound === "bass"));
  assert.ok(!sk.sketchEvents(fresh({ chords: [{ at: 0, len: 4, numeral: "I" }], bass: [{ at: 4, len: 1, note: "G2" }] })).events.some((e) => e.sound === "bass" && e.t === 0));
  const odd = sk.sketchEvents(fresh({ meter: "7/8", bpm: 180, bars: 2, melody: [{ at: 7, len: 2, note: "C4" }] }));
  assert.ok(Math.abs(odd.seconds - 14 / 3) < 1e-9);
  assert.ok(Math.abs(odd.events[0].t - 7 / 3) + Math.abs(odd.events[0].dur - 2 / 3) < 1e-9);
});

test("starting part way: a loop wraps, a single play drops the past", () => {
  const whole = sk.sketchEvents(full()), from = 2;
  assert.equal(sk.fromTime(whole, from, true).events.length, whole.events.length);
  assert.ok(sk.fromTime(whole, from, false).events.every((e) => e.t >= 0));
  assert.equal(sk.fromTime(whole, from, false).seconds, whole.seconds - from);
});

test("roles and the chord under a beat", () => {
  assert.equal(sk.roleOf("E4", "I", "C"), "chord");
  assert.equal(sk.roleOf("D4", "I", "C"), "passing");
  assert.equal(sk.roleOf("F#4", "I", "C"), "outside");
  assert.equal(sk.roleOf("D4", null, "C"), "passing");
  assert.equal(sk.chordAt(full(), 5).symbol, "C");
  assert.equal(sk.chordAt(full(), 9), null);
});

test("rows are spelled for the key", () => {
  const rows = sk.rowsFor("melody", "Eb", "major", { outside: true });
  assert.ok(rows.some((r) => r.note === "Bb4" && r.inKey));
  assert.ok(rows.some((r) => r.note === "A4" && !r.inKey));
  assert.ok(sk.rowsFor("melody", "C").every((r) => r.inKey));
  assert.ok(sk.rowsFor("melody", "C", "major", { notes: ["F#4", "C7"] }).some((r) => r.note === "C7"));
  assert.equal(sk.rowsFor("bass", "C")[0].note, "G3");
});

test("notes never overlap", () => {
  let s = sk.addNote(fresh(), "melody", { at: 0, len: 4, note: "C4" });
  s = sk.addNote(s, "melody", { at: 1, len: 1, note: "D4" });
  assert.deepEqual(s.melody, [{ at: 0, len: 1, note: "C4" }, { at: 1, len: 1, note: "D4" }]);
  s = sk.addNote(s, "melody", { at: 0, len: 2, note: "E4" });
  assert.deepEqual(s.melody, [{ at: 0, len: 2, note: "E4" }]);
  s = sk.addNote(s, "melody", { at: 3, len: 1, note: "G4" });
  assert.equal(sk.resize(s, "melody", 0, 9).melody[0].len, 3);
  assert.equal(sk.moveNote(s, "melody", 0, { at: 2 }), s);
  assert.equal(sk.moveNote(s, "melody", 0, { note: "F4" }).melody[0].note, "F4");
  assert.equal(sk.removeNote(s, "melody", 3).melody.length, 1);
  assert.equal(sk.addNote(s, "melody", { at: 15.5, len: 2, note: "C4" }).melody.at(-1).len, 0.5);
});

test("chords: slots, and setting part of a bar", () => {
  assert.deepEqual(sk.chordSlots(fresh({ meter: "7/8", bars: 1 }), true).map((s) => s.len), [4, 3]);
  assert.deepEqual(sk.chordSlots(fresh({ meter: "5/4", bars: 1 }), true).map((s) => s.len), [3, 2]);
  let s = sk.setChord(fresh(), 0, 4, "I");
  s = sk.setChord(s, 2, 2, "V");
  assert.deepEqual(s.chords, [{ at: 0, len: 2, numeral: "I" }, { at: 2, len: 2, numeral: "V" }]);
  assert.deepEqual(sk.setChord(s, 0, 4, null).chords, []);
});

test("drums toggle", () => {
  const s = sk.toggleDrum(fresh(), 1, "kick");
  assert.equal(s.drums.length, 1);
  assert.equal(sk.toggleDrum(s, 1, "kick").drums.length, 0);
});

test("transposing keeps the spelling", () => {
  const eb = fresh({ key: "Eb", melody: [{ at: 0, len: 1, note: "Eb4" }, { at: 1, len: 1, note: "Ab4" }, { at: 2, len: 1, note: "Db5" }], chords: [{ at: 0, len: 4, numeral: "IV" }] });
  const d = sk.transposeTo(eb, "D");
  assert.deepEqual(d.melody.map((n) => n.note), ["D4", "G4", "C5"]);
  assert.equal(sk.chordAt(d, 0).symbol, "G");
  assert.deepEqual(sk.transposeTo(d, "Eb").melody, eb.melody);
  assert.deepEqual(sk.transposeTo(fresh({ melody: [{ at: 0, len: 1, note: "C4" }] }), "B").melody[0].note, "B3");
  assert.equal(sk.setMode(fresh({ key: "Db" }), "minor").key, "C#");
});

test("changing bars and meter keeps everything inside", () => {
  const s = sk.setBars(full(), 1);
  assert.equal(s.melody.length, 2);
  assert.equal(s.chords.length, 1);
  for (const m of sk.METERS) {
    const next = sk.setMeter(sk.setBars(full(), 4), m.meter), end = sk.totalBeats(next);
    for (const track of [next.melody, next.chords]) track.forEach((x, i) => assert.ok(x.at >= 0 && x.len > 0 && x.at + x.len <= end + 1e-9 && (!i || x.at >= track[i - 1].at + track[i - 1].len - 1e-9), `${m.meter} ${JSON.stringify(track)}`));
    assert.ok(next.drums.every((d) => d.at < end));
    assert.equal(problemWith({ ...newState(), pieces: [next] }), "");
  }
  const six = sk.setMeter(full(), "6/8");
  assert.deepEqual(six.melody[0], { at: 0, len: 2, note: "E4" });
  assert.equal(six.bpm, 180);
  assert.equal(six.chords[0].len, 6);
});

test("undo and redo", () => {
  let h = sk.history(1);
  h = sk.push(sk.push(h, 2), 3);
  assert.equal(sk.undo(h).present, 2);
  assert.equal(sk.redo(sk.undo(h)).present, 3);
  assert.equal(sk.push(h, 3), h);
  assert.equal(sk.undo(sk.history(1)).present, 1);
});

test("every offered chord is a numeral the app reads", () => {
  for (const mode of ["major", "minor"]) for (const key of sk.keysFor(mode)) {
    const list = sk.palette(key, mode);
    assert.ok(list.length >= 9, `${key} ${mode}`);
    for (const p of list) assert.doesNotThrow(() => parseNumeral(p.numeral));
  }
});

test("guitar tab stays near the last note", () => {
  const tab = sk.tabOf([{ at: 0, len: 1, note: "C4" }, { at: 1, len: 1, note: "D4" }]);
  assert.ok(tab.every((n) => n.string && Math.abs(n.fret - tab[0].fret) <= 3));
});

// A very small reader for Standard MIDI Files.
function parse(bytes) {
  let at = 0;
  const u = (n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + bytes[at++]; return v; };
  const id = () => String.fromCharCode(...bytes.slice(at, (at += 4)));
  const vlq = () => { let v = 0, b; do { b = bytes[at++]; v = v * 128 + (b & 127); } while (b & 128); return v; };
  assert.equal(id(), "MThd");
  assert.equal(u(4), 6);
  const head = { format: u(2), tracks: u(2), ppq: u(2) }, tracks = [];
  for (let t = 0; t < head.tracks; t++) {
    assert.equal(id(), "MTrk");
    const length = u(4), end = at + length, events = [];
    let tick = 0;
    while (at < end) {
      tick += vlq();
      const status = u(1);
      if (status === 0xff) { const type = u(1), n = vlq(); events.push({ tick, type, data: [...bytes.slice(at, (at += n))] }); }
      else { const n = (status & 0xf0) === 0xc0 ? 1 : 2; events.push({ tick, status: status & 0xf0, channel: status & 15, data: [...bytes.slice(at, (at += n))] }); }
    }
    assert.equal(events.at(-1).type, 0x2f);
    tracks.push(events);
  }
  assert.equal(at, bytes.length);
  return { head, tracks };
}

test("MIDI: header, tempo, signatures, every note ended", () => {
  const { head, tracks } = parse(sketchToMidi(full()));
  assert.deepEqual(head, { format: 1, tracks: 5, ppq: 480 });
  const meta = (type) => tracks[0].find((e) => e.type === type).data;
  assert.equal(meta(0x51).reduce((a, b) => a * 256 + b, 0), 666667);
  assert.deepEqual(meta(0x58), [4, 2, 24, 8]);
  assert.deepEqual(meta(0x59), [0, 0]);
  const channels = tracks.slice(1).map((t) => t.find((e) => e.status === 0x90)?.channel);
  assert.deepEqual(channels, [0, 1, undefined, 9]);
  for (const t of tracks) {
    const held = new Set();
    let last = 0;
    for (const e of t) {
      assert.ok(e.tick >= last); last = e.tick;
      if (e.status === 0x90) { assert.ok(!held.has(e.data[0])); held.add(e.data[0]); }
      if (e.status === 0x80) assert.ok(held.delete(e.data[0]));
    }
    assert.equal(held.size, 0);
  }
  assert.deepEqual(tracks[1].filter((e) => e.status === 0x90).map((e) => [e.tick, e.data[0]]), [[0, midi("E4")], [480, midi("D4")], [7200, midi("C4")]]);
  assert.deepEqual(tracks[4].filter((e) => e.status === 0x90).map((e) => e.data[0]).sort(), [36, 38, 46]);
});

test("MIDI: eighth-note tempo and a flat minor key", () => {
  const { tracks } = parse(sketchToMidi(fresh({ meter: "6/8", bpm: 180, key: "C", mode: "minor", melody: [{ at: 1, len: 1, note: "C4" }] })));
  const meta = (type) => tracks[0].find((e) => e.type === type).data;
  assert.equal(meta(0x51).reduce((a, b) => a * 256 + b, 0), 666667);
  assert.deepEqual(meta(0x58), [6, 3, 36, 8]);
  assert.deepEqual(meta(0x59), [253, 1]);
  assert.equal(tracks[1].find((e) => e.status === 0x90).tick, 240);
});

test("WAV mix: heard, never past full scale, reports progress", async () => {
  const loud = full();
  loud.melody = [{ at: 0, len: 2, note: "C4" }];
  const { events, seconds } = sk.sketchEvents(sk.setBars(loud, 1)), seen = [];
  const piled = [...events, ...Array.from({ length: 12 }, () => events.find((e) => e.notes))].sort((a, b) => a.t - b.t);
  const data = await mixDown(piled, seconds, 8000, { onProgress: (p) => seen.push(p) });
  let peak = 0;
  for (const v of data) { assert.ok(Number.isFinite(v)); peak = Math.max(peak, Math.abs(v)); }
  assert.ok(peak > 0.2 && peak < 1, `peak ${peak}`);
  assert.equal(data.length, Math.round((seconds + 0.5) * 8000));
  assert.equal(seen.at(-1), 1);
});
