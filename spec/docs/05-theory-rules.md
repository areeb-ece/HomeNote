# Theory rules for the engine

`theory.json` holds the facts, `reference-answers.json` holds computed answers the engine must match exactly. This file holds the rules in between.

## Notes

- A note is a letter, an accidental and an octave, not just a number from 0 to 11. Spelling is part of the answer.
- Half steps from C: C 0, D 2, E 4, F 5, G 7, A 9, B 11. Each `#` adds 1, each `b` takes 1 away.
- MIDI number = 12 × (octave + 1) + half steps. Frequency = 440 × 2^((midi − 69) / 12). The octave number changes at C, so B3 is just below C4, and Cb4 sounds as B3.

## Scale degrees to notes

Take the letter that many steps up from the root's letter, then add the accidental that makes the half steps right.

> Degree b3 in F: the third letter from F is A. b3 is 3 half steps. A is 4 above F, so it needs a flat: Ab.

Never pick a note by half steps alone. That gives G# in F minor.

## Chords

- Build from `formula` in the same way. The bb7 of Cdim7 is Bbb. Show it as written in theory tasks and accept A in ear tasks.
- `7` alone always means the dominant seventh. `add9` has no seventh; `9` does.
- 9, 11 and 13 are 2, 4 and 6 an octave higher.

## Numerals

- Capital = major, lowercase = minor, ° diminished, ø half-diminished, + augmented.
- Flats and sharps in front count from the **major** scale of the key's home note, in minor keys too. In A minor, F is `bVI` and G is `bVII`. Always write the flat.
- Secondary dominants: `V/x` is the major chord a fifth above the root of x. The numeral x is read in the current key.
- The major V is normal in minor keys. Accept V and v as different answers.

## Which keys to use

Drills use the 12 major and 12 minor keys in `theory.json` (`drillKeysMajor`, `drillKeysMinor`). That avoids keys with double accidentals in basic work. Where a chord root would force something like Fb or B#, keep the correct spelling in written tasks.

## Guitar

- Tuning E2 A2 D3 G3 B3 E4, 22 frets. Every neighbouring pair is a fourth apart except G to B, a major third.
- `guitar.stringsOver` and `guitar.fretShift` in `intervals` give the shape from the lower note. Add one fret when the shape crosses from the G to the B string.
- Voice-leading tasks use the top three strings (G, B, high E) and a span of at most three frets.

## Words

Use the course's plain words first, with the standard term the first time: home (tonic), away (subdominant), tension (dominant), lowest note (bass), telling note (characteristic note), leaning note (tendency tone), outside note (non-diatonic note). Half step and whole step, not semitone and tone.
