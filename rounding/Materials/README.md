# Materials

## site/ (the students' page)

- `index.html`: the page. The universal start in the left column, four cards that fold from their headings:
  Rounding, The last digit you keep, Measured to the nearest unit, A claim about a total. Each has a worked example
  built from a real question (2020 Q3, 2014 Q3, 2017 Q9, 2023 Q3): the question, then the working, with blue lines
  saying what the next lines do. Then the demo "Move by move", then "Practise" with three stages and a progress view:
  - `#one-step` (1 One step): one move and four choices. The Step filter: Last digit (where to cut), Round (up, down
    or off, with the cut already made), Error, Least value, Total, Upper limit, Total's upper limit, Lower
    limit, Decide. A wrong pick shows no tip, only
    the move in words and the right line, highlighted.
  - `#step-by-step` (2 Step by step): a whole question, one move at a time (2 a part for rounding, 5 for a
    measurement, 7 when the least total is below the upper limit). The condition the move uses is highlighted in the question (the place, then the direction word;
    the measurement, the number of items, the claim, the question asked) and the part being worked on has a blue
    rule. "So far" collects the lines. The end shows the answers, the type and its universal start.
  - `#fill-and-solve` (3 Fill and solve): rounding rows show the number as digit buttons: tap the last digit you keep
    (the cut digits turn grey), then write the answer. Measurement rows: the maximum absolute error, the least possible
    value, the least possible total (in the claim's unit), the upper limit of the claim, (when the least total is below it) the upper limit of the total and the
    lower limit of the claim, then the conclusion (two
    buttons in the paper's own words). Numbers come from a tray (digits, point, delete, Next) or the keyboard (digits,
    `.`, Backspace, Enter or Tab). Rows get a tick or a cross after Check, with no tip. The worked solution, another
    route (measurements only) and "Check your answer" each sit behind a button.
  - `#progress` (My progress): "Practise next" (wrong moves made at least twice in the last 50 answers, with the tip;
    types under 80% right first time), totals per stage, and tables by step and by family, each with a Practise
    button for a set of 5. Saved in localStorage (`rnd-trainer-v1`, shape `{v, log: [{d, ok, t, tr or trs}]}`, as
    the topic hub expects) on that device only.
  - Filters (stages 2 and 3): New numbers (twins), Real DSE, or Both; and the family (Rounding, Measured).
  - Layout, clock and folding as in the other trainers. From 1100 px the cards form a left column
    (clamp(24rem, 37%, 28rem), so the paper's sentences in the worked examples stay on one line) that never has its
    own scroll bar (`rnd-topics` in localStorage).
- `js/core.js`: the 6 question forms (`FORMS`) and the paper answers (`KEYS`). All numbers are whole numbers at a
  fixed scale, so rounding and totals are exact. Each step has four choices: the right one and wrong ones tagged with a
  wrong move in `TRAPS` (cutting at the wrong place, mixing up significant figures and decimal places, rounding the
  wrong way, rounding one digit at a time, leaving out the zeros; the whole unit as the error, halving the wrong unit,
  adding the error, taking the error off once, the measured value for the total, units, the wrong limit, comparing
  with the claim itself, the wrong conclusion, comparing decimals wrongly). `checkRow()` marks a stage 3 row and
  `rowAnswer()` gives the right one.
  Twins: rounding keeps the paper's parts with a new number (no carry past a 9, no trailing zero after the point,
  something always cut). Measurements keep the item, units and unit size with new M and N; three kinds of claim:
  above the least total's range as in every paper (about 70%, owner's choice), possible (about 15%), and below the
  upper limit of the total (about 15%, wrong at the lower limit). Never on a boundary, never written like 106.0. Owner (2026-11-29):
  a possible claim needs both limits, so when the least total is below the upper limit the question goes on to the
  upper limit of the total and the lower limit of the claim. The claim card has two worked examples of this, built
  from 2017 Q9 with the claim changed to 24.3 L (possible) and 24.7 L (wrong at the lower limit).
- `js/app.js`: the stages, the tray, the highlighting, the feedback and My progress.
- `js/demo.js`: the demo. Rounding (2020 Q3): the last digit kept is boxed and cut, the direction changes it or not,
  then the cut places fill. Measured (2017 Q9): the measurement as a range on a number line, then the possible totals
  and the claim's range on one line. "I understand now" folds it (`rnd-demo-hidden`).
- `css/fonts.css` and `vendor/`: the house fonts and KaTeX fonts, embedded by `tools/build.js`.

## Classification of the 6 questions

| Question | Given | Parts | Family |
|---|---|---|---|
| 2014 Q3 | 123.45 | up to 1 sig. fig. (200); off to the nearest integer (123); down to 1 d.p. (123.4) | rounding |
| 2018 Q3 | 265.473 | up to the nearest integer (266); down to 1 d.p. (265.4); off to 2 sig. fig. (270) | rounding |
| 2020 Q3 | 534.7698 | up to the nearest hundred (600); down to 2 d.p. (534.76); off to 2 sig. fig. (530) | rounding |
| 2013 Q8 | 100 g to the nearest g; 32 packs; claim 3.1 kg to 0.1 kg | (a) 99.5 g; (b) 3.184 kg > 3.15 kg, impossible | measured |
| 2017 Q9 | 200 mL to the nearest 10 mL; 120 bottles; claim 23.3 L to 0.1 L | (a) 195 mL; (b) 23.4 L > 23.35 L, disagree | measured |
| 2023 Q3 | 220 g to the nearest 10 g; 250 packets; claim 53.6 kg to 0.1 kg | 53.75 kg > 53.65 kg, not correct | measured |

## tools/

- `check_core.js [N]`: every real question against the paper, then N twins per form (default 2000): rounding against
  a second digit-by-digit rounding, measurements against plain sums and the overlap of the two ranges, four
  different choices with only the first right, and stage 3 accepting its own answers and refusing wrong ones.
- `audit.js [folder]`: contrast, text size, touch targets and overflow at MacBook and iPad sizes.
- `wraps.js [N]` (with `wrapprobe.js`): no short sentence on two lines (owner, 2026-11-29), through the cards, every
  demo frame and many questions in each stage at MacBook and iPad sizes.
- `tap.js`: a touch-only run-through at iPad size.
- `more-tests/solve-real.js`: stage 3 for all 6 real questions with the keyboard.
- `build.js [folder]`: embeds the fonts; with a folder, writes the artifact copy (page.html, css/, js/).
