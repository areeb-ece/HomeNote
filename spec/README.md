# Home Note: course and app specification

Read in this order.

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
| `data/course.json` | Units, 32 weeks, session blocks and minutes, reference-pitch stages |
| `data/lessons.json` | 84 lessons: two sound examples, explanation, facts, singing, playing and writing tasks, flashcard, common mistake |
| `data/drills.json` | 42 drill types: prompt, input, grading, defaults, time target, fallback without a mic |
| `data/theory.json` | Intervals, chords, scales, keys, chord jobs, cadences, borrowed chords, guitar tuning |
| `data/progressions.json`, `rhythms.json`, `tunes.json` | Musical material for drills |
| `data/tests.json` | Pass tests, moving-on rules, placement |
| `data/reference-answers.json` | Computed answers for the engine's unit tests |

`node spec/tools/check-data.mjs` checks the data against itself and against theory it works out separately. Run it after every change to the data.

When files disagree: the JSON beats the documents, and `02-app-spec.md` beats the others on behaviour. Report the conflict instead of picking quietly.
