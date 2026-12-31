# Home Note: course and app specification

## About

The source for what Home Note teaches and how it behaves. The app's content is generated from the JSON files here, so a change to the course starts in this folder.

Read the documents in this order.

| File | What it settles |
| --- | --- |
| `docs/00-merge-notes.md` | How the theory plan and the ear plan became one course, and what must not change without asking |
| `docs/01-course.md` | The full course, week by week, with tests (generated from the JSON) |
| `docs/02-app-spec.md` | Screens, session builder, question choice, review, tests, saved data |
| `docs/03-exercises.md` | Question generators, grading, the reference-pitch rules, traps |
| `docs/04-audio.md` | Sound notation, synthesis, scheduling, mic, latency |
| `docs/05-theory-rules.md` | Spelling, numerals, keys, guitar, wording |
| `docs/06-evidence.md` | The research behind the design, and how strong it is |

| Data | Contents |
| --- | --- |
| `data/course.json` | Units, 32 weeks, what opens after which lesson, session blocks and days, reference-pitch stages |
| `data/lessons.json` | 84 lessons: two sound examples, explanation, background for beginners, facts, singing, playing and writing tasks, flashcard, common mistake |
| `data/primer.json` | Start here: six cards for someone who has never studied theory |
| `data/glossary.json` | Every term the course uses, in plain words |
| `data/drills.json` | 42 drill types: introduction, prompt, input, grading, defaults, time target, fallback without a mic |
| `data/theory.json` | Intervals, chords, scales, keys, chord jobs, cadences, borrowed chords, guitar tuning |
| `data/progressions.json`, `data/tunes.json` | Musical material for drills |
| `data/rhythms.json` | Rhythm patterns with tempos, and what each type of rhythm is and how to count it |
| `data/tests.json` | Pass tests, moving-on rules, placement |
| `data/checklists.json` | Model answers and checkpoints for the self-marked test tasks |
| `data/rules.json` | The numbers behind review, question choice, sessions and rhythm marking |
| `data/reference-answers.json` | Computed answers for the engine's unit tests |

When files disagree: the JSON beats the documents, and `02-app-spec.md` beats the others on behaviour. Report the conflict instead of picking quietly.

## Technologies

JSON and Markdown. The two scripts in `tools/` run in Node 22 with no packages.

## Setup

After every change to the data, from the root of the repository:

```bash
node spec/tools/check-data.mjs        # checks the data against itself and against theory it works out separately
node spec/tools/build-course-doc.mjs  # writes docs/01-course.md again
npm run build:data                    # writes the modules the app uses
```
