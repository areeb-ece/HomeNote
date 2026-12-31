# Exercises

`data/drills.json` lists every drill with its default parameters, input, grading, time target and `intro`, which is shown the first time the drill appears. This file covers what a table can't: how questions are generated, the special rules, and the traps.

## 1. The contract

Each drill is one pure module in `js/lib/drills/` that never touches the DOM or audio:

```js
export const make   = (params, rng) => question;   // { seed, itemKey, wanted, sound, key, show }
export const grade  = (question, answer) => result; // { right, spelling, parts, explain }
```

- `rng` is seeded, and a question can be rebuilt from its drill id, parameters and seed. Bug reports and replays use this.
- `sound` is a list of timed events for the audio engine (`04-audio.md`), so tests can check what would be played without playing it.
- `show` holds only what may be on screen before answering. `wanted` and `itemKey` must not reach the view until the answer is in: the key names the answer.
- `parts` is a list of `{ itemKey, wanted, given, right }`, one for each thing the question tested. A bass line of three notes trains two moves, so it has two parts. Review and mix-ups work on parts.
- `spelling` is true when the sound was right and the name was wrong (section 5).

## 2. Notation used in the data

- **Scale notes:** `1` to `7`, with `b` or `#` in front. A comma after means the octave below (`7,`), a quote mark the octave above (`1'`). Minor keys count from their own home note, so the notes of natural minor are `1 2 b3 4 5 b6 b7`.
- **Chords:** numerals as in `theory.json`. `V@3` is V with its third in the bass. `V/V` is V of V. The app shows `V@3` as V⁶ or "V, third in the bass" and never shows the raw code.
- **On screen** use ♭ ♯ ° ø, real superscripts, and "Tritone" where a drill treats A4 and d5 as the same.

## 3. Generators

### Melody phrases

1. Pick a rhythm that fits the week, then the notes.
2. Weighted steps: 70% to a neighbouring scale note, 20% to a note of the current chord, 10% a leap no larger than `maxLeap` scale steps.
3. After a leap of a fourth or more, move by step in the opposite direction.
4. Strong beats land on a chord note at least 80% of the time.
5. Stay within a tenth overall. For singing and guitar, stay between E3 and E5 as heard.
6. End where the drill needs it: `ends-home` closes on 1 half the time and otherwise on 2, 4, 5, 6 or 7.
7. Reject and redraw any phrase that never leaves one note, or that would fit two keys equally well when the drill asks for home.

### Chord playback

- Bass between E2 and E3, upper voices between G3 and G5, moved by the smallest total distance from the chord before.
- For `inversion-id` and `bass-move`, play the bass on its own sound and 3 dB louder at first. Take the extra level away at 80% accuracy.
- `chord-quality` changes the root every time. Two neighbouring questions never share a root.

### Progressions

Take loops from `progressions.json` whose `fromWeek` has passed. To make new ones, walk between chords with the jobs in `theory.json`: home goes anywhere; away goes to tension, home or another away chord; tension goes home, and one time in five to IV, as rock does. Begin on I or i 70% of the time.

### Modes

A drone on 1, then a two-bar riff that uses the telling note at least twice, once on a strong beat, and never outlines the relative major's I chord. Always include the mode's `compareWith` scale among the choices.

### Practice songs (`dictation`)

| Level | Melody | Bass | Chords | Drums |
| --- | --- | --- | --- | --- |
| 1 | Steps and small leaps, quarters and eighths | Roots on beat 1 | I IV V vi, one a bar | Simple beat |
| 2 | Adds syncopation from the course so far | Roots and fifths, some passing notes | All chords in the key, one or two a bar | Matches the week's rhythm |
| 3 | Adds outside notes where a borrowed chord allows | Inversions and stepwise lines | Adds one borrowed chord | Fills at section ends |

Two sections of 4 or 8 bars, with the second one related to the first (same rhythm or same opening).

### Form

Build sections that differ in at least two of: progression, drum density, melody range, rhythm feel. Order them from real patterns (A B A B C B, A A B A, A B C D). A repeated section may change its melody ending but nothing else.

### Key change

Four bars establish the first key. Then either stay, use a pivot chord and the new V, or jump. Four bars confirm the new key and end on its home chord. Half the questions stay.

## 4. Grading by ear and by mic

- **Pitch:** right when the detected note is within 50 cents of the target pitch class for the required time, in any octave. Show how many cents off and in which direction.
- **Someone sings the right note late:** count from the first stable pitch, not from the first sound. Sliding into a note is fine.
- **Played phrases (`echo`):** split into notes at onsets, take the median pitch of each and compare in order. Allow repeats of the whole phrase; keep the best try.
- **Rhythm:** subtract the calibrated latency, match each tap to the nearest unclaimed step, then count misses and extras. The tolerance is the drill's `toleranceMs`, or 40% of the gap to the nearest other hit if that is smaller, because 80 ms is wider than half a fast sixteenth. Report early or late on average, since that is the useful part.
- Never mark a mic result wrong when the signal was too weak or unclear. Say so and offer another try or self-marking.

## 5. Written answers

Accept the right spelling. When the sound matches but the name doesn't (G# for Ab in F minor), mark it as a spelling mistake with its own message: "Right sound, wrong name. Each letter is used once." It counts as wrong for spelling drills and right for ear drills.

## 6. Reference pitch

This track fails without strict rules, because any recent note gives the answer away.

**Cold check (`ref-cold`)**

1. The app records when it last played any pitched sound (`lastPitchedAt`). A check is **valid** only if at least 60 minutes have passed and the person confirms they haven't just heard music or tuned. Only the first valid check of the day scores.
2. While a check is open, the app makes no sound at all.
3. Name the note, listen for one second of steady pitch, then show the cents. Do not show live pitch while they sing: that would turn it into tuning by eye.
4. Then play the true note for 3 seconds. They listen, sing it, and imagine it in silence for 10 seconds.
5. Offer up to three unscored checks later in the day, on the Today screen.
6. The first pitched sound of any day offers the check first, from every screen and in 5-minute sessions too. It can be skipped for the day.
7. Without a mic: sing and hold the note, press to hear it, then choose matched, a little off, or far off. Matched counts as within 50 cents.
8. Scored as cents from the nearest octave of the note: -600 to +600.

**Detect and name (`ref-detect`, `ref-name`)**

- Change octave and sound every question. Neighbouring notes are more than an octave apart (`minJump: 13` half steps).
- About 45% of `ref-detect` questions are foils, half of them one semitone from a reference note, so nobody can pass by judging high against low.
- After each answer, soft pink noise for 20 seconds, skippable after 8.
- In `ref-name`, the feedback shows the route: nearest reference note, then the step. For G: "A, two half steps down".
- Never run these right after a drill in a key. They follow the cold check, before Recall.

**Song cues.** In stage 1, help the person list songs they know well and sing each opening, then compare with the recording in the Song lab. Keep the ones they start in the right key as cues.

**Honest wording.** Call it "reference pitch", never "perfect pitch". The aim is three dependable notes plus relative pitch. Some adults learn all twelve; most don't.

## 7. Traps to test for

- `interval-free` with a repeated bottom note teaches pitch memory, not distance.
- `degree-id` that always moves up from 1 teaches counting.
- Key cues of a different length for major and minor give the mode away.
- A louder or longer right answer in the audio, or a fixed position on screen, gives it away.
- Enharmonic buttons: A4 and d5 are one button by ear and two on paper.
- The same key for a whole session makes scale notes easier than they are. Rotate as `keys` says: one per day, two per day, random.
- Percent scores on long sequences hide what went wrong. Keep the pairs.
