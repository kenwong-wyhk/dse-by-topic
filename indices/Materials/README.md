# Materials

## The questions

All 14 past-paper questions of this type (no question in 2019 or 2024 Section A(1)). Each first line and answer is
checked against the paper by `tools/check_core.js`.

| Paper | Question | Family | Cues | First line (1M) | Answer |
|---|---|---|---|---|---|
| 2012 Q1 | m<sup>−12</sup>n<sup>8</sup> / n<sup>3</sup> | No bracket | negative index on top | (no bracket) | n<sup>5</sup> / m<sup>12</sup> |
| 2013 Q1 | x<sup>20</sup>y<sup>13</sup> / (x<sup>5</sup>y)<sup>6</sup> | Bracket on the bottom | letter with no index in the bracket | x<sup>20</sup>y<sup>13</sup> / x<sup>30</sup>y<sup>6</sup> | y<sup>7</sup> / x<sup>10</sup> |
| 2014 Q1 | (xy<sup>−2</sup>)<sup>3</sup> / y<sup>4</sup> | Bracket on top | no index, negative index | x<sup>3</sup>y<sup>−6</sup> / y<sup>4</sup> | x<sup>3</sup> / y<sup>10</sup> |
| 2015 Q1 | m<sup>9</sup> / (m<sup>3</sup>n<sup>−7</sup>)<sup>5</sup> | Bracket on the bottom | a letter only on the bottom | m<sup>9</sup> / m<sup>15</sup>n<sup>−35</sup> | n<sup>35</sup> / m<sup>6</sup> |
| 2016 Q1 | (x<sup>8</sup>y<sup>7</sup>)<sup>2</sup> / x<sup>5</sup>y<sup>−6</sup> | Bracket on top | minus a negative; nothing moves | x<sup>16</sup>y<sup>14</sup> / x<sup>5</sup>y<sup>−6</sup> | x<sup>11</sup>y<sup>20</sup> |
| 2017 Q2 | (m<sup>4</sup>n<sup>−1</sup>)<sup>3</sup> / (m<sup>−2</sup>)<sup>5</sup> | Two brackets | brackets top and bottom | m<sup>12</sup>n<sup>−3</sup> / m<sup>−10</sup> | m<sup>22</sup> / n<sup>3</sup> |
| 2018 Q2 | xy<sup>7</sup> / (x<sup>−2</sup>y<sup>3</sup>)<sup>4</sup> | Bracket on the bottom | letter with no index outside | xy<sup>7</sup> / x<sup>−8</sup>y<sup>12</sup> | x<sup>9</sup> / y<sup>5</sup> |
| 2020 Q1 | (mn<sup>−2</sup>)<sup>5</sup> / m<sup>−4</sup> | Bracket on top | no index, minus a negative | m<sup>5</sup>n<sup>−10</sup> / m<sup>−4</sup> | m<sup>9</sup> / n<sup>10</sup> |
| 2021 Q1 | (αβ<sup>3</sup>)(α<sup>−2</sup>β<sup>4</sup>)<sup>5</sup> | Two brackets | a product: add the indices | (αβ<sup>3</sup>)(α<sup>−10</sup>β<sup>20</sup>) | β<sup>23</sup> / α<sup>9</sup> |
| 2022 Q1 | (a<sup>3</sup>b<sup>−2</sup>)<sup>4</sup> / a<sup>−5</sup>b<sup>6</sup> | Bracket on top | minus a negative | a<sup>12</sup>b<sup>−8</sup> / a<sup>−5</sup>b<sup>6</sup> | a<sup>17</sup> / b<sup>14</sup> |
| 2023 Q2 | x<sup>−8</sup>y / (x<sup>7</sup>y<sup>9</sup>)<sup>−6</sup> | Bracket on the bottom | negative power outside; nothing moves | x<sup>−8</sup>y / x<sup>−42</sup>y<sup>−54</sup> | x<sup>34</sup>y<sup>55</sup> |
| 2025 Q1 | (x<sup>4</sup>y<sup>−5</sup>)<sup>3</sup> / xy<sup>2</sup> | Bracket on top | letter with no index on the bottom | x<sup>12</sup>y<sup>−15</sup> / xy<sup>2</sup> | x<sup>11</sup> / y<sup>17</sup> |
| 2026 Q2 | (uv<sup>2</sup>)<sup>5</sup> / u<sup>7</sup>v<sup>−3</sup> | Bracket on top | no index, minus a negative | u<sup>5</sup>v<sup>10</sup> / u<sup>7</sup>v<sup>−3</sup> | v<sup>13</sup> / u<sup>2</sup> |
| Mock 1 Q2 | (a<sup>−3</sup>b<sup>2</sup>)<sup>4</sup> / a<sup>5</sup>b<sup>−1</sup> | Bracket on top | negative inside and on the bottom | a<sup>−12</sup>b<sup>8</sup> / a<sup>5</sup>b<sup>−1</sup> | b<sup>9</sup> / a<sup>17</sup> |

