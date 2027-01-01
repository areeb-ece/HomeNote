// Generated from spec/data/lessons.json by npm run build:data. Don't edit.
export default {
 "note": "One lesson per new idea. hear.a and hear.b use the sound notation in docs/04-audio.md. background is for someone new to theory: why the idea matters and how to think about it. hear.answer is shown once both examples have been heard. drone is the home note to sing against. write.check lets the app mark an answer: words in order, | between spellings that are both right, ? after a word that may be left out; anyOrder when order doesn't matter.",
 "lessons": [
  {
   "id": "w01-1",
   "week": 1,
   "day": 1,
   "title": "Beat, bar and 4/4 time",
   "idea": "The beat is the steady pulse you tap your foot to. Beats are grouped into bars, and 4/4 means four quarter-note beats in each bar, with beat 1 the strongest.",
   "background": [
    "Almost all music has a steady pulse underneath it, even when nobody plays it out loud. When you nod along to a song, that is what you are nodding to. The speed of the pulse is the tempo. A slow ballad sits near 70 beats per minute, and dance music near 120.",
    "Beats come in small groups because some feel heavier than others. In most popular music there are four beats to a group, so you count 1 2 3 4, 1 2 3 4. Each group is a bar. The top number in 4/4 says how many beats there are in a bar, and the bottom one says which kind of note counts as one beat: 4 means a quarter note."
   ],
   "facts": [
    "Tempo is beats per minute (BPM).",
    "Beat 1 is the downbeat.",
    "A bar is also called a measure."
   ],
   "hear": {
    "a": "X:1 x:1 x:1 x:1 X:1 x:1 x:1 x:1",
    "b": "X:1 x:1 x:1 X:1 x:1 x:1",
    "ask": "Which one feels like groups of four, and which like groups of three?",
    "answer": "The first is in fours: a strong click, then three light ones. The second is in threes."
   },
   "sing": "Count \"1 2 3 4\" aloud while the click plays, louder on 1.",
   "drone": null,
   "play": "Play one low E on beat 1 of each bar for eight bars, muting it before beat 1 comes round again.",
   "write": {
    "task": "Mark the downbeats in this row of beats, in 4/4: x x x x x x x x",
    "answer": "Beats 1 and 5 of the row",
    "check": "1 5"
   },
   "card": {
    "front": "Clap two bars of 4/4 and stress every downbeat.",
    "back": "Eight claps, with 1 and 5 louder."
   },
   "trap": "Speeding up when it gets easy. Stay with the click."
  },
  {
   "id": "w01-2",
   "week": 1,
   "day": 2,
   "title": "Whole, half, quarter and eighth notes",
   "idea": "A note's name tells you what share of a 4/4 bar it fills. Each length is half of the one before it: whole, half, quarter, eighth.",
   "background": [
    "Written rhythm doesn't say how many seconds a note lasts. It says how long the note is compared with the beat. That is why the same page can be played fast or slow and still be the same tune.",
    "The names are fractions of a 4/4 bar. A whole note fills it. Two halves fill it, or four quarters, or eight eighths. When you count \"1 and 2 and\", the numbers fall on the beats and each \"and\" falls exactly halfway between."
   ],
   "facts": [
    "Whole = 4 beats, half = 2, quarter = 1, eighth = 1/2.",
    "Count eighths as \"1 and 2 and\".",
    "Two eighths fill one beat."
   ],
   "hear": {
    "a": "E3:4 E3:2 E3:2 E3:1 E3:1 E3:1 E3:1",
    "b": "E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5 E3:.5",
    "ask": "Where do the notes start to land between the clicks?",
    "answer": "In the second one. Eighth notes land on each click and halfway to the next.",
    "click": true
   },
   "sing": "Say \"1 and 2 and 3 and 4 and\", then sing one note for each length.",
   "drone": "C3",
   "play": "On one string, play a bar of each length without stopping between bars.",
   "write": {
    "task": "Fill one 4/4 bar using exactly one half note, one quarter note and some eighths.",
    "answer": "Half + quarter + two eighths, in any order"
   },
   "card": {
    "front": "How many eighth notes fill a half note?",
    "back": "Four"
   },
   "trap": "Counting how long the string rings instead of how long the note is written."
  },
  {
   "id": "w01-3",
   "week": 1,
   "day": 4,
   "title": "The 12 notes, half steps and whole steps",
   "idea": "Western music uses 12 notes that repeat at higher and lower octaves. A half step is the smallest move, one fret on guitar, and a whole step is two.",
   "background": [
    "If you play every key on a piano in turn, or every fret on one guitar string, you pass 12 different notes and then the first one comes round again, higher. All Western music is chosen from those 12.",
    "Seven of them have plain letter names, and the other five sit between letters. Those are the black keys on a piano. Two pairs of letters, B-C and E-F, have nothing between them. This one fact explains most of what looks irregular in theory, so it's worth knowing cold."
   ],
   "facts": [
    "The seven letters are A B C D E F G.",
    "B to C and E to F are half steps with nothing between them.",
    "Every other pair of neighbouring letters is a whole step apart."
   ],
   "hear": {
    "a": "E3:1 F3:1",
    "b": "E3:1 F#3:1",
    "ask": "Which second note sits closer to the first?",
    "answer": "The first. E to F is a half step, and E to F# is a whole step."
   },
   "sing": "Sing a note, then the note one half step up, then one whole step up.",
   "drone": "C3",
   "play": "Go up the low E string one fret at a time from open to fret 12, naming every note.",
   "write": {
    "task": "Name the note one half step above B, and one whole step above E.",
    "answer": "C; F#",
    "check": "C F#"
   },
   "card": {
    "front": "Which two pairs of letters are only a half step apart?",
    "back": "B to C, and E to F"
   },
   "trap": "Assuming there is a black key, or an extra fret, between every pair of letters."
  },
  {
   "id": "w02-1",
   "week": 2,
   "day": 1,
   "title": "Sixteenth notes and rests",
   "idea": "Sixteenth notes split a beat into four equal parts. A rest is measured silence, and it counts just as strictly as a note.",
   "background": [
    "You have split the beat in two. Splitting it in four gives sixteenth notes, counted \"1 e and a\". Say it evenly: the four syllables are four equal slots, and any rhythm at this level is a choice of which slots to fill.",
    "Silence is part of the rhythm. A rest takes up exactly as much time as a note would, and stopping a sound on time matters as much as starting it. On guitar that means touching the string to stop it, because it will keep ringing if you let it."
   ],
   "facts": [
    "Count sixteenths as \"1 e and a\".",
    "Every note length has a matching rest.",
    "To play a rest on guitar, stop the string."
   ],
   "hear": {
    "a": "E3:.25 E3:.25 E3:.25 E3:.25 E3:.25 E3:.25 E3:.25 E3:.25",
    "b": "E3:.25 E3:.25 r:.25 E3:.25 E3:.25 E3:.25 r:.25 E3:.25",
    "ask": "Which part of each beat goes silent in the second one: \"e\", \"and\" or \"a\"?",
    "answer": "The \"and\" goes silent. \"1\", \"e\" and \"a\" still sound.",
    "click": true
   },
   "sing": "Say \"1 e and a\" evenly, then whisper the \"and\".",
   "drone": null,
   "play": "Play sixteenths on a muted string and leave out a different part of the beat in each bar.",
   "write": {
    "task": "Write one beat that sounds only on \"1\" and \"a\".",
    "answer": "Dotted eighth note, then a sixteenth"
   },
   "card": {
    "front": "Clap \"1 e _ a\" four times in a row.",
    "back": "Hits on 1, e and a, silence on \"and\""
   },
   "trap": "Letting a note ring through the rest."
  },
  {
   "id": "w02-2",
   "week": 2,
   "day": 2,
   "title": "Sharps, flats and octaves",
   "idea": "A sharp raises a note by a half step and a flat lowers it by one. Notes 12 half steps apart are an octave apart and share a name.",
   "background": [
    "The five notes between the letters each have two names. The one between F and G can be called F#, \"F raised\", or Gb, \"G lowered\". It's the same key on the piano and the same fret on the guitar.",
    "Two names seem like one too many, but each has its place. Soon you will write scales that use every letter once, and then only one of the two names fits. For now, get used to both. An octave is the other idea here: go up 12 half steps and you reach a note so similar that it gets the same letter."
   ],
   "facts": [
    "F# and Gb are the same fret with two names.",
    "Which name is right depends on the key.",
    "An octave up doubles the frequency."
   ],
   "hear": {
    "a": "E2:1 E3:1",
    "b": "E2:1 D3:1",
    "ask": "Which pair sounds like the same note, higher up?",
    "answer": "The first. E up to the next E is an octave. The second falls one whole step short."
   },
   "sing": "Sing a comfortable note, then the same note an octave higher or lower.",
   "drone": "C3",
   "play": "Find an octave from any low E string note: two strings over and two frets up.",
   "write": {
    "task": "Give the other name for C#, Eb and Bb.",
    "answer": "Db; D#; A#",
    "check": "Db D# A#"
   },
   "card": {
    "front": "Play Ab on two different strings.",
    "back": "For example low E string fret 4 and D string fret 6"
   },
   "trap": "Thinking sharps and flats are special notes. They are the same 12 notes under another name."
  },
  {
   "id": "w02-3",
   "week": 2,
   "day": 4,
   "title": "Reading a staff and a piano roll",
   "idea": "Both show pitch going up the page and time going left to right. A staff shows letter names and note lengths, and a piano roll shows exact pitch and exact length.",
   "background": [
    "Written music is a picture of sound: higher on the page is higher in pitch, and left to right is time. The sign at the start of the staff, the treble clef, fixes which line is which note. It curls around the second line from the bottom, and that line is G.",
    "A piano roll shows the same thing as blocks on a grid, and it's what music software uses. It's easier to read at first, but it hides the letter names. This course uses both, plus numbers, which you will meet next week. You never need to read a staff quickly to finish this course."
   ],
   "facts": [
    "Treble clef lines from the bottom are E G B D F.",
    "Treble clef spaces from the bottom are F A C E.",
    "Guitar music is written one octave higher than it sounds."
   ],
   "hear": {
    "a": "C4:1 D4:1 E4:1 G4:1",
    "b": "C4:1 E4:1 D4:1 G4:1",
    "ask": "Which one keeps climbing the whole way?",
    "answer": "The first. In the second, the third note steps back down."
   },
   "sing": "Trace the shape of a melody with your finger while you hum it.",
   "drone": null,
   "play": "Play the four notes shown on the staff, then find them on the piano roll.",
   "write": {
    "task": "Place the written notes E4, G4 and B4 on the treble staff.",
    "answer": "The bottom three lines"
   },
   "card": {
    "front": "Name the four spaces of the treble staff, bottom to top.",
    "back": "F A C E"
   },
   "trap": "Forgetting that a guitar sounds an octave below its written notes."
  },
  {
   "id": "w03-1",
   "week": 3,
   "day": 1,
   "title": "The major scale pattern",
   "idea": "A major scale is seven notes built with the steps whole, whole, half, whole, whole, whole, half. Start on any note, follow the pattern, and use each letter once.",
   "background": [
    "A scale is a set of notes in order from one home note to the next. The major scale is the familiar do re mi fa sol la ti do. What makes it sound that way is the pattern of gaps, not the starting note: whole, whole, half, whole, whole, whole, half.",
    "Start on C and the pattern happens to land on all the plain letters, which is why C major has no sharps or flats. Start anywhere else and you need some sharps or flats to keep the gaps right. The seven letters still appear once each, which tells you whether to write F# or Gb."
   ],
   "facts": [
    "The half steps fall between 3 and 4 and between 7 and 8.",
    "C major has no sharps or flats.",
    "Using every letter once decides between sharp and flat names."
   ],
   "hear": {
    "a": "C4:.5 D4:.5 E4:.5 F4:.5 G4:.5 A4:.5 B4:.5 C5:1",
    "b": "C4:.5 D4:.5 Eb4:.5 F4:.5 G4:.5 Ab4:.5 Bb4:.5 C5:1",
    "ask": "Which one is brighter, and on which note did the difference start?",
    "answer": "The first, which is major, is brighter. The difference starts on the third note: E in the first, Eb in the second."
   },
   "sing": "Sing up the major scale, slowing down at both half steps.",
   "drone": "C3",
   "play": "On the low E string, play G major with one finger: frets 3, 5, 7, 8, 10, 12, 14, 15.",
   "write": {
    "task": "Write D major.",
    "answer": "D E F# G A B C#",
    "check": "D E F# G A B C#"
   },
   "card": {
    "front": "Spell E major from memory.",
    "back": "E F# G# A B C# D#"
   },
   "trap": "Writing Gb in D major. The letter F would be missing and G would appear twice."
  },
  {
   "id": "w03-2",
   "week": 3,
   "day": 2,
   "title": "Scale degrees 1 to 7",
   "idea": "Each note of the scale gets a number, and 1 is home. The numbers stay the same in every key, so a melody has the same numbers wherever you play it.",
   "background": [
    "Home is the note where the music feels finished. In a major scale it is the first note, so it gets the number 1. The others are numbered up from it. This is the most useful idea in the course: 5 in one key feels just like 5 in any other, even though the actual notes are different.",
    "Musicians use these numbers to talk to each other quickly, and it's how you will write down what you hear. Each number has a character. 1 is rest. 3 is warm and settled. 5 is strong and open. You will learn them as feelings first, and the counting will fade away."
   ],
   "facts": [
    "1 is also called the tonic, and 5 the dominant.",
    "The numbers name a note's job, not its pitch.",
    "This course hears and writes melodies in numbers."
   ],
   "hear": {
    "a": "C4+E4+G4:2 G4:1 C4:1",
    "b": "C4+E4+G4:2 B4:1 C5:1",
    "ask": "Both end on 1. Which note came just before it each time?",
    "answer": "5 in the first, 7 in the second. 5 drops a long way to home, and 7 leans into it from a half step below."
   },
   "sing": "Sing 1-3-5-3-1 over a drone, using the numbers as words.",
   "drone": "C3",
   "play": "Play a major scale from five different roots, saying the numbers aloud.",
   "write": {
    "task": "In G major, name notes 3, 5 and 7.",
    "answer": "B; D; F#",
    "check": "B D F#"
   },
   "card": {
    "front": "Which number is C# in A major?",
    "back": "3"
   },
   "trap": "Counting up from 1 every time. Aim to hear the number straight away."
  },
  {
   "id": "w03-3",
   "week": 3,
   "day": 4,
   "title": "One movable scale shape",
   "idea": "On guitar one fingering gives you every major scale, because sliding it moves every note by the same distance. Put the root where you want the key.",
   "background": [
    "On a piano, each key has its own arrangement of black and white notes. A guitar is kinder: the pattern of frets is the same in every key, so one shape gives you all of them. Learn it once, and move the starting note.",
    "Because this shape uses no open strings, you can slide it anywhere on the neck. The one thing to keep track of is which note is 1. If you play the shape without knowing where home is, it's just a finger exercise. If you play keyboard, use the time to play the same scale from two different home notes."
   ],
   "facts": [
    "From a root at fret r on the low E string play r, r+2, r+4.",
    "Then the A string r, r+2, r+4 and the D string r+1, r+2.",
    "That is one octave, from 1 up to 1."
   ],
   "hear": {
    "a": "G2:.5 A2:.5 B2:.5 C3:.5 D3:.5 E3:.5 F#3:.5 G3:1",
    "b": "A2:.5 B2:.5 C#3:.5 D3:.5 E3:.5 F#3:.5 G#3:.5 A3:1",
    "ask": "What stays the same, and what changes?",
    "answer": "The pattern of steps stays the same, so both are major scales. Home moves up a whole step, from G to A."
   },
   "sing": "Sing the numbers while you play the shape.",
   "drone": "G3",
   "play": "Play the shape from frets 3, 5 and 8, naming each key first.",
   "write": {
    "task": "Which key do you get with the root on fret 5 of the low E string?",
    "answer": "A major",
    "check": "A major?"
   },
   "card": {
    "front": "Play Bb major with the movable shape.",
    "back": "Root on fret 6 of the low E string"
   },
   "trap": "Learning the shape without knowing where 1 is."
  },
  {
   "id": "w04-1",
   "week": 4,
   "day": 1,
   "title": "Stable notes and leaning notes",
   "idea": "In a key, 1, 3 and 5 feel settled, and the other notes lean toward them. The strongest pulls are 7 up to 1 and 4 down to 3.",
   "background": [
    "Play a scale and stop on the seventh note. It is almost uncomfortable: your ear wants the last step. That pull is what makes a melody sound as if it's going somewhere, and it comes from how close 7 is to home, only a half step.",
    "The settled notes, 1, 3 and 5, are the three notes of the home chord. The others lean toward whichever settled note is nearest. When you name notes by ear, this is the thing to listen for: does this note rest or does it pull, and which way?"
   ],
   "facts": [
    "Those two pulls are both half steps.",
    "2 usually falls to 1.",
    "6 usually falls to 5."
   ],
   "hear": {
    "a": "C4+E4+G4:2 B4:2 C5:2",
    "b": "C4+E4+G4:2 B4:2 A4:2",
    "ask": "Which ending releases the tension?",
    "answer": "The first. 7 rises the last half step to 1. The second moves away from home and leaves you waiting."
   },
   "sing": "Sing 7 over a drone, hold it, then let it rise to 1. Do the same with 4 to 3.",
   "drone": "C3",
   "play": "Write a short phrase that stops on a leaning note, then play the note that resolves it.",
   "write": {
    "task": "In D major, which notes do C# and G want to move to?",
    "answer": "D; F#",
    "check": "D F#"
   },
   "card": {
    "front": "Sing 4 in any key, then resolve it.",
    "back": "4 falls by a half step to 3"
   },
   "trap": "Treating leaning notes as wrong. They are what makes a melody move."
  },
  {
   "id": "w04-2",
   "week": 4,
   "day": 2,
   "title": "Key signatures with sharps",
   "idea": "A key signature lists the sharps or flats a key always uses. Sharps are always added in the order F C G D A E B.",
   "background": [
    "Every major key other than C needs some sharps or flats, always the same ones. Rather than writing them next to each note, music lists them once at the start of each line. That list is the key signature.",
    "The order never changes, so you don't have to look at which sharps are there, only how many. Three sharps are always F#, C# and G#, and always mean A major. The order looks random, but each sharp is a fifth above the last one, a pattern you will use next week."
   ],
   "facts": [
    "G has 1 sharp, D 2, A 3, E 4, B 5, F# 6, C# 7.",
    "The last sharp is note 7, so the key is a half step above it.",
    "Each new sharp key starts a fifth higher."
   ],
   "hear": {
    "a": "G4:.5 A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 F#5:.5 G5:1",
    "b": "G4:.5 A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 F5:.5 G5:1",
    "ask": "Which one sounds finished as G major?",
    "answer": "The first. With a plain F, the scale loses the half step that leads up to G."
   },
   "sing": "Say the sharp order aloud twice: F C G D A E B.",
   "drone": "G3",
   "play": "Play the scales of G, D and A, naming the sharps as you reach them.",
   "write": {
    "task": "Which major key has three sharps, and what are they?",
    "answer": "A major: F# C# G#",
    "check": "A major? F# C# G#"
   },
   "card": {
    "front": "Name the major key whose last sharp is D#.",
    "back": "E major"
   },
   "trap": "Listing sharps in the order they appear in the scale instead of the fixed order."
  },
  {
   "id": "w04-3",
   "week": 4,
   "day": 4,
   "title": "Key signatures with flats",
   "idea": "Flats are added in the opposite order to sharps: B E A D G C F. With two or more flats, the second-to-last flat names the key.",
   "background": [
    "Some keys need flats rather than sharps. No major key mixes the two. F major needs its fourth note lowered, because the plain B would be a half step too far away, and that lowered note has to be some kind of B, so it is Bb.",
    "Sharps go F C G D A E B, and flats go the other way: B E A D G C F. Learn one and you have both. For flats, the shortcut is to look at the second-to-last one, which is the name of the key. F, with its single flat, is the one you just remember."
   ],
   "facts": [
    "F has 1 flat, Bb 2, Eb 3, Ab 4, Db 5, Gb 6, Cb 7.",
    "F major, with only Bb, is the one to memorize.",
    "Each new flat key starts a fourth higher."
   ],
   "hear": {
    "a": "F4:.5 G4:.5 A4:.5 Bb4:.5 C5:.5 D5:.5 E5:.5 F5:1",
    "b": "F4:.5 G4:.5 A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 F5:1",
    "ask": "In which one does the fourth note settle down to the third?",
    "answer": "The first. Bb is a half step above A and leans down to it. The plain B is a whole step away and doesn't."
   },
   "sing": "Say the flat order aloud twice: B E A D G C F.",
   "drone": "F3",
   "play": "Play F, Bb and Eb major, naming the flats as you reach them.",
   "write": {
    "task": "Write Eb major.",
    "answer": "Eb F G Ab Bb C D",
    "check": "Eb F G Ab Bb C D"
   },
   "card": {
    "front": "Which major key has four flats?",
    "back": "Ab major"
   },
   "trap": "Calling the fourth note of F major A#. The letter A is already used."
  },
  {
   "id": "w05-1",
   "week": 5,
   "day": 1,
   "title": "The circle of fifths",
   "idea": "Going up a fifth adds a sharp or removes a flat, and going up a fourth does the opposite. Put the keys in a ring and neighbours share all but one note.",
   "background": [
    "You have met keys one at a time. Now you can see how they fit together. Move home up a fifth (five letters, counting the one you start on) and the new key differs from the old one by a single note. Do that again and again and you pass through all 12 keys and arrive back where you started. Drawn as a ring, that is the circle of fifths.",
    "Its use is practical. Keys next to each other share six of their seven notes, so moving between them sounds smooth. Keys on opposite sides share very little, so moving between them is a shock. Both are useful."
   ],
   "facts": [
    "Clockwise from C: G D A E B F#.",
    "The other way from C: F Bb Eb Ab Db Gb.",
    "F# and Gb meet at the bottom as the same sound."
   ],
   "hear": {
    "a": "C4+E4+G4:2 G3+B3+D4:2 C4+E4+G4:2",
    "b": "C4+E4+G4:2 F#3+A#3+C#4:2 C4+E4+G4:2",
    "ask": "Which middle chord sounds closely related to the first?",
    "answer": "The G chord, in the first. C and G are neighbours on the circle. F# is on the opposite side."
   },
   "sing": "Sing 1, then 5, then make that 5 your new 1.",
   "drone": "C3",
   "play": "Play major scales around the circle from C to E, one octave each.",
   "write": {
    "task": "Which notes differ between D major and A major?",
    "answer": "Only G: it becomes G# in A"
   },
   "card": {
    "front": "Name the two closest major keys to Bb.",
    "back": "F and Eb"
   },
   "trap": "Mixing up directions. Fifths up add sharps."
  },
  {
   "id": "w05-2",
   "week": 5,
   "day": 2,
   "title": "Moving a melody to another key",
   "idea": "To move a melody, called transposing, turn it into numbers and play the same numbers in the new key. Every distance between notes stays the same.",
   "background": [
    "Singers do this without thinking: they start a song higher or lower to suit their voice and it stays the same song. What stays the same is the distance between each note and home, which is exactly what the numbers record.",
    "That makes the method simple. Turn the notes into numbers in the old key, then turn the numbers into notes in the new one. If you move the letters without going through the numbers, it's easy to bring along a sharp or flat that belongs to the old key."
   ],
   "facts": [
    "You can also move every note by the same number of half steps.",
    "Numbers are safer, because they keep the spelling right.",
    "On guitar, a shape without open strings moves by sliding."
   ],
   "hear": {
    "a": "C4:1 D4:1 E4:1 C4:1",
    "b": "E4:1 F#4:1 G#4:1 E4:1",
    "ask": "Is it the same tune?",
    "answer": "Yes. Both are 1 2 3 1. The first is in C and the second is in E."
   },
   "sing": "Hum a tune you know, then start it from a different note.",
   "drone": "C3",
   "play": "Play one short tune in C, G and E.",
   "write": {
    "task": "Move A B C# E from A major to D major.",
    "answer": "D E F# A (1 2 3 5)",
    "check": "D E F# A"
   },
   "card": {
    "front": "Play 1 3 4 5 in F, then in B.",
    "back": "F A Bb C; B D# E F#"
   },
   "trap": "Moving the letters up but keeping the old key's sharps and flats."
  },
  {
   "id": "w05-3",
   "week": 5,
   "day": 4,
   "title": "Writing a tune down as numbers",
   "idea": "Find the home note first, then write each note as a scale number under its beat. Work in short phrases from memory, not one note at a time.",
   "background": [
    "Writing down music by ear is called transcribing, and it's the skill the rest of the course builds toward. It feels slow at first. It works better if you hold a short phrase in memory than if you replay it note by note, because your memory keeps the shape and not only the sounds.",
    "The routine is always the same. Find home by humming. Sing the phrase. Write the first note and the last one. Then fill in what happens between them, asking of each note whether it went up or down, by a step or a leap."
   ],
   "facts": [
    "A dot or a prime mark can show the octave above, as in 1'.",
    "Fill in the start and end of a phrase first.",
    "Check by playing it back."
   ],
   "hear": {
    "a": "C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2",
    "b": "C4:1 C4:1 G4:1 G4:1 F4:1 F4:1 G4:2",
    "ask": "Only one of these starts like the tune you know. Which notes changed?",
    "answer": "The first is the start of \"Twinkle, Twinkle, Little Star\". In the second, the two A's (6) became F's (4)."
   },
   "sing": "Sing the phrase from memory before you write anything.",
   "drone": "C3",
   "play": "Work out the first phrase of a simple tune, then play it from your numbers.",
   "write": {
    "task": "Write the first example in numbers.",
    "answer": "1 1 5 5 6 6 5",
    "check": "1 1 5 5 6 6 5"
   },
   "card": {
    "front": "What do you find before you write a melody down?",
    "back": "The home note"
   },
   "trap": "Replaying the clip after every note. Listen, remember, then write."
  },
  {
   "id": "w06-1",
   "week": 6,
   "day": 1,
   "title": "Interval size",
   "idea": "An interval is the distance between two notes. Its number comes from counting letter names, including both ends, so C up to E is a third.",
   "background": [
    "An interval is the distance between two notes. You already know two, the half step and the whole step, but music needs names for bigger ones too. Each name has two parts, a number and a type. This lesson is about the number.",
    "Count letters, starting from the first note as one: C, D, E is three, so C to E is a third. It feels odd to count the note you start on, but every musician does it, so it's worth getting used to now. Sharps and flats don't change the count. They change the type, which comes next."
   ],
   "facts": [
    "Sharps and flats never change the number.",
    "C to E and C to Eb are both thirds.",
    "The same letter is a unison, and eight letters make an octave."
   ],
   "hear": {
    "a": "C4:1 D4:1 C4+D4:2",
    "b": "C4:1 E4:1 C4+E4:2",
    "ask": "Which is a second and which is a third?",
    "answer": "The first is a second: C D, two letters. The second is a third: C D E, three letters."
   },
   "sing": "Sing 1-2, then 1-3, over a drone.",
   "drone": "C3",
   "play": "On two neighbouring strings, find a third above C, D and E inside C major.",
   "write": {
    "task": "What number is each: D up to B; F# up to A; G up to C?",
    "answer": "Sixth; third; fourth",
    "check": "sixth third fourth"
   },
   "card": {
    "front": "What size of interval is Eb up to C?",
    "back": "A sixth"
   },
   "trap": "Counting the gap instead of the letters. C to E is a third, not a second."
  },
  {
   "id": "w06-2",
   "week": 6,
   "day": 2,
   "title": "Major and perfect intervals",
   "idea": "Measured from 1 up to each note, a major scale gives only major and perfect intervals. So to name an interval, ask whether the top note is in the major scale of the bottom note.",
   "background": [
    "Two thirds can be different sizes: C to E is four half steps and D to F is three. So the number alone isn't enough, and that's what words like \"major\" and \"perfect\" are for.",
    "There's a shortcut that saves a lot of counting. Take the lower note as 1 of a major scale. If the upper note is in that scale, the interval is either perfect (4th, 5th, octave) or major (2nd, 3rd, 6th, 7th). \"Perfect\" is an old word for the ones that blend most smoothly, not praise."
   ],
   "facts": [
    "Major: 2nd, 3rd, 6th, 7th.",
    "Perfect: unison, 4th, 5th, octave.",
    "Half steps: M2 = 2, M3 = 4, P4 = 5, P5 = 7, M6 = 9, M7 = 11."
   ],
   "hear": {
    "a": "G3:1 B3:1 G3+B3:2",
    "b": "G3:1 D4:1 G3+D4:2",
    "ask": "Which pair blends into something open and hollow?",
    "answer": "The second, a perfect fifth. The first is a major third, which is warmer."
   },
   "sing": "From one note, sing 1 up to each scale note in turn.",
   "drone": "G3",
   "play": "Play each interval above the same G, using your scale shape to find the top note.",
   "write": {
    "task": "Name D up to B, and A up to E.",
    "answer": "Major sixth; perfect fifth",
    "check": "major sixth perfect fifth"
   },
   "card": {
    "front": "Play a major sixth above C.",
    "back": "A"
   },
   "trap": "Counting half steps when the major scale gives the answer faster."
  },
  {
   "id": "w06-3",
   "week": 6,
   "day": 4,
   "title": "Minor intervals",
   "idea": "Make a major interval one half step smaller and it becomes minor. The letters stay the same, so only the sharp or flat changes.",
   "background": [
    "Take a major interval, bring the notes one half step closer, and it becomes minor. \"Minor\" here only means \"the smaller of the two\". The color changes as well, most clearly in thirds: the major one sounds bright and the minor one sounds darker.",
    "Keep the letters fixed while you do it. A minor third above F has to be some kind of A, because F-G-A is three letters. That makes it Ab. The same key on a piano is also called G#, but F to G is only two letters, so that would be a second."
   ],
   "facts": [
    "Minor: 2nd (1), 3rd (3), 6th (8), 7th (10).",
    "Fourths, fifths and octaves are never minor.",
    "Between neighbouring major-scale notes, 3-4 and 7-1 are minor seconds."
   ],
   "hear": {
    "a": "A3:1 C#4:1 A3+C#4:2",
    "b": "A3:1 C4:1 A3+C4:2",
    "ask": "Which third is darker?",
    "answer": "The second, a minor third. It is one half step smaller than the first."
   },
   "sing": "Sing a major third, then lower the top note by a half step.",
   "drone": "A3",
   "play": "Play a major third on every pair of neighbouring strings, then pull the top note back one fret.",
   "write": {
    "task": "Name E up to G, and D up to Bb.",
    "answer": "Minor third; minor sixth",
    "check": "minor third minor sixth"
   },
   "card": {
    "front": "Spell a minor third above F.",
    "back": "Ab"
   },
   "trap": "Writing G# for the minor third above F. That is a second in letters."
  },
  {
   "id": "w07-1",
   "week": 7,
   "day": 1,
   "title": "Fourths, fifths and power chords",
   "idea": "A perfect fifth is 7 half steps and a perfect fourth is 5. A power chord is a root and its fifth, often with the root doubled an octave up.",
   "background": [
    "Fourths and fifths are neither bright nor dark. They sound open and strong, and they're the same size nearly everywhere in the scale. Fifths blend so well that two notes a fifth apart can sound like one thick note.",
    "That's the idea behind the power chord: a note, its fifth, and often the first note again on top. With distortion, most chords turn to mud, but a fifth stays clear. A fourth and a fifth also fit together. Going from A up to E is a fifth, and from E up to the next A is a fourth."
   ],
   "facts": [
    "Written as E5 or A5.",
    "On neighbouring strings a fourth is the same fret and a fifth is two frets up.",
    "Add one fret when you cross from the G to the B string."
   ],
   "hear": {
    "a": "E2:1 B2:1 E2+B2+E3:2",
    "b": "E2:1 A2:1 E2+A2+E3:2",
    "ask": "Which one is settled with the lowest note as the root?",
    "answer": "The first. In a fifth the lower note is the root. In a fourth, the upper note feels like the root."
   },
   "sing": "Sing 1-5-1, then 1-4-1.",
   "drone": "E3",
   "play": "Harmonize a one-string riff in fifths, then move the top note to make fourths.",
   "write": {
    "task": "Name the notes in F5 and Bb5.",
    "answer": "F C; Bb F",
    "check": "F C Bb F"
   },
   "card": {
    "front": "Play a fifth above D, then a fourth above D.",
    "back": "A; G"
   },
   "trap": "Calling a fourth an upside-down power chord without noticing the root has moved to the top."
  },
  {
   "id": "w07-2",
   "week": 7,
   "day": 2,
   "title": "The tritone, augmented and diminished",
   "idea": "A perfect or major interval made a half step bigger is augmented. A perfect or minor one made a half step smaller is diminished. The tritone, 6 half steps, is both an augmented fourth and a diminished fifth.",
   "background": [
    "Between the fourth (5 half steps) and the fifth (7) there is one more distance: 6. It's called the tritone, because it spans three whole steps, and it's the most restless interval in the scale. It has a job: it tells your ear that something is about to resolve.",
    "It has two spellings. F to B is four letters, so it's a fourth made bigger: augmented. B to F is five letters, so it's a fifth made smaller: diminished. By ear they are the same, and the app has one button for both. On paper the letters decide."
   ],
   "facts": [
    "In a major key it sits between 4 and 7.",
    "F to B is an augmented fourth; B to F is a diminished fifth.",
    "It splits the octave exactly in half."
   ],
   "hear": {
    "a": "F3:1 B3:1 F3+B3:2",
    "b": "F3:1 C4:1 F3+C4:2",
    "ask": "Which one is restless?",
    "answer": "The first, a tritone. The second is a perfect fifth, one half step wider, and it rests."
   },
   "sing": "Sing 4, then 7, then resolve 7 up to 1.",
   "drone": "C3",
   "play": "Play a fifth shape, then lower its top note one fret.",
   "write": {
    "task": "Which two notes make the tritone in G major?",
    "answer": "C and F#",
    "anyOrder": true,
    "check": "C F#"
   },
   "card": {
    "front": "Name the interval from B up to F.",
    "back": "Diminished fifth"
   },
   "trap": "Naming it from the sound alone. The letters decide fourth or fifth."
  },
  {
   "id": "w07-3",
   "week": 7,
   "day": 4,
   "title": "Stable and tense intervals",
   "idea": "Some intervals sound settled, called consonant, and others sound tense, called dissonant. Thirds, sixths, fifths and octaves settle; seconds, sevenths and the tritone pull.",
   "background": [
    "Some pairs of notes blend and some rub. The usual words are consonant and dissonant. The rub comes partly from physics: when two sounds nearly line up but not quite, you hear a roughness.",
    "Tension isn't a mistake. Music with only smooth intervals would never go anywhere. Listen for two separate things: how rough an interval is, and which way it wants to move. A tense interval followed by a settled one is the smallest story music can tell."
   ],
   "facts": [
    "The perfect fourth is stable in most rock, and can feel tense when it sits above the bass.",
    "Distortion makes thirds and tense intervals rougher and leaves fifths clean.",
    "Tense is not wrong."
   ],
   "hear": {
    "a": "C4+E4:2 C4+A4:2 C4+G4:2",
    "b": "C4+Db4:2 C4+B4:2 C4+F#4:2",
    "ask": "Which group wants to move somewhere?",
    "answer": "The second. Its intervals are a minor second, a major seventh and a tritone."
   },
   "sing": "Sing against a drone: a fifth, then a second, and feel the difference.",
   "drone": "C3",
   "play": "Play all twelve intervals above one note and sort them from settled to tense.",
   "write": {
    "task": "Sort these: major third, minor second, perfect fifth, major seventh.",
    "answer": "Settled: perfect fifth, major third. Tense: major seventh, minor second"
   },
   "card": {
    "front": "Play the tensest interval you know, then resolve it.",
    "back": "For example F and B moving to E and C"
   },
   "trap": "Ranking intervals as good and bad."
  },
  {
   "id": "w08-1",
   "week": 8,
   "day": 1,
   "title": "Flipping an interval",
   "idea": "Move the bottom note of an interval up an octave and you flip it, which is called inversion. The two sizes add up to 9 and the half steps add up to 12.",
   "background": [
    "Put the lower note of an interval on top instead, an octave up. You have the same two letters but a different distance. A third becomes a sixth, a second becomes a seventh, and a fourth becomes a fifth. Together the two always fill exactly one octave.",
    "This cuts your learning in half. If you know a third by ear and by shape, you know the notes of a sixth too. It also explains why sixths sound sweet like thirds: they are the same pair of notes turned around."
   ],
   "facts": [
    "Major flips to minor, and minor to major.",
    "Perfect stays perfect.",
    "Augmented flips to diminished."
   ],
   "hear": {
    "a": "C4:1 E4:1 C4+E4:2",
    "b": "E4:1 C5:1 E4+C5:2",
    "ask": "Same two letters. Which one is wider?",
    "answer": "The second. E up to C is a sixth. C up to E is a third."
   },
   "sing": "Sing 1 up to 3, then 3 up to 1.",
   "drone": "C3",
   "play": "Play a third, then move its low note up an octave to make a sixth.",
   "write": {
    "task": "What does each become when flipped: major third; perfect fourth; minor seventh?",
    "answer": "Minor sixth; perfect fifth; major second",
    "check": "minor sixth perfect fifth major second"
   },
   "card": {
    "front": "Flip a minor third.",
    "back": "Major sixth"
   },
   "trap": "Adding the sizes to 8. The shared note is counted twice, so it is 9."
  },
  {
   "id": "w08-2",
   "week": 8,
   "day": 2,
   "title": "Intervals larger than an octave",
   "idea": "An interval bigger than an octave keeps the character of its smaller version. Add 7 to the number, so a second becomes a ninth.",
   "background": [
    "Notes more than an octave apart get bigger numbers, but nothing new happens. A tenth is a third with an extra octave in it. It sounds like a third, only with more air between the notes.",
    "Two reasons to know the names. Wide intervals clash less, so a second that sounds harsh can sound rich as a ninth. And chord names use these numbers: when you meet a \"9\" or a \"13\" chord later on, it's counting the same way."
   ],
   "facts": [
    "3rd and 10th, 4th and 11th, 6th and 13th are the same pairs.",
    "Half steps grow by 12.",
    "Chord names use 9, 11 and 13."
   ],
   "hear": {
    "a": "C3+D3:2",
    "b": "C3+D4:2",
    "ask": "Same letters. Which is softer?",
    "answer": "The second. The notes are a ninth apart, so they rub less than a second does."
   },
   "sing": "Sing 1, then 2 in the octave above if you can reach it. If not, sing it low.",
   "drone": "C3",
   "play": "Play a tenth: low E string root and the third above the octave on the G string.",
   "write": {
    "task": "What are the simple versions of a ninth and a thirteenth?",
    "answer": "A second; a sixth",
    "check": "second sixth"
   },
   "card": {
    "front": "How many half steps are in a major tenth?",
    "back": "16"
   },
   "trap": "Adding 8 to the number instead of 7."
  },
  {
   "id": "w08-3",
   "week": 8,
   "day": 4,
   "title": "Steps and leaps in melodies",
   "idea": "A step moves to the next scale note, and a leap skips over at least one. Most melodies step, and use leaps for emphasis.",
   "background": [
    "Look at any tune you know in numbers and you will see mostly neighbours: 3 2 1 2 3. Voices find steps easy, and the ear follows them as one line. A leap stands out, so good melodies save it for a moment that matters.",
    "After a big leap, melodies very often turn round and fill in the gap by step. Once you expect that, writing down a tune by ear gets easier, because you can guess what comes next and then check. The up-and-down outline of a melody is its contour, and it's the first thing people remember."
   ],
   "facts": [
    "After a big leap, melodies often turn back by step.",
    "Leaps that outline a chord are easy to sing.",
    "A line's overall shape is its contour."
   ],
   "hear": {
    "a": "C4:.5 D4:.5 E4:.5 F4:.5 E4:.5 D4:.5 C4:1",
    "b": "C4:.5 G4:.5 F4:.5 E4:.5 D4:.5 E4:.5 C4:1",
    "ask": "Where is the leap, and what happens after it?",
    "answer": "In the second, from C up to G. After the leap the tune turns round and comes down by step."
   },
   "sing": "Sing a phrase of steps, then change one step to a leap.",
   "drone": "C3",
   "play": "Harmonize a short melody in thirds that stay in the key.",
   "write": {
    "task": "Mark the leaps: 1 2 3 5 4 3 1.",
    "answer": "3 to 5, and 3 to 1"
   },
   "card": {
    "front": "Write a phrase with exactly one leap.",
    "back": "Any phrase with one skip and the rest steps"
   },
   "trap": "Harmonizing with major thirds only. Thirds in a key are a mix of major and minor."
  },
  {
   "id": "w10-1",
   "week": 10,
   "day": 1,
   "title": "Major and minor triads",
   "idea": "A triad is three notes made of two stacked thirds: root, third and fifth. A major triad has the major third at the bottom, and a minor triad has the minor third there.",
   "background": [
    "A chord is three or more notes sounding together. The basic kind, a triad, takes a note, skips one letter, takes the next, skips one and takes the next: C E G. The first note is the root and gives the chord its name. The others are the third and the fifth, counted up from the root.",
    "The difference between a bright chord and a dark one is smaller than you'd think: one note, moved by one half step. The root and fifth are the same in both. So when you want to know whether a chord is major or minor, listen for the note in the middle."
   ],
   "facts": [
    "Major is 1 3 5, or 0-4-7 half steps.",
    "Minor is 1 b3 5, or 0-3-7.",
    "Only the third differs, by one half step."
   ],
   "hear": {
    "a": "C4+E4+G4:2 C4:1 E4:1 G4:1 C4+E4+G4:2",
    "b": "C4+Eb4+G4:2 C4:1 Eb4:1 G4:1 C4+Eb4+G4:2",
    "ask": "Listen to the middle note. Which triad is darker?",
    "answer": "The second, C minor. Its middle note is Eb, a half step below the E in C major."
   },
   "sing": "Sing root, third, fifth and back for each one.",
   "drone": "C3",
   "play": "Build a major and a minor triad from five different roots.",
   "write": {
    "task": "Spell A major and F minor.",
    "answer": "A C# E; F Ab C",
    "check": "A C# E F Ab C"
   },
   "card": {
    "front": "Spell Bb minor.",
    "back": "Bb Db F"
   },
   "trap": "Spelling with the wrong letters. A triad always uses every other letter."
  },
  {
   "id": "w10-2",
   "week": 10,
   "day": 2,
   "title": "Diminished and augmented triads",
   "idea": "Stack two minor thirds and you get a diminished triad; stack two major thirds and you get an augmented one. Neither has a perfect fifth, so both sound unsettled.",
   "background": [
    "There are four ways to stack two thirds. Major then minor gives a major triad. Minor then major gives a minor triad. That leaves two: both minor, or both major.",
    "Both minor gives a diminished triad, which is narrow and tense because its outer notes are a tritone apart. Both major gives an augmented one, which floats because every gap is the same size and nothing sounds like the bottom. You will hear these two less often than the others. They usually pass by on the way to somewhere else."
   ],
   "facts": [
    "Diminished is 1 b3 b5, or 0-3-6.",
    "Augmented is 1 3 #5, or 0-4-8.",
    "Symbols: Bdim or B°, Caug or C+."
   ],
   "hear": {
    "a": "B3+D4+F4:2 B3:1 D4:1 F4:1",
    "b": "C4+E4+G#4:2 C4:1 E4:1 G#4:1",
    "ask": "Which one is narrow and tense, and which is wide and dreamy?",
    "answer": "The first is diminished, narrow and tense. The second is augmented, wide and dreamy."
   },
   "sing": "Sing the outer two notes of each. One is a tritone, the other a minor sixth in half steps.",
   "drone": "C3",
   "play": "Play a major triad, raise its fifth, then play a minor triad and lower its fifth.",
   "write": {
    "task": "Spell F# diminished and G augmented.",
    "answer": "F# A C; G B D#",
    "check": "F# A C G B D#"
   },
   "card": {
    "front": "Which triad is made of two minor thirds?",
    "back": "Diminished"
   },
   "trap": "Writing Eb instead of D# in G augmented. The fifth above G must be some kind of D."
  },
  {
   "id": "w10-3",
   "week": 10,
   "day": 4,
   "title": "Triad shapes on three strings",
   "idea": "On the top three strings you can play any triad in three compact positions, depending on which note is lowest. Knowing where the third sits lets you switch major to minor with one finger.",
   "background": [
    "A chord's notes can be stacked in any order. On three neighbouring guitar strings, that gives three small shapes for the same chord at three places on the neck. They are worth learning because they let you change chords without jumping around.",
    "Look for the root in each shape, then the third. Once you can point at the third, you can turn any major shape into a minor one by moving that single finger back a fret. If you play keyboard, do the same thing: C E G, then E G C, then G C E."
   ],
   "facts": [
    "C major, root lowest: frets 5-5-3 on the G, B and high E strings.",
    "Third lowest: 9-8-8. Fifth lowest: 12-13-12, or 0-1-0 an octave down.",
    "To make each minor, lower only the third by one fret."
   ],
   "hear": {
    "a": "C4+E4+G4:1 E4+G4+C5:1 G4+C5+E5:2",
    "b": "C4+Eb4+G4:1 Eb4+G4+C5:1 G4+C5+Eb5:2",
    "ask": "What moves in the second set compared with the first?",
    "answer": "Only the third of the chord. Every E becomes Eb, and C and G stay put."
   },
   "sing": "Sing the lowest note of each shape.",
   "drone": "C3",
   "play": "Play the three C major shapes, then move them all up two frets to make D major.",
   "write": {
    "task": "Which string holds the third in the 5-5-3 shape?",
    "answer": "The B string",
    "check": "B string?"
   },
   "card": {
    "front": "Turn the 5-5-3 shape into C minor.",
    "back": "5-4-3"
   },
   "trap": "Moving the shape without knowing which finger is on the root."
  },
  {
   "id": "w11-1",
   "week": 11,
   "day": 1,
   "title": "A chord on each scale note",
   "idea": "Build a triad on every note of a major scale using only notes from that scale. You always get major, minor, minor, major, major, minor, diminished.",
   "background": [
    "Take the major scale and build a triad on each of its notes, never leaving the scale. Because the gaps in the scale are uneven, the thirds come out in different sizes, so some chords are major, some minor and one diminished.",
    "The order is the same in every major key: major, minor, minor, major, major, minor, diminished. Learn that one line and you know the chords of all 12 keys. It's also why songs in a key tend to use the same handful of chords: those are the ones the scale gives you."
   ],
   "facts": [
    "In C: C Dm Em F G Am B°.",
    "The pattern is the same in every major key.",
    "These seven are called the diatonic chords."
   ],
   "hear": {
    "a": "C4+E4+G4:1 D4+F4+A4:1 E4+G4+B4:1 F4+A4+C5:1 G4+B4+D5:1 A4+C5+E5:1 B4+D5+F5:1 C5+E5+G5:2",
    "b": "C4+E4+G4:1 D4+F#4+A4:1 E4+G#4+B4:1 F4+A4+C5:1 G4+B4+D5:1 A4+C#5+E5:1 B4+D#5+F#5:1 C5+E5+G5:2",
    "ask": "Which one stays inside a single key?",
    "answer": "The first. Every note belongs to C major. The second is made of major chords only, and brings in notes from outside."
   },
   "sing": "Sing the root of each chord as they go by.",
   "drone": "C3",
   "play": "Play the seven chords of G major in order, up and down.",
   "write": {
    "task": "Write the seven chords of D major.",
    "answer": "D Em F#m G A Bm C#°",
    "check": "D Em F#m G A Bm C#°"
   },
   "card": {
    "front": "Which three chords in a major key are major?",
    "back": "The ones on 1, 4 and 5"
   },
   "trap": "Making every chord major. The scale decides the third."
  },
  {
   "id": "w11-2",
   "week": 11,
   "day": 2,
   "title": "Roman numerals",
   "idea": "Roman numerals name chords by their place in the key, so one label works in all twelve keys. Capitals are major, lowercase is minor, and ° marks diminished.",
   "background": [
    "You gave the notes of a scale numbers so that melodies would look the same in every key. Numerals do the same for chords. Roman numerals are used so that chords and single notes don't get mixed up: 4 is a note, IV is a chord built on it.",
    "The case carries information. IV in capitals is a major chord and ii in small letters is a minor one. If someone says a song is \"one, five, six, four\", you can play it in any key they choose."
   ],
   "facts": [
    "Major key: I ii iii IV V vi vii°.",
    "G in the key of C is V, and G in the key of D is IV.",
    "Work out the key before you label anything."
   ],
   "hear": {
    "a": "C4+E4+G4:2 F4+A4+C5:2 G4+B4+D5:2 C4+E4+G4:2",
    "b": "E4+G#4+B4:2 A4+C#5+E5:2 B4+D#5+F#5:2 E4+G#4+B4:2",
    "ask": "Do both follow the same numerals?",
    "answer": "Yes, both are I IV V I. The first is in C and the second is in E."
   },
   "sing": "Say each numeral as its chord plays.",
   "drone": "C3",
   "play": "Play I-IV-V-I in C, G and A from the numerals alone.",
   "write": {
    "task": "Label G D Em C in the key of G.",
    "answer": "I V vi IV",
    "check": "I V vi IV"
   },
   "card": {
    "front": "What is ii in Bb major?",
    "back": "Cm"
   },
   "trap": "Labelling the first chord I because it comes first. Songs can start anywhere."
  },
  {
   "id": "w11-3",
   "week": 11,
   "day": 4,
   "title": "I, IV and V",
   "idea": "The three major chords, I, IV and V, contain every note of the scale between them. That is why so many songs need nothing else.",
   "background": [
    "If you learn only three chords in a key, learn these. Between them they contain every note of the scale, so at least one fits under almost any melody note.",
    "Listen to them as a trip. I is home. IV is stepping outside. V is standing at the front door wanting to go in, because it contains 7, the note that pulls to 1. Thousands of folk, blues, country and rock songs use nothing else."
   ],
   "facts": [
    "I is home, IV moves away, and V pulls back.",
    "V holds 7, the note that leans to 1.",
    "In rock, IV going straight to I is very common."
   ],
   "hear": {
    "a": "C4+E4+G4:2 F4+A4+C5:2 C4+E4+G4:2",
    "b": "C4+E4+G4:2 G3+B3+D4:2 C4+E4+G4:2",
    "ask": "Which middle chord pulls home harder?",
    "answer": "V, in the second. It contains 7, which leans up to home."
   },
   "sing": "Sing the bass notes 1, 4 and 5 under each progression.",
   "drone": "C3",
   "play": "Play I, IV and V in five keys with a steady strum.",
   "write": {
    "task": "Give I, IV and V in E and in F.",
    "answer": "E A B; F Bb C",
    "check": "E A B F Bb C"
   },
   "card": {
    "front": "Which chord in A major is D?",
    "back": "IV"
   },
   "trap": "Hearing IV and V as the same because both are major. Follow the bass."
  },
  {
   "id": "w12-1",
   "week": 12,
   "day": 1,
   "title": "The vi and ii chords",
   "idea": "vi and ii are the two most used minor chords in a major key. vi shares two notes with I, and ii shares two notes with IV, so they can stand in for them.",
   "background": [
    "After the three major chords, the next most common are the minor chords on 6 and 2. Each is close to a major chord you already know. vi shares two of its three notes with I, and ii shares two with IV.",
    "So they can take over from their neighbours and change the mood without changing the direction. Swap I for vi and the song sounds sadder but still rests. Swap IV for ii and it still moves away, a little more softly. This is one of the easiest ways to make a plain progression your own."
   ],
   "facts": [
    "In C, vi is Am and ii is Dm.",
    "vi is the home chord of the relative minor.",
    "ii often goes to V."
   ],
   "hear": {
    "a": "C4+E4+G4:2 A3+C4+E4:2 F3+A3+C4:2 G3+B3+D4:2",
    "b": "C4+E4+G4:2 D4+F4+A4:2 G3+B3+D4:2 C4+E4+G4:2",
    "ask": "Where does the first minor chord come in each one?",
    "answer": "In the first, straight after I: that is vi. In the second also right after I, but it is ii."
   },
   "sing": "Sing the bass: 1 6 4 5, then 1 2 5 1.",
   "drone": "C3",
   "play": "Play a loop using I, vi, IV and V, then swap IV for ii.",
   "write": {
    "task": "Name vi and ii in G major and in E major.",
    "answer": "Em Am; C#m F#m",
    "check": "Em Am C#m F#m"
   },
   "card": {
    "front": "Which chord shares two notes with I and is minor, with its root on 6?",
    "back": "vi"
   },
   "trap": "Hearing vi as home just because it is minor. Check where the loop rests."
  },
  {
   "id": "w12-2",
   "week": 12,
   "day": 2,
   "title": "The iii and vii° chords",
   "idea": "iii is minor and floats between I and V, sharing two notes with each. vii° is diminished, holds the tritone of the key, and wants to move to I.",
   "background": [
    "These two finish the set of seven. iii sits between I and V, sharing two notes with each, so it's hard to pin down. It can sound like a paler version of either.",
    "vii° is the odd one out: the only one in the key that is neither major nor minor. It holds both of the notes that pull hardest, 7 and 4, so it sounds like V with the bottom removed. In rock and pop you rarely meet it as a plain chord, but the pull inside it will matter later."
   ],
   "facts": [
    "In C, iii is Em and vii° is B°.",
    "vii° has the same upper notes as V with a seventh.",
    "Both are less common than the other five."
   ],
   "hear": {
    "a": "C4+E4+G4:2 E4+G4+B4:2 F4+A4+C5:2 G4+B4+D5:2",
    "b": "C4+E4+G4:2 B3+D4+F4:2 C4+E4+G4:2",
    "ask": "Which one has a chord that cannot rest?",
    "answer": "The second. Its middle chord, vii°, is diminished and has to move."
   },
   "sing": "Sing 7 and 4 with the vii° chord, then resolve to 1 and 3.",
   "drone": "C3",
   "play": "Use iii between I and IV, then replace a V with vii°.",
   "write": {
    "task": "Name iii and vii° in A major.",
    "answer": "C#m; G#°",
    "check": "C#m G#°"
   },
   "card": {
    "front": "Spell vii° in G major.",
    "back": "F# A C"
   },
   "trap": "Playing the seventh chord as minor. Its fifth is a half step lower."
  },
  {
   "id": "w12-3",
   "week": 12,
   "day": 4,
   "title": "What power chords leave out",
   "idea": "A power chord has no third, so on its own it is neither major nor minor. The key, the melody or another instrument tells your ear which one to assume.",
   "background": [
    "A power chord isn't quite a chord in the sense you've been using, because the note that says major or minor isn't there. Your ear fills in the blank from whatever it heard recently: the key, the melody, the bass.",
    "That makes power chords flexible, and it also makes them harder to label by ear. Find home first, then the root. A power chord on b6 in a minor key is standing in for the major chord the key has there. In the guitar parts of heavier music, most of the harmony is written this way."
   ],
   "facts": [
    "E5 could be E major or E minor.",
    "Leaving out the third keeps distorted chords clean.",
    "Label power-chord riffs by root and key, such as i5 or bVI5."
   ],
   "hear": {
    "a": "E2+B2+E3:2 E4+G#4+B4:2",
    "b": "E2+B2+E3:2 E4+G4+B4:2",
    "ask": "Which note decides whether the power chord feels major or minor?",
    "answer": "The third, G# or G. The power chord has only the root and fifth, so it fits both."
   },
   "sing": "Hold a power chord and sing first a major third above the root, then a minor one.",
   "drone": "E3",
   "play": "Reduce a power-chord riff you play to Roman numerals.",
   "write": {
    "task": "In E minor, what chord does C5 stand in for?",
    "answer": "C major (bVI)",
    "check": "C major?"
   },
   "card": {
    "front": "Which note is missing from a power chord?",
    "back": "The third"
   },
   "trap": "Labelling every power chord major."
  },
  {
   "id": "w13-1",
   "week": 13,
   "day": 1,
   "title": "Inversions",
   "idea": "A chord is inverted when a note other than its root is the lowest. It keeps its name, but feels lighter or less settled.",
   "background": [
    "So far the root has been at the bottom. Put one of the other notes there and you have an inversion. The chord keeps its name because the notes are the same. What changes is how firmly it stands.",
    "With the root lowest, a chord feels planted. With the third lowest, it feels as if it's on its way somewhere. With the fifth lowest, it feels unsteady. Composers use this to make a bass line move smoothly even when the chords above it jump. \"Inversion\" is the same word you met for intervals, and the same idea: move the bottom note up."
   ],
   "facts": [
    "Third in the bass is first inversion.",
    "Fifth in the bass is second inversion.",
    "In classical notation they are marked 6 and 6/4."
   ],
   "hear": {
    "a": "C3+G3+E4:2 F3+A3+C4:2",
    "b": "E3+G3+C4:2 F3+A3+C4:2",
    "ask": "Which first chord leads into the second one more smoothly?",
    "answer": "The second. With E in the bass, the lowest note only has to climb a half step to F."
   },
   "sing": "Sing the lowest note, then find and sing the root.",
   "drone": "C3",
   "play": "Play G major with G, then B, then D as its lowest note.",
   "write": {
    "task": "What are the bass notes of D major in root position, first and second inversion?",
    "answer": "D; F#; A",
    "check": "D F# A"
   },
   "card": {
    "front": "Which note is lowest in first-inversion F major?",
    "back": "A"
   },
   "trap": "Naming the chord after its bass note without checking the other notes."
  },
  {
   "id": "w13-2",
   "week": 13,
   "day": 2,
   "title": "Slash chords",
   "idea": "A slash chord names a chord and its bass note, in that order: C/E means C major with E lowest. The bass can be a chord note or something else.",
   "background": [
    "Chord charts need a way to say \"this chord, but with that note at the bottom\", and a slash does it. The part before the slash is the chord. The part after it is a single note for the bass, not another chord.",
    "If the bass note belongs to the chord, it's an inversion. If it doesn't, it adds a new color underneath. When you play with other people, the bass player usually takes the note after the slash and the guitarist can play the plain chord."
   ],
   "facts": [
    "C/E and C/G are inversions.",
    "D/C puts a note outside the D triad in the bass.",
    "Read it as \"C over E\"."
   ],
   "hear": {
    "a": "C3+E4+G4+C5:2 B2+D4+G4+B4:2 A2+C4+E4+A4:2",
    "b": "C3+E4+G4+C5:2 G2+D4+G4+B4:2 A2+C4+E4+A4:2",
    "ask": "Which bass line walks down by step?",
    "answer": "The first: C B A. In the second the bass jumps down to G and back up."
   },
   "sing": "Sing the bass line of the first one: 1 7 6.",
   "drone": "C3",
   "play": "Play C, G/B, Am and listen to the bass.",
   "write": {
    "task": "Write D major with its third in the bass as a slash chord.",
    "answer": "D/F#",
    "check": "D/F#"
   },
   "card": {
    "front": "Which note is lowest in Am/G?",
    "back": "G"
   },
   "trap": "Reading the slash as \"or\"."
  },
  {
   "id": "w13-3",
   "week": 13,
   "day": 4,
   "title": "Bass line versus chord root",
   "idea": "The bass line is the lowest sounding melody, and it does not have to follow the roots. Hearing the bass first, then the chord above it, is the most reliable way to work out harmony.",
   "background": [
    "Ask people how they work out chords by ear and most will say they listen to the bass. It's the easiest part to follow, and usually it plays the root. But not always, and that's where it's easy to go wrong.",
    "So treat the bass note as a clue with two or three possible answers. A bass on 5 is most likely V, but it might be I with its fifth at the bottom. Hear the bass, list the likely chords, then listen above it to choose. This two-step habit works on nearly any song."
   ],
   "facts": [
    "A bass on 3 often means I with its third lowest.",
    "A bass on 7 often means V with its third lowest.",
    "In rock and pop most chords still have the root lowest."
   ],
   "hear": {
    "a": "C3+E4+G4:2 G3+D4+B4:2 A3+E4+C5:2 F3+C4+A4:2",
    "b": "C3+E4+G4:2 B2+D4+G4:2 A2+E4+C5:2 F2+C4+A4:2",
    "ask": "Same chords. In which one does the bass fall smoothly?",
    "answer": "In the second: C B A, then down to F. In the first the bass plays every root, so it jumps."
   },
   "sing": "Hum only the bass from start to finish.",
   "drone": "C3",
   "play": "Rewrite a four-chord loop so the bass moves mostly by step.",
   "write": {
    "task": "The bass goes 1 7 6 5 under I, V, vi and I. Which chords are inverted?",
    "answer": "V (third lowest) and the last I (fifth lowest)"
   },
   "card": {
    "front": "Bass on 3 in a major key: name two likely chords.",
    "back": "I with its third lowest, or iii"
   },
   "trap": "Assuming the bass note is always the chord's name."
  },
  {
   "id": "w14-1",
   "week": 14,
   "day": 1,
   "title": "Natural minor, relative and parallel",
   "idea": "Natural minor is the major scale with 3, 6 and 7 lowered by a half step. A minor key shares all its notes with one major key, its relative, and shares only its home note with another, its parallel.",
   "background": [
    "Major keys sound bright partly because their third, sixth and seventh are high. Lower all three by a half step and you get the minor scale, which is darker. In numbers they are written b3, b6 and b7: compared with major, these notes are lower.",
    "Every minor scale has two close relations. One is the major scale with the same home (C minor and C major), called parallel. The other is the major scale with the same notes but a different home (C minor and Eb major), called relative. The second pair looks the same on paper, so the only way to tell them apart is to hear which note feels like rest."
   ],
   "facts": [
    "Natural minor: 1 2 b3 4 5 b6 b7.",
    "The relative minor starts on 6 of the major key: C major and A minor.",
    "The parallel minor starts on the same note: C major and C minor."
   ],
   "hear": {
    "a": "A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 F4:.5 G4:.5 A4:1",
    "b": "A3:.5 B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 G#4:.5 A4:1",
    "ask": "Same home note. Which three notes changed?",
    "answer": "The third, sixth and seventh notes. In minor each one is a half step lower."
   },
   "sing": "Sing 1 2 b3 4 5 over a drone, then swap in the major 3.",
   "drone": "A3",
   "play": "Turn a major riff into minor by lowering its 3rds, 6ths and 7ths.",
   "write": {
    "task": "Write C minor, and name the relative minor of G major.",
    "answer": "C D Eb F G Ab Bb; E minor",
    "check": "C D Eb F G Ab Bb E|Em minor?"
   },
   "card": {
    "front": "Which major key is relative to D minor?",
    "back": "F major"
   },
   "trap": "Calling the relative minor \"the same key\". Home moved, so every number changed."
  },
  {
   "id": "w14-2",
   "week": 14,
   "day": 2,
   "title": "Chords in a minor key",
   "idea": "Building triads on natural minor gives i, ii°, bIII, iv, v, bVI and bVII. The three major chords, bIII, bVI and bVII, carry a lot of rock and metal.",
   "background": [
    "Do for minor what you did for major: build a chord on each note of the scale. You get different types in different places. Now i, iv and v are minor, and the major chords are on b3, b6 and b7.",
    "The flat signs in bVI and bVII say where the chord sits compared with the major scale, not that the chord is \"flat\". Some books leave them out in minor keys. This course always writes them, so that bVII means the same place whichever kind of key you are in."
   ],
   "facts": [
    "In A minor: Am B° C Dm Em F G.",
    "The flats count from the parallel major scale.",
    "bVI-bVII-i is a common way home."
   ],
   "hear": {
    "a": "A3+C4+E4:2 F3+A3+C4:2 G3+B3+D4:2 A3+C4+E4:2",
    "b": "A3+C4+E4:2 D4+F4+A4:2 E4+G4+B4:2 A3+C4+E4:2",
    "ask": "Which one climbs back home by step?",
    "answer": "The first. Its chords go up F, G, A: bVI, bVII, i."
   },
   "sing": "Sing the bass of the first one: 1 b6 b7 1.",
   "drone": "A3",
   "play": "Play i-bVI-bVII-i in E minor and in A minor.",
   "write": {
    "task": "Write the seven chords of E minor.",
    "answer": "Em F#° G Am Bm C D",
    "check": "Em F#° G Am Bm C D"
   },
   "card": {
    "front": "What is bVI in D minor?",
    "back": "Bb"
   },
   "trap": "Dropping the flat sign from bVI. This course always writes it."
  },
  {
   "id": "w14-3",
   "week": 14,
   "day": 4,
   "title": "Harmonic minor and the major V chord",
   "idea": "Raise 7 in a minor scale by a half step and you get harmonic minor. That raised note turns the v chord major, so it pulls home as strongly as in a major key.",
   "background": [
    "Natural minor has one weakness. Its seventh is a whole step below home, so it doesn't pull, and the chord on 5 is minor and pulls only a little. Composers wanted a stronger way home, so they raised that one note.",
    "The scale you get is called harmonic minor, because it was made for the sake of the harmony, the chords. It leaves an unusually wide gap between b6 and 7, which gives it a dramatic sound. Real songs use both versions of the seventh, often in the same verse: b7 for color, 7 when they want to go home."
   ],
   "facts": [
    "Harmonic minor: 1 2 b3 4 5 b6 7.",
    "The gap from b6 to 7 is three half steps.",
    "In A minor, V is E major, with G#."
   ],
   "hear": {
    "a": "A3+C4+E4:2 E3+G#3+B3:2 A3+C4+E4:2",
    "b": "A3+C4+E4:2 E3+G3+B3:2 A3+C4+E4:2",
    "ask": "Which middle chord pulls home harder?",
    "answer": "The first. The G# in E major is a half step below home. The plain G in E minor is a whole step away."
   },
   "sing": "Sing 5 b6 7 1 slowly.",
   "drone": "A3",
   "play": "Play harmonic minor over a drone, slowing down across the wide gap.",
   "write": {
    "task": "Spell V in D minor and in E minor.",
    "answer": "A C# E; B D# F#",
    "check": "A C# E B D# F#"
   },
   "card": {
    "front": "Which note of natural minor changes to make harmonic minor?",
    "back": "7 goes up a half step"
   },
   "trap": "Raising 7 everywhere. Most minor songs mix b7 and 7."
  },
  {
   "id": "w15-1",
   "week": 15,
   "day": 1,
   "title": "Melodic minor",
   "idea": "Melodic minor raises both 6 and 7, which removes the wide gap in harmonic minor. In classical practice it is used going up, with natural minor coming down.",
   "background": [
    "Harmonic minor fixed the chords but left that wide gap, which is awkward to sing. Raise the 6 as well and the gap goes away. The result is made for melodies, so it's called melodic minor.",
    "You now have three minor scales, but don't think of them as three separate things. The first five notes are the same in all of them: 1 2 b3 4 5. Only 6 and 7 move, and each can be high or low. When you hear minor music, listen near the top of the scale to find out which version is in use."
   ],
   "facts": [
    "Rising: 1 2 b3 4 5 6 7.",
    "It is a major scale with a lowered 3.",
    "Jazz uses the raised form in both directions."
   ],
   "hear": {
    "a": "A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 F#4:.5 G#4:.5 A4:1",
    "b": "A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 F4:.5 G#4:.5 A4:1",
    "ask": "Which one has the wide gap near the top?",
    "answer": "The second, harmonic minor. F up to G# is three half steps. The first is melodic minor, which closes that gap."
   },
   "sing": "Sing 5 6 7 1 with a minor 3 fresh in your ear.",
   "drone": "A3",
   "play": "Play all three minor scales from the same root.",
   "write": {
    "task": "Write C melodic minor rising.",
    "answer": "C D Eb F G A B",
    "check": "C D Eb F G A B"
   },
   "card": {
    "front": "Which two notes differ between natural and rising melodic minor?",
    "back": "6 and 7"
   },
   "trap": "Mixing it up with Dorian, which raises only 6."
  },
  {
   "id": "w15-2",
   "week": 15,
   "day": 2,
   "title": "Major and minor pentatonic",
   "idea": "Pentatonic scales have five notes, made by leaving out the ones that create half steps. That is why almost anything you play with them sounds settled.",
   "background": [
    "Take out the two notes that make half steps and five are left. With no half steps, nothing pulls hard and nothing clashes badly, so these scales are very forgiving. Folk music all over the world uses them.",
    "The minor one is the backbone of blues and rock guitar solos. It's the natural place to start making things up, because you can choose almost any note at any time and concentrate on rhythm and phrasing. The major and minor versions share notes just as relative keys do. Which one you hear depends on where home is."
   ],
   "facts": [
    "Major pentatonic: 1 2 3 5 6.",
    "Minor pentatonic: 1 b3 4 5 b7.",
    "A minor and C major pentatonic have the same five notes."
   ],
   "hear": {
    "a": "C4:.5 D4:.5 E4:.5 G4:.5 A4:.5 C5:1",
    "b": "A3:.5 C4:.5 D4:.5 E4:.5 G4:.5 A4:1",
    "ask": "Same notes. Which one feels at home on A?",
    "answer": "The second, A minor pentatonic. The first has the same notes but starts and ends on C."
   },
   "sing": "Sing minor pentatonic up and down over a drone.",
   "drone": "A3",
   "play": "Improvise for two minutes using only the five notes of E minor pentatonic.",
   "write": {
    "task": "Which two notes does major pentatonic leave out of the major scale?",
    "answer": "4 and 7",
    "anyOrder": true,
    "check": "4 7"
   },
   "card": {
    "front": "Write G minor pentatonic.",
    "back": "G Bb C D F"
   },
   "trap": "Running the scale up and down. Leave gaps and repeat short ideas."
  },
  {
   "id": "w15-3",
   "week": 15,
   "day": 4,
   "title": "The blues scale",
   "idea": "The blues scale is minor pentatonic with one extra note, b5, between 4 and 5. It works best as a passing note rather than a place to stop.",
   "background": [
    "Blues players have always bent notes and slid between them, landing on pitches that a piano doesn't have. The blues scale is a tidy way to write some of that down: minor pentatonic with one extra note squeezed in between 4 and 5.",
    "That note, b5, is a tritone from home and very tense. It's for passing through on the way to 4 or 5. The other blues sound is playing the minor b3 over a major chord. By the rules it should clash, and it does, and that rub is the sound of the blues."
   ],
   "facts": [
    "1 b3 4 b5 5 b7.",
    "In A: A C D Eb E G.",
    "Blues often plays it over major chords, so b3 and 3 rub together on purpose."
   ],
   "hear": {
    "a": "A3:.5 C4:.5 D4:.5 Eb4:.5 E4:.5 G4:.5 A4:1",
    "b": "A3:.5 C4:.5 D4:.5 E4:.5 G4:.5 A4:1",
    "ask": "Where is the added note?",
    "answer": "Between D and E in the first: Eb, which is b5."
   },
   "sing": "Sing 4 b5 5 and back.",
   "drone": "A3",
   "play": "Bend or slide from 4 to 5, and hear b5 on the way.",
   "write": {
    "task": "Write E blues.",
    "answer": "E G A Bb B D",
    "check": "E G A Bb B D"
   },
   "card": {
    "front": "Which note turns minor pentatonic into blues?",
    "back": "b5"
   },
   "trap": "Holding the b5 for a long time."
  },
  {
   "id": "w16-1",
   "week": 16,
   "day": 1,
   "title": "Dorian and Phrygian",
   "idea": "Both are minor scales with one note changed. Dorian raises 6, which brightens it, and Phrygian lowers 2, which darkens it.",
   "background": [
    "A mode is a scale with its own home and its own mood. The simplest way to know one is to compare it with the major or minor you already have and find the single note that differs. That note is the one to listen for, and the one to lean on when you play.",
    "Dorian is minor with a brighter 6. You will hear it in folk, funk and a lot of jazz. Phrygian is minor with a lowered 2, a half step above home, which gives it a dark, heavy pull. It is common in flamenco and metal."
   ],
   "facts": [
    "Dorian: 1 2 b3 4 5 6 b7.",
    "Phrygian: 1 b2 b3 4 5 b6 b7.",
    "Their telling notes are 6 and b2."
   ],
   "hear": {
    "a": "E3:.5 F#3:.5 G3:.5 A3:.5 B3:.5 C#4:.5 D4:.5 E4:1",
    "b": "E3:.5 F3:.5 G3:.5 A3:.5 B3:.5 C4:.5 D4:.5 E4:1",
    "ask": "Which one is tense right from its second note?",
    "answer": "The second, Phrygian. Its second note is only a half step above home."
   },
   "sing": "Over a drone, sing 1 b2 1, then 5 6 5.",
   "drone": "E3",
   "play": "Play both over a low E drone, returning often to the telling note.",
   "write": {
    "task": "Write D Dorian and E Phrygian.",
    "answer": "D E F G A B C; E F G A B C D",
    "check": "D E F G A B C E F G A B C D"
   },
   "card": {
    "front": "Which note makes a minor scale Dorian?",
    "back": "A natural 6"
   },
   "trap": "Learning modes only as \"the major scale from another note\". Hear them from their own 1."
  },
  {
   "id": "w16-2",
   "week": 16,
   "day": 2,
   "title": "Mixolydian and its bVII chord",
   "idea": "Mixolydian is a major scale with a lowered 7. That note makes a major chord on b7, and I-bVII-IV is one of rock's most familiar sounds.",
   "background": [
    "This is the major scale with its 7 lowered, so the half step that pulled up to home has gone. What's left is major but relaxed, a little rough. Much of classic rock lives here.",
    "The easiest sign of it is a chord. In plain major there's no major chord a whole step below home, and in Mixolydian there is: bVII. If you hear a big major chord sliding up a whole step into home, you are very likely in Mixolydian."
   ],
   "facts": [
    "Mixolydian: 1 2 3 4 5 6 b7.",
    "Its telling note is b7.",
    "In D: D C G is I-bVII-IV."
   ],
   "hear": {
    "a": "D4+F#4+A4:2 C4+E4+G4:2 G3+B3+D4:2 D4+F#4+A4:2",
    "b": "D4+F#4+A4:2 A3+C#4+E4:2 G3+B3+D4:2 D4+F#4+A4:2",
    "ask": "Which second chord comes from outside D major?",
    "answer": "C major, in the first. Its C isn't in D major. That chord is bVII, the sign of Mixolydian."
   },
   "sing": "Sing 1 b7 6 5 over a drone.",
   "drone": "D3",
   "play": "Play Mixolydian over a low E drone, then the chords E, D, A.",
   "write": {
    "task": "Write G Mixolydian.",
    "answer": "G A B C D E F",
    "check": "G A B C D E F"
   },
   "card": {
    "front": "What is bVII in A?",
    "back": "G major"
   },
   "trap": "Hearing D C G as V-IV-I in G. Check which chord feels like home."
  },
  {
   "id": "w16-3",
   "week": 16,
   "day": 4,
   "title": "Lydian",
   "idea": "Lydian is a major scale with a raised 4. The raised note removes the pull down to 3, so the scale seems to float.",
   "background": [
    "Lydian is the major scale with its 4 raised. In plain major, 4 leans down to 3. Raise it and that pull disappears, so the scale sounds bright and weightless. Film composers use it for wonder and flying.",
    "Here is a way to keep the modes in order, from bright to dark: Lydian, major, Mixolydian, Dorian, natural minor, Phrygian. Each step along that line lowers one more note. You don't need to memorize every scale separately if you remember which note changes next."
   ],
   "facts": [
    "Lydian: 1 2 3 #4 5 6 7.",
    "Its telling note is #4.",
    "It makes the chord on 2 major."
   ],
   "hear": {
    "a": "F3:.5 G3:.5 A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 F4:1",
    "b": "F3:.5 G3:.5 A3:.5 Bb3:.5 C4:.5 D4:.5 E4:.5 F4:1",
    "ask": "Which fourth note refuses to fall?",
    "answer": "The B in the first, which is #4. In the second, Bb leans down to A."
   },
   "sing": "Over a drone, sing 3 #4 5.",
   "drone": "F3",
   "play": "Record one riff in natural minor, Dorian, Phrygian and Mixolydian with the same rhythm.",
   "write": {
    "task": "Write C Lydian.",
    "answer": "C D E F# G A B",
    "check": "C D E F# G A B"
   },
   "card": {
    "front": "Which note makes a major scale Lydian?",
    "back": "#4"
   },
   "trap": "Letting a V chord in. It can pull the ear back to ordinary major."
  },
  {
   "id": "w17-1",
   "week": 17,
   "day": 1,
   "title": "Home, away and tension",
   "idea": "Chords in a key do one of three jobs: rest at home, move away, or build tension that wants home. This job is called the chord's function.",
   "background": [
    "You can name the chords in a key. Now the question is what they do. Most progressions tell the same short story: start at home, go somewhere, build up a need to return, return. Each chord plays one of those parts.",
    "Chords that share two notes usually share a job, which is why vi can stand in for I and ii can stand in for IV. Thinking in jobs makes songs easier to hear, because you can feel \"away\" before you know which chord it was. It also makes them easier to write, because you can swap chords within a job."
   ],
   "facts": [
    "Home (tonic): I and vi.",
    "Away (subdominant): IV and ii.",
    "Tension (dominant): V and vii°. iii can act as home or tension."
   ],
   "hear": {
    "a": "C4+E4+G4:2 F3+A3+C4:2 G3+B3+D4:2 C4+E4+G4:2",
    "b": "C4+E4+G4:2 D4+F4+A4:2 B3+D4+F4:2 C4+E4+G4:2",
    "ask": "Different chords. Is the journey the same?",
    "answer": "Yes: home, away, tension, home. ii does the job of IV, and vii° does the job of V."
   },
   "sing": "Say \"home\", \"away\" or \"tension\" as each chord plays.",
   "drone": "C3",
   "play": "Write four chords that go home, away, tension, home. Then swap each one for another with the same job.",
   "write": {
    "task": "Give the job of each chord in C: Am, F, G, Dm.",
    "answer": "Home; away; tension; away",
    "check": "home away tension away"
   },
   "card": {
    "front": "Which two chords can replace V as tension or IV as away?",
    "back": "vii° for V, ii for IV"
   },
   "trap": "Treating function as a rule. Rock often goes V to IV."
  },
  {
   "id": "w17-2",
   "week": 17,
   "day": 2,
   "title": "Endings that close",
   "idea": "A cadence is how a phrase ends. V to I is the strongest close, called authentic, and IV to I is a softer one, called plagal.",
   "background": [
    "Music has punctuation. A cadence is the last couple of chords of a phrase, and it tells you whether the thought is finished. The word comes from Latin for falling, as a voice falls at the end of a sentence.",
    "V to I closes firmly, because 7 rises to 1 while the bass drops home. IV to I closes more gently, since IV already contains the home note and only the other two notes move. You may know the second from the \"amen\" at the end of hymns, and rock uses it all the time."
   ],
   "facts": [
    "V to I works because 7 rises to 1.",
    "IV to I is the \"amen\" ending.",
    "A melody that lands on 1 makes either one feel more final."
   ],
   "hear": {
    "a": "F3+A3+C4:2 G3+B3+D4:2 C4+E4+G4:4",
    "b": "G3+B3+D4:2 F3+A3+C4:2 C4+E4+G4:4",
    "ask": "Which one snaps shut, and which settles gently?",
    "answer": "The first snaps shut: V to I. The second settles gently: IV to I."
   },
   "sing": "Sing 7 to 1 over the first and 4 to 3 over the second.",
   "drone": "C3",
   "play": "End the same phrase with V-I, then with IV-I.",
   "write": {
    "task": "Write both closing cadences in D.",
    "answer": "A to D; G to D",
    "check": "A|A7 D G D"
   },
   "card": {
    "front": "What is the name of a IV to I ending?",
    "back": "Plagal"
   },
   "trap": "Listening only to the last chord. The one before it makes the difference."
  },
  {
   "id": "w17-3",
   "week": 17,
   "day": 4,
   "title": "Endings that stay open or surprise",
   "idea": "Stopping on V leaves a phrase open, like a question; this is a half cadence. Going from V to vi instead of I is a surprise, called a deceptive cadence.",
   "background": [
    "A phrase can also end without closing. Stop on V and everything hangs, waiting for the next line. That's useful in the middle of a verse, where you want the listener to stay for the answer.",
    "Or set up a firm ending and then dodge it: V, and then vi instead of I. The ear gets two of the three notes it expected and one it didn't. That is the deceptive cadence, and songwriters use it to buy time before the real ending."
   ],
   "facts": [
    "A half cadence ends on V.",
    "Deceptive works because vi shares two notes with I.",
    "In minor, V to bVI does the same job."
   ],
   "hear": {
    "a": "C4+E4+G4:2 F3+A3+C4:2 G3+B3+D4:4",
    "b": "F3+A3+C4:2 G3+B3+D4:2 A3+C4+E4:4",
    "ask": "Which one stops mid-sentence, and which takes a wrong turn?",
    "answer": "The first stops on V, mid-sentence. The second goes from V to vi, the wrong turn."
   },
   "sing": "Hum the home note after each. How far from it did the phrase stop?",
   "drone": "C3",
   "play": "Write four different endings for one phrase: authentic, plagal, half and deceptive.",
   "write": {
    "task": "In G major, what does a deceptive cadence land on?",
    "answer": "Em",
    "check": "Em"
   },
   "card": {
    "front": "Name the cadence: IV, then a stop on V.",
    "back": "Half cadence"
   },
   "trap": "Calling any minor ending deceptive. It must come from V."
  },
  {
   "id": "w18-1",
   "week": 18,
   "day": 1,
   "title": "I-V-vi-IV and its rotations",
   "idea": "This four-chord loop appears in a huge number of songs. Starting it from a different chord gives a different mood from the same four chords.",
   "background": [
    "Many songs are one short loop from start to finish, and a few loops turn up again and again. This one visits every job, home, tension and away, without ever closing completely, so it can go round for ever.",
    "Because it's a circle, a song can enter it anywhere. Start on vi and the same four chords sound sad. Start on IV and they sound restless. When you recognize a loop, still check which chord it starts on, and which one feels like home."
   ],
   "facts": [
    "In C: C G Am F.",
    "vi-IV-I-V is the common minor-leaning rotation.",
    "The bass goes 1 5 6 4."
   ],
   "hear": {
    "a": "C3+E4+G4:2 G2+D4+B4:2 A2+C4+E4:2 F2+C4+A4:2",
    "b": "A2+C4+E4:2 F2+C4+A4:2 C3+E4+G4:2 G2+D4+B4:2",
    "ask": "Same chords. Where does each loop start?",
    "answer": "The first starts on I, C major. The second starts on vi, A minor, and sounds sadder."
   },
   "sing": "Sing the bass in numbers: 1 5 6 4, then 6 4 1 5.",
   "drone": "C3",
   "play": "Play both rotations in four keys.",
   "write": {
    "task": "Write I-V-vi-IV in D and in E.",
    "answer": "D A Bm G; E B C#m A",
    "check": "D A Bm G E B C#m A"
   },
   "card": {
    "front": "Name vi-IV-I-V in G.",
    "back": "Em C G D"
   },
   "trap": "Assuming the first chord is I."
  },
  {
   "id": "w18-2",
   "week": 18,
   "day": 2,
   "title": "Twelve-bar blues",
   "idea": "The twelve-bar blues is a fixed form using I, IV and V: four bars of I, two of IV, two of I, then V, IV, I and a last bar that leads back.",
   "background": [
    "The blues gave popular music one of its most used forms: twelve bars, three lines of four. The first line states something at home. The second goes to IV and comes back. The third goes to V and finds its way home. The words often do the same: a line, the line again, and an answer.",
    "Its chords break a rule you learned. All three are usually dominant sevenths, a type that in classical harmony belongs only on V. In blues they are at rest just as they are. Once you know the form, you can sit in with musicians you've never met."
   ],
   "facts": [
    "Bars: I I I I | IV IV I I | V IV I V.",
    "All three chords are usually dominant sevenths.",
    "Some versions use IV in bar 2."
   ],
   "hear": {
    "a": "A2+E3:1 A2+F#3:1 D3+A3:1 D3+B3:1 A2+E3:1 A2+F#3:1",
    "b": "A2+E3:1 A2+F#3:1 E3+B3:1 E3+C#4:1 A2+E3:1 A2+F#3:1",
    "ask": "Does the first change go to IV or to V?",
    "answer": "In the first it goes to IV, D. In the second it goes to V, E. A real twelve-bar blues goes to IV first."
   },
   "sing": "Sing the root of each bar for all twelve bars.",
   "drone": "A3",
   "play": "Play a twelve-bar shuffle in A, then in E.",
   "write": {
    "task": "Which chords do you need for a blues in E?",
    "answer": "E A B",
    "check": "E|E7 A|A7 B|B7"
   },
   "card": {
    "front": "What chord is in bar 9 of a twelve-bar blues?",
    "back": "V"
   },
   "trap": "Losing count in bars 7 and 8. Count bars out loud."
  },
  {
   "id": "w18-3",
   "week": 18,
   "day": 4,
   "title": "Minor loops",
   "idea": "Minor-key songs lean on loops such as i-bVI-bVII and i-bVII-bVI-V. They use the major chords of the minor key to move without losing the dark home chord.",
   "background": [
    "Minor-key loops tend to use the major chords the key contains, bVI, bVII and bIII, to keep the music strong while home stays dark. The step up from bVI to bVII to i sounds like climbing a staircase, and you will hear it across rock and metal.",
    "The one that steps down, i bVII bVI V, is centuries older. It's often called the Andalusian cadence, after the south of Spain, and it's a cornerstone of flamenco. In both, the bass line moves by step, so following the bass will give you the chords."
   ],
   "facts": [
    "i-bVI-bVII in E minor: Em C D.",
    "i-bVII-bVI-V in A minor: Am G F E.",
    "i-bVI-bIII-bVII is the same four chords as vi-IV-I-V."
   ],
   "hear": {
    "a": "E3+G3+B3:2 C3+E3+G3:2 D3+F#3+A3:2 E3+G3+B3:2",
    "b": "A3+C4+E4:2 G3+B3+D4:2 F3+A3+C4:2 E3+G#3+B3:2",
    "ask": "Which bass line steps down each time?",
    "answer": "The second: A G F E. The first jumps down to C, then climbs back up."
   },
   "sing": "Sing both bass lines: 1 b6 b7 1, then 1 b7 b6 5.",
   "drone": "E3",
   "play": "Play three minor loops in four keys.",
   "write": {
    "task": "Write i-bVI-bIII-bVII in B minor.",
    "answer": "Bm G D A",
    "check": "Bm G D A"
   },
   "card": {
    "front": "Name i-bVII-bVI-V in D minor.",
    "back": "Dm C Bb A"
   },
   "trap": "Writing plain VI and VII and losing track of the flats."
  },
  {
   "id": "w19-1",
   "week": 19,
   "day": 1,
   "title": "Shared notes and smooth moves",
   "idea": "Voice leading means moving each note of a chord to the nearest note of the next one. Keep shared notes where they are and move the rest by step.",
   "background": [
    "Up to now chords have been blocks. Now think of them as three or four people singing at once. When the chord changes, each singer has to go somewhere, and it sounds best when nobody jumps further than they need to.",
    "That's all voice leading is. Keep the notes the two chords share. Move the rest to the closest note of the new chord. On guitar and piano it's also the laziest option for your hands. The top line matters most, because the ear hears the highest note as a melody whether you meant one or not."
   ],
   "facts": [
    "Chords a third apart share two notes.",
    "Chords a fourth or fifth apart share one.",
    "Neighbouring chords in a scale share none."
   ],
   "hear": {
    "a": "C4+E4+G4:2 C4+F4+A4:2 B3+D4+G4:2 C4+E4+G4:2",
    "b": "C4+E4+G4:2 F4+A4+C5:2 G4+B4+D5:2 C4+E4+G4:2",
    "ask": "Same chords. Which one sounds like three singers?",
    "answer": "The first. Each voice stays or moves to the nearest note. In the second the whole hand jumps."
   },
   "sing": "Sing the top note of each chord, then the middle one.",
   "drone": "C3",
   "play": "Play a four-chord loop with triads that all sit inside three frets.",
   "write": {
    "task": "Which note do C major and F major share?",
    "answer": "C",
    "check": "C"
   },
   "card": {
    "front": "What do you do with a shared note between two chords?",
    "back": "Keep it in the same place"
   },
   "trap": "Moving the whole shape because the root moved."
  },
  {
   "id": "w19-2",
   "week": 19,
   "day": 2,
   "title": "Lines moving in opposite directions",
   "idea": "Two lines can move the same way, in opposite ways, or one can hold while the other moves. Opposite motion, called contrary, keeps both lines clear to the ear.",
   "background": [
    "With two lines, the melody and the bass, what matters is how they move against each other. If they go up and down together, they start to sound like one line. If one rises while the other falls, you hear two people having a conversation.",
    "You don't need to force it all the time. A good mix is best, with opposite motion at the moments you want to stand out. Try listening for it in songs you know: a bass line that walks down under a rising melody is one of the most reliable ways to make a chorus lift."
   ],
   "facts": [
    "Similar: same direction.",
    "Contrary: opposite directions.",
    "Oblique: one line holds. Parallel: same direction by the same interval size."
   ],
   "hear": {
    "a": "C3+E4:1 D3+D4:1 E3+C4:2",
    "b": "C3+E4:1 D3+F4:1 E3+G4:2",
    "ask": "In which one do the two lines approach each other?",
    "answer": "The first. The top line goes down while the bass goes up. In the second they rise together."
   },
   "sing": "Sing the top line while the bass plays, then swap.",
   "drone": "C3",
   "play": "Write a bass line that falls while the melody rises.",
   "write": {
    "task": "A melody goes 3 4 5. Write a contrary bass starting on 1 an octave below.",
    "answer": "For example 1 7 6"
   },
   "card": {
    "front": "What is oblique motion?",
    "back": "One line holds while the other moves"
   },
   "trap": "Listening only to the melody. Follow the bass on a second listen."
  },
  {
   "id": "w19-3",
   "week": 19,
   "day": 4,
   "title": "Parallel fifths",
   "idea": "Two voices that move together a fifth apart fuse into one thick line. Classical writing avoids that to keep its voices independent, and power-chord riffs depend on it.",
   "background": [
    "You learned that a fifth blends into almost one sound. Two voices moving together a fifth apart therefore stop sounding like two voices. In choir music, where each part is meant to be heard, that was considered a fault, and textbooks still teach you to avoid it.",
    "In a rock riff, one thick line is just what you want. So this isn't a rule about what sounds good. It's a rule about one style with one goal. It's worth remembering when you read any theory rule: ask what it was for."
   ],
   "facts": [
    "Every sliding power-chord riff is parallel fifths.",
    "It is a choice of style, not an error of sound.",
    "Classical exercises also avoid parallel octaves."
   ],
   "hear": {
    "a": "E2+B2:1 G2+D3:1 A2+E3:2",
    "b": "B2+G3:1 B2+G3:1 C3+E3:2",
    "ask": "Which one sounds like a single thick line?",
    "answer": "The first. Both voices move together a fifth apart, so they merge."
   },
   "sing": "Sing the root, then the fifth, of a moving power chord.",
   "drone": "E3",
   "play": "Play one riff in power chords, then with two independent lines.",
   "write": {
    "task": "Is C-G moving to D-A a parallel fifth?",
    "answer": "Yes"
   },
   "card": {
    "front": "When would you avoid parallel fifths?",
    "back": "When you want voices to sound independent, as in classical style"
   },
   "trap": "Calling power chords wrong because a textbook forbids parallel fifths."
  },
  {
   "id": "w20-1",
   "week": 20,
   "day": 1,
   "title": "Passing and neighbor notes",
   "idea": "Notes that do not belong to the current chord still fit a melody if they move by step. A passing note connects two chord notes, and a neighbor note leaves one and comes back.",
   "background": [
    "Look at a melody over its chords and you'll find that some notes belong to the chord and some don't. The ones that don't are what make it a melody rather than a chord played one note at a time. They work because they are on the way to somewhere.",
    "The two most common kinds are simple. A passing note fills the gap between two chord notes. A neighbor note steps away from a chord note and steps back. Both are entered and left by step, and both usually fall on weak beats, where they decorate without disturbing."
   ],
   "facts": [
    "Passing: 3 2 1 over I, where 2 passes.",
    "Neighbor: 3 4 3 over I, where 4 is the neighbor.",
    "They usually fall between strong beats."
   ],
   "hear": {
    "a": "C3+G3+E4:1 D4:1 C4:2",
    "b": "C3+G3+E4:1 F4:1 E4:2",
    "ask": "Which one travels, and which returns?",
    "answer": "In the first, the D passes from E to C. In the second, the F is a neighbor and goes back to E."
   },
   "sing": "Sing 5 4 3 over I and feel 4 pass through.",
   "drone": "C3",
   "play": "Decorate a slow melody with one passing note and one neighbor note per bar.",
   "write": {
    "task": "Over C major, label the middle note of G A G and of G F E.",
    "answer": "Neighbor; passing",
    "check": "neighbor|neighbour passing"
   },
   "card": {
    "front": "Play a neighbor note above 5.",
    "back": "5 6 5"
   },
   "trap": "Landing on a passing note and stopping there by accident."
  },
  {
   "id": "w20-2",
   "week": 20,
   "day": 2,
   "title": "Suspensions",
   "idea": "A suspension holds a note from one chord into the next, where it clashes, then lets it fall by step. The delay is what gives it feeling.",
   "background": [
    "Sometimes one voice is late. The chord changes, but one note from the old chord hangs on for a moment, clashes with the new one, and then falls into place. That delay is a suspension, and it's one of the most expressive things in music. It sounds like a sigh.",
    "The order matters: the note must belong to the first chord, so that it arrives peacefully and becomes tense only when the harmony moves beneath it. Guitarists know the frozen form of this as a sus4 chord, which nearly always relaxes into the plain major chord after it."
   ],
   "facts": [
    "Three stages: prepare, clash, resolve.",
    "4 to 3 over the new root is the most common.",
    "A sus4 chord is a suspension frozen in place."
   ],
   "hear": {
    "a": "F3+C4+A4:2 G3+C4+D4:2 G3+B3+D4:2",
    "b": "F3+C4+A4:2 G3+B3+D4:4",
    "ask": "In which one does a note arrive late?",
    "answer": "The first. C hangs on over the G chord, then falls to B."
   },
   "sing": "Hold 1 as the chord changes to V, then let it fall to 7.",
   "drone": "C3",
   "play": "Play Dsus4 to D, then find a place for it in a loop.",
   "write": {
    "task": "Which note is held over, then falls, in G-C-D to G-B-D?",
    "answer": "C falls to B"
   },
   "card": {
    "front": "Resolve Asus4.",
    "back": "D falls to C#, giving A major"
   },
   "trap": "Resolving upward. The usual suspension falls."
  },
  {
   "id": "w20-3",
   "week": 20,
   "day": 4,
   "title": "Fitting a melody to chords",
   "idea": "Put chord notes on strong beats and move between them by step, and a melody will fit. Then break that on purpose where you want tension.",
   "background": [
    "You have everything you need to write a tune over chords. The strong beats, 1 and 3 in 4/4, are where the ear checks whether the melody fits. Put chord notes there and you can do nearly anything in between.",
    "Among the chord notes, the third is the most telling, because it's the one that says major or minor. The root is the safest and the dullest. If a melody sounds as if it's just following the chords around, try holding one note while the chords change beneath it. It will sound different each time."
   ],
   "facts": [
    "Strong beats in 4/4 are 1 and 3.",
    "The third of the chord gives the clearest color.",
    "One held note can work over several chords."
   ],
   "hear": {
    "a": "C3+E3+E4:1 D4:1 C4:1 D4:1 F3+A3+C4:2 C4:2",
    "b": "C3+E3+F4:1 D4:1 B3:1 D4:1 F3+A3+E4:2 B3:2",
    "ask": "Which melody sits inside its chords?",
    "answer": "The first. Its strong beats, 1 and 3, land on E and C, which are in the chord. The second puts F and B there."
   },
   "sing": "Improvise by voice over a slow loop, aiming for the third of each chord.",
   "drone": "C3",
   "play": "Write a melody over a four-chord loop, then label each note as chord note or not.",
   "write": {
    "task": "Which of these fit G major on a strong beat: G, A, B, D?",
    "answer": "G, B and D",
    "anyOrder": true,
    "check": "G B D"
   },
   "card": {
    "front": "Name the three safest landing notes over Am.",
    "back": "A, C and E"
   },
   "trap": "Following the root of every chord. That doubles the bass."
  },
  {
   "id": "w22-1",
   "week": 22,
   "day": 1,
   "title": "Major, dominant and minor sevenths",
   "idea": "Stack one more third on a triad and you get a seventh chord. The three common ones differ in their third and seventh.",
   "background": [
    "Triads are three notes, each a third above the last. Add one more third on top and you have a seventh chord, named for the distance from the root to the new note. Everything you know about triads still applies; there's only more color.",
    "Three types do most of the work. Major seventh is dreamy, with its top note a half step below the root's octave. Minor seventh is mellow. Dominant seventh is the restless one, a major chord with a minor seventh on top. Chord symbols have a trap in them: a plain 7, as in C7, always means dominant."
   ],
   "facts": [
    "Major seventh: 1 3 5 7 (0-4-7-11), smooth.",
    "Dominant seventh: 1 3 5 b7 (0-4-7-10), pulling.",
    "Minor seventh: 1 b3 5 b7 (0-3-7-10), relaxed."
   ],
   "hear": {
    "a": "C4+E4+G4+B4:2 C4+E4+G4+Bb4:2",
    "b": "C4+Eb4+G4+Bb4:2 C4+E4+G4+Bb4:2",
    "ask": "In each pair, which note changed?",
    "answer": "In the first pair the top note fell from B to Bb. In the second pair the third rose from Eb to E."
   },
   "sing": "Sing 1 3 5 7, then lower the 7, then lower the 3 as well.",
   "drone": "C3",
   "play": "Play Cmaj7, C7 and Cm7 by moving one note at a time.",
   "write": {
    "task": "Spell Fmaj7, F7 and Fm7.",
    "answer": "F A C E; F A C Eb; F Ab C Eb",
    "check": "F A C E F A C Eb F Ab C Eb"
   },
   "card": {
    "front": "Spell E7.",
    "back": "E G# B D"
   },
   "trap": "Reading C7 as \"C with a major seventh\". Plain 7 means b7."
  },
  {
   "id": "w22-2",
   "week": 22,
   "day": 2,
   "title": "Half-diminished and diminished sevenths",
   "idea": "Both start with a diminished triad. Half-diminished adds b7, and fully diminished lowers it once more, making four notes spaced exactly three half steps apart.",
   "background": [
    "Start with a diminished triad and add a seventh, and you have two choices. The gentler one is called half-diminished and is often written m7b5. It is the chord that sits on 7 in a major key and on 2 in a minor one.",
    "The fully diminished seventh stacks minor thirds all the way up, so it divides the octave into four equal parts. That has a strange result: any of its notes could be the root, so it can lead almost anywhere. Old films used it for suspense, usually with someone tied to a railway track."
   ],
   "facts": [
    "Half-diminished: 1 b3 b5 b7 (0-3-6-10), written m7b5.",
    "Diminished seventh: 1 b3 b5 bb7 (0-3-6-9), written dim7.",
    "Any note of a diminished seventh can act as its root."
   ],
   "hear": {
    "a": "B3+D4+F4+A4:2 C4+E4+G4:2",
    "b": "B3+D4+F4+Ab4:2 C4+E4+G4:2",
    "ask": "Which first chord is more evenly tense?",
    "answer": "The second, a full diminished seventh. All its gaps are the same size, three half steps."
   },
   "sing": "Sing 1 b3 b5 slowly, then add the top note.",
   "drone": "C3",
   "play": "Play a diminished seventh, then move it up three frets. It has the same four notes.",
   "write": {
    "task": "Spell Bm7b5 and Bdim7.",
    "answer": "B D F A; B D F Ab",
    "check": "B D F A B D F Ab"
   },
   "card": {
    "front": "Name the notes of C#dim7.",
    "back": "C# E G Bb"
   },
   "trap": "Treating the two symbols as the same chord."
  },
  {
   "id": "w22-3",
   "week": 22,
   "day": 4,
   "title": "Seventh chords in a major key",
   "idea": "Add a seventh to each chord of a major key and you get maj7 on 1 and 4, dominant 7 on 5 only, m7 on 2, 3 and 6, and m7b5 on 7.",
   "background": [
    "Build a seventh chord on each note of the major scale and once again the scale decides the types. The one to notice is on 5. It is the only dominant seventh in the key.",
    "That makes it a signpost. When you hear or see a dominant seventh, you can usually say which home it's pointing at, a fifth below its root. The move ii7-V7-Imaj7 goes away, tension, home in three chords, and jazz standards are largely built by moving that pattern from key to key."
   ],
   "facts": [
    "In C: Cmaj7 Dm7 Em7 Fmaj7 G7 Am7 Bm7b5.",
    "A dominant seventh therefore points straight to one major key.",
    "ii7-V7-Imaj7 is the core move in jazz."
   ],
   "hear": {
    "a": "D4+F4+A4+C5:2 G3+B3+D4+F4:2 C4+E4+G4+B4:4",
    "b": "D4+F4+A4:2 G3+B3+D4:2 C4+E4+G4:4",
    "ask": "What do the sevenths add?",
    "answer": "Color and pull. The path is the same, but each chord leans a little more into the next."
   },
   "sing": "Sing the 7th of each chord in the first progression.",
   "drone": "C3",
   "play": "Turn a triad loop you wrote into a seventh-chord loop.",
   "write": {
    "task": "Write ii7-V7-Imaj7 in G.",
    "answer": "Am7 D7 Gmaj7",
    "check": "Am7 D7 Gmaj7"
   },
   "card": {
    "front": "D7 is V7 in which major key?",
    "back": "G"
   },
   "trap": "Adding a dominant seventh to I in a major key without noticing it leaves the key."
  },
  {
   "id": "w23-1",
   "week": 23,
   "day": 1,
   "title": "Why V7 pulls to I",
   "idea": "V7 contains both leaning notes of the key, 4 and 7, a tritone apart. When it moves to I, 7 rises to 1 and 4 falls to 3, so both tensions resolve together.",
   "background": [
    "V already leads home because it has 7 in it. Add the seventh to the chord and you add 4 as well, the other leaning note. Now the chord holds a tritone, and the only comfortable way out is for one note to go up a half step and the other to come down.",
    "Play just those two notes and then the two they move to. It's hardly a chord at all, but you can hear the whole of \"tension, home\" in it. Most of the harmony of the last four hundred years runs on this small movement."
   ],
   "facts": [
    "In C: G7 holds F and B; F falls to E, B rises to C.",
    "The tritone closes inward or opens outward by half steps.",
    "In a minor key 4 falls to b3 by a whole step."
   ],
   "hear": {
    "a": "G3+B3+D4+F4:3 C4+E4+G4:3",
    "b": "F4+B4:3 E4+C5:3",
    "ask": "Can you hear the second example inside the first?",
    "answer": "Yes. F falls to E and B rises to C. Those two moves carry most of the pull."
   },
   "sing": "Sing 7 to 1 over the chords, then 4 to 3.",
   "drone": "C3",
   "play": "Play only the two tritone notes, then resolve them, in three keys.",
   "write": {
    "task": "Which two notes resolve in A7 to D, and to where?",
    "answer": "G falls to F#; C# rises to D"
   },
   "card": {
    "front": "Which notes of V7 make a tritone?",
    "back": "4 and 7 of the key"
   },
   "trap": "Thinking the root movement does all the work."
  },
  {
   "id": "w23-2",
   "week": 23,
   "day": 2,
   "title": "sus2, sus4 and add9",
   "idea": "A sus chord swaps the third for 2 or 4, so it is neither major nor minor. An add9 chord keeps the third and adds the 9 on top.",
   "background": [
    "Not every color comes from stacking thirds. Take the third out of a triad and put a neighbour in its place, 2 or 4, and you have a sus chord. With no third it isn't major or minor. It hangs, open, waiting. The name is short for suspended, from the suspensions you met in week 20.",
    "An add9 chord is a relative that keeps its third and gains the same 2 an octave up. It's a plain major chord with some light on it. Guitar pop is full of both, partly because they're easy to reach by lifting or adding one finger."
   ],
   "facts": [
    "sus2 is 1 2 5 (0-2-7).",
    "sus4 is 1 4 5 (0-5-7).",
    "add9 is 1 3 5 9, with no seventh."
   ],
   "hear": {
    "a": "D4+G4+A4:2 D4+F#4+A4:2",
    "b": "D4+E4+A4:2 D4+F#4+A4+E5:2",
    "ask": "Which chord wants to resolve, and which just shimmers?",
    "answer": "The first chord of the first example, sus4: its G wants to fall to F#. The sus2 and add9 chords shimmer without pulling."
   },
   "sing": "Over a root and fifth, sing 4, 3, 2, 3.",
   "drone": "D3",
   "play": "Play Dsus4, D, Dsus2, D, then Dadd9.",
   "write": {
    "task": "Spell Asus4, Asus2 and Aadd9.",
    "answer": "A D E; A B E; A C# E B",
    "check": "A D E A B E A C# E B"
   },
   "card": {
    "front": "Which note is missing from a sus chord?",
    "back": "The third"
   },
   "trap": "Calling Cadd9 \"C9\". C9 also has a b7."
  },
  {
   "id": "w23-3",
   "week": 23,
   "day": 4,
   "title": "Ninths, elevenths and thirteenths",
   "idea": "Keep stacking thirds above the seventh and you reach 9, 11 and 13. These extensions add color without changing the chord's job, and players leave out other notes to fit them.",
   "background": [
    "Carry on stacking thirds past the seventh and you get 9, 11 and 13. These are only the 2, 4 and 6 you know, placed above. They change how a chord feels, rarely what it does. A G13 still wants to go to C.",
    "Nobody plays every note of a big chord. The root is often left to the bass, and the fifth adds little, so out they go. What you must keep are the third and the seventh, since they say what kind of chord it is, plus the extra note you wanted. Three or four well-chosen notes sound richer than seven."
   ],
   "facts": [
    "9 = 2, 11 = 4 and 13 = 6, an octave up.",
    "The fifth is the first note to leave out.",
    "A plain number, as in C9, assumes a dominant seventh underneath."
   ],
   "hear": {
    "a": "C3+E3+Bb3:2 F3+A3+Eb4:2",
    "b": "C3+E3+Bb3+D4:2 F3+A3+Eb4+G4:2",
    "ask": "What did the extra top note do to the mood, and did the chords change jobs?",
    "answer": "The ninth makes them warmer and richer. Their jobs stay the same."
   },
   "sing": "Hold the 9 over each chord.",
   "drone": "C3",
   "play": "Write one progression twice: plain, then rich.",
   "write": {
    "task": "Which notes would you play for C9 with only four?",
    "answer": "C E Bb D",
    "anyOrder": true,
    "check": "C E Bb D"
   },
   "card": {
    "front": "What is the 13 of G7?",
    "back": "E"
   },
   "trap": "Playing a natural 11 with a major third. They clash by a half step."
  },
  {
   "id": "w24-1",
   "week": 24,
   "day": 1,
   "title": "Borrowing the V of another chord",
   "idea": "Any major or minor chord in the key can have its own V for a moment. That borrowed V, a secondary dominant, brings in a note from outside the key and points at its target.",
   "background": [
    "Until now every chord has come from the key. This is the first of the ways songs step outside it. The strongest move you know is V to I. The idea here is to treat another chord as if it were home for a moment, and give it a V of its own.",
    "In C, to lean into Dm, play the V that Dm would have if it were home: A7. That chord contains C#, which isn't in C major, and your ear notices. The moment passes, Dm arrives, and you are still in C. The name V/ii is read \"five of two\"."
   ],
   "facts": [
    "Written V/x, read \"V of x\".",
    "To find it, go up a fifth from the target and build a major chord or dominant seventh.",
    "vii° has no usable V, since a diminished chord cannot act as home."
   ],
   "hear": {
    "a": "C4+E4+G4:2 A3+C#4+E4+G4:2 D4+F4+A4:2 G3+B3+D4:2",
    "b": "C4+E4+G4:2 A3+C4+E4+G4:2 D4+F4+A4:2 G3+B3+D4:2",
    "ask": "Which one leans harder into the third chord?",
    "answer": "The first. Its A7 has C#, which pulls up to D. In the second, plain Am7 has no such note."
   },
   "sing": "Raise a hand when you hear the outside note, then sing it.",
   "drone": "C3",
   "play": "Put one borrowed V into a progression you wrote earlier.",
   "write": {
    "task": "In C, which dominant seventh points at Dm?",
    "answer": "A7",
    "check": "A7"
   },
   "card": {
    "front": "How do you find the V of any chord?",
    "back": "Build a major chord a fifth above its root"
   },
   "trap": "Labelling A7 in C as VI7 and missing what it does."
  },
  {
   "id": "w24-2",
   "week": 24,
   "day": 2,
   "title": "V of V",
   "idea": "V/V is the major chord on 2. It pushes toward V, which then pushes toward I. Its outside note is #4.",
   "background": [
    "The most common borrowed V is the one that points at V itself. In C that is D major leading to G. It differs from the ordinary Dm by one note, F#, and that note leads straight up into G.",
    "The effect is like a run-up before a jump. It makes V feel more important when it comes, so you often find it just before a chorus or at the end of a bridge. If you hear a major chord where you expected ii, and it moves to V, this is what it is."
   ],
   "facts": [
    "In C: D or D7, with F#.",
    "D to G to C is a chain of fifths.",
    "Play the plain ii next to it to hear the difference."
   ],
   "hear": {
    "a": "C4+E4+G4:2 D4+F#4+A4:2 G3+B3+D4:2 C4+E4+G4:2",
    "b": "C4+E4+G4:2 D4+F4+A4:2 G3+B3+D4:2 C4+E4+G4:2",
    "ask": "Which second chord is brighter and pushes forward?",
    "answer": "D major, in the first. Its F# pushes up to G."
   },
   "sing": "Sing 4, #4, 5 as the chords move to V.",
   "drone": "C3",
   "play": "Play I-V/V-V-I in three keys.",
   "write": {
    "task": "What is V/V in G major, and its outside note?",
    "answer": "A or A7, with C#",
    "check": "A|A7 C#"
   },
   "card": {
    "front": "Which scale degree is the outside note in V/V?",
    "back": "#4"
   },
   "trap": "Assuming the song has changed key. One borrowed chord does not move home."
  },
  {
   "id": "w24-3",
   "week": 24,
   "day": 4,
   "title": "V of vi and V of ii",
   "idea": "V/vi is the major chord on 3, and V/ii is the major chord on 6. Each raises the note that leads into its target by a half step.",
   "background": [
    "The same trick works for the minor chords. V of vi is a major chord on 3, and V of ii is a major chord on 6. In both, a chord that is normally minor has been made major, and the changed note climbs into the root of the next chord.",
    "V of vi has a bittersweet quality, since it promises major and delivers minor. Songs often use it to darken a verse. And sometimes the chord doesn't go where it points at all. You can still name it by where it wants to go, and enjoy that it changed its mind."
   ],
   "facts": [
    "In C: V/vi is E or E7, with G#; V/ii is A or A7, with C#.",
    "Outside notes: #5 for V/vi, #1 for V/ii.",
    "Rock often uses III and moves on to IV instead."
   ],
   "hear": {
    "a": "C4+E4+G4:2 E4+G#4+B4:2 A3+C4+E4:2 F3+A3+C4:2",
    "b": "C4+E4+G4:2 A3+C#4+E4:2 D4+F4+A4:2 G3+B3+D4:2",
    "ask": "Which target chord comes after each borrowed one?",
    "answer": "A minor, in the first. D minor, in the second. Each borrowed chord is a fifth above the chord it leads to."
   },
   "sing": "Sing 5 #5 6 in the first, and 1 #1 2 in the second.",
   "drone": "C3",
   "play": "Write a progression using V/vi and another using V/ii.",
   "write": {
    "task": "Name V/vi and V/ii in D major.",
    "answer": "F# or F#7; B or B7",
    "check": "F#|F#7 B|B7"
   },
   "card": {
    "front": "In G major, B7 is the V of which chord?",
    "back": "vi, which is Em"
   },
   "trap": "Writing the raised note as a flat. It leads upward, so it is a sharp or a natural."
  },
  {
   "id": "w25-1",
   "week": 25,
   "day": 1,
   "title": "Minor iv in a major key",
   "idea": "Borrow iv from the parallel minor and one note drops: 6 becomes b6. It falls to 5, which gives the chord its sad, sinking color.",
   "background": [
    "Another way to find outside chords is to borrow them from the minor key with the same home. If you are in C major, C minor is next door: same 1, same 5, darker in between. Take one chord from there and the song dims for a moment.",
    "The favourite is minor iv. Going from IV to iv to I, one voice slides down by half steps, 6 b6 5, while the rest hardly move. It's the sound of a wistful ending, from old standards to the Beatles. Listen for that falling line and you'll catch it every time."
   ],
   "facts": [
    "In C: Fm, with Ab.",
    "Common moves: IV-iv-I and iv-I.",
    "Borrowing from the parallel key is called modal mixture."
   ],
   "hear": {
    "a": "C4+E4+G4:2 C4+F4+A4:2 C4+F4+Ab4:2 C4+E4+G4:2",
    "b": "C4+E4+G4:2 C4+F4+A4:2 C4+F4+A4:2 C4+E4+G4:2",
    "ask": "Follow the top note. What does it do in the first one?",
    "answer": "It falls by half steps: A, Ab, G. In the second it stays on A, then drops to G."
   },
   "sing": "Sing 6, b6, 5.",
   "drone": "C3",
   "play": "Play IV-iv-I in five keys, listening to that one line.",
   "write": {
    "task": "Name iv in G major and its outside note.",
    "answer": "Cm, with Eb",
    "check": "Cm Eb"
   },
   "card": {
    "front": "Which note changes when IV becomes iv?",
    "back": "6 drops to b6"
   },
   "trap": "Lowering the root by mistake. Only the third of IV moves."
  },
  {
   "id": "w25-2",
   "week": 25,
   "day": 2,
   "title": "bVI and bVII in a major key",
   "idea": "Two more borrowed chords, bVI and bVII, bring the weight of minor into a major song. bVI-bVII-I climbs home by whole steps and lands on a major chord.",
   "background": [
    "Minor also lends its big major chords. bVII you've already met in Mixolydian. bVI is more striking, since it changes two notes of the key at once.",
    "Put them in a row, bVI bVII I, and you get a climb that sounds like the last scene of an adventure film or the end of a video game level. It works because the bass goes up by whole steps and the last chord, where you'd expect minor, turns out to be major."
   ],
   "facts": [
    "In C: Ab, Bb, C.",
    "bVI brings in b6 and b3; bVII brings in b7.",
    "bVII is so common in rock that it hardly sounds borrowed."
   ],
   "hear": {
    "a": "Ab3+C4+Eb4:2 Bb3+D4+F4:2 C4+E4+G4:4",
    "b": "F3+A3+C4:2 G3+B3+D4:2 C4+E4+G4:4",
    "ask": "Which one arrives home with more drama?",
    "answer": "The first: bVI, bVII, I. The bass climbs by whole steps and brings in Ab, Bb and Eb from outside the key."
   },
   "sing": "Sing b6 b7 1.",
   "drone": "C3",
   "play": "Write a major chorus with one chord from the parallel minor.",
   "write": {
    "task": "Write bVI-bVII-I in E and in A.",
    "answer": "C D E; F G A",
    "check": "C D E F G A"
   },
   "card": {
    "front": "What is bVI in D major?",
    "back": "Bb"
   },
   "trap": "Playing them as minor chords. Both are major."
  },
  {
   "id": "w25-3",
   "week": 25,
   "day": 4,
   "title": "Ending a minor piece on a major chord",
   "idea": "Finish a minor-key piece on a major I and the last chord brightens. This is called a Picardy third, because only the third changes.",
   "background": [
    "You can borrow the other way as well. A minor piece ends, and at the last moment the chord turns major. One note has gone up by a half step and it feels as if someone has opened a curtain.",
    "It was so usual a few hundred years ago that ending on a minor chord would have sounded unfinished. Nobody is certain where the name Picardy comes from. Today it's rarer, so when it happens people notice."
   ],
   "facts": [
    "In A minor, end on A major, with C#.",
    "It works after V or iv.",
    "The surprise depends on the piece having felt minor until then."
   ],
   "hear": {
    "a": "A3+C4+E4:2 D4+F4+A4:2 E3+G#3+B3:2 A3+C#4+E4:4",
    "b": "A3+C4+E4:2 D4+F4+A4:2 E3+G#3+B3:2 A3+C4+E4:4",
    "ask": "Which ending turns the light on?",
    "answer": "The first. The last chord is A major, with C# where you expected C."
   },
   "sing": "Sing b3 on the first chord and 3 on the last.",
   "drone": "A3",
   "play": "End one of your minor pieces both ways.",
   "write": {
    "task": "What is the Picardy ending in E minor?",
    "answer": "E major, with G#",
    "check": "E major? G#"
   },
   "card": {
    "front": "Which note changes in a Picardy third?",
    "back": "b3 becomes 3"
   },
   "trap": "Using it on every ending, so it stops being a surprise."
  },
  {
   "id": "w26-1",
   "week": 26,
   "day": 1,
   "title": "Changing key through a shared chord",
   "idea": "To change key smoothly, called modulating, pass through a chord that belongs to both keys, then confirm the new key with its own V and I. The shared chord is the pivot.",
   "background": [
    "Borrowed chords visit. A key change moves house. By the end, a different note is home and the old one no longer feels like rest. The ear needs persuading, and the smoothest way is to pass through a chord that makes sense in both keys.",
    "On paper that chord gets two numerals, one for each key. As it plays, you hear it in the old key. Only when the new V and I follow do you realize it had already turned the corner. To check whether home has really moved, hum the note you'd be happy to stop on."
   ],
   "facts": [
    "C and G major share C, Em, G and Am.",
    "Am is vi in C and ii in G.",
    "Neighbouring keys on the circle share the most chords."
   ],
   "hear": {
    "a": "C4+E4+G4:2 A3+C4+E4:2 D4+F#4+A4:2 G3+B3+D4:4",
    "b": "C4+E4+G4:2 A3+C4+E4:2 G3+B3+D4:2 C4+E4+G4:4",
    "ask": "Where is home at the end of each?",
    "answer": "The first has moved: it ends in G. The second stays in C."
   },
   "sing": "Hum home at the start, then hum home at the end.",
   "drone": "C3",
   "play": "Write eight bars that move to a nearby key and come back.",
   "write": {
    "task": "Name two pivot chords between C and F major.",
    "answer": "Any two of C, Dm, F and Am"
   },
   "card": {
    "front": "Em is vi in G. What is it in D?",
    "back": "ii"
   },
   "trap": "Reaching the new key without its V. The ear stays in the old one."
  },
  {
   "id": "w26-2",
   "week": 26,
   "day": 2,
   "title": "Jumping straight to a new key",
   "idea": "You can also change key with no preparation: stop, and start in the new one. Moving up a half or whole step is the classic lift for a last chorus.",
   "background": [
    "Sometimes a song doesn't bother persuading anyone. It finishes a section and starts the next one in a new key. The best-known version is the last chorus moving up a half or a whole step, to give a song one more push when it has used up its other ideas.",
    "It's easy to hear and easy to do. Because every note moves by the same amount, the numbers don't change at all, only what 1 is. That's the same thing you did in week 5 when you moved a melody to another key."
   ],
   "facts": [
    "Called a direct modulation.",
    "It works best at a section boundary.",
    "Playing the new key's V just before the jump softens it."
   ],
   "hear": {
    "a": "F3+A3+C4:1 G3+B3+D4:1 C4+E4+G4:2 A3+C#4+E4:1 D4+F#4+A4:3",
    "b": "F3+A3+C4:1 G3+B3+D4:1 C4+E4+G4:2 F3+A3+C4:1 C4+E4+G4:3",
    "ask": "Which one ends higher than it began?",
    "answer": "The first. It starts in C and ends in D, a whole step higher."
   },
   "sing": "Sing 1 in the old key, then 1 in the new key.",
   "drone": "C3",
   "play": "Play a chorus in C, then lift it to D.",
   "write": {
    "task": "Which chord prepares a jump into Eb major?",
    "answer": "Bb or Bb7",
    "check": "Bb|Bb7"
   },
   "card": {
    "front": "Up a whole step from A major is which key?",
    "back": "B major"
   },
   "trap": "Repeating the lift until it wears out."
  },
  {
   "id": "w26-3",
   "week": 26,
   "day": 4,
   "title": "Moving between relative major and minor",
   "idea": "Relative keys share every note, so the only thing that moves is home. Sections often switch between them: a minor verse and its relative major chorus.",
   "background": [
    "This is the quietest key change there is. A minor key and its relative major have the same notes, so nothing on the page tells you it's happened. Only the feeling of rest has moved.",
    "Plenty of songs have a minor verse and a major chorus made this way, and the lift is real even though no new note appears. Listen to what the phrases end on, and to the bass at the start of each section. If the music keeps settling on 6, then 6 has become 1, and you're in minor."
   ],
   "facts": [
    "vi becomes i, and I becomes bIII.",
    "The raised 7 of the minor key confirms the move to minor.",
    "What rests on the strong beats tells you which one is home."
   ],
   "hear": {
    "a": "A3+C4+E4:2 F3+A3+C4:2 G3+B3+D4:2 C4+E4+G4:4",
    "b": "C4+E4+G4:2 F3+A3+C4:2 E3+G#3+B3:2 A3+C4+E4:4",
    "ask": "Which one ends in major?",
    "answer": "The first. It goes from A minor to C major. The second goes the other way."
   },
   "sing": "Hum home before and after the change.",
   "drone": "C3",
   "play": "Write a minor verse and a chorus in its relative major.",
   "write": {
    "task": "Which chord confirms a move from F major to D minor?",
    "answer": "A or A7, with C#",
    "check": "A|A7 C#?"
   },
   "card": {
    "front": "What is the relative major of B minor?",
    "back": "D major"
   },
   "trap": "Assuming nothing changed because the key signature did not."
  },
  {
   "id": "w27-1",
   "week": 27,
   "day": 1,
   "title": "bII and chromatic riffs",
   "idea": "The major chord on b2 sits a half step above home, and its pull downward is heavy and dark. Riffs that move by half steps around the root use the same tension.",
   "background": [
    "Everything a half step above home wants to fall into it. Build a major chord there and you get a slab of tension that is dark rather than bright. It appears in classical music just before a grand ending, and in metal as the second chord of a great many riffs.",
    "Chromatic means moving by half steps, using notes in between the ones in the key. Such notes don't need to be explained one by one. What gives them their bite is a home note that keeps sounding underneath, like an open low string, so each one can be measured against it."
   ],
   "facts": [
    "In E minor, bII is F major.",
    "It comes from Phrygian. In classical music it is called the Neapolitan.",
    "A chromatic line moves only by half steps."
   ],
   "hear": {
    "a": "E2+B2+E3:2 F2+C3+F3:2 E2+B2+E3:2",
    "b": "E2+B2+E3:2 F#2+C#3+F#3:2 E2+B2+E3:2",
    "ask": "Which middle chord presses harder on home?",
    "answer": "F, in the first: bII. It is only a half step above home."
   },
   "sing": "Sing 1 b2 1 over a drone.",
   "drone": "E3",
   "play": "Write a riff that uses b2 on purpose.",
   "write": {
    "task": "Name bII in A minor and in D minor.",
    "answer": "Bb; Eb",
    "check": "Bb Eb"
   },
   "card": {
    "front": "Which mode has b2 as its telling note?",
    "back": "Phrygian"
   },
   "trap": "Moving chromatically with no home note underneath, so nothing sounds tense."
  },
  {
   "id": "w27-2",
   "week": 27,
   "day": 2,
   "title": "Tritone movement and substitution",
   "idea": "Moving a root by a tritone is the most distant jump in a key. In jazz, a dominant seventh can be swapped for the one a tritone away, because both contain the same tritone.",
   "background": [
    "The tritone cuts the octave exactly in half, which gives it a useful property. Turn it upside down and it is still a tritone. So each tritone belongs to two different dominant sevenths, whose roots are themselves a tritone apart.",
    "That means one can replace the other. The two notes that pull home are the same, and only the bass changes: rather than jumping down a fifth, it slides down by a half step. Jazz players do it all the time. In metal, the bare tritone is used for the opposite reason, because it doesn't resolve and sounds unsettling."
   ],
   "facts": [
    "G7 holds B and F; Db7 holds F and Cb, which sounds as B.",
    "So Db7 to C can replace G7 to C, and the bass falls by a half step.",
    "In metal, the bare tritone jump is used for its own sound."
   ],
   "hear": {
    "a": "D4+F4+A4+C5:2 G3+B3+F4:2 C4+E4+B4:4",
    "b": "D4+F4+A4+C5:2 Db4+F4+Cb5:2 C4+E4+B4:4",
    "ask": "Which bass line slides down by half steps?",
    "answer": "The second: D, Db, C. In the first the bass jumps from D to G to C."
   },
   "sing": "Sing the bass of the second one: 2 b2 1.",
   "drone": "C3",
   "play": "Write a riff that jumps by a tritone, then resolves.",
   "write": {
    "task": "What is the tritone substitute for A7?",
    "answer": "Eb7",
    "check": "Eb7"
   },
   "card": {
    "front": "Which chord can replace C7 on its way to F?",
    "back": "Gb7"
   },
   "trap": "Substituting minor or major seventh chords. It works for dominants."
  },
  {
   "id": "w27-3",
   "week": 27,
   "day": 4,
   "title": "Diminished and whole-tone scales",
   "idea": "Some scales repeat the same step pattern all the way up, so no note stands out as home. The whole-tone scale uses only whole steps, and the diminished scale alternates whole and half steps.",
   "background": [
    "Home feels like home because the steps of a scale are uneven, so each note has its own surroundings. Repeat one short pattern of steps all the way up and that goes away. Every note in the whole-tone scale sees the same view, and none of them feels like rest.",
    "These are called symmetrical scales. Composers use them for dreams, fog and danger: places where you're not supposed to know where you are. A short run is enough to blur the harmony before a clear chord brings it back into focus."
   ],
   "facts": [
    "Whole-tone: 1 2 3 #4 #5 b7, six notes.",
    "Diminished has eight notes, starting with either the whole or the half step.",
    "They fit augmented and diminished sevenths."
   ],
   "hear": {
    "a": "C4:.5 D4:.5 E4:.5 F#4:.5 G#4:.5 Bb4:.5 C5:1",
    "b": "C4:.5 D4:.5 Eb4:.5 F4:.5 Gb4:.5 Ab4:.5 A4:.5 B4:.5 C5:1",
    "ask": "Which one floats, and which one creeps?",
    "answer": "The first, the whole-tone scale, floats. The second, a diminished scale, creeps."
   },
   "sing": "Sing five notes of the whole-tone scale, then try to hum home.",
   "drone": "C3",
   "play": "Move a whole-tone phrase up two frets, and a diminished phrase up three.",
   "write": {
    "task": "Write the whole-tone scale from G.",
    "answer": "G A B C# D# F",
    "check": "G A B C#|Db D#|Eb F|E#"
   },
   "card": {
    "front": "How many different whole-tone scales are there?",
    "back": "Two"
   },
   "trap": "Using them for a whole solo. They work as short bursts of color."
  },
  {
   "id": "w28-1",
   "week": 28,
   "day": 1,
   "title": "Motifs and ways to vary them",
   "idea": "A motif is a short idea, often two to five notes, that you can recognize when it returns. Good melodies repeat one, then change one thing about it.",
   "background": [
    "Think of a famous riff, or the first four notes of Beethoven's fifth symphony. It's tiny, and the whole piece grows out of it. A short idea like that is a motif. Listeners need to hear something more than once to care about it, and it needs to change to stay interesting.",
    "So a melody is mostly repetition with a small difference. Keep the rhythm and move the notes. Keep the notes and change the rhythm. Change only the end. If you do one of these at a time, people will follow you anywhere."
   ],
   "facts": [
    "Move it to another pitch, called a sequence.",
    "Change its rhythm, its length or its ending.",
    "Turn it upside down or play it backward."
   ],
   "hear": {
    "a": "C4:.5 C4:.5 E4:1 G4:2 D4:.5 D4:.5 F4:1 A4:2",
    "b": "C4:.5 C4:.5 E4:1 G4:2 B4:1 F4:.5 A4:.5 D4:2",
    "ask": "In which one is the second half the same idea moved?",
    "answer": "The first. C C E G moves up a step to D D F A, with the same rhythm."
   },
   "sing": "Sing a three-note motif from three different starting notes.",
   "drone": "C3",
   "play": "Develop one motif three different ways.",
   "write": {
    "task": "Move the motif 1 2 3 up one scale step.",
    "answer": "2 3 4",
    "check": "2 3 4"
   },
   "card": {
    "front": "Name three ways to vary a motif.",
    "back": "For example sequence, new rhythm, new ending"
   },
   "trap": "Changing everything at once, so nobody recognizes it."
  },
  {
   "id": "w28-2",
   "week": 28,
   "day": 2,
   "title": "Question and answer phrases",
   "idea": "Pair two phrases so the first ends open and the second ends closed. The first is the question, the second the answer, and together they are called a period.",
   "background": [
    "Phrases often come in pairs, and the pair works like talk: \"Are you coming out tonight?\" \"Yes, I'll be there at eight.\" The first one lifts and waits. The second one settles it. Nursery rhymes, folk songs and symphonies are all built like this.",
    "The simplest recipe is to write one phrase, repeat it, and change only the last couple of notes. End the first on something that leans, such as 2 or 7, and the second on 1. You already know those feelings from naming notes by ear."
   ],
   "facts": [
    "The question often ends on 2, 5 or 7 over V.",
    "The answer often ends on 1 over I.",
    "Starting both the same way makes the pair clear."
   ],
   "hear": {
    "a": "E4:1 F4:1 G4:1 E4:1 D4:4 E4:1 F4:1 G4:1 D4:1 C4:4",
    "b": "E4:1 F4:1 G4:1 E4:1 C4:4 E4:1 F4:1 G4:1 D4:1 D4:4",
    "ask": "Which pair sounds complete?",
    "answer": "The first. The question stops on 2, and the answer ends on 1. The second does it the other way round, so it's left hanging."
   },
   "sing": "Hear a question phrase and improvise its answer.",
   "drone": "C3",
   "play": "Write a two-bar question and a two-bar answer.",
   "write": {
    "task": "A question ends on 2. Give a good last note for the answer.",
    "answer": "1",
    "check": "1"
   },
   "card": {
    "front": "Where does the answer phrase usually end?",
    "back": "On 1, over I"
   },
   "trap": "Closing the first phrase, which leaves nothing to answer."
  },
  {
   "id": "w28-3",
   "week": 28,
   "day": 4,
   "title": "Phrase lengths",
   "idea": "Most phrases last two, four or eight bars, so listeners feel where the next one starts. Adding or cutting a bar is a simple way to surprise them.",
   "background": [
    "You can probably feel when a chorus is about to arrive, even in a song you've never heard. That's because phrases in most music last four bars, and eight, and sixteen, and your body has learned to count them without being asked.",
    "Once a pattern is that strong, breaking it is a tool. Leave out a bar and the next section arrives early, like a missing stair. Add one and it hangs in the air. When you map a song, count the bars of each section. Any odd number is a place where the writer did something on purpose."
   ],
   "facts": [
    "Four-bar phrases usually come in pairs.",
    "A short tag can stretch an ending.",
    "Phrases can start before the downbeat, on a pickup."
   ],
   "hear": {
    "a": "C4:2 E4:2 G4:4 F4:2 D4:2 C4:4",
    "b": "C4:2 E4:2 G4:4 F4:2 D4:2",
    "ask": "Which one ends where you expect?",
    "answer": "The first. It fills four bars. The second stops after three and leaves a hole."
   },
   "sing": "Count bars aloud through a section of a song you like.",
   "drone": "C3",
   "play": "Take a four-bar phrase and make a three-bar and a five-bar version.",
   "write": {
    "task": "A verse has 16 bars in four equal phrases. How long is each?",
    "answer": "Four bars",
    "check": "4|four"
   },
   "card": {
    "front": "What is a pickup?",
    "back": "One or more notes before the first downbeat of a phrase"
   },
   "trap": "Counting beats when you mean bars."
  },
  {
   "id": "w29-1",
   "week": 29,
   "day": 1,
   "title": "Verse, chorus and bridge",
   "idea": "Songs are built from sections with different jobs. The verse carries the story, the chorus is the part that returns, and the bridge gives a one-time contrast.",
   "background": [
    "A whole song is made of a few blocks, repeated and contrasted. The verse usually keeps its music and changes its words. The chorus keeps both, and it's what people go home singing. The bridge turns up once, late on, so that the last chorus feels fresh.",
    "Writing the blocks as letters shows the plan at a glance. The letters say only what's the same and what's different, so you can map a song in a language you don't speak, or one with no words. Listen for big changes first: new chords, new drums, a higher tune."
   ],
   "facts": [
    "Letters show form: verse A, chorus B, bridge C.",
    "A common layout is A B A B C B.",
    "A pre-chorus builds from verse to chorus."
   ],
   "hear": {
    "a": "A3+C4+E4:2 F3+A3+C4:2 A3+C4+E4:2 F3+A3+C4:2",
    "b": "C4+E4+G4+C5:1 G3+D4+G4+B4:1 A3+E4+A4+C5:1 F3+C4+F4+A4:1 C4+E4+G4+C5:4",
    "ask": "Which one feels more like a chorus, and why?",
    "answer": "The second. It's higher, fuller and in major, and its chords change more often."
   },
   "sing": "Hum the part of a song that comes back most often.",
   "drone": "C3",
   "play": "Lay out empty sections for a full song in the sketchpad.",
   "write": {
    "task": "Give the letters for verse, chorus, verse, chorus, bridge, chorus.",
    "answer": "A B A B C B",
    "check": "A B A B C B"
   },
   "card": {
    "front": "What is the job of a bridge?",
    "back": "To contrast once before the last chorus"
   },
   "trap": "Naming sections by position. Listen for what repeats."
  },
  {
   "id": "w29-2",
   "week": 29,
   "day": 2,
   "title": "Riff-based and through-composed songs",
   "idea": "Not every song has a verse and chorus. Riff-based songs are organized around riffs that return or transform, and through-composed songs keep moving to new material.",
   "background": [
    "Verse and chorus are only one way to do it. Some songs are organized around riffs, and move forward by changing the riff. Others never go back at all, and keep unfolding new music like a story. That's called through-composed, which means composed all the way through.",
    "When there are no words to guide you, listen for the guitar and drums to change together, since that's usually where a section starts. If a riff comes back with small changes, give it the same letter with a mark, A and then A', to show it's related."
   ],
   "facts": [
    "Label each riff with a letter.",
    "A returning riff often comes back changed.",
    "Many metal songs mix the two."
   ],
   "hear": {
    "a": "E2:.5 E2:.5 G2:.5 E2:.5 A2:1 G2:1 E2:.5 E2:.5 G2:.5 E2:.5 Bb2:1 A2:1",
    "b": "E2:.5 E2:.5 G2:.5 E2:.5 A2:1 G2:1 C3:1 D3:.5 B2:.5 F#2:1 B2:1",
    "ask": "Which one develops the same riff?",
    "answer": "The first. Its opening comes back and only the ending changes. The second goes on to something new."
   },
   "sing": "Hum a riff from memory, then hum its variation.",
   "drone": "E3",
   "play": "Write two riffs that share a rhythm, then order them A A B A.",
   "write": {
    "task": "A song goes A A B A C D. Which parts return?",
    "answer": "Only A",
    "check": "A"
   },
   "card": {
    "front": "What does through-composed mean?",
    "back": "New material keeps coming, with little repetition"
   },
   "trap": "Calling a small variation a new section."
  },
  {
   "id": "w29-3",
   "week": 29,
   "day": 4,
   "title": "Building and releasing energy",
   "idea": "Sections contrast through how much is playing, how high, how loud and how busy. Take something away before a big moment and it hits harder.",
   "background": [
    "Two sections with the same chords can feel completely different. The difference is energy, and it comes from things that aren't notes on a page: how many instruments play, how high, how loud, how busy the drums are.",
    "You can treat these as levers. A chorus often feels big only because the verse was held back. If everything is at full power all the time, nothing is loud. Try it when you write: before adding something to the big section, take something out of the one before it."
   ],
   "facts": [
    "Levers: range, density, volume, rhythm and register.",
    "Half-time feel makes a section heavier at the same tempo.",
    "Silence is a lever too."
   ],
   "hear": {
    "a": "C3:1 C3:1 C3:1 C3:1 C3+G3+C4+E4:2 C3+G3+C4+E4:2",
    "b": "C3+G3+C4+E4:1 C3+G3+C4+E4:1 C3+G3+C4+E4:1 C3+G3+C4+E4:1 C3+G3+C4+E4:2 C3+G3+C4+E4:2",
    "ask": "In which one does the ending feel bigger?",
    "answer": "The first. It holds back to single low notes, so the full chords arrive as a lift."
   },
   "sing": "Sing one phrase quietly and low, then louder and higher.",
   "drone": "C3",
   "play": "Copy a section and change only one lever. Compare the two.",
   "write": {
    "task": "Name three levers that make a chorus bigger than its verse.",
    "answer": "For example range, density and volume"
   },
   "card": {
    "front": "How can the same tempo feel heavier?",
    "back": "Use half-time feel"
   },
   "trap": "Making every section full, so nothing stands out."
  },
  {
   "id": "w30-1",
   "week": 30,
   "day": 1,
   "title": "Grouping odd meters",
   "idea": "Count odd meters as groups of twos and threes instead of counting to seven. 7/8 is often 2+2+3, and 5/4 is often 3+2.",
   "background": [
    "Most of the music around us counts in four, so your body expects it. Meters such as five and seven are called odd, but they are just shorter groups joined together, a two and a three, and people in many parts of the world dance to them without counting.",
    "The secret is to feel the groups and not the total. Seven as \"one two, one two, one two three\" is three uneven steps. Once you feel the long step at the end, the count takes care of itself. If you find yourself pausing at the bar line, it's your old habit of four trying to finish."
   ],
   "facts": [
    "Stress the first note of each group.",
    "The same meter can be grouped in different ways.",
    "Keep the eighth note steady from group to group."
   ],
   "hear": {
    "a": "X:.5 x:.5 X:.5 x:.5 X:.5 x:.5 x:.5 X:.5 x:.5 X:.5 x:.5 X:.5 x:.5 x:.5",
    "b": "X:.5 x:.5 x:.5 X:.5 x:.5 X:.5 x:.5 X:.5 x:.5 x:.5 X:.5 x:.5 X:.5 x:.5",
    "ask": "Both are in seven. Where does the long group fall?",
    "answer": "In the first, at the end: 2+2+3. In the second, at the start: 3+2+2."
   },
   "sing": "Say \"one two one two one two three\" over a click.",
   "drone": null,
   "play": "Write an eight-bar riff in 5/4 or 7/8.",
   "write": {
    "task": "Give three groupings of 7/8 made of two twos and a three.",
    "answer": "2+2+3, 2+3+2, 3+2+2"
   },
   "card": {
    "front": "Clap 5/4 as 3+2.",
    "back": "Stress beats 1 and 4"
   },
   "trap": "Adding a tiny pause at the end of each bar."
  },
  {
   "id": "w30-2",
   "week": 30,
   "day": 2,
   "title": "Polyrhythm",
   "idea": "A polyrhythm is two different even divisions of the same span of time, such as three notes against two. Both start together and meet again at the end.",
   "background": [
    "Take one stretch of time. Split it evenly in three with one hand and evenly in two with the other. That's three against two. Neither hand is doing anything hard. The difficulty is that they are doing it at once.",
    "To learn it, find the smallest grid that fits both. For three and two that's six, and the combined pattern comes out as \"together, right, left, right\". Learn that as a single rhythm. Later you'll be able to shift your attention and hear either layer as the real beat, which is the point of the exercise."
   ],
   "facts": [
    "3 against 2 fits on a grid of 6.",
    "4 against 3 fits on a grid of 12.",
    "Learn the combined rhythm first, then hear each layer."
   ],
   "hear": {
    "a": "C5+C3:1 C5:.5 C3:.5 C5:1 C5+C3:1 C5:.5 C3:.5 C5:1",
    "b": "C5+C3:.75 C5:.25 C3:.5 C5:.5 C3:.25 C5:.75 C5+C3:.75 C5:.25 C3:.5 C5:.5 C3:.25 C5:.75",
    "ask": "Which one is 3 against 2, and which is 4 against 3?",
    "answer": "The first is 3 against 2. The second is 4 against 3."
   },
   "sing": "Tap twos with one hand and say an even \"one two three\" over them.",
   "drone": null,
   "play": "Pick threes over a foot tapping twos.",
   "write": {
    "task": "On which counts of 6 do the hits fall in 3 against 2?",
    "answer": "Threes on 1, 3, 5 and twos on 1, 4"
   },
   "card": {
    "front": "Tap 3 against 2 for eight rounds.",
    "back": "Hits together only on the first count"
   },
   "trap": "Playing the combined rhythm without hearing two layers."
  },
  {
   "id": "w30-3",
   "week": 30,
   "day": 4,
   "title": "Polymeter",
   "idea": "Polymeter is two bar lengths running at once with the same beat. They drift apart and line up again after a number of beats you can work out.",
   "background": [
    "Polymeter is easy to confuse with polyrhythm. In a polyrhythm the two layers divide the same bar differently. Here they share the same small beat, but one repeats after seven of them and the other after eight, so they slide past each other.",
    "You can work out when they'll meet: it's the smallest number that both lengths divide into. For 7 and 8 that's 56. Bands use this to make a simple riff sound as if it's always changing. The listener holds on to the drums, and the riff lands somewhere new each time round."
   ],
   "facts": [
    "The pulse is shared, unlike a polyrhythm.",
    "7/8 over 4/4 realigns after 56 eighth notes, which is 7 bars of 4/4.",
    "Drums often hold 4/4 while a riff cycles over them."
   ],
   "hear": {
    "a": "E2+C5:.5 E2:.5 G2+C5:.5 E2:.5 A2+C5:.5 E2:.5 G2+C5:.5 E2:.5 E2+C5:.5 G2:.5 E2+C5:.5 A2:.5 E2+C5:.5 G2:.5 E2+C5:.5 E2:.5",
    "b": "E2+C5:.5 E2:.5 G2+C5:.5 E2:.5 A2+C5:.5 E2:.5 G2+C5:.5 E2:.5 E2+C5:.5 E2:.5 G2+C5:.5 E2:.5 A2+C5:.5 E2:.5 G2+C5:.5 E2:.5",
    "ask": "In which one does the riff shift against the steady high click?",
    "answer": "The first. Its riff is seven eighth notes long, so it starts in a new place against the click. In the second it is eight, and lines up every time."
   },
   "sing": "Tap quarter notes while saying a seven-count.",
   "drone": null,
   "play": "Loop a 7/8 riff over a 4/4 beat and count bars until they meet.",
   "write": {
    "task": "After how many eighth notes does a 5/8 riff line up with 4/4?",
    "answer": "40",
    "check": "40"
   },
   "card": {
    "front": "How is polymeter different from polyrhythm?",
    "back": "It shares the pulse and has different bar lengths"
   },
   "trap": "Changing the riff to fit the drums. Let them drift."
  }
 ]
};
