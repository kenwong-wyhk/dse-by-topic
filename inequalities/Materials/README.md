# Materials

## site/ (the students' page)

- `index.html`: the page. The universal start in the left column (Each inequality, And, Or, Part (b), each folding
  from its heading and each with a worked example built from a real question), the demo "From two ranges to one",
  then "Practise" with three stages and a progress view, each with its own link:
  - `#one-step` (1 One step): one step only, picked from four options. The Step filter chooses Solve (one
    inequality gives which range), Join (two ranges and "and"/"or" give which range) or Integers (part (b) from a
    given range). A wrong pick shows no tip, only the working (the universal-start lines, or the number line, or
    the list of integers) with the right result highlighted.
  - `#step-by-step` (2 Step by step): a whole question. Each piece of the stem is highlighted in turn (1st
    inequality, 2nd inequality, the joining word, the ask in (b)) and the student picks what it gives; the results
    build up under "So far". "Fill and solve this question" carries the same question to stage 3.
  - `#fill-and-solve` (3 Fill and solve): each highlighted piece has a row in the same colour:
    `x [sign] [number]` for each inequality, the joined range (first choose its form: `x □ □`, `□ □ x □ □`,
    all real numbers, `x ≠ □`, no solution), and the answer to (b). The boxes are buttons filled from a tray:
    signs, forms, or a keypad (digits, −, ., /, a comma for "find all integers", delete, Next). On a keyboard:
    `<` or `>` then `=` for ≤ or ≥, digits, `-`, Backspace, Enter or Tab for the next box. Ends may be typed as
    decimals or fractions. Rows get a red tick or cross after Check, with no tip (the wrong move is still recorded).
    The worked solution (with a number line) and the optional faster route are behind buttons. No SOLVE check.
  - `#progress` (My progress): "Practise next" (wrong moves made at least twice in the last 50 answers, with the
    tip; types under 80% right first time), totals per stage, and tables by step (stage 1) and by type (stages 2
    and 3), each with a Practise button for a set of 5. Saved in localStorage (`ineq-trainer-v1`) on that device only.
  - Filters (stages 2 and 3): New numbers (twins), Real DSE, or Both; and And, Or, or both families.
  - Layout, clock and folding are the same as the percentages trainer: one column on phones and iPad portrait; from
    1100 px a left column that never has its own scroll bar (`topics()` in `app.js`, `ineq-topics` in localStorage);
    the clock starts when the question first comes into view.
- `js/core.js`: the 15 question forms (`FORMS`, keyed by year, plus `Mock`). Each holds the paper's wording
  (style both / solveBoth / compound / double), the joining word, the ask in (b), and the inequalities as
  `m(px + q)/d + c` sides with exact fractions. `solve()` and `working()` give the universal-start lines,
  `AND`/`OR` join two ranges, `ints()` and `askAnswer()` answer part (b). Twins keep the paper's signs, the
  order of the two ends, whether the end is a whole number, and the type; the 2026 double inequality keeps its
  shared middle number. `wrongSolves()` and `wrongAnswers()` build the distractors, each tagged with a wrong move
  in `TRAPS` (not reversing, reversing for a positive number, multiplying only the fraction, a bracket not
  expanded, moving a term without changing its sign, dividing the wrong way, and/or swapped, the wrong end kept,
  an end counted or left out, 0 counted, and so on). `numberLine()` draws the number line as SVG.
- `js/app.js`: the stages, the tray, the feedback and My progress.
- `js/demo.js`: the region demo, step by step, using `joinLine()` from `core.js` (the same hatched picture as the worked solutions: / amber for the first range, \ blue for the second, the overlap cross-hatched, the kept part outlined, the answer under the line) (and/or switch; ranges opposite ways from Mock 1 Q4, the same way from 2026 Q6).
  "I understand now" folds it (`ineq-demo-hidden`).
- `css/fonts.css` and `vendor/`: the house fonts and KaTeX fonts, embedded by `tools/build.js`.

## tools/

- `check_core.js [N]`: checks every real question's answers against the paper, then N twins per form (default
  2000): each range is compared with test points, the joined range and part (b) with brute-force integers, and
  each option set has exactly one right answer. Run: `node tools/check_core.js`.
- `audit.js [folder]`: contrast, text size, touch targets and overflow at MacBook and iPad sizes.
- `tap.js`: a touch-only run-through at iPad size.
- `more-tests/`: Stage 3 for all 15 real questions with the tray, and keyboard entry.
- `build.js [folder]`: embeds the fonts; with a folder, writes the artifact copy (page.html, css/, js/).
