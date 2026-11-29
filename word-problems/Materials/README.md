# Materials

## site/ (the students' page)

- `index.html`: the page. The universal start for each family (with a worked example: the question in a white box, then
  "Solution", with the what-to-do notes in blue italic so they stand apart from the written steps), the demo, then "Practise" (its own heading) with three stages
  and a progress view, each with its own link:
  - `#spot-the-equation` (1 Spot the equation): one sentence and its letters, pick the equation it gives.
    A wrong pick shows no tip, only the working: the formula from the universal start, the same formula with the
    sentence's numbers, then the right equation (highlighted); ("This sentence" is the sentence in short, with its letters); `ofWhat().work` in `core.js` holds these three lines.
  - `#step-by-step` (2 Step by step): a whole question. Each sentence is highlighted in turn and the student
    picks the equation it gives; the equations build up underneath. A wrong pick shows no tip, only the formula the
    equation comes from and the right equation (`formulaOf` in `core.js`). The parts
    (a), (b), … are left out here unless one holds a sentence to convert (then it is shown without its label).
  - `#fill-and-solve` (3 Fill and solve): a whole question. Every sentence to convert is highlighted in the question
    in its own colour, and its equation row has the same background colour (the sentence is not copied, and there
    are no numbers). For each sentence the student fills the boxes
    with the question's letters and the +/− boxes for a change, for example
    [ ] [±] 20 = 2([ ] [±] 20); then types the final answer. The boxes and the sign are buttons, not dropdowns or a toggle:
    the first blank starts highlighted (it pulses twice, unless reduced motion is on), a tap or click in the tray under
    the rows fills it and highlights the next empty blank, and a tap on any blank highlights it. The tray shows the
    letters for a letter box and + and − for a sign. On a keyboard, type the letter, or + or − (Backspace clears). After Check, the first
    row to fix is highlighted. Dragging was ruled out: slower on a trackpad and it fights page scrolling on an iPad. Each row and the final answer are marked with a red
    tick or cross, with no tip under it (the wrong move is still recorded for My progress). The worked solution and the optional faster route are behind buttons. There is no calculator
    SOLVE check, because the students' calculators have no SOLVE.
  - `#progress` (My progress): starts with "Practise next": the wrong moves made at least twice in the last 50
    answers (with the tip) and the types scoring under 80% right first time in their last 10 questions, each with a
    button that starts a practice set of 5 questions on it. A wrong move is practised in the stage where it was made
    most, with questions that offer that wrong move; a type is practised in its stage. A bar above the question shows
    "Practice: … Question n of 5" and Stop practice; the filters are hidden during a set, and leaving the stage ends it.
    After 5 questions it shows how many were right first time, with "Practise 5 more" and "Back to My progress".
    Below that: the totals per stage, and tables by type (each row has its own Practise button). Saved in the
    browser's localStorage (`wp-trainer-v1`) on that device only.
  - The clock for a question starts when the student first scrolls to it (`clockOnSight()` in `app.js`), so time spent on
    the universal start and the demo is not counted as time on the first question.
  - A link to a stage or to My progress opens the page at the Practise section (owner), except on a reload.
  - Filters (stages 2 and 3): New numbers (twins), Real DSE, or Both; and Totals, Before and after, or both families.
  - Layout: one column on phones and iPad portrait. From 1100 px wide (MacBook, iPad landscape) the universal start
    sits in a left column and the demo and the stages run on the right. The left column never has a scroll bar of
    its own (owner): while it fits the window it stays in view; when it is taller (a worked example open) it scrolls
    with the page and stops at whichever end comes into view (`topics()` at the end of `app.js`). Opening or closing
    anything in it keeps the tapped heading still, and the page grows if the column needs room.
  - Totals and Before and after fold from their headings (Hide / Show, owner); the choice is remembered on the
    device (`wp-topics` in localStorage).
  - Instructions, tips, start lines and worked-solution lines put each sentence on its own line (`lines()` in
    `app.js`); question text keeps the paper's wording and layout.
