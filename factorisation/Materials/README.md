# Materials

## The questions

All 15 past-paper questions of this type, each checked with sympy. The type is what the last part needs.

| Paper | Question | Type | Last part | Answer of the last part |
|---|---|---|---|---|
| Mock 1 Q3 | (a) 3m<sup>2</sup> − 11mn − 4n<sup>2</sup><br>(b) 3m<sup>2</sup> − 11mn − 4n<sup>2</sup> + 6m − 24n | Same bracket, plus | group the terms, common bracket | (m − 4n)(3m + n + 6) |
| 2012 Q3 | (a) x<sup>2</sup> − 6xy + 9y<sup>2</sup><br>(b) x<sup>2</sup> − 6xy + 9y<sup>2</sup> + 7x − 21y | Same bracket, plus | group the terms, common bracket | (x − 3y)(x − 3y + 7) |
| 2013 Q3 | (a) 4m<sup>2</sup> − 25n<sup>2</sup><br>(b) 4m<sup>2</sup> − 25n<sup>2</sup> + 6m − 15n | Same bracket, plus | group the terms, common bracket | (2m − 5n)(2m + 5n + 3) |
| 2014 Q2 | (a) a<sup>2</sup> − 2a − 3<br>(b) ab<sup>2</sup> + b<sup>2</sup> + a<sup>2</sup> − 2a − 3 | Same bracket, plus | group the terms, common bracket | (a + 1)(b<sup>2</sup> + a − 3) |
| 2015 Q4 | (a) x<sup>3</sup> + x<sup>2</sup>y − 7x<sup>2</sup><br>(b) x<sup>3</sup> + x<sup>2</sup>y − 7x<sup>2</sup> − x − y + 7 | Factorise again | group the terms, common bracket, factorise again | (x + y − 7)(x + 1)(x − 1) |
| 2016 Q4 | (a) 5m − 10n<br>(b) m<sup>2</sup> + mn − 6n<sup>2</sup><br>(c) m<sup>2</sup> + mn − 6n<sup>2</sup> − 5m + 10n | Same bracket, minus | group the terms, common bracket | (m − 2n)(m + 3n − 5) |
| 2017 Q3 | (a) x<sup>2</sup> − 4xy + 3y<sup>2</sup><br>(b) x<sup>2</sup> − 4xy + 3y<sup>2</sup> + 11x − 33y | Same bracket, plus | group the terms, common bracket | (x − 3y)(x − y + 11) |
| 2018 Q5 | (a) 9r<sup>3</sup> − 18r<sup>2</sup>s<br>(b) 9r<sup>3</sup> − 18r<sup>2</sup>s − rs<sup>2</sup> + 2s<sup>3</sup> | Factorise again | group the terms, common bracket, factorise again | (r − 2s)(3r + s)(3r − s) |
| 2019 Q4 | (a) 4m<sup>2</sup> − 9<br>(b) 2m<sup>2</sup>n + 7mn − 15n<br>(c) 4m<sup>2</sup> − 9 − 2m<sup>2</sup>n − 7mn + 15n | Same bracket, minus | group the terms, common bracket | (2m − 3)(2m + 3 − mn − 5n) |
| 2020 Q2 | (a) α<sup>2</sup> + α − 6<br>(b) α<sup>4</sup> + α<sup>3</sup> − 6α<sup>2</sup> | Common factor first | common factor, then (a) | α<sup>2</sup>(α + 3)(α − 2) |
| 2021 Q3 | (a) 6x<sup>2</sup> + xy − 2y<sup>2</sup><br>(b) 8x − 4y − 6x<sup>2</sup> − xy + 2y<sup>2</sup> | Same bracket, minus | group the terms, common bracket | (2x − y)(4 − 3x − 2y) |
| 2022 Q4 | (a) 9c<sup>2</sup> − 6c + 1<br>(b) (4c + d)<sup>2</sup> − 9c<sup>2</sup> + 6c − 1 | Two squares | group the terms, difference of two squares (no common bracket) | (7c + d − 1)(c + d + 1) |
| 2024 Q3 | (a) 6r<sup>2</sup> − 13rs − 28s<sup>2</sup><br>(b) 4r − 14s + 6r<sup>2</sup> − 13rs − 28s<sup>2</sup> | Same bracket, plus | group the terms, common bracket | (2r − 7s)(3r + 4s + 2) |
| 2025 Q5 | (a) 10pr − 6qr<br>(b) 25p<sup>2</sup> − 9q<sup>2</sup><br>(c) 25p<sup>2</sup> − 9q<sup>2</sup> − 10pr + 6qr | Same bracket, minus | group the terms, common bracket | (5p − 3q)(5p + 3q − 2r) |
| 2026 Q4 | (a) 5x<sup>2</sup>y + 17xy − 12y<br>(b) 5x<sup>2</sup>y + 17xy − 12y − 10x + 6 | Same bracket, minus | group the terms, common bracket | (5x − 3)(xy + 4y − 2) |

