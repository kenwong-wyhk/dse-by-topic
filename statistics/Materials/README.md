# Materials

Statistics and probability, HKDSE Mathematics Paper 1 Section A(1): read a frequency table, bar chart, pie chart,
stem-and-leaf diagram, box-and-whisker diagram or grouped table; find the mean, median, mode, range, inter-quartile
range, standard deviation or a probability; or find one unknown from one condition. Paper 1 only (owner rule,
2026-11-30). The Section A(2) statistics questions (several unknowns, changes to the data) are a separate trainer.

## site/ (the students' page)

- `index.html`: the page. The universal start in the left column is kept short (owner, 2026-11-30): a "Key facts"
  card (frequency table first; mean, median, mode, range, IQR, SD, probability), an "An unknown in the data" card (the
  method for each given fact), and "Past-paper examples": 2021 Q9, 2023 Q9 and 2016 Q9, which between them use most
  of the facts. Each example shows the question, then the working, with blue lines saying what the next lines do. Then the demo "Move by move", then "Practise":
  - `#one-step` (1 One step): one move and four plain choices. The Step filter: Read, Mean, Median, Mode, Spread,
    Unknown, Cumulative, Probability, Changes. A step from the middle of a question says what the parts before found.
    A wrong pick shows no tip, only the move in words and the right line, highlighted.
  - `#step-by-step` (2 Step by step): a whole question, one move at a time. The data the move uses is shaded in the
    question (a table column, a bar, a pie sector, a box-plot label, a row of a grouped or cumulative table, a row of
    the stem-and-leaf diagram, or the condition in the words) and the part being worked on has a blue rule. "So far"
    collects the results. The end shows the answers, the type and its universal start.
  - `#fill-and-solve` (3 Fill and solve): one row per answer of the paper. Numbers come from a tray (digits, point,
    `/` for a fraction, delete, Next) or the keyboard (digits, `.`, `/`, Backspace, Enter or Tab). A probability may
    be a fraction or a decimal; a standard deviation is marked to 3 significant figures. 2012 (b) ends with two
    buttons in the paper's words. Rows get a tick or a cross after Check, with no tip. The worked solution, the
    faster route (where there is one) and "Check your answer" (the calculator's SD mode) each sit behind a button.
  - `#progress` (My progress): "Practise next", totals per stage, and tables by step and by family, each with a
    Practise button for a set of 5. Saved in localStorage (`stat-trainer-v1`, the hub's record shape) on that device.
  - Filters (stages 2 and 3): New numbers (twins), Real DSE, or Both; and the family.
- `js/core.js`: the 14 question forms (`FORMS`) and the paper answers (`KEYS`). All arithmetic is exact (fractions);
  the standard deviation is the population one, `σx`. Each step has four choices: the right one and wrong ones
  tagged with a wrong move in `TRAPS` (adding the values, not the frequencies; one middle datum only; the largest
  frequency as the mode; `sx` for `σx`; the unknown left out of the total; the wrong side of "more than"; the class
  limit for the class mark; frequency and cumulative frequency mixed up; the stem forgotten; `≤` in the median
  condition; and more). `checkRow()` marks a stage 3 row and `rowAnswer()` gives the right one. Displays (tables,
  SVG bar, pie and box charts, stem-and-leaf) are drawn from the same numbers, so a twin's chart always matches.
- `js/app.js`: the stages, the tray, the clock and My progress. `js/demo.js`: the demo (2019 pie chart, 2024
  probability given, 2016 cumulative), one step a frame, the data shaded; `stat-demo-hidden` keeps it folded.
- `css/fonts.css` and `vendor/`: the house fonts and KaTeX fonts, embedded by `tools/build.js`.

## The four families (the condition the question gives)

| Family | Universal start | Questions |
|---|---|---|
| All the data given | Write the data as a frequency table, with the total (a pie chart: the angles are the frequencies). Then the rule for each thing asked. | 2013, 2014, 2019, 2020 |
| A probability is given | Count the favourable outcomes, and all possible outcomes with the unknown. Probability = number of favourable outcomes ÷ number of all possible outcomes. Solve, then use the complete table. Faster (optional): the group without the unknown fixes the total. | 2017, 2021, 2024, Mock 1 |
| A cumulative frequency table | Cumulative frequency = the one before + this frequency. The last one is the total. Class marks for the mean. | 2016, 2022, 2026 |
| A range, IQR or median is given | Write the measure with the unknown in it. Median given: the number below it < the number of all the rest; the same for above. | 2012, 2023, 2025 |

## The 14 questions and the paper's answers

| Question | Display | Answers |
|---|---|---|
| 2012 Q7 | box plot | (a) a = 11.3, b = 15.3; (b) new longest time 15.2 s, below Q₃: I agree |
| 2013 Q9 | bar chart | (a) 72 employees, mean 3.5, IQR 2, SD 1.5; (b) new SD 1.45, decrease 0.0485 |
| 2014 Q4 | table | 40 students, median 1, mode 2, SD 0.889 |
| 2016 Q9 | grouped + cumulative | (a) x = 6, y = 22, z = 40; (b) 2/5 |
| 2017 Q7 | pie chart | (a) x = 40; (b) winter 72°, 900 students |
| 2019 Q8 | pie chart | angle for 5 rings 72°; (a) mode 2; (b) mean 4; (c) 9/20 |
| 2020 Q9 | table | (a) 40 students, mean 5.4, median 5.5, SD 0.917; (b) new median 5, decrease 0.5 |
| 2021 Q9 | bar chart | (a) k = 28; (b) range 5, IQR 2, SD 1.43 |
| 2022 Q9 | grouped + cumulative | (a) x = 12; (b) b = 5, mean 19; (c) 3/5 |
| 2023 Q9 | stem and leaf | (a) a = 2, mean 36, mode 33; (b) 7/12 |
| 2024 Q9 | table | (a) k = 6; (b) mean 5, mode 3, median 4 |
| 2025 Q9 | table | (a) least s = 10; (b) greatest s = 12; (c) greatest SD 1.51 |
| 2026 Q9 | grouped + cumulative | (a) a = 4, b = 19; (b) h = 1, mean 116 |
| Mock 1 Q9 | table | (a) k = 11; (b) median 2, mode 1, SD 1.21 |

2012 twins always "agree" (the new longest time lies between the median and Q₃), as the paper does: a "disagree"
case would rest on arguable wording. No Paper 2 questions were taken out of this trainer.

Taken out (owner, 2026-11-30: pure probability questions do not belong here): 2015 Q3 (one card from each of two
bags, the probability of a sum less than 9) and 2018 Q4 (white, black and red balls, find n from the probability of
red). They belong to the Section B probability trainer.

## tools/

- `check_core.js [N]`: every real question against the paper, then N twins per form (default 2000): every answer
  worked out a second way by brute force (the data written out in full; every whole number tried for an unknown),
  four different choices with only the first right and every wrong one a known trap, and stage 3 accepting its own
  answers (a probability as a fraction or a decimal) and refusing each wrong value.
- `audit.js [folder]`: contrast, text size, touch targets and overflow at MacBook and iPad sizes.
- `wraps.js [N]` (with `wrapprobe.js`): no short sentence on two lines (owner, 2026-11-29), through the cards, every
  demo frame and many questions in each stage at MacBook and iPad sizes.
- `tap.js`: a touch-only run-through at iPad size.
- `more-tests/solve-real.js`: stage 3 for all 14 real questions with the keyboard.
- `build.js [folder]`: embeds the fonts; with a folder, writes the artifact copy (page.html, css/, js/).
