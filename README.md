# Home Note

Music theory and ear training as one 32-week course that runs entirely in the browser.

## Table of Contents

- [About](#about)
- [Screenshots](#screenshots)
- [Features](#features)
- [Technologies](#technologies)
- [Setup](#setup)
- [Usage](#usage)
- [Project Status](#project-status)
- [Credits](#credits)
- [Author](#author)
- [License](#license)

## About

Home Note teaches someone who plays a bit of guitar or keyboard, from no theory at all to working out an unfamiliar song by ear and explaining why its chords work. Press Start and it runs the day's session: lessons, drills, tests and review, in the order the course needs them.

A course like this is usually spread over several apps, a flashcard deck, a notebook and music software. Home Note puts all of it in one place, with no account and nothing sent anywhere.

<!-- TODO: areeb, add a sentence on why you made it. -->

Live at <https://areeb-ece.github.io/HomeNote/>.

## Screenshots

![A practice song in the Song lab, marked: four bars of melody, bass and chords written as numbers and numerals, with one wrong melody note showing what it was](./docs/images/screenshot.webp)

## Features

- **Today:** the day's session, built for 5, 20, 30, 50 or 70 minutes. A short placement test lets you start later than week 1.
- **Lessons:** 84 of them, each in five steps: hear it, sing it, play it, name it, write it.
- **Drills:** 42 kinds, covering scale notes, intervals, chords, progressions, keys, rhythm, reading and spelling. They bring back what you got wrong and change one thing at a time once it gets easy.
- **Reference pitch:** before the day's first sound you sing a note from memory. The course builds up from E to E, A and C.
- **Song lab:** loop and slow down your own audio file and chart it, or write down a song the app makes up and have it marked.
- **Sketchpad:** melody, chords, bass and drums on a small sequencer, saved as MIDI or WAV.
- **Microphone, if you want it:** it hears you sing, play and tap. Every drill also works without one.
- **Private:** audio never leaves the tab and is never stored. Progress is saved in the browser, with a backup file to keep it safe or move it to another device.

## Technologies

- HTML, CSS and JavaScript (ES modules, types through JSDoc): no build step, no framework and no dependencies (`package.json` lists none)
- Web Audio for every sound, all synthesized in the app, and for pitch and tap detection from the microphone
- SVG, drawn by the app, for the staff, fretboard, piano, piano roll and rhythm grid
- JSON for the course, turned into JavaScript modules by a Node script
- The shared design files of [areeb-ece.github.io](https://areeb-ece.github.io/) (`/design/`: themes, components, settings panel), with an offline copy in `assets/design/`
- Node.js 22 in CI, with its built-in test runner
- Playwright 1.56.1 with Chromium for the browser checks, installed with `--no-save` so it never enters `package.json`

### How it's put together

```text
spec/                the course: what it teaches and how the app behaves
  data/              lessons, weeks, drills, tests, rhythms, tunes and theory, as JSON
  tools/             checks the data, writes the readable course document
scripts/             build-data.mjs turns spec/data/ into js/lib/content/
js/lib/              the engine: theory, question generators, marking, session planning,
                     sound synthesis, pitch detection. No page or audio access, so it runs in Node
js/audio/            the player, the microphone, and the gate that keeps pitched sound
                     behind the day's note check
js/views/            one file per screen, plus the drawings and the answer inputs
css/                 local styles, written with the shared design tokens only
assets/              icon, font, offline copy of the shared design
tests/               unit tests (*.test.js), browser checks (*-check.js) and the local server
```

- **The course is data.** To change what is taught, edit the JSON and run the two commands under [Changing the course](#changing-the-course). The app holds no lesson text or music facts of its own.
- **Every question comes from a seed,** so any question can be built again exactly.
- **Answers don't leak.** Until you answer, nothing on the page, or in what a screen reader is told, gives the answer away. The tests try to guess their way through every drill.

## Setup

Prerequisite: Node.js (CI uses 22). There is nothing to install to run the app or the unit tests.

```bash
git clone https://github.com/areeb-ece/HomeNote.git
cd HomeNote
npm run serve        # http://localhost:8080/HomeNote/
npm test             # checks the course data, then runs the unit tests
```

<!-- TODO: say which Node version is the minimum; only CI's 22 is pinned. -->

The browser checks need Playwright and a Chromium:

```bash
npm i --no-save playwright@1.56.1
npx playwright install chromium
npm run test:browser
```

To use the real shared design files, from a checkout of the portfolio next to this repository:

```bash
DESIGN_DIR=../areeb-ece.github.io/public/design npm run serve
DESIGN_DIR=../areeb-ece.github.io/public/design npm run test:browser
```

### Changing the course

Edit the JSON in `spec/data/`, then:

```bash
node spec/tools/check-data.mjs   # checks the data against itself and against the theory
npm run build:data               # writes the modules in js/lib/content/
```

Never edit `js/lib/content/` by hand. [spec/README.md](./spec/README.md) says what each file holds.

## Usage

1. On the first visit, read the short introduction if theory is new to you, choose guitar or keyboard, and set up the microphone and tap timing. You can skip both.
2. Each day, open **Today**, do the cold note check before any other sound, pick how long you have and press **Start**. You can leave a session and pick it up later the same day.
3. Use **Practice** for any single drill, and **Course** to read a lesson again.
4. Download a backup from **Settings** now and then: progress lives only in that browser.

## Project Status

**In progress.** The whole course works, from week 1 to week 32. Still to come:

- the Reference screen (look up and hear scales, chords, intervals and terms)
- the Progress screen (accuracy and speed over time)
- use without a connection
- a keyboard and screen reader pass over the whole app

## Credits

- The studies behind the course's order and methods, and how strong each one is, are listed in [spec/docs/06-evidence.md](./spec/docs/06-evidence.md).
- The tunes are traditional or from the 19th century and earlier. The app ships no commercial music.
- [mononoki](https://github.com/madmalik/mononoki) by Matthias Tellen, SIL Open Font License (`assets/fonts/OFL-mononoki.txt`).
- Libre Franklin, served through the portfolio's shared design files.
- The app shell follows [Cube Trace](https://github.com/areeb-ece/CubeTrace).

## Author

areeb: [areeb-ece.github.io](https://areeb-ece.github.io/) and [github.com/areeb-ece](https://github.com/areeb-ece).

## License

MIT, see [LICENSE](./LICENSE).
