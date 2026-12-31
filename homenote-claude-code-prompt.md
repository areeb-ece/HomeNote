# Build Home Note: a music theory and ear training course that runs entirely in the browser

You are the lead engineer on a new tool in my family of static sites. The course is already designed. Your job is to build the web app that teaches it, not to redesign it.

## Goal

Someone who plays a bit of guitar opens the app, presses Start, and is taught, drilled, tested and moved forward for 32 weeks without needing any other app, site or notebook. By the end they can work out an unfamiliar song by ear, explain why its chords work, and name its key from memory using three reference notes.

The repo is `HomeNote` (wordmark `HOME/NOTE`), served by GitHub Pages at `/HomeNote/`. I use it on a CachyOS laptop, with a guitar through a Scarlett 2i2, and on an Android phone.

## Read first, fully, before planning

1. `CLAUDE.md` and `spec/README.md`, then every file in `spec/docs/` in number order.
2. `spec/data/*.json`. Read `course.json`, `drills.json`, `theory.json` and `tests.json` whole. For `lessons.json`, read at least weeks 1, 5, 13, 19 and 30.
3. The sibling repo `CubeTrace` as your template: `CLAUDE.md`, `PLAN.md`, `index.html`, `css/style.css`, `js/theme.js`, `js/store.js`, `js/ui.js`, `tests/`, `.github/workflows/test.yml`.
4. `areeb-ece.github.io`: `CLAUDE.md` and `public/design/`.

Run `node spec/tools/check-data.mjs`. It should print OK.

If you can't reach the sibling repos, stop and tell me. Don't guess at their conventions.

## Then write PLAN.md and stop

Don't write app code until I approve the plan. `PLAN.md` covers:

- What you found in the sibling repos that shapes this one.
- Module map: every file in `js/lib/`, `js/audio/`, `js/views/` and what it owns.
- The data flow from a drill's `make()` to sound, answer, grade, review and saved state.
- How each screen looks at 360 px and at 1440 px, described or sketched in text.
- Anything in `spec/` that is contradictory, missing or a bad idea, with your suggested fix.
- The milestones below, adjusted if you see a better cut.
- These decisions, each with your recommendation and what would change your mind:
  - **D1 Name:** Home Note, or something better.
  - **D2 Stack:** no build step and vanilla ES modules, like the siblings (my default).
  - **D3 Sound:** everything synthesized (my default), or a small set of openly licensed samples kept in the repo.
  - **D4 Notation:** hand-drawn SVG staff, fretboard, piano and grid (my default), or a library.
  - **D5 Progress across devices:** backup file only (my default), since there is no server.
  - **D6 Offline:** a service worker in the last milestone.

## Constraints

`CLAUDE.md` holds the hard rules. The ones most likely to be broken here:

- Course content comes from `spec/data/`. Never write music facts, lesson text or pass marks into app code. If the data is wrong or thin, say so and propose the edit to the JSON.
- The page can't fetch: `connect-src` is `'none'`. Generate JS modules from the JSON with `npm run build:data`, commit them, and test that they match. The page's CSP also needs `media-src blob:` for local song files, and `worker-src 'self'` and `manifest-src 'self'` once offline support lands.
- No answer may be visible, or in the accessibility tree, before the person commits.
- No pitched sound before the day's cold note check. Treat this as a correctness bug, not a detail.
- Ask before adding a dependency, changing the course design, or touching another repo.

## Milestones

Finish each one completely, with tests, before the next. Commit in small steps. After each, tell me what works, what you checked and what you're unsure about.

1. **Foundation.** Shell, shared design wiring, data build, saved state, theory engine. *Done when* the engine reproduces every entry in `reference-answers.json`, and all 15 themes pass the contrast tests.
2. **Sound and lessons.** Audio engine, all sounds, sound-notation player, lesson screen, staff, fretboard, piano and rhythm drawings. *Done when* all 84 lessons open and both examples play, and the pitch tests in `04-audio.md` pass.
3. **First real use: weeks 1 to 5.** Session player, question choice, review, cards, the drills those weeks need, rhythm tapping with latency calibration, mic pitch detection with fallbacks, reference pitch stage 1, unit tests 1 and 2, placement for those two units. *Done when* a simulated student goes from first run to passing Unit 2 in the browser check. **Stop here and let me use it.**
4. **Core of the course: weeks 6 to 21.** The remaining drills for units 3 to 6, both checkpoints, reference stages 2 to 4, Song lab with practice songs and local files, Sketchpad with MIDI export.
5. **The rest: weeks 22 to 32.** Drills for units 7 to 10, form, key change, polyrhythm, capstone, reference stage 5, full placement.
6. **Finish.** Progress, course map, reference lookup, backup and restore, offline, keyboard and screen reader pass, README. Then propose, without making, the portfolio changes: a draft tool page and the reserved `homenote` slug.

Once the drill contract and its tests are fixed in milestone 3, drills are independent of each other. Hand them to subagents if you have them, with the contract, the drill's entry in `drills.json` and the test pattern. Review what comes back yourself.

## How to check your work

- **Unit tests** (`node --test`): the theory engine against `reference-answers.json`; every drill's `make()` over 500 seeds (valid question, the right answer grades as right, a wrong one as wrong, no repeats that break the rules); `buildSession()` for every week, day and length, with minutes that add up; review steps; saved-data migrations; rendered sounds within 5 cents.
- **Bias tests** for the traps in `03-exercises.md`: over 2,000 questions, no answer is favoured by position, loudness, length or key cue.
- **Simulated students:** one who is always right, one always wrong, one 70% right, and one who disappears for three weeks. Run each through all 32 weeks. Nobody gets stuck, nothing is taught after it is tested, and no session runs over its time by more than one question.
- **Browser check** (Playwright, like CubeTrace): a full session by keyboard only and by touch at 360 px, no CSP violations, no console errors, mic refused, and a check that the answer isn't in the page before committing.
- **Look at it.** Take screenshots of each new screen in Night and Paper, at both widths, and fix what looks wrong before telling me it's done.

You can't hear the app. Say so when a judgment depends on listening, and give me a short list of things to listen for.

## When something is unclear

If it changes what the course teaches, ask. If it's a detail I could change in a minute, pick the simpler option, note it in `PLAN.md` and keep going.

Start by reading, then write `PLAN.md`.
