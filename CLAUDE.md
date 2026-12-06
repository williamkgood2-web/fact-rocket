# Notes for Claude

Fact Rocket is a math facts practice app (a PWA with no framework: Vite + TypeScript) that a parent built
for their first grader. See README.md for how the code is organized and how to run it.

## How we work

- The live site is GitHub Pages. **Every push to `main` deploys** (`.github/workflows/deploy.yml` runs
  `npm test`, then builds). So do the work on a branch, run `npm test` and `npm run build`, check the
  change in a browser (Playwright, at phone size 390x844 and iPad size), push the branch, and only push
  to `main` ("make it live") once the owner says so. Then watch the deploy with `gh run watch`.
- After a deploy, the owner closes and reopens the app on the child's device to get the new version.
- The child sees the screens, so kid-facing text uses short, simple words.
- Progress is saved on the child's device (localStorage), so a change must never lose it. Saves have a
  version (`AppData.version`, now 2). The level she's on is stored as an index, so adding or reordering
  levels needs an upgrade in `src/store.ts` (see `upgradeToV2`) and a test.

## Decisions so far

- **Looks.** "Demon Hunter" (the default) is a neon concert-stage look with demons to zap and photocard
  stickers; "Rocket" is the original look. The site is public, so the art and words are original: the
  hunter buddy is only loosely inspired by the child's favorite movie character and has no name in the
  app. Don't copy any movie's characters, names, logos, songs or lyrics.
- **School sheets.** Her class does timed subtraction "families" sheets (e.g. "−(9 to 11) Families"):
  20 problems in 2 minutes. They're stepping stones in the main path (Within 20, levels 18–27, ids
  `f-09`…`f-18`), between Subtract within 10 and the Subtraction mix. The real school order isn't known
  for sure; the levels move up one starting number at a time (9–11, 10–12, …). Adjust if the sheets
  show otherwise.
- **Speed colors** on the Grown-ups fact map step up 2 seconds at a time from the speed setting
  (4 seconds, picked so green means "fast enough to finish 20 in 2 minutes"): purple under 4, green
  up to 6, yellow up to 8, orange slower. Red means missed recently. Yellow and orange facts go to
  Fix the shield.
- **Updates.** The offline helper (`public/sw.js`) checks the server for a new page every time the app
  opens, so updates show on the next open.
