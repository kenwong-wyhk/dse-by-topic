# Materials

Statistics, HKDSE Mathematics Paper 1 Section A(2): the longer statistics questions, with unknowns in the data, a
measure given as a condition, or data added or removed. Paper 1 only (owner rule, 2026-11-30). The Section A(1)
questions (read a display, one unknown) are the separate "Statistics and probability" trainer in `../statistics`.

## site/ (the students' page)

- `index.html`: the page. The left column is kept short (owner, 2026-11-30): a "Key facts" card (count the data
  first; mean and sum, median, quartiles, range, IQR, SD and variance, probability, two people chosen, what a leaf can be), a "What the
  question gives" card (the start for each family, the median rule in words), and "Past-paper examples": 2022 Q11,
  2023 Q11 and 2012 Q10 (their short parts fit the left column on one line). Then the demo "Move by move", then "Practise":
  - `#one-step` (1 One step): one move and four plain choices. The Step filter: Mean, Median, Mode, Spread, Unknown,
    Cases, Changes, Agree?, Probability. A step from the middle of a question says what the parts before found.
  - `#step-by-step` (2 Step by step): a whole question, one move at a time, with the data or condition the move uses
    shaded (a leaf or a row of the stem-and-leaf diagram, a datum of a list, a table column, a bar, a box-plot label,
    or the sentence of the question).
  - `#fill-and-solve` (3 Fill and solve): one row per answer of the paper. A "possible values" answer is asked as its
    smallest and greatest value; "Do you agree?", "Is it possible?" and "Is there any change?" end with two buttons.
  - `#progress` (My progress), saved in localStorage (`stat2-trainer-v1`, the hub's record shape) on that device.
- `js/core.js`: the 17 question forms (`FORMS`), the paper answers (`KEYS`), the twins (`TWINS`, new numbers that keep
  the shape of the question: the same number of data, leaves in order, one unknown pair of cases, clean answers),
  and the wrong moves (`TRAPS`: the stem forgotten, the wrong position for a quartile, range and IQR mixed up, the
  ratio turned upside down, the mean used as the sum, the old number of data, one case only, `≤` in the median rule,
  the frequency given as the mode, `sx` for `σx`, the variance for the SD, and more). Exact fractions throughout;
  the standard deviation is `σx` to 3 significant figures.
- `js/app.js`: the stages, the tray, the clock and My progress. `js/demo.js`: the demo, one per family and display
  (2018 Q10 box plot, 2024 stem and leaf, 2016 bar chart, 2021 table); `stat2-demo-hidden` keeps it folded.
- `css/fonts.css` and `vendor/`: the house fonts and KaTeX fonts, embedded by `tools/build.js`.

## The four families (what the question gives)

| Family | Universal start | Questions |
|---|---|---|
| A range or IQR is given | Count the data, then find where Q₁, Q₃ and the ends are. Write the measure with the unknown in it, then solve. A leaf is a whole number from 0 to 9, in order. | 2013, 2018 Q10, 2019, 2020, 2022, 2025, 2026 |
| A mean is given | Sum of the data = mean × number of data. Write the sum with the unknowns in it. Two conditions: use the one with one unknown first. | 2017, 2023, 2024, Mock 1 |
| A median or mode is given | Count the data below it and above it. Number below < number of all the rest; the same for above. Halfway between two values: below = above. | 2016, 2018 Q11 |
| Data added or removed | New sum = old sum + data added − data removed. Count the new number of data, then the new measure. List the cases and check each one. | 2012, 2014, 2015, 2021 |

## The 17 questions and the paper's answers

| Question | Display | Answers |
|---|---|---|
| 2012 Q10 | stem and leaf | (a) mean 18, median 16; (b)(i) 18; (b)(ii) a + b = 33 > 32: not possible |
| 2013 Q10 | list; stem and leaf | (a) median 31, mode 23; (b)(i) (a, b) = (0, 7), (1, 8) or (2, 9); (b)(ii) 260 pairs, 32 favourable, 8/65 |
| 2014 Q11 | box plot | (a) range 73, IQR 21; (b) mean 54, median 55 |
| 2015 Q12 | stem and leaf | (a) mean 55, median 52, range 39; (b) 52 kg and 80 kg |
| 2016 Q12 | bar chart | (a) (a, b) = (12, 8) or (13, 9); (b)(i) 8; (b)(ii) 7.6 |
| 2017 Q11 | stem and leaf | (a) a = 2, b = 3, median 69, SD 7.33; (b) 2/5 |
| 2018 Q10 | box plot | (a) a = 48, b = 62; (b) the range can be 44 ≠ 43: disagree |
| 2018 Q11 | table | (a) k = 1 to 8; (b) k = 3 to 19; (c) k = 9 |
| 2019 Q12 | stem and leaf | (a) c = 4; (b)(i) (a, b) = (0, 7) or (1, 6); (b)(ii) 7.34 |
| 2020 Q11 | stem and leaf | (a) w = 6; (b) 3/10 |
| 2021 Q11 | table | (a) 3; (b) median 2, mode 1: not equal; (c) 42, 11, 10 |
| 2022 Q11 | stem and leaf | (a) a = 2, b = 1; (b)(i) no change; (b)(ii) 7.16 |
| 2023 Q11 | table | (a) n = 6, median 2, IQR 2, variance 0.9; (b) no change in the range |
| 2024 Q11 | stem and leaf | (a) (a, b) = (3, 7), (4, 4) or (5, 1); (b) 21; (c) 11 |
| 2025 Q12 | stem and leaf; box plot | (a) range 42, w = 2; (b)(i) down 5; (b)(ii) yes, less dispersed |
| 2026 Q10 | stem and leaf | (a) w = 3; (b)(i) mode 47; (b)(ii) 190 pairs, 7 favourable, 7/190 |
| Mock 1 Q12 | stem and leaf | (a) a = 8, b = 7; (b) median 64, IQR 15; (c) 39 and 87 |

Two people chosen at once (2013 Q10 (b)(ii), 2026 Q10 (b)(ii)): the start is to count the favourable pairs (owner,
2026-11-30). All pairs: one from each group gives m × n; two from one group of n gives n × (n − 1) ÷ 2. Then
probability = number of favourable outcomes ÷ number of all possible outcomes. No Paper 2 questions are in this trainer.

## tools/

- `check_core.js [N]`: every real question against the paper, then N twins per form (default 2000): every answer
  worked out a second way by brute force (every leaf, frequency or new datum searched over every whole number it
  could be; medians and quartiles by sorting), four different choices with only the first right and every wrong one
  a known trap, every shaded piece present in the question, and stage 3 accepting its own answers and refusing each
  wrong value.
- `audit.js [folder]`: contrast, text size, touch targets and overflow at MacBook and iPad sizes.
- `wraps.js [N]` (with `wrapprobe.js`): no short sentence on two lines (owner, 2026-11-29), through the cards, every
  demo frame and many questions in each stage at MacBook and iPad sizes.
- `tap.js`: a touch-only run-through at iPad size.
- `more-tests/solve-real.js`: stage 3 for all 17 real questions with the keyboard.
- `build.js [folder]`: embeds the fonts; with a folder, writes the artifact copy (page.html, css/, js/).