- `js/core.js`: the 10 question forms. Each form builds a question from its numbers with exact
  fractions, so the real papers are the forms fed the paper's own numbers, and twins are the same forms
  fed random numbers (and new names, objects and places) that give whole-number answers. Each form lists its
  sentences: the exact words to highlight and the equation each gives, as a small spec (`sum`, `lin`, `times`,
  `more`, `ratio`) that is shown as text, checked against the true values, turned into wrong choices (each with
  its wrong move) and into the fill-in boxes. Every question names its quantities with single capital letters in
  the question itself (“Let A be the number of apples owned by Ada and B …”), shown in grey under it; 2022 Q2 and
  2025 Q3 keep their own x, y and m, n. I, O and Q are never letters (P, Q, R in 2018 are cities).
- `js/app.js`: the page logic.
- `js/demo.js`: the animated demo "From a sentence to an equation" above the stages: "If the boy gives 20 stickers to
  the girl, then [the girl's number] [is] [2 times] [the boy's number]" is read one part at a time (each part highlighted)
  and writes its piece below: the change first (B − 20, G + 20), then G + 20, =, 2(, B − 20) giving G + 20 = 2(B − 20).
  "No change" plays the same sentence without the gift: G = 2B. Play, Next step; it plays once by itself when it comes
  into view, unless the reader asked for reduced motion. "I understand now" folds it away and "Show demo again" brings
  it back (`wp-demo-hidden`).
- `css/fonts.css`: Oswald, Tinos ("DSE Times", used when Times New Roman is missing) and the KaTeX maths fonts embedded as data URIs (built from `vendor/fonts/`), so the
  same files also work as a claude.ai artifact.

## tools/

- `node tools/check_core.js`: every real question gives its paper's answer, and 2000 random twins per form give
  clean questions (whole-number answers and values, no NaN or undefined, wrong answers that differ from the right
  one). For stages 2 and 3 it checks that every sentence is found once in the question, its equation is true for the
  question's values, no wrong choice is also true, the boxes have only one right filling (two when the equation can
  be written either way round, a sum or "the same number"), and the filled boxes read the same as the equation.
  Every letter must be defined in the question. Spot the equation: four different options, only the first right,
  every letter defined. Run it after any change to `core.js`.
- `node tools/audit.js [screenshot-folder]`: readability and touch audit at MacBook and iPad sizes (contrast,
  text under 15.5 px, tap targets under 44 px on touch screens, sideways scrolling, lines over ~85 characters).
- `node tools/tap.js`: the whole trainer used by tapping only, at iPad size. `tools/more-tests/*.js` check the clock,
  the left column, practice sets, the tray and stage 3. All need Playwright with Chromium.
- `node tools/build.js [folder]`: rebuilds `site/css/fonts.css`; with a folder, also writes the artifact
  copy there (the page without its `<html>`/`<head>`/`<body>` wrapper, plus `css/` and `js/`).

| Form | Paper | Family: type |
|---|---|---|
| MORE_EACH | 2012 Q5 | Totals: a total with “times” or “more than” (“4 more in each of 6 zones”) |
| TWO_PRICE | 2013 Q4 | Totals: price × number (two price totals) |
| TIMES_MONEY | 2017 Q4 | Totals: price × number (“5 times”, then the money) |
| TWO_SPEED | 2018 Q9 | Totals: speed × time (minutes and hours) |
| SUM_PRODUCT | 2022 Q2 | Totals: a total with “times” (“the product of 7 and x is y”) |
| SUM_RATIO | 2025 Q3 | Totals: a total and a ratio |
| GIVE_SAME | 2015 Q7 | Before and after: one gives some to the other, then the same number |
| GIVE_TIMES | 2021 Q5 | Before and after: one gives some to the other, then “2 times” |
| LEAVE_JOIN | Mock 1 Q5 | Before and after: some leave and some join, then “twice” |
| ENTER_RATIO | 2019 Q7 | Before and after: some enter, then a new ratio |