Solving routes found in the papers and the trainer:
- **Universal start** (every question): remove the brackets, combine each letter (top − bottom; a product adds),
  make every index positive. The papers' 2016, 2021 and 2023 solutions follow it line for line.
- **Faster route (optional):** put each letter straight on the side where its index is larger and take the smaller
  index from the larger (the papers' route for the other 11). Shown only when a letter has to move.
- **Calculator check:** type the question and the answer with CALC at X = 2, Y = 3 (A, B for a and b); both give the
  same value. Never SOLVE.

## site/ (the students' page)

- `index.html`: the page. The universal start in the left column (Every question, A letter with no index, A negative
  index, A negative power outside, A product, not a fraction), each folding from its heading and each with a worked
  example built from a real question (the question, then the paper's working with a blue line saying what the next
  lines do). Then the demo "From a question to positive indices", then "Practise" with three stages and a progress
  view, each with its own link:
  - `#one-step` (1 One step): one line of working and four choices for the next line. The Step filter chooses
    Brackets, Combine or Positive. A wrong pick shows no tip, only the move in words and the right working.
  - `#step-by-step` (2 Step by step): a whole question, one line at a time, the working building up under "So far".
    The end shows the answer, the type, the universal start, the calculator check and the faster route (if any).
    "Fill and solve this question" carries the same question to stage 3.
  - `#fill-and-solve` (3 Fill and solve): one row per step. Remove the brackets: the line with an index box raised
    beside each letter that came out of a bracket. Combine each letter: an index box for each letter. The answer as
    top and bottom (the bottom may stay empty), typed as letters and numbers: a number after a letter is its index.
    The tray holds the digits, −, delete and Next, plus the question's letters for the answer. On a keyboard: digits,
    `-`, the letters (`a` and `b` type α and β), `/` to the bottom, Backspace, Enter or Tab for the next box (the last
    one checks). Rows get a tick or a cross after Check, with no tip (the wrong move is still recorded).
  - `#progress` (My progress): "Practise next" (wrong moves made at least twice in the last 50 answers, with the
    tip; types under 80% right first time), totals per stage, and tables by step (stage 1) and by family (stages 2
    and 3), each with a Practise button for a set of 5. Saved in localStorage (`idx-trainer-v1`) on that device only.
  - Filters (stages 2 and 3): New numbers (twins), Real DSE, or Both; and the family.
- `js/core.js`: the 14 question forms (`FORMS`) as templates with number slots, the paper's first lines (`PAPER_L1`)
  and answers (`KEYS`). The universal start runs on each (`runSteps`); each step has four choices, the right line and
  wrong lines tagged with a wrong move in `TRAPS` (adding the power, not raising every letter, losing a minus sign,
  subtracting the bottom index wrongly or the wrong way round, a letter with no index taken as 0, subtracting or
  multiplying in a product, dropping the minus sign instead of moving the letter, moving a letter but keeping its
  minus sign, moving every letter or the wrong letter, leaving a negative index). Twins keep the paper's steps, family
  and which letters end on the bottom, with every index at most 60 and no answer index of 1.
- `js/app.js`: the stages, the tray, the feedback and My progress.
- `js/demo.js`: the demo, one move at a time, on 2025 (bracket on top), 2013 (bracket on the bottom) and 2021
  (a product), shading the brackets, then one letter at a time, then the letters that move. "I understand now" folds
  it (`idx-demo-hidden`).
- `css/fonts.css` and `vendor/`: the house fonts and KaTeX fonts, embedded by `tools/build.js`.

## tools/

- `check_core.js [N]`: every real question's first line and answer against the paper, then N twins per form
  (default 2000): every line equal to the question, four different choices with only the first right, wrong choices
  really wrong, stage 3 accepting its own answers and naming typed slips.
- `audit.js [folder]`: contrast, text size, touch targets and overflow at MacBook and iPad sizes.
- `wraps.js [N]`: no short sentence on two lines (owner, 2026-11-29), at MacBook and iPad sizes; `wrapprobe.js` runs in the page.
- `tap.js`: a touch-only run-through at iPad size.
- `more-tests/`: Stage 3 for all 14 real questions with the tray, and keyboard entry.
- `build.js [folder]`: embeds the fonts; with a folder, writes the artifact copy (page.html, css/, js/).
