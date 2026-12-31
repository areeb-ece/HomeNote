# Home Note: plan

Status: **approved on 2026-12-31**, with every recommendation below. Milestone 1 is being built. Section 12 lists what changed while building.

Contents: [1 Orchestration](#1-how-the-work-is-split-between-agents) ·
[2 What I found](#2-what-i-found-in-the-sibling-repos) · [3 Module map](#3-module-map) ·
[4 Data flow](#4-data-flow-from-make-to-saved-state) · [5 Screens](#5-screens) ·
[6 Problems in the spec](#6-problems-in-the-spec) · [7 Decisions](#7-decisions) ·
[8 Milestones](#8-milestones) · [9 Checking](#9-how-the-work-is-checked) ·
[10 Small choices](#10-small-choices) · [11 Outside this repo](#11-outside-this-repo) ·
[12 While building](#12-while-building)

---

## 1. How the work is split between agents

The course breaks into many small, similar, independent parts (42 drills, 15 or so generators, 8
sounds, about 12 screens) that hang on a few contracts. So the plan is: **one lead fixes a contract
and its tests, then several agents build against it at once, then the lead checks everything.**

### Who does what

| Role | Agent | Gets |
| --- | --- | --- |
| Lead | main session | Contracts, the session builder, question choice, the sound gate, saved-data shape, anything that touches the hard rules, merging, final review, looking at screenshots |
| Implementer | `implementer` (Sonnet) | One module family that needs judgment: a generator, the audio player, the pitch detector, a screen, a batch of ear drills |
| Worker | `worker` (Haiku) | One file from an exact spec: a written drill, a table-driven test, a migration fixture, renames, docs from given facts |
| Scout | `Explore` (Haiku) | Long test output, browser logs, "where is this used" |
| Reviewer | a fresh `implementer` | Tries to break a finished batch. Never the agent that wrote it |

### The loop for each wave

1. **Contract first (lead).** Signatures, one worked example, and a test that fails. No wave starts
   until these are committed.
2. **Fan out.** Three to six agents in one turn, each owning files nobody else touches. More than
   six and my review becomes the bottleneck.
3. **Gate.** I read each diff, run the full test suite myself, and check the agent's claims against
   the files. An agent's "tests pass" is not evidence.
4. **Attack.** For anything that makes or grades questions, a fresh reviewer looks for answer leaks,
   position or loudness bias, wrong spelling and unreachable answers.
5. **Commit** the wave, then start the next.

If an agent gets the same thing wrong twice, the work moves up: worker → implementer → me.

### Rules that keep agents from colliding

- **Disjoint files.** Shared files (`js/lib/drills/index.js`, `js/app.js`, `css/style.css`,
  `js/lib/state/schema.js`, everything in `spec/`) are edited only by me. Agents return the line
  they need added.
- **New files only → shared folder.** An agent then runs its own test file, never the whole suite,
  because another agent's half-written file could fail it. **Edits to existing files → a separate
  git worktree**, merged by me.
- **No agent pushes, opens a PR, adds a dependency, or edits `spec/data`.** If the data looks wrong,
  it reports it and I bring it to you.
- **Every brief is self-contained:** goal, exact paths, signatures, the drill's entry from
  `drills.json`, constraints from `CLAUDE.md`, the command that must pass, and what to report. An
  agent can't ask questions halfway, so I settle anything unclear first.

### What runs in parallel, by milestone

`→` means "waits for".

| Milestone | Lead, first | Then at the same time | Then |
| --- | --- | --- | --- |
| 1 Foundation | `note.js` types, engine API, saved-state shape | (a) scales, chords, keys, numerals · (b) guitar and rhythm · (c) data build script and its test · (d) shell, CSS, design wiring, CI | Lead merges → reviewer checks spelling edge cases |
| 2 Sound and lessons | Event-list format, `renderNote` signature, the cold-note gate | (a) strings and bass · (b) keys, organ, pad, flute · (c) drums and noise · (d) staff · (e) fretboard and piano · (f) piano roll and rhythm grid | Lead: scheduler, lesson screen → reviewer |
| 3 Weeks 1 to 5 | **Drill contract, `run.js`, `build.js`, `choose.js`, the drill test harness, one finished example drill** | (a) ear drills · (b) sing and echo with the detector · (c) written drills, one worker each · (d) rhythm and latency · (e) review and cards | Lead: session player, cold check → two reviewers (bias; simulated students) |
| 4 Weeks 6 to 21 | Voicing, melody and practice-song interfaces | (a) interval drills · (b) chord and progression drills · (c) mode and line drills · (d) written drills · (e) Song lab audio file · (f) Sketchpad and MIDI | Lead: chart grading → reviewer |
| 5 Weeks 22 to 32 | Song form format | (a) outside notes · (b) key change · (c) form and memory · (d) two hands · (e) placement | Lead: capstone days → reviewer |
| 6 Finish | Offline and update rules | (a) Progress · (b) Reference · (c) service worker · (d) README facts | Lead: keyboard and screen reader pass |

### What I won't hand out

- **Anything where a mistake is silent:** the cold-note gate, answer hiding, saved-data migrations,
  and the session builder. These are small, and one owner should understand all of them.
- **Tiny edits.** Each agent starts with no context, so writing the brief can cost more than the fix.
- **Judging sound.** No agent can hear. You get a listening list instead.

This already worked once. Two scouts surveyed the sibling repos while I read the spec. I then
re-checked their main claims in the files.

---

## 2. What I found in the sibling repos

| Finding | What it means here |
| --- | --- |
| CubeTrace's design wiring: local `style.css`, then `/design/tokens.css`, `ui.css`, `fonts.css`, `theme.js`, then a local `js/theme.js` that links `assets/design/` when the master is missing | Copied, with key `homenote.theme`. The offline copy matches the master today |
| `store.js` marks changed keys and redraws once a frame; `ui.js` has `h()`, icons, menus, roving radios and safe storage | Copied |
| **`store.js` saves nothing and has no migrations.** CubeTrace drops saved options when the version changes | Not good enough for 32 weeks of progress. Saving, checking and migrating are new, pure modules with tests |
| CubeTrace has no address routing | Home Note needs it: Back on Android must leave a lesson, not the app. Hash routes such as `#/practice` |
| CubeTrace's dock (movable panels) | Not used. One thing at a time is a rule here |
| Its CSP has `manifest-src 'none'` and no `media-src` | Add `media-src blob:` in milestone 4, `worker-src 'self'` and `manifest-src 'self'` in milestone 6 |
| 15 themes, 5 of them light | The contrast test reads them from the token file, so a 16th is picked up |
| **No shared component for** progress bar, level meter, timer, large answer button, stepper, on/off switch or phone bottom bar | Local ones, marked "local", tokens only. `sd-sw` is a colour swatch, not a switch, despite CubeTrace's plan. I use `sd-check` for on/off |
| Shared buttons are 32 px, or 40 px on touch | Answer keys are local, at least `--sp-7` (48 px) |
| **Neither Libre Franklin nor mononoki has ♭ ♯ ♮ or double accidentals** (I checked the font files) | They would fall back to a different font on each device. One helper draws accidentals as small SVG shapes with proper spoken text ("B flat") |
| About 60 raw sizes in CubeTrace's CSS, against its own rule | A test here fails on raw colours, sizes and durations in `css/style.css` |
| CI runs unit tests, then the browser check offline and with the live design files | Copied. Playwright 1.56.1, not saved as a dependency |
| GitHub Pages is off for `HomeNote` | You'll need to turn it on (`main`, root) before milestone 3 is usable on your phone |

---

## 3. Module map

### `js/lib/`: the engine. Pure, runs in Node, imports nothing from outside

| File | Owns |
| --- | --- |
| `note.js` | Note = letter, accidental, octave. Parse, MIDI number, frequency, display text, spoken text |
| `theory.js` | Degree → note, scales, chords, intervals, key signatures, chords in a key |
| `numeral.js` | Parse and spell `V@3`, `V/V`, `V7/IV`, `subV7`; chord symbols; on-screen form |
| `guitar.js` | Tuning, note ↔ string and fret, shapes, top-three-string voicings |
| `rhythm.js` | Pattern → step times, meters, groupings, tempo map, polyrhythm layers |
| `sound-text.js` | The lesson sound notation → event list |
| `rng.js` · `date.js` · `colour.js` | Seeded random · local day and due dates · contrast |
| `gen/voicing.js` · `gen/melody.js` · `gen/progression.js` · `gen/cue.js` | Chord playback, phrases, loops, key cues |
| `gen/mode-riff.js` · `gen/song.js` · `gen/form.js` · `gen/key-change.js` | The larger generators from `03-exercises.md` |
| `drills/contract.js` · `drills/index.js` | The contract, `publicPart()`, the list of drills |
| `drills/<drill-id>.js` | One per drill, 42 in all |
| `session/build.js` | `buildSession()`: the block list for a week, day and length |
| `session/choose.js` | Pools, weights, mix-ups, "change one thing", rescue |
| `session/run.js` | The state machine for one block: ask → commit → reveal → next |
| `session/review.js` · `session/tests.js` · `session/placement.js` · `session/reference.js` | Review boxes and cards · pass tests and retests · placement · reference-pitch stages |
| `state/schema.js` · `state/migrate.js` · `state/summary.js` | Shape and checks · version steps · weekly summaries and progress numbers |
| `synth/render.js` · `synth/keys.js` · `synth/string.js` · `synth/steady.js` · `synth/drums.js` | `renderNote()` and one file per kind of sound |
| `listen/pitch.js` · `listen/track.js` · `listen/onset.js` · `listen/latency.js` | Detector · stable note from frames · note starts · calibration maths |
| `grade/taps.js` · `grade/chart.js` · `grade/written.js` | Rhythm, song charts, spelling with "right sound, wrong name" |
| `export/midi.js` · `export/wav.js` | File writers |
| `content/*.js` | Generated by `npm run build:data`. Never edited |

### `js/audio/`: everything that touches Web Audio or the mic

| File | Owns |
| --- | --- |
| `context.js` | Create and unlock on the first press, output limiter, stop everything within 20 ms |
| `gate.js` | **The only door to pitched sound.** Section 4 |
| `player.js` | The 25 ms / 100 ms scheduler, drones, metronome, "what's playing" |
| `bank.js` | Rendered notes, cached and prepared before they're needed |
| `mic.js` | Permission, device choice, frames, turning the light off |
| `taps.js` | Key, touch and mic taps → audio time |
| `song-file.js` | Own audio file: loop, speed, waveform |

### `js/views/`: one file per screen. They draw what the engine returns

`today.js` · `session.js` · `lesson.js` · `cold.js` · `practice.js` · `song-lab.js` · `sketchpad.js` ·
`course-map.js` · `reference.js` · `progress.js` · `settings.js` · `first-run.js`, plus:

- `views/inputs/`: degree, note, numeral and interval keys, choices, tap pad, fretboard, piano,
  chart editor, section editor. A drill's `input` in `drills.json` picks one, so **a new drill
  needs no new screen**.
- `views/draw/`: staff, fretboard, piano, piano roll, rhythm grid, cents chart, accidentals.

At the top of `js/`: `app.js` (start-up), `router.js`, `store.js`, `save.js`, `ui.js`, `theme.js`,
`keys.js`. And `scripts/build-data.mjs`.

---

## 4. Data flow: from `make()` to saved state

```text
drills.json + week's params
        │
choose.js picks an item ── review due? mix-up? weights? never twice in a row
        │  seed
        ▼
drill.make(params, rng) ──► question { seed, itemKey, wanted, sound, key, show }
        │
        ├─ publicPart() ──► the view gets { show, input, prompt }   ◄── nothing else, ever
        ├─ sound ─────────► gate.js ──► player.js ──► speakers ──► lastPitchedAt
        └─ whole question stays inside run.js
        ▼
answer (keys, taps, mic notes) ──► run.js locks it ──► drill.grade(question, answer)
        ▼
result { right, slow, spelling, parts[], explain }
        │
        ├─ reveal in the view: words + shape, right sound, their sound, one-line fact
        ├─ review.js: box up / same / back to 1, once a day at most
        ├─ mix-ups: each wrong part adds "wanted > given"
        └─ store ──► save.js (500 ms, and on pagehide) ──► localStorage "homenote.v1"
```

Four details that matter:

- **`itemKey` gives the answer away** (`deg:major:3`), so it is held back with `wanted`. The test
  is stronger than searching the page for the answer: two questions with the same `show` and
  different answers must produce **exactly the same page** before the person commits.
- **One answer can train several items.** `bass-move` counts `bass:major:1>4` and
  `bass:major:4>5` from one question. So each entry in `result.parts` carries its own `itemKey`,
  `wanted` and `given`. This is a small addition to the contract in `03-exercises.md`.
- **The gate.** `gate.js` refuses pitched sound until today's cold check is done or the person has
  chosen to skip it. Every play button goes through it: lessons, Practice, Song lab files,
  Reference, the drone. A blocked press opens the check instead of playing. Clicks and noise pass.
  `lastPitchedAt` is saved, so a reload can't reset the 60 minutes.
- **The clock starts at the last note of the question**, not at the button press, so long
  sequences aren't marked slow.

**Saved shape.** The one in `02-app-spec.md` is missing things the behaviour needs. I'd add these
before version 1 ships, so no migration is needed: `lastPitchedAt`, the day's half-finished session,
the last 500 answers and weekly summaries, early-unlocked drills, placement result, which unit has
used its one repeat, the "extra practice for two weeks" skill, output device name for the latency,
and the last backup date.

---

## 5. Screens

One column everywhere. At 1440 px the column stays about 720 px wide and the extra space holds a
reference panel or nothing. The night sky shows around the sheet.

**Navigation.** At 360 px: a bottom bar with Today, Practice, Song lab, Course, More. "More" holds
Sketchpad, Reference, Progress, Settings. At 1440 px: all eight in the top bar. Both disappear in a
session, which shows only pause, skip and quit.

### Today

```text
360 px                               1440 px
┌──────────────────────────────┐     ┌────────────────────────────────────────────────────┐
│ HOME/NOTE                  ⚙ │     │ HOME/NOTE  Today Practice Song lab … Settings    ⚙ │
├──────────────────────────────┤     ├────────────────────────────────────────────────────┤
│ Cold note check              │     │        ┌── Cold note check ───────────────┐        │
│ Before any other sound.      │     │        │ Before any other sound.  [Check] │        │
│ [ Check now ]     Skip today │     │        └──────────────────────────────────┘        │
├──────────────────────────────┤     │        Week 4, day 2                               │
│ Week 4, day 2                │     │        Build any major scale from memory and       │
│ Build any major scale from   │     │        hear notes as numbers from 1 to 7.          │
│ memory and hear notes as     │     │                                                    │
│ numbers from 1 to 7.         │     │        Recall            5 min                     │
│                              │     │        Ear              12 min                     │
│ Recall                 5 min │     │        Rhythm            3 min                     │
│ Ear                   12 min │     │        Main             10 min   Key signatures    │
│ Rhythm                 3 min │     │        Play and write   12 min   with sharps       │
│ Main                  10 min │     │        Exit              3 min                     │
│   Key signatures with sharps │     │                                                    │
│ Play and write        12 min │     │        [5] [20] [30] [50] [70] min                 │
│ Exit                   3 min │     │        [            Start            ]             │
│ [5][20][30][50][70] min      │     │        Just 5 minutes                              │
│ [          Start           ] │     └────────────────────────────────────────────────────┘
│ Just 5 minutes               │
├──────────────────────────────┤
│ Today Practice Song Course ⋯ │
└──────────────────────────────┘
```

### Session: a quiz question

```text
360 px                               After answering
┌──────────────────────────────┐     ┌──────────────────────────────┐
│ Ear ▓▓▓▓▓▓▓░░░░░░   ⏸  ⏭  ✕ │     │ Ear ▓▓▓▓▓▓▓▓░░░░░   ⏸  ⏭  ✕ │
│                              │     │ ✕ Not this time.             │
│ Which number is it?          │     │ It was 4. You answered 3.    │
│                              │     │ 4 leans down to 3 by a half  │
│       [ ▶ Play again ]       │     │ step.                        │
│                              │     │ [▶ The note] [▶ Yours]       │
│                              │     │ Sing the right one.     Skip │
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐ │     │                              │
│  │ 1  │ │ 2  │ │ 3  │ │ 4  │ │     │                              │
│  └────┘ └────┘ └────┘ └────┘ │     │                              │
│  ┌────┐                      │     │                              │
│  │ 5  │                      │     │ [            Next          ] │
│  └────┘                      │     └──────────────────────────────┘
└──────────────────────────────┘
```

At 1440 px the same column is centred, the keys sit in one row, and each shows its keyboard digit.
Keys are always in scale order, so position says nothing about the answer. Only the degrees in play
are shown.

### The other screens

| Screen | 360 px | 1440 px |
| --- | --- | --- |
| **Lesson** | One step per screen: Hear, Sing, Play, Name, Write. Two large play buttons marked "First" and "Second" until both are heard | Same steps; in Name, the drawing sits beside the text |
| **Cold check** | The note name, large. "Sing E, then hold it." A mic level that shows loudness, **not pitch**. Then the cents, high or low | Same, centred |
| **Rhythm** | Pattern grid on top; the lower half of the screen is one tap pad | Grid across the column; Space taps |
| **Fretboard** | Upright neck: strings as six columns, frets going down, so a cell is about 50 × 44 px. Frets 0 to 12 need no sideways scroll | The usual sideways neck, all 22 frets |
| **Practice** | List by skill. Tap one for its options, then Start. Locked ones say "Week 7" | List on the left, options on the right |
| **Song lab** | Waveform and loop markers on top, chart below, one bar per row | Waveform across, four bars per row, routine checklist beside it |
| **Sketchpad** | Piano roll with track tabs, two bars at a time, pinch or buttons to zoom | All tracks stacked, eight bars across |
| **Course map** | Units as sections, weeks as rows | Same, with the open week's lessons beside it |
| **Reference** | Search, then groups; each entry plays | Groups on the left, entry on the right |
| **Progress** | Accuracy and speed by skill, mix-ups with "Drill this pair", cents chart | Two columns |
| **First run** | Instrument → mic → tap calibration → placement or week 1. Every step can be skipped | Same |

---

## 6. Problems in the spec

`check-data.mjs` prints OK, and I found no wrong theory while reading the 84 lessons. The problems
are gaps between files. **Nothing in `spec/` changes until you approve it.**

### 6A. Changes what the course teaches or tests: your call

**Q1. New material is quizzed before it is taught.** The ear block comes before Main, and a week's
drills start on day 1. So week 3 day 1 asks for scale degrees that lesson 2 teaches on day 2. Week 6
quizzes minor thirds three days before "Minor intervals". Week 14 asks for harmonic minor on day 1
and teaches it on day 4. The checker only compares weeks, not days.
→ *Fix:* add `opensAfter: "<lesson id>"` to each drill entry in `course.json`. Until it opens, the
block uses earlier material. The checker enforces it. For weeks 1 to 5:

| Week | Drill | Opens after |
| --- | --- | --- |
| 1 | `fret-find` strings 6 and 5 | `w01-3` |
| 2 | `fret-find` all strings · `staff-read` | `w02-2` · `w02-3` |
| 3 | `sing-pattern` and `degree-id` on 1 3 5 · `spell-scale` | `w03-2` · `w03-1` |
| 4 | `key-signature`, sharps · flats | `w04-2` · `w04-3` |
| 5 | `degree-seq` | `w05-3` |

I'd draft weeks 6 to 32 the same way for you to check before milestone 4.

**Q2. Unit 1 never explains the home note.** It's drilled from week 1 day 1, tested in `u1-1`, and
is half the unit's name, but none of its six lessons mentions it. The first is `w03-2`.
→ *Fix:* a two- or three-sentence `intro` for each drill in `drills.json`, shown the first time it
appears. This solves it for `home-note` and helps the other 41. I'd draft them; you'd edit.

**Q3. Several ways in would break the cold-note rule.** The 5-minute session has no cold block and
starts with sound. So can Practice, Reference and the Song lab.
→ *Fix:* the gate in section 4. The first sound of the day offers the check, which takes about a
minute, or "Skip today's check". On 5-minute days it comes on top of the five minutes.

**Q4. People on 20 minutes never practise rhythm but are tested on it.** That length has no rhythm
block and no replacement rule, yet `u1-3` and `u9-2` test tapping.
→ *Fix:* on 20 minutes, rhythm takes the first 2 minutes of ear on days 2 and 5.

**Q5. `outside-name` has questions with two right answers.** Every borrowed chord in `theory.json`
that contains b3 also has b6 or b7 outside the key, and bII brings both b2 and b6. Test `u8-2` uses
b3.
→ *Fix:* put the wanted note on top and ask "Which number is the outside note on top?"

**Q6. `explain` has no content.** It promises "a model answer and 3 checkpoints", but no file has
any. Weeks 28 and 29 and tests `u8-4` and `u10-3` use it.
→ *Fix:* for lessons, the model answer is `idea` and the checkpoints are the three `facts`, which
already exist. For the two tests, a short new `checklists.json` that I draft and you edit.

**Q7. The capstone weeks don't fit their sessions.** Weeks 31 and 32 have no lessons, but days 1, 2
and 4 are lesson days and nothing says what replaces them. A 16-bar level 3 transcription sits in a
7-minute quiz. Week 31 retests units 2 to 4 while `u10-2` needs 2 to 6. The week 32 song asks for
60 minutes in a 30-minute block.
→ *Fix:* add `capstoneDays`: transcription in Main, carried over between sessions, one unit retest a
day across the two weeks, and the final song spread over both 30-minute halves of the project.

**Q8. The no-mic cold check sends people to another app** ("Sing into a tuner app"), against the
course goal of needing no other app.
→ *Fix:* sing and hold, then press to hear the note, then choose: matched, a bit high, a bit low, or
far off. Typing cents from a tuner stays as an option.

**Q9. Stage 4 of reference pitch can't be passed in its block.** 24 questions with 8 to 20 seconds
of noise between them take 5 to 10 minutes, and the block is 5 minutes with the cold check in it.
→ *Fix:* 8 questions a day over 3 sessions in a row.

**Q10. Placement can't be run as written.** `use` is a sentence ("u3-1 (those two)"), there are no
pass marks for the shorter versions, and passing everything leads nowhere.
→ *Fix:* structured entries with counts, fixed questions and pass marks in the same proportion as
the full test. Passing all seven starts at Unit 8.

**Q11. Smaller test issues.**
- `u1-3` "Tap a sixteenth-note rhythm" includes `r01b`, which has only eighths. → Use `r02c`.
- `telling-note` is tested in `u5-2` but never practised. → Add it to week 16.
- In the first weeks, mixed days want "one older unit" and there isn't one. → Fill from this week.

### 6B. Numbers and rules that live only in prose

`CLAUDE.md` says pass marks and course rules never go in app code, and `06-evidence.md` says to keep
them in data. Today these exist only as sentences: review steps, pool shares (50/30/20), early
unlock, rescue, "change one thing", stage pass marks ("8 of 10 days"), "within 2 questions", day
types and the 30- and 20-minute rules.

→ *Fix:* a new `spec/data/rules.json` for the numbers, and structured fields beside the existing
sentences in `course.json` and `tests.json`. The values don't change. The checker covers them.

### 6C. Corrections I'd make with your OK in one go

| Where | Problem | Fix |
| --- | --- | --- |
| `course.json` w15, w16 | Major-type scales use minor-key roots. C♯ and G♯ Lydian need double sharps, and the reference answers don't cover them | Major roots for Lydian, Mixolydian and major pentatonic |
| `drills.json` `spell-chord` | `all12` roots give G♯♯ in C♯ augmented and B♭♭ in E♭ diminished in week 10, against `05-theory-rules.md` | Skip roots that need double accidentals until week 22 |
| `theory.json` | `compareWith` is `"minor"` for natural minor, which isn't a scale id, and `"major"` for major itself | `major` for natural minor, `naturalMinor` for major |
| `theory.json` `bassGuess` | "V (2 in bass)" where everything else writes `V@5` | Use `V@5` |
| `rhythms.json` | No tempo on any pattern, and no beat count for polyrhythms | Add `bpm`, and `beats` for polyrhythms |
| Lessons `w01-2`, `w02-1` | The question refers to clicks or beats, but the examples have none and the notation can't layer them | Optional `hear.click: true` |
| `drills.json` `home-note` | The phrase always ends away from home, so the last note heard can always be ruled out | End on home about a third of the time |
| `drills.json` | Five drills cue a key but have no `keys` setting; in `echo`, `keys` is a count instead | Add `keys: "random"`; rename echo's to `keyCount` |
| `drills.json` `outside-detect` | No item for a progression with nothing outside | `outd:none` |
| `check-data.mjs` | Its usage comment has the old path | Correct it |

### 6D. Conflicts between rules, and what I'd do

- **Tap tolerance.** 80 ms either side is wider than half a sixteenth at 96 BPM
  ($60000 / 96 / 4 / 2 \approx 78$ ms), so in fast patterns any tap would match something. Use the
  smaller of the listed tolerance and 40% of the gap between steps.
- **"No session runs over by more than one question"** against "a test may run over". Tests pause
  at the end of the block and continue next session. Position doesn't move until the test is done.
  This matters most on 20 minutes, where Main and Play together are only 9.
- **Written answers.** By a rough check, 47 of 84 `write.answer` values can be read by a machine
  (notes, chords, numerals, numbers). Those are checked; the rest show the answer for self-marking.
- **Staff octave.** Guitar is written an octave above where it sounds. Guitar users get a treble
  clef with a small 8 below it, keyboard users a plain one. `w02-3` should say "the written notes
  E4, G4 and B4".
- **"Record a five-minute explanation" (week 21)** against "mic audio is never stored". Recording
  stays in the tab, can be played back, and is gone when you leave. The screen says so first.

---

## 7. Decisions

| | Recommendation | Why | What would change my mind |
| --- | --- | --- | --- |
| **D1 Name** | **Home Note**, wordmark `HOME/NOTE` | It's the first thing the course teaches and matches the family's two-word names. The repo and address already use it | You finding it reads as a note-taking app when you tell people about it |
| **D2 Stack** | **No build step, vanilla ES modules** | Same as the siblings. Drills and screens are small and separate, so a framework would add little | Nothing I can see. The Sketchpad is the hardest part, and it's one screen |
| **D3 Sound** | **All synthesized** | No licences, no downloads, any pitch and length, and pitch can be tested | You listening at the end of milestone 2 and hearing chord types blur together because of the sound. Then: a small set of openly licensed guitar samples |
| **D4 Notation** | **Hand-drawn SVG** | We need one staff, short examples and simple rhythms, all following the themes. A library is hundreds of kilobytes for a small part of it | Needing full scores with beams across voices |
| **D5 Devices** | **Backup file** | No server, no accounts. **I'd move it to milestone 3**, because that's when you start making progress worth losing | You switching between laptop and phone daily. Then a merge on restore, instead of replace |
| **D6 Offline** | **Service worker, last milestone** | Caching during development hides changes and causes confusing bugs | You wanting it on your phone without signal before milestone 6 |

One extra, from the font problem in section 2:

- **D7 Accidentals: drawn as small SVG shapes** in text, keys and staff. The alternative is adding an
  openly licensed music font. That's simpler in code, but it's one more file to load and license.

---

## 8. Milestones

Your cut is good. I'd make three changes:

1. **Backup and restore move from 6 to 3** (D5).
2. **Milestone 3 gets a simple project day.** Weeks 1 to 5 each have one, but the Song lab and
   Sketchpad come in milestone 4. Until then day 6 shows the task, a timer, a metronome, a drone, the
   library tunes and a notes box.
3. **The spec fixes come first in milestone 1**, once you've approved them, so nothing is built on
   data that will change.

| | Contents | Done when |
| --- | --- | --- |
| **1 Foundation** | Approved spec fixes, data build, theory engine, saved state with migrations, shell, routes, design wiring, CI, display rules copied into `CLAUDE.md` | The engine matches every entry in `reference-answers.json`; all 15 themes pass contrast; browser check green offline and with `DESIGN_DIR` |
| **2 Sound and lessons** | Event lists, 8 sounds, player, the gate, lesson screen, staff, fretboard, piano, piano roll, rhythm grid | All 84 lessons open and both examples play; the pitch, loudness and detector tests in `04-audio.md` pass. **You get a listening list** |
| **3 Weeks 1 to 5** | Drill contract and harness; 13 drills; session player, question choice, review, cards; rhythm with calibration; mic with fallbacks; reference stage 1; unit tests 1 and 2 with retests; placement for those units; simple project day; **backup** | A simulated student goes from first run to passing Unit 2 in the browser. **Stop: you use it** |
| **4 Weeks 6 to 21** | 21 drills; checkpoints A and B; reference stages 2 to 4; Song lab; Sketchpad with MIDI and WAV | Simulated students finish week 21; a practice song is transcribed and marked in the browser |
| **5 Weeks 22 to 32** | 8 drills; capstone; reference stage 5; full placement | All four simulated students finish week 32 |
| **6 Finish** | Progress, course map, Reference, offline, keyboard and screen reader pass, README by `readme-standard` | Section 9 all green. Portfolio changes **proposed**, not made |

Drills by milestone:

- **3 (13):** `home-note` `ends-home` `degree-id` `degree-seq` `sing-degree` `sing-pattern` `echo`
  `fret-find` `staff-read` `spell-scale` `key-signature` `rhythm-tap` `ref-cold`
- **4 (21):** `step-leap` `interval-key` `interval-free` `interval-name` `interval-build`
  `chord-quality` `inversion-id` `bass-move` `progression-id` `cadence-id` `mode-id` `line-follow`
  `spell-chord` `chords-of-key` `roman-label` `chord-job` `telling-note` `voice-lead` `dictation`
  `ref-detect` `ref-name`
- **5 (8):** `outside-detect` `outside-name` `key-change` `phrase-memory` `form-map` `rhythm-id`
  `poly-tap` `explain`

A basic course map arrives in milestone 3, since lessons must be readable again. Milestone 6 adds
scores and history.

---

## 9. How the work is checked

**`npm test`, in Node**

- Engine against `reference-answers.json`; the checker; generated modules match the JSON.
- One harness runs **every** drill over 500 seeds: same seed gives the same question, the right
  answer passes, wrong ones fail, notes are in range, no banned repeats.
- **Bias:** 2,000 questions a drill. Guessing by position, length, loudness, last note or key cue
  must score no better than chance. This is what catches traps such as `home-note` in 6C.
- `buildSession()` for every week, day and length: minutes add up, nothing before its lesson.
- Sounds within 5 cents and 1 dB. The detector is tested first on waves made in the test itself.
- Loading an older saved file, a broken one, and one from the future (refused with a clear message).
- Simulated students with a fake clock: always right, always wrong, 70% right, gone for three weeks.
  I'd run them at 20 and 50 minutes, since the 20-minute path has its own rules.

**`npm run test:browser`, offline and with `DESIGN_DIR`**

- A full session by keyboard only, and by touch at 360 px. No sideways scroll.
- No CSP violations, console errors or outside requests.
- The page is identical before committing, whatever the answer (section 4).
- No pitched sound starts before the cold check, from every screen that has a play button.
- Mic refused; and mic allowed, with a rendered singing note fed in through Chromium's fake
  microphone, so real mic code runs in CI.
- Storage missing, full or damaged.

**By eye:** Night and Paper at both widths for each new screen, before I call a milestone done.

**What I can't check:** how anything sounds, how a real guitar behaves through the Scarlett, and
Bluetooth delay on your phone. You'll get a short listening list after milestones 2, 3 and 4.

**Riskiest parts, in order:** (1) pitch detection from a phone mic in a real room, (2) the plucked
guitar sounding good enough for chord types, (3) tap timing on Android. All three are reached by
milestone 3, before most of the drills are built.

---

## 10. Small choices

Easy to change later, so I'd go ahead unless you object.

- Accidentals on the keyboard: `b` or `-` for flat, `#` or `=` for sharp, before the digit.
- With no mic and guitar chosen, instrument drills use the on-screen fretboard; with keyboard
  chosen, the piano.
- The very first cold check says a guess is fine. It counts like any other, since only the last ten
  days matter.
- The page title never changes during a session.
- The browser is asked to keep the saved data (`navigator.storage.persist()`), as well as the
  30-day backup reminder.
- `localStorage` keys: `homenote.v1` and `homenote.theme` (offline fallback only).
- MIT licence, and mononoki copied with its licence text, as in CubeTrace.

## 11. Outside this repo

Nothing here happens without your say-so.

- **You:** turn on GitHub Pages for `HomeNote` before trying milestone 3.
- **Portfolio, proposed in milestone 6:** a draft tool page, `homenote` in `reservedSlugs`, and
  Home Note in the lists of sibling sites. The reserved slug is worth adding sooner, since nothing
  stops a page taking that address today.
- **CubeTrace:** its `PLAN.md` calls `sd-sw` a switch. Harmless, and I've left it.

## 12. While building

**Background for beginners (your request on approval).** The course now assumes no theory at all:

- `lessons.json`: two paragraphs of `background` on all 84 lessons, about 8,000 words, on why the
  idea matters and how to think about it. Shown in the Name step, after the idea.
- `primer.json`: six cards before week 1. What pitch, notes, chords, rhythm and home are, and how to
  practise.
- `glossary.json`: every term the course uses, in plain words. Text in the app links to it.
- `drills.json`: an `intro` for all 42 drills. `rhythms.json`: `focuses`, which says what each of the
  29 rhythm types is and how to count it. Most were never explained anywhere.

**Decided along the way**

| Choice | Why |
| --- | --- |
| `opensAfter` for weeks 6 to 32 is in `course.json`, and the checker refuses a drill on something new without it | You asked me to use my judgment instead of sending you the table |
| The self-marked cold check has three choices: matched, a little off, far off | "A bit high" and "a bit low" can't be judged reliably by the person who is learning to hear it |
| `bpm` counts `beatsPerBar`, so eighth notes in 6/8 | Matches how the patterns are already written |
| Two tabs open: the one that saved last wins, and the other takes its version | Otherwise an old tab could put old progress back |
| Progress that can't be read is never overwritten. The app offers it as a download first | It may be the only copy |
| Every "which one" question in the lessons and the primer now has an answer (`hear.answer`), and 69 written tasks have a form the app can mark (`write.check`) | The questions had none, so a person learning alone could never find out |
| Notes let go over 60 ms after their written end | A hard cut would sound chopped. Worth your ear |
| The neck is drawn sideways on phones too, and scrolls when a drawing needs many frets | The lessons use five or six frets, which fit. An upright neck can come later if you want it |
| `degree-id` places its note in a window that doesn't move with the key | Otherwise the note is always above home and counting up works |
| `home-note` offers the first and last note of the phrase every time, never the relative key's home | Remembering where it started or stopped scores no better than guessing |
| Drill explanations are in `drills.json` (`explain`) | They are course content |
| Without a mic the cold note is played before you say how close you were, and it is the one pitched sound allowed before the check is saved | You can't judge a note you haven't heard. With a mic it is saved first |
| Skipping Main means the day comes round again. Skipping anything else doesn't | Main is where the new idea is |
| A pass test that runs out of time goes on from the same question next time | A long test shouldn't be answered in a hurry, or twice |
| Tests show no answers until the end | Otherwise the later questions are easier than the earlier ones |
| Drills not reached yet can be tried from Practice, with a note saying when the course gets there | You may already know some of it |
| "In two keys" is asked from week 3, when keys have been taught, and only where a lesson has a home note | In week 1 the words mean nothing yet |
| Project day has the task, a home note to hold, a metronome, the library tunes from week 4 on, a notes box, and a way into the Song lab and the Sketchpad. The session waits where it was | Leaving a session half way was already safe |
| Singing along is marked by you unless you use headphones | The held home note reaches the mic, and it is often one of the notes you sing |
| "Your notes" (`ref-detect`, `ref-name`) is a block of its own after the cold check, 1 minute of a 20 or 30 minute session and 3 of a longer one, taken from the cold note's minutes (`refPractice` in `rules.json`) | The spec wants it right after the cold check and names no minutes |
| On day 5 of stage 4 that block is the stage's own test: 8 notes, 5 seconds each, no feedback | The pass rule needs answers without feedback from several days |
| Checkpoint tests ask half of each finished unit's questions, on paper one day and by ear the next (`checkpoint` in `rules.json`). The repair days take the two parts furthest below their mark | The spec says "mixed test" without a size. In full they would take two hours |
| A chord counts as right on a chart whatever its bass note. The bass has a row of its own | Otherwise one mistake would count twice |
| `dictation` with no `maxMistakes` is right only without mistakes | It has a number only in the tests |
| The bass is 3 dB louder in `bass-move` and `inversion-id` until 80% of the last 20 are right | The spec gives both numbers |
| `voice-lead` in practice accepts only the smallest movement. Two shapes of one chord always differ by an even number of half steps, so "within 1 half step" lets nothing more in | Kept as written. Say so if you'd like it to allow 2 |
| `interval-name` leaves out B#, E#, Cb and Fb as given notes | Right on paper, confusing in week 6 |
| The chord-shape question draws three short necks on a phone instead of one long one | Nothing has to scroll sideways |
| The Song lab keeps one half-finished practice song at a time, and own-file charts for good | Practice songs are made fresh |
| Sketchpad: tabs instead of stacked tracks, and the tab view is read-only | The roll needs the room on a phone |
| Weeks 31 and 32: each unit retest takes Main and Play, and stops and carries on like any test. The song is a practice song at the week's level, kept in the Song lab, with a "That's all for today" at any point. The second of the two days goes on with it, or starts a new one if it was marked | From `capstoneDays` and Q7 |
| The last test's "Retest units 2 to 6" is scored from those five days, not asked again. Missing only that part puts what slipped into practice | Asked again in full it would take about two hours |
| After the last project the course ends on Today. Any session after that is a mixed review with "Your notes" first. Unit 10 has no retest a week later | The spec stops at week 32 |
| In stage 5, `ref-name` takes turns with `home-note`: hear a tune, find home and name it out of all twelve notes | The spec gives `nameIt` without saying how |
| Placement goes on past a unit whose written part is right and whose ear part isn't, from Unit 2 on, and brings those ear drills along until the end of the unit it starts at | From "Passed the written tasks but not the ear ones". Unit 1 has to pass in full |
| `key-change`: nine chords, half the questions stay, and half of those that stay use a borrowed chord. "I heard an outside note" is then no proof of a move | Every move to 5, 6 or 2 brings in an outside note |
| `rhythm-id`: the wrong choices are other rhythms of the course, or copies with one hit moved, added or left out. The right one is hardly closer to the rest than any other (picking the closest wins 30%, against 25% by chance) | Otherwise "the middle one" would be right |
| `form-map`: sections of 4, 8 or 12 bars that differ in chords and in two of drums, range and rhythm. "Play again" once, as the spec says | |
| `explain` in weeks 28 to 30 asks about one of the last four lessons. The lesson's own words and three points appear only after yours, which aren't kept. In a test each point of the checklist is one question | |
| Two-hand rhythms are marked one hand at a time, within 70 ms or 40% of the gap | As for other rhythms |
| A drill with fewer than four items may ask the same one twice running. `02-app-spec.md` says never | With two items, "not that one again" is the answer. Answers not leaking is the harder rule |
| Which answers are offered comes from one list of the course at a time, and that list is used whole | Where a week has a short and a long list, the long one was only used for its new items, so seeing five choices meant one of the two new ones |
| A question that is paused half way starts over, except a chart or a map of sections, which keep what is written | Silence was marked as the answer |
| In weeks 31 and 32 a unit retest that is due waits for the course's own five | Those days are full |
