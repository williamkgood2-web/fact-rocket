# Fact Hunter

Math fact practice for kids that plays like a game: every right answer zaps a foe, combos and
daily quests earn gems, and gems dress up the player's own hero. Underneath it is still the
worksheet-style timed test from school, with levels, stars and a parent fact map.
Runs in any browser (phone, tablet, laptop), installs to the home screen, and works offline.

## Run it

```
npm install
npm run dev        # development, auto-reloads on changes
npm run build      # production build into dist/
npm run preview    # serve dist/ on http://localhost:4173 (and your network)
npm test           # logic tests
```

To try it on a phone on the same Wi-Fi: `npm run build`, then `npm run preview`, then open
`http://<this computer's IP>:4173` on the phone. Offline mode and "Add to Home Screen" need HTTPS,
so they only work on localhost or once the app is hosted (see below).

## Host it (free)

`dist/` is a plain static site. Drag it onto Netlify Drop, or publish it with GitHub Pages.
Paths are relative, so it works from any folder or subpath.

## How it's organized

| File | What it does |
| --- | --- |
| `src/skills.ts` | The curriculum: tracks → levels → facts. **Add new skills here.** |
| `src/engine.ts` | Pure logic: building tests, scoring, fact stats, streaks (tested in `engine.test.ts`). |
| `src/rewards.ts` | The game's rules: gems, combos, daily quests, the daily gift, shield power (tested in `rewards.test.ts`). **Tune the economy here** (`GEMS`). |
| `src/shop.ts` | Everything a player can buy or win, and what she has on (tested in `shop.test.ts`). **Add items and prices here.** |
| `src/stickers.ts` | The cards to collect; each has a rule checked against saved progress. |
| `src/store.ts` | Saved data (localStorage), players, unlocking levels, paying out a finished round (`grant`). |
| `src/theme.ts` | Looks (Demon Hunter, Rocket): the words, icons and foes for each. Colors are in `src/theme-hunter.css`. |
| `src/hero.ts`, `src/rocket.ts` | The player's hero, drawn from parts (hair, outfit, gear, pet… or paint, fins, flame) as inline SVG. |
| `src/creatures.ts` | The foes: each kind is a recipe (body, eyes, mouth, colors, extras) drawn as inline SVG. |
| `src/stage.ts` | The battle strip above each problem: hero, foe, combo, zaps. |
| `src/strike.ts` | The reveal at the end of a timed test (every right answer is a hit on the boss). |
| `src/fx.ts`, `src/sound.ts` | Small effects (floating words, sparks, counting numbers) and the sounds, made in code. |
| `src/widgets.ts` | Number pad, problem display, ten-frame hints, gem and reward views, the tab bar. |
| `src/screens/` | One file per screen. |
| `src/style.css`, `src/game.css` | Base styles, and the styles of the game layer. |
| `public/sw.js` | Offline cache. |

### School family sheets

The main path (Within 20) goes through the school's timed sheets, with the same names as on paper.

- **Subtraction** ("−(9 to 11) Families"): stepping stones between Subtract within 10 and the
  Subtraction mix. Each level is every take-away that starts with three numbers in a row, and each
  level moves up by one (9 to 11, 10 to 12, … 18 to 20).
- **Addition** ("+(8 to 11) Families"): five sheets among the addition levels, +(0 to 3), +(4 to 7)
  and +(8 to 11) before Sums to 10, then +(12 to 15) and +(16 to 18) before Sums to 20. Each level is
  every pair of numbers that makes one of its sums, so a part can be bigger than 10 (11 + 0, 14 + 3).
  Only the 8 to 11 sheet was copied from paper; the other four ranges follow the same pattern and are
  set in one place (`addFamilySheet` in `src/skills.ts`).

The school sheets are 20 problems in 2 minutes; saves from before the subtraction sheets were set to
that (and to purple under 4 seconds) once, when the update first loaded. A player's spot on the path
is saved as a place in the list, so each time sheets are added the save is upgraded once to keep her
on the same level (`upgradeToV2`, `upgradeToV4` in `src/store.ts`); sheets that land behind her are
open, marked "New" on the map, and announced once.

### Adding a new skill set later

Add a `Track` to `TRACKS` in `src/skills.ts` with its own levels (each level is a name, a tip,
and a list of facts). Multiplication or missing-number problems need a new `Op` and a matching
`factText` / hint; everything else (tests, scoring, practice, fact stats) works per fact key.

## The game

The math is unchanged; the game is wrapped around it so that practicing well is what pays.

- **Battle stage.** Every problem is a foe. A right answer zaps it; three or more in a row is a combo;
  an answer under the "super fast" time is a lightning strike. Now and then a golden foe turns up.
  The last problem of a practice round is the level's boss.
- **The timed test stays like paper.** Nothing says right or wrong during the test: every answer only
  charges a strike. At the end the strikes are let go at the boss, one hit per right answer, and it
  falls if she passed. The scoring, the rules and the "Let's fix these" list are the same as before.
- **Gems** are earned for right answers, combos, facts known fast for the first time, daily quests and,
  most of all, passing a level. Nothing costs real money and nothing in the shop changes the math.
- **Shield power / rocket fuel** on the home screen is how much of the level she already knows fast.
  When it is full she is ready for the test.
- **Three quests a day** and a **daily gift** that grows with her streak (up to a week).
- **My hunter / My rocket**: a wardrobe and shop. Skin, eyes and everyday hair are free, so every child
  can make a hero who looks like them from the first minute; the rest costs gems, and a few things are
  prizes for real milestones (a perfect test, a week-long streak, 50 facts known fast…).
- **Rush**: an arcade mode. Foes come one at a time and get quicker; three reaching her ends the run.
  It never gets quicker than the "super fast" time a grown-up set.
- **The journey map** replaces the level list, and **My collection** holds her cards and a book of
  every foe she has zapped.
- **Grown-ups** can see gems earned and give a bonus for something away from the screen.

Players from before the game layer get a one-time welcome gift of gems for what they had already earned.

### Tuning it

- Gems per thing: `GEMS` in `src/rewards.ts`. Quests: `newDaily` in the same file.
- Prices, new items and prizes: `ITEMS` in `src/shop.ts`. A new hair color, outfit, paint… also needs its
  colors in `src/hero.ts` or `src/rocket.ts`; a test checks that the shop and the art agree.
- New foes: add a recipe to `DEMONS` or `BLOBS` in `src/creatures.ts`. Levels pick their foes by their
  place on the path, so nothing else needs to change.
- New cards: add to the end of `STICKERS` in `src/stickers.ts`.

## Looks

There is one look. **Demon Hunter** is a neon night-time stage: the foes are demons, the timed test is a
"Demon battle", and the cards are K-pop style photocards. The hero is an original chibi hunter
(long dark-to-pink hair and a glowing glaive to start with) that the player dresses up.
(The app began as Fact Rocket. Its rocket look is still in the code, unused, and the repository,
the saved-data key and the offline cache keep the old name so nobody's progress is lost.)

All the art is drawn in code (inline SVG) and the sounds are made in code, so there is nothing to
download and the app stays small and works offline. Effects are toned down when the device asks for
reduced motion.

## Data

Progress lives in the browser on each device. Parents can download/restore a backup from the
Grown-ups screen. On iPhone/iPad, add it to the Home Screen so Safari doesn't clear the data
after a week of not being used.
