# CLAUDE.md

Home Note: a static, no-build web app that teaches music theory and ear training as one 32-week course, in areeb's family of tools (`areeb-ece.github.io`, `prereqflow`, `otucalendar`, `satisfactorytools`, `PrayerCalendar`, `LaplaceAnalyser`, `CubeTrace`), served at `/HomeNote/`. The whole course happens inside the app. `spec/` is the source for what it teaches and how it behaves; `PLAN.md` has the build decisions.

## Hard rules

- **No build step, no framework, no dependencies in `package.json`.** Vanilla ES modules, types through JSDoc. Don't add a library without asking areeb.
- **The course is data.** Lessons, weeks, drills, tests, rhythms, tunes and theory live in `spec/data/*.json`. To change what is taught, edit the JSON, run `node spec/tools/check-data.mjs`, then `npm run build:data`, which writes `js/lib/content/*.js`. Never edit the generated modules or hard-code course content in the app. (The CSP has `connect-src 'none'`, so the page can't fetch JSON.)
- **The engine (`js/lib/`) is pure:** no DOM, no audio context, runs in Node, never imports from outside its folder. Views and the audio player use what it returns and do no music theory of their own.
- **Spelling matters.** A note is a letter, an accidental and an octave. The engine must match `spec/data/reference-answers.json` exactly.
- **Answers never leak.** Before the person commits, the answer isn't in the DOM, ARIA text, title, console or a predictable position.
- **Every question is seeded** and can be rebuilt from drill id, parameters and seed.
- **Every mic drill works without a mic.**
- **The cold note check comes before any pitched sound that day** (`spec/docs/03-exercises.md`, section 6).
- **Nothing leaves the tab:** no network calls, accounts or analytics. Mic audio and the person's own song files are never stored.
- **No commercial music.** Ship no recordings, lyrics or tabs. Tunes come from `tunes.json` or the generators.
- **The look comes from the master design files** (`areeb-ece.github.io/public/design/`, served at `/design/`). Local CSS uses their tokens only: no raw colours, sizes or durations. `assets/design/` is an offline copy; refresh it, never edit it. Use the `sd-` components wherever one fits. States are attributes (`aria-*`, `data-*`), not classes.
- **CSP stays strict:** no inline scripts or styles, no `style="…"` in markup (use `el.style.setProperty`), no external requests. The browser check fails on any violation.
- **Saved data is versioned.** Any change to its shape needs a migration and a test that loads an older file.
- **Tests before commits:** `npm test`, then `npm run test:browser` offline and with `DESIGN_DIR=../areeb-ece.github.io/public/design`.

## Voice

Short, plain and calm. Half step, not semitone. Say what happened and what to do next. No streaks, guilt or hype. "Reference pitch", never "perfect pitch".

## Display rules

Copy the "Display rules" section from CubeTrace's `CLAUDE.md` here, word for word, during milestone 1.
