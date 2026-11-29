# More browser tests (percentages)

Playwright scripts used while building the percentages trainer. Each opens
`file:///mnt/project-files/percentages/Materials/site/index.html`; change that URL for another topic.
Run with `node <script> <folder-for-screenshots>`.

- `ovf.js`: no sideways scrolling on 80 screen and state combinations.
- `stages.js`: every stage opens from its link, old links redirect.
- `prac.js`: Practise next and 5-question practice sets.
- `tray.js`, `solve3.js`: stage 3 tap tray and a full right fill.
- `fold2.js`, `cont.js`: left column folds; it never jumps or gets its own scroll bar.
- `clock.js`, `jump.js`: the question clock starts when seen; stage links open at the question.
- `walk.js`, `walk3.js`: screenshots of a student's walk through every stage (MacBook, iPad).
