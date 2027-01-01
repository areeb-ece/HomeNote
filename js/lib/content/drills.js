// Generated from spec/data/drills.json by npm run build:data. Don't edit.
export default {
 "note": "params are defaults. A week or a test overrides them. itemKey is what review and mix-up tracking count. intro is shown the first time a drill appears.",
 "drills": [
  {
   "id": "home-note",
   "name": "Find the home note",
   "family": "ear",
   "intro": "One note in a piece of music feels like rest: the home note. Everything else leans toward it. After the phrase, hum the note you would want to stop on, then compare it with the three choices. Don't work it out. Trust the one that feels finished.",
   "input": "choice or mic",
   "stimulus": "A generated 2-bar phrase that usually ends away from home, plus three candidate notes.",
   "ask": "Which note is home?",
   "answer": "The candidate that is 1 of the key.",
   "grading": "Right pitch class.",
   "itemKey": "home:{mode}",
   "params": {
    "modes": [
     "major"
    ],
    "candidates": 3,
    "nameIt": false,
    "endsHome": 0.33
   },
   "targetMs": 8000,
   "noMic": "Tap one of the three candidates.",
   "explain": {
    "right": "{home} is home. The phrase settles there.",
    "wrong": "{home} is home. Play the two endings and listen for which one feels finished.",
    "named": "{home} is home. Hum it first, then name it by the way there from the nearest note you know."
   }
  },
  {
   "id": "ends-home",
   "name": "Home or away",
   "family": "ear",
   "intro": "A phrase that ends on the home note sounds finished, like a full stop. Any other ending sounds like a comma. Listen to the last note and ask one thing: could the music stop here?",
   "input": "choice",
   "stimulus": "A generated 2-bar phrase in a clear key.",
   "ask": "Does it end at home or away from it?",
   "answer": "home if the last note is 1, otherwise away.",
   "grading": "Exact.",
   "itemKey": "ends:{home|away}",
   "params": {
    "modes": [
     "major"
    ]
   },
   "targetMs": 4000,
   "explain": {
    "home": "The last note is home, so the phrase could stop there.",
    "away": "The last note isn't home. Hear the home note after it, and how it finishes the phrase."
   }
  },
  {
   "id": "degree-id",
   "name": "Name the scale note",
   "family": "ear",
   "intro": "Notes in a key are numbered from home: home is 1, the next is 2, up to 7. The four chords at the start tell your ear where home is. Then one note plays. Each number has its own feel: 1 is at rest, 3 and 5 are settled, and the others want to move. Try to name the feel rather than count up from 1.",
   "input": "number keys 1 to 7 plus accidentals",
   "stimulus": "One note after the key cue.",
   "ask": "Which number is it?",
   "answer": "The degree.",
   "grading": "Exact.",
   "itemKey": "deg:{mode}:{degree}",
   "params": {
    "mode": "major",
    "degrees": [
     "1",
     "3",
     "5"
    ],
    "keys": "one-per-day",
    "octaves": 1
   },
   "targetMs": 4000,
   "notes": "Cue the key first: I IV V I in the drill key (i iv V i in minor), one chord per beat, then 400 ms of silence.",
   "explain": {
    "1": "1 is home. It feels finished.",
    "2": "2 sits one step above home and wants to step down to 1 or up to 3.",
    "3": "3 is settled and gives a major key its bright color.",
    "4": "4 leans down a half step to 3.",
    "5": "5 is settled and strong. It points at home without being home.",
    "6": "6 is mild and a little sad. It is the home note of the relative minor.",
    "7": "7 is a half step below home and pulls up to it.",
    "b3": "b3 is what makes a key minor. It sounds darker than 3.",
    "b6": "b6 leans down a half step to 5.",
    "b7": "b7 sits a whole step below home, so its pull is weaker than 7's.",
    "b2": "b2 is a half step above home and presses down onto it.",
    "#4": "#4 is a half step above 4 and pushes up to 5.",
    "other": "Hear the note, then home, and notice which way it leans."
   }
  },
  {
   "id": "degree-seq",
   "name": "Write the melody in numbers",
   "family": "ear",
   "intro": "This is writing down a tune by ear. Listen to the whole phrase and sing it back in your head before you type. Get the first and last notes, then fill in the middle.",
   "input": "number keys",
   "stimulus": "3 to 8 notes after the key cue, at 80 BPM.",
   "ask": "Type the numbers.",
   "answer": "The degree list.",
   "grading": "Score each note; the item is right only when all are right.",
   "itemKey": "seq:{mode}:{length}",
   "params": {
    "mode": "major",
    "degrees": [
     "1",
     "2",
     "3",
     "4",
     "5",
     "6",
     "7"
    ],
    "length": 4,
    "maxLeap": 5,
    "replays": 2,
    "keys": "random"
   },
   "targetMs": 20000,
   "notes": "Cue the key first: I IV V I in the drill key (i iv V i in minor), one chord per beat, then 400 ms of silence.",
   "explain": {
    "right": "All of them.",
    "wrong": "Listen again with the numbers in front of you. The first and last notes are the ones to get first."
   }
  },
  {
   "id": "sing-degree",
   "name": "Sing a number",
   "family": "sing",
   "intro": "You see a number and sing that note against the home note. Any octave is fine, so sing where it's comfortable. If you can't find it, sing up from 1 until you get there. Your voice doesn't have to be pretty, only steady.",
   "input": "mic",
   "stimulus": "A drone or key cue, then a number on screen.",
   "ask": "Sing it and hold it for one second.",
   "answer": "The pitch class of that degree.",
   "grading": "Within 50 cents for at least 700 ms, any octave.",
   "itemKey": "sing:{mode}:{degree}",
   "params": {
    "mode": "major",
    "degrees": [
     "1",
     "3",
     "5"
    ]
   },
   "targetMs": 6000,
   "noMic": "Sing, press to hear the answer, then mark yourself.",
   "explain": {
    "1": "1 is home, the last chord's lowest note.",
    "3": "3 is the bright middle note of the home chord. Sing 1 2 3 to reach it.",
    "5": "5 is the top note of the home chord in its basic form. Sing 1 3 5 to reach it.",
    "other": "Sing up from 1 until you reach it, then sing it on its own."
   }
  },
  {
   "id": "sing-pattern",
   "name": "Sing the pattern",
   "family": "sing",
   "intro": "Sing the numbers as the marker reaches them, using the numbers as the words. This builds the sound of each number into your memory, so you can recall it when you hear it.",
   "input": "mic",
   "stimulus": "A drone, then a pattern of numbers on screen with a moving marker.",
   "ask": "Sing along with the marker.",
   "answer": "Each degree in turn.",
   "grading": "Each note within 50 cents, any octave.",
   "itemKey": "none",
   "params": {
    "mode": "major",
    "pattern": [
     "1",
     "3",
     "5",
     "3",
     "1"
    ],
    "bpm": 60
   },
   "targetMs": 0,
   "noMic": "Sing with the marker and mark yourself.",
   "explain": {
    "right": "Every note was on.",
    "wrong": "Play it, then sing the notes that were off on their own before you try again."
   }
  },
  {
   "id": "step-leap",
   "name": "Step or leap",
   "family": "ear",
   "intro": "Notes that sit next to each other in the scale make a step. Anything wider is a leap. Steps sound smooth, like walking, and leaps sound like a jump. Most melodies are mainly steps.",
   "input": "choice",
   "stimulus": "Two notes of the key, one after the other.",
   "ask": "Step or leap?",
   "answer": "step if they are neighbours in the scale.",
   "grading": "Exact.",
   "itemKey": "stepleap",
   "params": {
    "mode": "major"
   },
   "targetMs": 4000,
   "explain": {
    "step": "A step: the two are neighbours in the scale.",
    "leap": "A leap: at least one scale note lies between them."
   }
  },
  {
   "id": "interval-key",
   "name": "Name the interval in a key",
   "family": "ear",
   "intro": "An interval is the distance between two notes. The chords at the start set home, so you can use the numbers you already know: if you hear 1 then 3, that's a major third. Later you will know the sound without the numbers.",
   "input": "interval keys",
   "stimulus": "Two notes of the key, one after the other, after the key cue.",
   "ask": "Which interval?",
   "answer": "The interval id.",
   "grading": "Same number of half steps. A4 and d5 are both shown as Tritone.",
   "itemKey": "intk:{interval}:{direction}",
   "params": {
    "set": [
     "M2",
     "m2",
     "M3",
     "m3"
    ],
    "directions": [
     "up"
    ],
    "mode": "major",
    "keys": "random"
   },
   "targetMs": 5000,
   "notes": "Cue the key first: I IV V I in the drill key (i iv V i in minor), one chord per beat, then 400 ms of silence.",
   "explain": {
    "other": "{from} {way} to {to} in the key: a {name}, {size}."
   }
  },
  {
   "id": "interval-free",
   "name": "Name the interval, no key",
   "family": "ear",
   "intro": "The same distances, now without a key to lean on. Both notes change every time, so listen to the size of the jump and not to the notes themselves.",
   "input": "interval keys",
   "stimulus": "Two notes with no key cue. Both notes change every time.",
   "ask": "Which interval?",
   "answer": "The interval id.",
   "grading": "Same number of half steps.",
   "itemKey": "int:{interval}:{direction}",
   "params": {
    "set": [
     "M2",
     "M3",
     "P4",
     "P5",
     "P8"
    ],
    "directions": [
     "up"
    ],
    "play": "melodic"
   },
   "targetMs": 5000,
   "notes": "Never repeat a bottom note on neighbouring questions, or the ear uses the pitch instead of the distance.",
   "explain": {
    "other": "A {name}, {size} apart."
   }
  },
  {
   "id": "chord-quality",
   "name": "Name the chord type",
   "family": "ear",
   "intro": "Chords come in types, and each type has a color that stays the same whichever note it starts on. The first listen plays the notes together. The second plays them one at a time. If you are stuck, listen for the third: it decides major or minor.",
   "input": "choice",
   "stimulus": "One chord, played together. Second listen: played as an arpeggio.",
   "ask": "Which type?",
   "answer": "The chord id.",
   "grading": "Exact.",
   "itemKey": "chord:{id}",
   "params": {
    "set": [
     "maj",
     "min"
    ],
    "inversions": [
     0
    ],
    "replays": 1
   },
   "targetMs": 4000,
   "explain": {
    "other": "{name}: {feel}."
   }
  },
  {
   "id": "inversion-id",
   "name": "Which note is lowest?",
   "family": "ear",
   "intro": "A chord can have any of its notes at the bottom. The name stays the same, but the feel changes: solid with the root lowest, lighter with the third or fifth. Hum the lowest note, then ask whether it feels like the chord's own home.",
   "input": "choice",
   "stimulus": "One triad with a clear bass note.",
   "ask": "Is the root, the third or the fifth in the bass?",
   "answer": "root, third or fifth.",
   "grading": "Exact.",
   "itemKey": "inv:{quality}:{inversion}",
   "params": {
    "set": [
     "maj",
     "min"
    ],
    "inversions": [
     0,
     1
    ],
    "bassDb": 3
   },
   "targetMs": 5000,
   "explain": {
    "0": "The root is lowest, so the chord sits firmly.",
    "1": "The third is lowest. The chord feels lighter and wants to move on.",
    "2": "The fifth is lowest. The chord sounds unfinished, as if it leans on the next one."
   }
  },
  {
   "id": "bass-move",
   "name": "Follow the bass",
   "family": "ear",
   "intro": "The bass is the lowest line in the music, and the best clue to the chords. Ignore everything else at first and hum along with the lowest sound. Then turn it into numbers.",
   "input": "number keys",
   "stimulus": "A chord progression with a clear bass.",
   "ask": "Type the bass in numbers.",
   "answer": "The bass degrees.",
   "grading": "Score each note; right only when all are right.",
   "itemKey": "bass:{mode}:{from}>{to}",
   "params": {
    "mode": "major",
    "degrees": [
     "1",
     "4",
     "5"
    ],
    "length": 4,
    "replays": 2,
    "keys": "random",
    "bassDb": 3
   },
   "targetMs": 15000,
   "notes": "Cue the key first: I IV V I in the drill key (i iv V i in minor), one chord per beat, then 400 ms of silence.",
   "explain": {
    "right": "Every bass note.",
    "wrong": "Hum the lowest sound of each chord, then find each one as a number."
   }
  },
  {
   "id": "progression-id",
   "name": "Name the chords",
   "family": "ear",
   "intro": "Songs are built on short chains of chords. Follow the bass first, since it usually plays the root of each chord. Then ask whether each chord is major or minor. Together those two nearly always give you the numeral.",
   "input": "numeral keys",
   "stimulus": "A loop from progressions.json, or one generated from the allowed chords.",
   "ask": "Type the numerals.",
   "answer": "The numeral list.",
   "grading": "Score each chord; right only when all are right.",
   "itemKey": "prog:{mode}:{numeral}",
   "params": {
    "mode": "major",
    "chords": [
     "I",
     "IV",
     "V",
     "vi"
    ],
    "length": 4,
    "replays": 2,
    "keys": "random"
   },
   "targetMs": 20000,
   "notes": "Cue the key first: I IV V I in the drill key (i iv V i in minor), one chord per beat, then 400 ms of silence.",
   "explain": {
    "right": "Every chord.",
    "wrong": "Follow the bass first. Then ask whether each chord is major or minor."
   }
  },
  {
   "id": "cadence-id",
   "name": "Name the ending",
   "family": "ear",
   "intro": "Phrases end like sentences do. Some close firmly, some close softly, some stop on a question, and some turn somewhere you didn't expect. Listen to the last two chords, not only the last one.",
   "input": "choice",
   "stimulus": "A 4-chord phrase ending in one of the cadences.",
   "ask": "How does it end?",
   "answer": "closed or open, later authentic, plagal, half or deceptive.",
   "grading": "Exact.",
   "itemKey": "cad:{id}",
   "params": {
    "level": "open-closed"
   },
   "targetMs": 5000,
   "explain": {
    "closed": "Closed: it ends on I, and nothing needs to follow.",
    "open": "Open: it stops on V, like a question.",
    "authentic": "V to I. The 7 rises to 1, which is the firmest close.",
    "plagal": "IV to I. A softer close, the \"amen\" ending.",
    "half": "It stops on V, like a question.",
    "deceptive": "V promised I, and vi came instead."
   }
  },
  {
   "id": "mode-id",
   "name": "Name the mode",
   "family": "ear",
   "intro": "A mode is a scale with its own mood. Each differs from plain major or minor by one note, its telling note. The low held note is home. Listen for the one note that sounds unusual against it.",
   "input": "choice",
   "stimulus": "An 8-second riff over a drone that uses the telling note at least twice.",
   "ask": "Which mode?",
   "answer": "The scale id.",
   "grading": "Exact.",
   "itemKey": "mode:{id}",
   "params": {
    "set": [
     "naturalMinor",
     "dorian",
     "phrygian",
     "mixolydian",
     "lydian",
     "major"
    ]
   },
   "targetMs": 8000,
   "explain": {
    "telling": "{name} is {base} with a {note}. That is its telling note.",
    "plain": "{name}, with a plain {note}. The other modes bend it."
   }
  },
  {
   "id": "outside-detect",
   "name": "Catch the outside note",
   "family": "ear",
   "intro": "Most chords in a song use only notes from the key. Now and then one brings in a note from outside, and the color changes for a moment. Tap when you hear that change. You don't need to name it yet.",
   "input": "tap while listening",
   "stimulus": "An 8-bar progression with 0 to 3 chords from outside the key.",
   "ask": "Tap when you hear a note from outside the key.",
   "answer": "The time of each outside chord.",
   "grading": "Tap within the outside chord, or up to 600 ms after it ends. Wrong taps count against you.",
   "itemKey": "outd:{label|none}",
   "params": {
    "labels": [
     "V/V",
     "V/vi",
     "V/ii"
    ]
   },
   "targetMs": 0,
   "explain": {
    "right": "You caught the outside note.",
    "none": "Every chord stayed in the key.",
    "missed": "You missed {label}, which brings in {note}.",
    "extra": "You caught the outside note. Your other taps were on chords from the key.",
    "both": "You missed {label}, which brings in {note}. Some of your taps were on chords from the key.",
    "shown": "{label} brings in {note}, from outside the key."
   }
  },
  {
   "id": "outside-name",
   "name": "Name the outside note",
   "family": "ear",
   "intro": "One chord here has a note from outside the key, placed at the top. Compare it with the scale note it replaces: is it a half step above or below what you expected?",
   "input": "number keys",
   "stimulus": "A progression with one outside chord, voiced so the wanted outside note is on top.",
   "ask": "Which number is the outside note on top?",
   "answer": "For example b6.",
   "grading": "Exact by half step; #4 and b5 are accepted as the same.",
   "itemKey": "outn:{degree}",
   "params": {
    "degrees": [
     "b3",
     "b6",
     "b7",
     "#4"
    ],
    "keys": "random"
   },
   "targetMs": 10000,
   "notes": "Cue the key first: I IV V I in the drill key (i iv V i in minor), one chord per beat, then 400 ms of silence.",
   "explain": {
    "right": "{degree}, from {chord}: a half step {way} {plain}.",
    "wrong": "It was {degree}, from {chord}: a half step {way} {plain}."
   }
  },
  {
   "id": "key-change",
   "name": "Find the new home",
   "family": "ear",
   "intro": "Sometimes a song moves its home note partway through. Hum home at the start and keep hold of it. At the end, hum the note that feels like rest now. If they match, home stayed.",
   "input": "choice or mic",
   "stimulus": "Nine chords: four that settle a key, then five that stay or make a new home.",
   "ask": "Did home move? If so, where is it now?",
   "answer": "stayed, or the distance from the old home as a degree.",
   "grading": "Exact.",
   "itemKey": "kc:{target}",
   "params": {
    "targets": [
     "stay",
     "5",
     "4",
     "6",
     "2"
    ]
   },
   "targetMs": 12000,
   "noMic": "Pick the new home from four candidates.",
   "explain": {
    "stay": "Home stayed.",
    "moved": "Home moved to {target}: {root} {mode}.",
    "wrongStay": "Home stayed. Next time, hum the first chord's home note and check it at the end.",
    "wrong": "Home moved to {target}: {root} {mode}.",
    "shown": "Home stayed. The last chord rests on the note the first one did."
   }
  },
  {
   "id": "line-follow",
   "name": "Follow one line",
   "family": "ear",
   "intro": "Chords are also several melodies sounding at once. Pick one, the highest or the lowest, and follow only that, as you would follow one voice in a room.",
   "input": "number keys",
   "stimulus": "A 3-or-4-voice progression.",
   "ask": "Type the top line, or the bass, in numbers.",
   "answer": "The degrees of that line.",
   "grading": "Score each note.",
   "itemKey": "line:{top|bass}",
   "params": {
    "line": "top",
    "length": 4,
    "replays": 3,
    "keys": "random",
    "chords": [
     "I",
     "ii",
     "iii",
     "IV",
     "V",
     "vi"
    ]
   },
   "targetMs": 20000,
   "notes": "Cue the key first: I IV V I in the drill key (i iv V i in minor), one chord per beat, then 400 ms of silence.",
   "explain": {
    "right": "The whole line.",
    "wrong": "Listen again for that line only, and hum it before you count."
   }
  },
  {
   "id": "echo",
   "name": "Play it back",
   "family": "instrument",
   "intro": "Listen to a short phrase, then play it back on your instrument or on the screen. Sing it before you play it. The right notes in the right order are what count.",
   "input": "mic or on-screen fretboard",
   "stimulus": "A short phrase from the allowed notes.",
   "ask": "Play the same phrase.",
   "answer": "The note list, in rhythm order.",
   "grading": "Right pitch classes in the right order. Timing is shown but not scored.",
   "itemKey": "echo:{length}",
   "params": {
    "mode": "major",
    "degrees": [
     "1",
     "2",
     "3",
     "4",
     "5"
    ],
    "length": 3,
    "replays": 2,
    "source": "generated",
    "keyCount": 1
   },
   "targetMs": 0,
   "noMic": "Use the on-screen fretboard or piano.",
   "explain": {
    "right": "Every note, in order.",
    "wrong": "Play the phrase once more, sing it, then find it. Singing first makes the finding easier."
   }
  },
  {
   "id": "phrase-memory",
   "name": "Remember the phrase",
   "family": "ear",
   "intro": "Hear a phrase twice, then hold it in your head through some silence. Remember its shape and rhythm as one thing, not as a list of notes. Repeating it silently helps.",
   "input": "echo or number keys",
   "stimulus": "A 2-bar phrase, played twice, then 8 seconds of silence.",
   "ask": "Give the phrase back.",
   "answer": "The degree list.",
   "grading": "Score each note.",
   "itemKey": "mem:{length}",
   "params": {
    "mode": "any",
    "bars": 2,
    "gapSec": 8
   },
   "targetMs": 0,
   "explain": {
    "right": "",
    "wrong": "Sing the phrase to yourself while you wait, and notice the number it starts on and the one it ends on.",
    "shown": "Hum the phrase through the silence, then look at its numbers."
   }
  },
  {
   "id": "form-map",
   "name": "Map the sections",
   "family": "ear",
   "intro": "Songs are made of sections, such as verse and chorus. Listen for the moment something big changes, and mark it. When a section comes back, give it the same letter as before.",
   "input": "section editor",
   "stimulus": "A generated arrangement of 16 to 48 bars made of 2 to 4 different sections, played once.",
   "ask": "Mark where each section starts and give it a letter.",
   "answer": "The list of start bars and letters.",
   "grading": "A boundary within 1 bar is right. Letters are right when the pattern of repeats matches.",
   "itemKey": "form",
   "params": {
    "sections": 3,
    "bars": 32,
    "replays": 1
   },
   "targetMs": 0,
   "explain": {
    "right": "Every section starts where you marked it, and the letters match.",
    "boundary": "You found {n} of {of} section starts, with {extra} extra.",
    "letters": "The starts are right. A letter comes back only when its section does.",
    "wrong": "You found {n} of {of} section starts, with {extra} extra. Hear the sections side by side.",
    "shown": "A new section shows in the drums, the chords and how high the tune sits. The same letter means the same music came back."
   }
  },
  {
   "id": "dictation",
   "name": "Transcribe the song",
   "family": "song",
   "intro": "This is the real skill: writing down what you hear. Work in layers. Home first, then the bass, then the chords, then the melody, a couple of bars at a time.",
   "input": "chart editor",
   "stimulus": "A generated piece with melody, bass, chords and drums. The app knows every note.",
   "ask": "Write the melody, bass and chords.",
   "answer": "Melody and bass in numbers, chords in numerals.",
   "grading": "Score each part separately. Count mistakes, not percent.",
   "itemKey": "none",
   "params": {
    "mode": "major",
    "bars": 8,
    "parts": [
     "melody",
     "bass",
     "chords"
    ],
    "level": 1,
    "maxMistakes": null
   },
   "targetMs": 0,
   "explain": {
    "right": "Every note and chord is right.",
    "one": "One mistake. Play that bar again and compare.",
    "wrong": "{n} mistakes. Play those bars again and compare."
   }
  },
  {
   "id": "ref-cold",
   "name": "Cold note check",
   "family": "reference",
   "intro": "Before you hear any music today, sing one note from memory. At first it is a guess, and that's fine. Doing this daily, then hearing the true note, slowly fixes it in your memory. Knowing one note cold lets you work out others from it.",
   "input": "mic",
   "stimulus": "Nothing. The app stays silent.",
   "ask": "Sing this note from memory.",
   "answer": "The named pitch class.",
   "grading": "Within 50 cents for at least 700 ms, any octave. Record the cents, high or low.",
   "itemKey": "ref:cold:{note}",
   "params": {
    "notes": [
     "E"
    ]
   },
   "targetMs": 0,
   "noMic": "Sing and hold the note, press to hear it, then mark yourself: matched, a little off, or far off. Typing the cents from a tuner also works.",
   "notes": "Only the first check of the day counts, and only if the app has played no pitched sound for 60 minutes. See docs/03-exercises.md.",
   "explain": {
    "right": "That is close enough to count.",
    "high": "You were above it. Listen to the true note and let your memory settle on it.",
    "low": "You were below it. Listen to the true note and let your memory settle on it.",
    "wrong": "Listen to the true note and let your memory settle on it."
   }
  },
  {
   "id": "ref-detect",
   "name": "Is it one of yours?",
   "family": "reference",
   "intro": "One note plays. Decide whether it is one of the notes you are learning or something else. Many are something else on purpose, some only a half step away. The soft noise between questions clears the last note from your ear.",
   "input": "choice",
   "stimulus": "One note, any octave, changing sound each time.",
   "ask": "Is it one of your notes, or none of them?",
   "answer": "The reference note, or none.",
   "grading": "Exact.",
   "itemKey": "ref:det:{note}",
   "params": {
    "notes": [
     "E",
     "A"
    ],
    "foilShare": 0.45,
    "minJump": 13
   },
   "targetMs": 5000,
   "notes": "After each answer play 20 s of soft noise, skippable after 8 s, so the last note fades from memory.",
   "explain": {
    "ref": "It was {note}, one of yours.",
    "near": "It was {note}: {step} {side} {anchor}.",
    "none": "It was {note}, not one of yours."
   }
  },
  {
   "id": "ref-name",
   "name": "Name any note",
   "family": "reference",
   "intro": "Any note can come up. Compare it with the closest note you know from memory, then count the half steps between them. Every note is at most two half steps from E, A or C.",
   "input": "12 note keys",
   "stimulus": "One note, any octave, changing sound each time.",
   "ask": "Which note is it?",
   "answer": "The pitch class.",
   "grading": "Exact. Record the error in half steps too.",
   "itemKey": "ref:name:{note}",
   "params": {
    "limitSec": 10,
    "minJump": 13
   },
   "targetMs": 10000,
   "notes": "Neighbouring questions are more than an octave apart. Same noise gap as ref-detect.",
   "explain": {
    "anchor": "{note} is one of the notes you know from memory.",
    "near": "{anchor}, then {step} {way}: {note}."
   }
  },
  {
   "id": "rhythm-tap",
   "name": "Tap the rhythm",
   "family": "rhythm",
   "intro": "Listen to the pattern, then tap it back in time with the click. Count aloud if it helps. The result says whether you tend to be early or late, which is the most useful thing to know.",
   "input": "space bar, tap or mic",
   "stimulus": "A one-bar count-in, then the pattern once, then the click.",
   "ask": "Tap the pattern back for two repeats.",
   "answer": "The step times.",
   "grading": "A tap within 80 ms (50 ms from week 14) of its step, or within 40% of the gap between steps if that is smaller, after latency correction. Pass at 90% of steps with no more than 1 extra tap a bar.",
   "itemKey": "rhy:{patternId}",
   "params": {
    "patterns": "week",
    "toleranceMs": 80,
    "repeats": 2
   },
   "targetMs": 0,
   "explain": {
    "even": "Your taps sat right on the click.",
    "some": "The taps that landed were in time. Hear it again and count aloud, so no step is missed or added.",
    "off": "None of your taps landed on a step. Hear it again and count it aloud before you tap.",
    "none": "No taps came through. Press the space bar or tap the pad once the click is playing alone.",
    "shown": "Count it aloud while it plays, then try tapping it back.",
    "early": "You were about {ms} ms early on average. Wait for the click.",
    "late": "You were about {ms} ms late on average. Think of the next hit a little sooner."
   }
  },
  {
   "id": "rhythm-id",
   "name": "Which rhythm was it?",
   "family": "rhythm",
   "intro": "Hear a rhythm, then find it among four written ones. Tap it to yourself, then look for where the first difference between the choices would fall.",
   "input": "choice",
   "stimulus": "One pattern, played twice.",
   "ask": "Pick the matching notation.",
   "answer": "The pattern id.",
   "grading": "Exact.",
   "itemKey": "rhyid:{patternId}",
   "params": {
    "choices": 4
   },
   "targetMs": 8000,
   "explain": {
    "right": "",
    "wrong": "Hear both again, and find the first count where they differ.",
    "shown": "Count along as it plays, and find each hit on the grid."
   }
  },
  {
   "id": "poly-tap",
   "name": "Two hands",
   "family": "rhythm",
   "intro": "Two even rhythms at once, one in each hand. Learn the combined pattern slowly as a single rhythm. Once it runs by itself, listen to one hand, then the other.",
   "input": "two keys",
   "stimulus": "Both layers together, then the click.",
   "ask": "Tap one layer with each hand.",
   "answer": "Both step lists.",
   "grading": "Each layer within 70 ms.",
   "itemKey": "poly:{id}",
   "params": {
    "toleranceMs": 70
   },
   "targetMs": 0,
   "explain": {
    "right": "",
    "first": "Your right hand held steady and your left slipped. Tap the left alone a few times, then add the right.",
    "second": "Your left hand held steady and your right slipped. Tap the right alone a few times, then add the left.",
    "both": "Slow it down. Say one hand's count out loud, tap that hand alone, then add the other.",
    "shown": "Hear the two hands as one combined rhythm first. Where do they land together?"
   }
  },
  {
   "id": "fret-find",
   "name": "Find the note",
   "family": "written",
   "intro": "Knowing where the notes are lets you use everything else in this course on your instrument. Use the open string and count up, remembering that B to C and E to F are only one fret apart.",
   "input": "mic or fretboard",
   "stimulus": "None.",
   "ask": "Play or tap this note on this string.",
   "answer": "The fret, any octave on that string.",
   "grading": "Exact.",
   "itemKey": "fret:{string}:{note}",
   "params": {
    "strings": [
     6,
     5
    ],
    "maxFret": 12
   },
   "targetMs": 5000,
   "noMic": "Tap the on-screen fretboard.",
   "explain": {
    "string": "{note} is at fret {frets}. The dots at frets 5 and 7 are good landmarks.",
    "keys": "{note} is in the same place in every octave. The groups of two and three black keys are the landmarks."
   }
  },
  {
   "id": "staff-read",
   "name": "Read the note",
   "family": "written",
   "intro": "A staff is five lines. Each line and each space is a letter, going up the alphabet. From the bottom, the lines are E G B D F and the spaces are F A C E. Learn a few as landmarks and count from those.",
   "input": "note keys or fretboard",
   "stimulus": "None.",
   "ask": "Name the note on the staff.",
   "answer": "Letter and accidental.",
   "grading": "Exact.",
   "itemKey": "staff:{note}",
   "params": {
    "clef": "treble",
    "from": "E3",
    "to": "E6"
   },
   "targetMs": 5000,
   "explain": {
    "on": "{note} sits on {where}, counting from the bottom.",
    "above": "{note} is above the five lines, so count up from the top line: F, then G in the space above it.",
    "below": "{note} is below the five lines, so count down from the bottom line: E, then D in the space below it."
   }
  },
  {
   "id": "spell-scale",
   "name": "Write the scale",
   "family": "written",
   "intro": "A major scale uses each letter once, in order. Write the seven letters first, then add sharps or flats so the steps come out right. Other scales are a change to this one.",
   "input": "note keys",
   "stimulus": "None.",
   "ask": "Write this scale.",
   "answer": "The spelled notes in order.",
   "grading": "Exact spelling. Same sound but wrong letter is marked as a spelling mistake, with its own message.",
   "itemKey": "scale:{scale}:{root}",
   "params": {
    "scales": [
     "major"
    ],
    "roots": "drillKeysMajor",
    "avoidDoubles": true
   },
   "targetMs": 60000,
   "explain": {
    "right": "Right notes, right names.",
    "spelling": "Right sound, wrong name. Each letter is used once.",
    "wrong": "Write the seven letters first, one of each. Then add sharps or flats to fit the steps of the scale."
   }
  },
  {
   "id": "key-signature",
   "name": "Key signatures",
   "family": "written",
   "intro": "A key signature lists the sharps or flats a key always uses, so they don't have to be written each time. They are always added in the same order, which means the number alone tells you the key.",
   "input": "choice",
   "stimulus": "None.",
   "ask": "Which key is this, or what does this key contain?",
   "answer": "The key or the list.",
   "grading": "Exact.",
   "itemKey": "sig:{key}",
   "params": {
    "modes": [
     "major"
    ],
    "signs": [
     "sharps",
     "flats"
    ]
   },
   "targetMs": 8000,
   "explain": {
    "sharps": "The last sharp is a half step below home. Here that is {last}, so home is {key}.",
    "flats": "The second-to-last flat names the key. Here that is {before}.",
    "oneFlat": "One flat is the exception to learn by heart: it is F major.",
    "minor": "A minor key borrows the signature of the major key three half steps above it."
   }
  },
  {
   "id": "interval-name",
   "name": "Name the written interval",
   "family": "written",
   "intro": "Count the letters from the lower note to the upper one, including both. That gives the number. Then check the size in half steps to see whether it is major, minor, perfect, augmented or diminished.",
   "input": "interval keys",
   "stimulus": "None until answered, then play it.",
   "ask": "Name this interval.",
   "answer": "The interval id, spelling included.",
   "grading": "Exact, so A4 and d5 differ here.",
   "itemKey": "intw:{interval}",
   "params": {
    "set": [
     "M2",
     "M3",
     "P4",
     "P5",
     "M6",
     "M7",
     "P8"
    ],
    "pairs": null
   },
   "targetMs": 10000,
   "explain": {
    "right": "{low} to {high}: {count} letters and {size}, a {name}.",
    "wrong": "{low} to {high} is {count} letters and {size}: a {name}."
   }
  },
  {
   "id": "interval-build",
   "name": "Build the interval",
   "family": "written",
   "intro": "Count up or down the right number of letters first. Then add a sharp or flat until the distance is right. Letters first, always: it keeps the name correct.",
   "input": "note keys or mic",
   "stimulus": "None until answered, then play it.",
   "ask": "What note is this interval above or below the given one?",
   "answer": "The spelled note.",
   "grading": "Exact spelling, or right pitch class by mic.",
   "itemKey": "intb:{interval}",
   "params": {
    "set": [
     "M2",
     "M3",
     "P4",
     "P5",
     "M6",
     "M7",
     "P8"
    ],
    "directions": [
     "up"
    ]
   },
   "targetMs": 10000,
   "explain": {
    "right": "{answer} is a {name} {direction} {note}.",
    "spelling": "Right sound, wrong name. Count {count} letters from {note}: it's {answer}.",
    "wrong": "A {name} {direction} {note} is {answer}: {count} letters, {size}."
   }
  },
  {
   "id": "spell-chord",
   "name": "Spell the chord",
   "family": "written",
   "intro": "A basic chord takes every other letter: C E G, or D F A. Write the letters first, then adjust them to fit the type of chord.",
   "input": "note keys",
   "stimulus": "None until answered, then play it.",
   "ask": "Spell this chord.",
   "answer": "The spelled notes.",
   "grading": "Exact spelling, any order.",
   "itemKey": "spell:{chord}:{root}",
   "params": {
    "set": [
     "maj",
     "min"
    ],
    "roots": "all12",
    "avoidDoubles": true
   },
   "targetMs": 10000,
   "explain": {
    "right": "{root} {chord}: {notes}.",
    "spelling": "Right sounds, wrong names. {root} {chord} is {notes}.",
    "wrong": "{root} {chord} is {notes}."
   }
  },
  {
   "id": "chords-of-key",
   "name": "Chords in the key",
   "family": "written",
   "intro": "Build a chord on each note of the scale, using only notes from that scale. The types always come out in the same order, so one pattern gives you the chords of every key.",
   "input": "chord keys",
   "stimulus": "None.",
   "ask": "Write the chords of this key in order.",
   "answer": "The seven chords.",
   "grading": "Score each chord.",
   "itemKey": "cok:{mode}:{key}",
   "params": {
    "modes": [
     "major"
    ],
    "keys": null
   },
   "targetMs": 90000,
   "explain": {
    "right": "All of {key} {mode}.",
    "spelling": "Right sounds, wrong names. {key} {mode} is {chords}.",
    "wrong": "{key} {mode} is {chords}."
   }
  },
  {
   "id": "roman-label",
   "name": "Label the chords",
   "family": "written",
   "intro": "Numerals name chords by their place in the key: the chord on 1 is I, on 4 is IV. Capitals are major and small letters are minor. The same numerals describe the same song in any key.",
   "input": "numeral keys",
   "stimulus": "Play on request.",
   "ask": "Give the numerals for these chords in this key.",
   "answer": "The numeral list.",
   "grading": "Score each chord.",
   "itemKey": "rn:{mode}:{numeral}",
   "params": {
    "modes": [
     "major"
    ],
    "chords": [
     "I",
     "ii",
     "iii",
     "IV",
     "V",
     "vi",
     "vii°"
    ],
    "length": 4,
    "fixed": null,
    "key": null
   },
   "targetMs": 15000,
   "explain": {
    "right": "Each root is counted up from {key}.",
    "wrong": "Count each root up from {key}."
   }
  },
  {
   "id": "chord-job",
   "name": "What is its job?",
   "family": "written",
   "intro": "Chords in a key do one of three jobs. Home chords rest, away chords move off, and tension chords want to go back. Ask what the chord makes you expect next.",
   "input": "choice",
   "stimulus": "The chord inside a short progression.",
   "ask": "Home, away or tension?",
   "answer": "The function from theory.json.",
   "grading": "Exact; where theory.json gives two, either is right.",
   "itemKey": "job:{mode}:{numeral}",
   "params": {
    "modes": [
     "major"
    ]
   },
   "targetMs": 6000,
   "explain": {
    "home": "{numeral} is a home chord: it rests.",
    "away": "{numeral} is an away chord: it moves off.",
    "tension": "{numeral} is a tension chord: it wants to go back.",
    "both": "{numeral} can be {job} or {other}. Either is right."
   }
  },
  {
   "id": "telling-note",
   "name": "Name the telling note",
   "family": "written",
   "intro": "Each mode differs from plain major or minor by one note, and that note gives it its flavor. Know that note and you can recognize the mode, or bring it out when you play.",
   "input": "choice",
   "stimulus": "None until answered, then play the mode.",
   "ask": "Which note makes this mode what it is?",
   "answer": "tellingNote from theory.json.",
   "grading": "Exact.",
   "itemKey": "tell:{scale}",
   "params": {
    "set": [
     "dorian",
     "phrygian",
     "lydian",
     "mixolydian"
    ]
   },
   "targetMs": 5000,
   "explain": {
    "right": "{name} is {base} with {note}.",
    "wrong": "{name} is {base} with {note}."
   }
  },
  {
   "id": "voice-lead",
   "name": "Move to the nearest shape",
   "family": "instrument",
   "intro": "Moving from one chord to the next doesn't have to mean moving your whole hand. Keep any note the two chords share, and move the others to the nearest place. It sounds smoother and it's easier to play.",
   "input": "fretboard",
   "stimulus": "The current chord shape on the top three strings.",
   "ask": "Place the next chord with the least movement.",
   "answer": "Any voicing whose total movement is the smallest possible, or within 1 half step of it.",
   "grading": "Compute the total movement and compare.",
   "itemKey": "vl:{from}>{to}",
   "params": {
    "progression": "any",
    "maxSpan": 3
   },
   "targetMs": 20000,
   "explain": {
    "right": "That's {to}, as close as it gets.",
    "notes": "Those frets don't make {to}.",
    "span": "Keep the shape within {span} frets.",
    "far": "That moves {moved}. It can be done in {best}."
   }
  },
  {
   "id": "explain",
   "name": "Explain it",
   "family": "self",
   "intro": "Explaining something in your own words shows whether you understand it or only recognize it. Write as if to a friend who plays but knows no theory. Then compare with the checkpoints.",
   "input": "text or voice",
   "stimulus": "None.",
   "ask": "Say why this works, in your own words.",
   "answer": "The lesson's idea as a model answer, with its three facts as checkpoints. Tests use checklists.json.",
   "grading": "Tick the checkpoints you covered.",
   "itemKey": "none",
   "params": {
    "checklist": null
   },
   "targetMs": 0,
   "explain": {
    "right": "You covered every point.",
    "some": "You covered {n} of {of}. Say the missing part out loud once, in your own words."
   }
  }
 ]
};
