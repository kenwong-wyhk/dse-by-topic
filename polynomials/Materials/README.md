# Materials

Polynomials, HKDSE Mathematics Paper 1 Section A(2): the remainder and factor theorems, division identities, and
the roots of a cubic or quartic (real, rational, irrational, integer, equal). Paper 1 only (owner rule, 2026-11-30):
the 15 Section A(2) questions from 2012 to 2026 and Mock 1, plus 2014 Q7 (Section A(1), the same skill). No Paper 2
questions are in this trainer.

## site/ (the students' page)

- `index.html`: the page. The left column: a "Key facts" card (remainder theorem, factor theorem, the division
  algorithm, the degree rule, comparing coefficients, roots and `Δ`), a "What the
  question gives" card (the start for each kind of fact), and "Past-paper examples": 2024 Q14, 2023 Q13 and 2026 Q14.
  Then the demo "Move by move", then "Practise":
  - `#one-step` (1 One step): one move and four plain choices. The Step filter: Remainder, Division, Compare,
    Solve, Factorize, Δ, Roots. A step from the middle of a question says what the parts before found.
  - `#step-by-step` (2 Step by step): a whole question, one move at a time, with the sentence the move uses shaded.
  - `#fill-and-solve` (3 Fill and solve): one row per answer of the paper. The tray has a minus key (it switches the
    sign; `-` on a keyboard does the same) and `/` for a fraction. "Do you agree?" and "Is it a factor?" end with
    two buttons. A range such as `k > −13/2` and `k ≠ 6` is asked as one row per number, with its sign shown.
  - `#progress` (My progress), saved in localStorage (`poly-trainer-v1`, the hub's record shape) on that device.
- `js/core.js` (`window.PolyCore`): the 16 question forms (`FORMS`), the paper answers (`KEYS`), the twins (`TWINS`,
  new numbers that keep the shape of the question: whole-number constants, the same kind of roots, a clean `Δ`),
  and the wrong moves (`TRAPS`: `f(−a)` for `x − a`, the remainder set to `0`, the sign moved wrongly, the quotient
  of the wrong degree, the remainder left out of the identity, the quotient and the remainder swapped, a lost
  factor `x`, `Δ` of the wrong quadratic, "degree 4 so 4 roots", real taken as rational, and more). Exact fractions
  throughout. A tidy pass after the numbers go in writes `+ −3` as `− 3`, `1x` as `x`, and `(−3)^2` with its bracket.
- `js/app.js`: the stages, the tray, the clock and My progress. `js/demo.js`: the demo, three questions
  (2025 Q10 remainder and factor, 2022 Q14 identity, 2013 Q12 compare); `poly-demo-hidden` keeps it folded.
- `css/fonts.css` and `vendor/`: the house fonts and KaTeX fonts, embedded by `tools/build.js`.

## The two families and the universal start

| Family | Universal start | Questions |
|---|---|---|
| Divided by a linear divisor | Divided by `x − a`: the remainder is `f(a)`. A factor, or divisible: `f(a) = 0`. Write one equation per sentence, then solve. Roots: factorize, then use `Δ` of the quadratic. | 2012, 2014, 2015, 2018, 2024, 2025, Mock 1 |
| An identity, or divided by a quadratic | Division algorithm: `f(x) =` divisor × quotient + remainder. A known root `a`: put `x = a` into it. Otherwise compare the coefficients. Roots: factorize, then use `Δ` of the quadratic. | 2013, 2016, 2017, 2019, 2020, 2021, 2022, 2023, 2026 |

Faster routes (synthetic division, inspection) are optional and shown behind a click, never as the start.

## The 16 questions and the paper's answers

| Question | Family | Answers |
|---|---|---|
| Mock 1 Q14 | linear divisor | (a) a: 2; (a) b: −10; (b)(ii) k > −13/2; (b)(ii) k ≠ 6 |
| 2012 Q13 | linear divisor | (a) k: 5; (b)(ii) The root of the cubic that is not 2: 1/5; (b)(ii) Number of different positions of Q: 2; (b)(ii) Three different positions?: No |
| 2013 Q12 | identity | (a) a: 3; (a) b: −1; (a) c: 4; (b) Δ of 3x^2 − x + 4: −47; (b) Do you agree?: Disagree |
| 2014 Q7 | linear divisor | (a) c: −9; (a) Is x + 1 a factor?: Yes; (a) f(−1): 0; (b) Δ of 4x^2 − 9x − 9: 225; (b) Do you agree?: Agree |
| 2015 Q11 | linear divisor | (a) h: 2; (a) k: −5; (b) Δ of x^2 + x − 1: 5; (b) Do you agree?: Disagree |
| 2016 Q14 | identity | (a) l: 3; (a) m: −1; (a) n: −4; (b) Δ of 3x^2 + 5x + 8: −71; (b) Δ of 2x^2 − x − 4: 33; (b) Number of real roots: 2 |
| 2017 Q14 | identity | (a) a: −9; (b)(ii) The root of 2x^2 − 9x + 4 = 0 that is not an integer: 1/2; (b)(ii) Do you agree?: Disagree |
| 2018 Q12 | linear divisor | (a) a: −19; (a) b: −135; (b) Δ of 4x^2 + 20x + 45: −320; (b) Do you agree?: Disagree |
| 2019 Q11 | identity | (a) The quotient ax + b: a: 5; (a) The quotient ax + b: b: −3; (b) Δ of 2x^2 + 9x + 14: −31; (b) Number of rational roots: 1 |
| 2020 Q13 | identity | (a) k: −8; (b) b: −8; (b) a: −4; (b) The third root: −2; (b) Is the claim correct?: Correct |
| 2021 Q12 | identity | (a) c: −67; (b) p(−3): 0; (c) Δ of 2x^2 + 6x + 7: −20; (c) Is the claim correct?: Incorrect |
| 2022 Q14 | identity | (a) a: −15; (a) b: 29; (b) p(5): 0; (b) Is x − 5 a factor?: Yes; (c) Δ of 2x^2 − 5x + 4: −7; (c) Do you agree?: Disagree |
| 2023 Q13 | identity | (a) The quotient 3x + d: d: 4; (b) Δ of x^2 + 5x − 12: 73; (b) Number of rational roots: 2 |
| 2024 Q14 | linear divisor | (a) p: −4; (b)(i) q: 1; (b)(i) r: 3; (b)(ii) Δ of 6x^2 + x − 4: 97; (b)(ii) Number of irrational roots: 2 |
| 2025 Q10 | linear divisor | (a) h: −9; (a) k: 4; (b) Δ of x^2 − 2x − 3: 16; (b) Do you agree?: Agree |
| 2026 Q14 | identity | (a) a: −15; (b) b when Δ = 0: 16; (b) b when 3 is a root of the quadratic: −128; (b) Only one possible value?: No |

## Wording (owner, 2026-12-01)

The terms follow the HKEAA papers and their solutions: "division algorithm" (dividend = divisor × quotient +
remainder), "two distinct real roots", "two equal real roots", "no real roots", "Factorize", "the claim is
disagreed". Function names are upright, `f(x)`, as in the papers. The work a student writes uses `=` ("Let
`p(x) = (mx + n)(x^2 − 2x + 3) + x + 13`"), as in the HKEAA solutions; `≡` stays only where a paper's question
prints it (2013 Q12, 2016 Q14). The degree rule is one general rule: deg dividend = deg divisor + deg quotient,
and deg divisor > deg remainder.

## tools/

- `check_core.js [N]`: every real question against the paper, then N twins per form (default 2000): every answer
  worked out a second way by brute force (each constant searched over a range of whole numbers, rational roots by
  the rational root test, real roots counted numerically, equal roots by the discriminant of the cubic), four
  different choices with only the first right and every wrong one a known trap, every shaded piece present in the
  question, no odd text (`+ −`, `1x`, a bare `-`, `−3^2`), and stage 3 accepting its own answers and refusing each
  wrong value. `SHOW=n` lists up to n failures.
- `audit.js [folder]`: contrast, text size, touch targets and overflow at MacBook and iPad sizes.
- `wraps.js [N]` (with `wrapprobe.js`): no short sentence on two lines (owner, 2026-11-29), through the cards, every
  demo frame and many questions in each stage at MacBook and iPad sizes.
- `tap.js`: a touch-only run-through at iPad size.
- `more-tests/solve-real.js`: stage 3 for all 16 real questions with the keyboard.
- `build.js [folder]`: embeds the fonts; with a folder, writes the artifact copy (page.html, css/, js/).