"Minus" means the other terms need a negative common factor, or the terms of a part before appear with every sign
the other way, so its answer goes in with a minus in front (2016, 2019, 2021, 2025, 2026).

## site/ (the students' page)

- `index.html`: the page. The universal start in the left column (Common factor first, Two terms, Three terms,
  The last part, each folding from its heading and each with a worked example built from a real question), the
  demo "From a long expression to its factors", then "Practise" with three stages and a progress view, each with
  its own link:
  - `#first-move` (1 First move): one line (a question part, or a line half way through) and five moves: Common
    factor, Difference of two squares, Cross-method, Group the terms, Fully factorised. The Line filter picks two
    terms, three terms, a last part, or a half-done line. Any pick shows the move's working and the next line.
  - `#step-by-step` (2 Step by step): a whole question, one line at a time, four lines to choose from. Wrong lines
    come from real slips (a partial common factor, a sign slip, a wrong cross, a square for a difference of two
    squares, the minus lost in front of a part before, the wrong bracket, ...). A wrong pick shows the right line
    and how to get it, with no tip. "Write out this question" carries it to stage 3.
  - `#write-it-out` (3 Write it out): a row for each part's answer, and in the last part a row for each group of
    terms that must be rewritten first (the other terms, or a part before with every sign the other way), each
    in the colour of its terms in the question. Tap a row, then the keys (letters, brackets, a², digits, + −,
    delete, Next), or type on a keyboard (^ for a power, Enter for the next row). Any fully factorised form is
    right: factors in any order, square brackets, two signs changed together. After Check, a red tick or cross
    only. The worked solution, the calculator check (CALC, never SOLVE) and the optional faster route are behind
    their own buttons; the calculator check is a way to check the answer, not a faster route (owner).
  - `#progress` (My progress): "Practise next" (wrong moves made at least twice in the last 50 answers, with the
    tip; types under 80% right first time), totals per stage, and tables by line (stage 1) and by type (stages
    2 and 3), each with a Practise button for a set of 5. Saved in localStorage (`fact-trainer-v1`) on that device only.
  - Filter for stages 2 and 3: New numbers (twins), Real DSE, or Both.
  - Layout, clock and folding as in the other trainers: one column on phones and iPad portrait; from 1100 px a left
    column that never has its own scroll bar (`fact-topics` in localStorage); the clock starts when the question
    first comes into view.
- `js/core.js`: integer polynomials in up to three letters, the reader for typed answers (`parse`, `judge`: same
  value, one product, no common factor left in a bracket, as many factors as the answer), the 15 question forms
  (`FORMS`, keyed by year, plus `Mock`) with twins that keep the signs and shape, the worked steps, the wrong
  lines with their wrong moves (`TRAPS`), and the stage 1 lines.
- `js/app.js`: the stages, the keys, the feedback and My progress.
- `js/demo.js`: the last part of Mock 1 Q3 (other terms start with +) or 2026 Q4 (start with −), one move at a
  time, each group in its colour. "I understand now" folds it (`fact-demo-hidden`).
- `css/fonts.css` and `vendor/`: the house fonts and KaTeX fonts, embedded by `tools/build.js`.

## tools/

- `check_core.js [N]`: every real question against the paper's answers, then N twins per form (default 2000): each
  line equals the one before, each option set has exactly one right line, the answer is fully factorised with
  brackets that cannot be factorised again, and the typed-answer reader on 23 cases. Run: `node tools/check_core.js`.
- `audit.js [folder]`: at seven MacBook and iPad sizes, through the demo, 30 stage 1 lines, all 15 real questions in
  stages 2 and 3, 20 twins and every tip: no sideways scrolling, no formula sticking out of its box, contrast,
  touch targets of 44 px, and no sentence of up to 90 characters broken onto two lines (owner's rule).
- `tap.js`: a touch-only run-through at iPad size.
- `more-tests/type_all.js`: all 15 real questions right in stage 2, and typed in stage 3 with the keys (iPad) and
  the keyboard (MacBook), plus other right forms and wrong ones.
- `build.js [folder]`: embeds the fonts; with a folder, writes the artifact copy (page.html, css/, js/).
