# Fact Rocket

Math fact practice for kids: worksheet-style timed tests, levels, stars, and a parent fact map.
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
| `src/theme.ts` | Looks (Demon Hunter, Rocket): the words and icons for each. Colors are in `src/theme-hunter.css`. |
| `src/art.ts` | Drawings for the Demon Hunter look (the hunter buddy, the emblem and the demons), as inline SVG. |
| `src/engine.ts` | Pure logic: building tests, scoring, fact stats, streaks (tested in `engine.test.ts`). |
| `src/store.ts` | Saved data (localStorage), players, unlocking levels. |
| `src/widgets.ts` | Number pad, problem display, ten-frame hints. |
| `src/screens/` | One file per screen. |
| `public/sw.js` | Offline cache. |

### Subtraction families

The main path (Within 20) goes through the school's timed subtraction sheets ("−(9 to 11) Families")
as stepping stones between Subtract within 10 and the Subtraction mix: each level is every take-away
that starts with three numbers in a row, and each level moves up by one (9 to 11, 10 to 12, … 18 to 20).
The school sheets are 20 problems in 2 minutes; saves from before this change were set to that (and to
purple under 4 seconds) once, when the update first loaded.

### Adding a new skill set later

Add a `Track` to `TRACKS` in `src/skills.ts` with its own levels (each level is a name, a tip,
and a list of facts). Multiplication or missing-number problems need a new `Op` and a matching
`factText` / hint; everything else (tests, scoring, practice, fact stats) works per fact key.

## Looks

Each player has a look, picked on the welcome screen or under Grown-ups → Timed test rules → Look.
**Demon Hunter** (the default) is a neon night-time stage: demons in practice get zapped by right answers,
the timed test is a "Demon battle" with a golden shield bar, and stickers become K-pop photocards.
A hunter buddy (an original chibi character: long dark-to-pink hair, a glowing glaive) says hi on the
home screen, pops up to cheer each zapped demon, and celebrates on the finish screens.
**Rocket** is the original bright purple look. Progress is the same either way; only the look changes.

## Data

Progress lives in the browser on each device. Parents can download/restore a backup from the
Grown-ups screen. On iPhone/iPad, add it to the Home Screen so Safari doesn't clear the data
after a week of not being used.
