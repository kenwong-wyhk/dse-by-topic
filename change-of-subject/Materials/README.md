# Materials

## site/ (the students' page)

- `index.html`: the page. The universal start in the left column (Every question, Numbers in front, Letters in
  front, Subject in a denominator, Part (b): a change), each folding from its heading and each with a worked example
  built from a real question (the question, then the paper's working with a blue line saying what the next lines do).
  Then the demo "From a formula to its subject", then "Practise" with three stages and a progress view, each with its
  own link:
  - `#one-step` (1 One step): one line of working and four choices for the next line. The Step filter chooses
    Clear, Expand, Collect, One term (add the numbers in front, or take the subject out) or Divide (with the
    tidy-the-signs step). A wrong pick shows no tip, only the move in words and the two lines, the right one
    highlighted.
  - `#step-by-step` (2 Step by step): a whole question, one line at a time, the working building up under "So far".
    2014 ends with part (b). The end shows the answer, the type and its universal start. "Fill and solve this
    question" carries the same question to stage 3.
  - `#fill-and-solve` (3 Fill and solve): one row per line of working. The first line (clear the fractions, or
    expand when there is no fraction). With two subject terms, a row for the line after collecting them on the left
    and a row for the line after they become one term (owner, 2026-11-29: one before taking out, one after); with one
    subject term, a single collect row. Then the answer as a fraction (the bottom may stay empty), and the change in (b). The boxes are buttons filled from a tray: the question's letters, ( ) and a
    square, the digits, + and −, delete and Next; for (b), digits, −, . and /. On a keyboard: the letters (either
    case), digits, `+ - ( )`, `^` for a square, `=` to the right side, `/` to the bottom, Backspace, Enter or Tab
    for the next box (the last one checks). A row is right when it gives the same subject as the formula and has
    the shape the row asks for (no fraction left after clearing, no bracket after expanding, the subject on one side
    as one term; the collect row still has two or more subject terms). Rows get a tick or a cross after Check, with no tip (the wrong move is still recorded). The worked
    solution and the optional faster route or number check are behind buttons.
  - `#progress` (My progress): "Practise next" (wrong moves made at least twice in the last 50 answers, with the
    tip; types under 80% right first time), totals per stage, and tables by step (stage 1) and by family (stages 2
    and 3), each with a Practise button for a set of 5. Saved in localStorage (`cos-trainer-v1`) on that device only.
  - Filters (stages 2 and 3): New numbers (twins), Real DSE, or Both; and the family.
  - Layout, clock and folding are the same as the other trainers. The cards sit one to a row at every width (the
    worked examples need the room); from 1100 px they form a left column that never has its own scroll bar
    (`topics()` in `app.js`, `cos-topics` in localStorage). The clock starts when the question first comes into view.
    On the cards, the formula in each question sits on a line of its own, so no short sentence breaks (owner).
- `js/core.js`: the 13 question forms (`FORMS`, keyed by year, plus `Mock`) as templates with number slots, and the
  paper answers (`KEYS`). A small algebra engine (expressions with brackets, fractions and squares; exact fractions)
  runs the universal start (`runSteps`) and gives each line, its note and the move in words. Each step has four
  choices: the right line and wrong lines tagged with a wrong move in `TRAPS` (a term not multiplied, a bracket not
  expanded, a term moved without changing its sign, the subject cancelled from one term, numbers added wrongly, only
  one term divided, a sign kept when dividing by a negative number, the fraction upside down, and so on). Twins keep
  the paper's steps, family and signs (`sig`). `checkRow()` marks a typed row; `rowAnswer()` gives the right one.
- `js/app.js`: the stages, the tray, the feedback and My progress.
- `js/demo.js`: the demo, one move at a time, on 2012 (one term), 2019 (numbers in front) and 2017 (letters in front),
  with the subject terms shaded. "I understand now" folds it (`cos-demo-hidden`).
- `css/fonts.css` and `vendor/`: the house fonts and KaTeX fonts, embedded by `tools/build.js`.

## Classification of the 13 questions

| Question | Formula | Subject | Family | First line |
|---|---|---|---|---|
| 2012 Q2 | (3a + b)/8 = b − 1 | a | one term | clear the fraction |
| 2013 Q2 | 3/h − 1/k = 2 | k | letters in front (subject in a denominator) | clear the fractions |
| 2014 Q5 | 2(3m + n) = m + 7, with (b) | n | one term | expand |
| 2015 Q2 | (4a + 5b − 7)/b = 8 | b | numbers in front (subject in a denominator) | clear the fraction |
| 2016 Q2 | Ax = (4x + B)C | x | letters in front | expand |
| 2017 Q1 | k = (3x − y)/y | y | letters in front (subject in a denominator) | clear the fraction |
| 2018 Q1 | (a + 4)/3 = (b + 1)/2 | b | one term | cross-multiply |
| 2019 Q1 | 9(h + 6k) = 7h + 8 | h | numbers in front | expand |
| 2021 Q2 | (4 − 3a)/b = 5 | a | one term | clear the fraction |
| 2023 Q1 | 5/(h + k) = k/(h − 3) | h | letters in front (subject in a denominator) | cross-multiply |
| 2024 Q2 | (Ax + C)/B = 3x | x | letters in front, then tidy the signs | clear the fraction |
| 2026 Q1 | m/2 − 1 = (5m − n)/3 | m | numbers in front | clear the fractions |
| Mock 1 Q1 | (2p + 5)/q = 3p − 1 | p | letters in front, then tidy the signs | clear the fraction |

## tools/

- `check_core.js [N]`: checks every real question's answer against the paper (and 2014 (b) is −5), then N twins per
  form (default 2000). Each line is checked by putting numbers into the formula, each step has four different
  choices with only the first right, wrong choices really are wrong, and stage 3 accepts its own answers.
- `audit.js [folder]`: contrast, text size, touch targets and overflow at MacBook and iPad sizes.
- `wraps.js [N]`: no short sentence on two lines (owner, 2026-11-29). Walks the cards, every demo frame and many
  questions in each stage at MacBook and iPad sizes, and lists every piece of text of 75 characters or fewer that
  breaks onto a second line, and any box whose maths spills out. `wrapprobe.js` is the part that runs in the page.
- `tap.js`: a touch-only run-through at iPad size.
- `more-tests/`: Stage 3 for all 13 real questions with the tray, and keyboard entry.
- `build.js [folder]`: embeds the fonts; with a folder, writes the artifact copy (page.html, css/, js/).
