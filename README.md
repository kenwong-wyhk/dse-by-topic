# DSE by topic

HKDSE Mathematics (Compulsory Part) trainers, one per topic, behind one hub page:
<https://kenwong-wyhk.github.io/dse-by-topic/>

Each trainer trains the first decision on a past-paper question: which way in to open it with.
The hub lists every topic in the order it usually comes in the paper (Paper 1 Section A(1), A(2), B; Paper 2 later),
shows each topic's progress, and names one topic to practise next.

## For students

- Open the site once on your MacBook or iPad, then install it so your progress is kept:
  on an iPad, Share, then Add to Home Screen; in Safari on a Mac, File, then Add to Dock.
  In a Safari tab, Safari can delete a site's saved progress after 7 days away; a Home Screen app keeps it.
- After the first open, every topic works with no internet.
- Save progress to a file (on the hub) makes a backup; Load progress adds it back, on the same or another device.

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `hub/hub.js` | The hub page |
| `hub/topics.js` | The topic list: sections, topics in paper order, and for each live topic its folder, storage key and way-in line |
| `manifest.webmanifest`, `icons/` | The Home Screen and Dock app (name "DSE by topic") |
| `sw.js` | The offline copy of every page (built by `tools/assemble.js`; its version changes when any file changes) |
| `shared/fonts.css` | The hub's fonts (the same file the trainers use) |
| `percentages/`, `factorisation/`, ... | One trainer each, the same layout as its own folder: `Materials/site` (the page) and `Materials/tools` (its checks). See each `Materials/README.md`. |
| `tools/` | `assemble.js`, `test.js`, `fraction-highlights.js`, `icons.js`, `wrapprobe.js`, `sw.template.js` |

Progress stays in the browser on that device (localStorage). Each trainer keeps its own record under its own key
(`pct-trainer-v2`, `fact-trainer-v1`, ...); the hub reads those records and never changes them, except when a
progress file is loaded, which only adds answers that are missing.

## Adding or updating a topic

The trainers are built and fine-tuned in their own folders, outside this repo. This repo is put together from them:

1. In `hub/topics.js`, give the topic's row its `dir`, `key`, `prefix` and `way` (45 characters or fewer).
2. `node tools/assemble.js <this repo's folder>` copies every live trainer in, adds an "All topics" link and the
   app and offline lines to each trainer page, and writes `sw.js`. It stops if a trainer no longer saves under the
   key in `topics.js`. (Set `TOPICS_DIR` if the trainer folders are not next to the hub's own folder.)
3. `node tools/test.js <folder>` (Playwright with Chromium) checks the hub, every trainer, the progress lines,
   Practise next, saving and loading a progress file, offline use and updates, wrapped sentences and tap sizes
   at MacBook and iPad widths, and that every highlight shades the whole of any fraction inside it
   (`node tools/fraction-highlights.js <trainer folder>` runs that last check alone, also on a trainer not yet on the hub). Safari itself is not tested here: check a new version on one iPad and one Mac.

## Licences

The fonts are embedded in `shared/fonts.css` and in each trainer's `css/fonts.css`: Oswald
(SIL Open Font License 1.1), Tinos (Apache License 2.0) and the KaTeX fonts (MIT). The licence texts are in each
trainer's `Materials/site/vendor/` folder.
