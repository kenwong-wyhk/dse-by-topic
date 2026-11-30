# Materials

## The questions

All 10 HKDSE Compulsory Part coordinates and transformations questions (6 Paper 1 Section A(1) including Mock 1, 4 Paper 2 Section A), checked against HKEAA answers by `tools/check_core.js`.

| Paper | Question | Family | Part (a) / Steps | Part (b) / Answer |
|---|---|---|---|---|
| 2026 Q3 | `P(−6, 5)`, `Q(2, 1)`, `P` down `r` to `R`; `∠PQR = 90°` | Find an unknown | `R = (−6, 5 − r)` | `r = 20` |
| 2025 Q4 | `A(4, −2)` CW `90°` about `O` to `B`; `B` up `t` to `C`; `A, O, C` collinear | Find an unknown | `B = (−2, −4)`, `C = (−2, −4 + t)` | `t = 5` |
| 2022 Q7 | `S(12, −5)` ACW `90°` about `O` to `S'`; `T(−3, −7)` refl `x`-axis to `T'` | Perpendicular / slope | `S' = (5, 12)`, `T' = (−3, 7)` | `m_S'T' = 5/8` (`0.625`) |
| 2017 Q6 | `A(−3, 4)` ACW `90°` about `O` to `A'`; `B(9, −9)` refl `x`-axis to `B'` | Perpendicular / slope | `A' = (−4, −3)`, `B' = (9, 9)` | `m_AB = −13/12`, `m_A'B' = 12/13`, product `= −1` |
| 2014 Q8 | `P(−3, 5)` ACW `270°` about `O` to `P'`; `Q(2, −7)` left `21` to `Q'` | Perpendicular / slope | `P' = (5, 3)`, `Q' = (−19, −7)` | `m_PQ = −12/5`, `m_P'Q' = 5/12`, product `= −1` |
| Mock 1 Q7 | `P(5, 1)` ACW `90°` about `O` to `P'`; `Q(−2, −2)` refl `y`-axis to `Q'` | Perpendicular / slope | `P' = (−1, 5)`, `Q' = (2, −2)` | `m_PQ = 3/7`, `m_P'Q' = −7/3`, product `= −1` (`Yes`; twins produce `Yes` & `No`) |
| 2026 P2 Q24 | `(3, 1)` left `5` to `U`, ACW `270°` about `O` to `V` | Two transformations | `U = (−2, 1)`, `V = (1, 2)` | `y`-coord of `V` = `2` |
| 2024 P2 Q24 | `U(−3, −8)` ACW `90°` about `O` to `V`, refl `x = 2` to `W` | Two transformations | `V = (8, −3)`, `W = (−4, −3)` | `x`-coord of `W` = `−4` |
| 2021 P2 Q23 | `P(7, −5)` refl `y`-axis to `Q`, CW `90°` about `O` to `R` | Two transformations | `Q = (−7, −5)`, `R = (−5, 7)` | `x`-coord of `R` = `−5` |
| 2019 P2 Q25 | `A(−5, −2)` right `9` to `B`, ACW `90°` about `O` to `C` | Two transformations | `B = (4, −2)`, `C = (2, 4)` | `y`-coord of `C` = `4` |

Solving routes:
- **Universal start** (every question): sketch the point and its legs on `O`; translate/reflect one coordinate (`x` in blue, `y` in amber); rotate `90°`/`270°` about `O` by swapping `|x|` and `|y|` and reading quadrant signs; use slopes for part (b) (`m₁ = m₂` collinear, `m₁ × m₂ = −1` perpendicular).
- **Faster route (optional):** shown after completing a question when a genuine shortcut applies (`270°` ACW = `90°` CW, or both points undergoing the same `90°` rotation).
- **Check your answer:** substitutes the solved unknown back into the slopes or verifies fraction products with standard scientific calculator arithmetic (never `SOLVE`).

## site/ (the students' page)

- `index.html`: Single universal-start card (`data-topic="start"`, worked example `DSE 2022 Q7`), animated SVG + working demo (`From point to image`, switching `2022`, `2025`, `2024P2`), and Practise stages:
  - `#one-step` (1 One step): filterable by `Step` (`All`, `Translate / reflect`, `Rotate`, `Slope & condition`), 4 choices, wrong pick shows the move and colour-paired working with no tip.
  - `#step-by-step` (2 Step by step): full multi-step solution accumulating under "So far", ending with the answer, type, universal start, optional check / faster route, worked solution with inline SVG sketch, and `"Fill and solve this question"`.
  - `#fill-and-solve` (3 Fill and solve): coordinate rows `( [x] , [y] )`, numeric/fraction/decimal boxes `[box]`, stacked algebraic slope boxes `[top]/[bot]`, and `Yes`/`No` buttons for `Mock` twins, filled via tap tray (`0-9`, active unknown letter, `+`, `−`, `/`, `.`, `⌫`, `Next`) or keyboard (`,` moves `x → y`, `/` moves `top → bottom`, `Enter`/`Tab` advances and checks). Wrong rows get red crosses with no tip underneath.
  - `#progress` (My progress): `"Practise next"`, stage tiles, per-step and per-family tables with 5-question `"Practise"` sets, stored under `coord-trainer-v1` / `coord-topics` / `coord-demo-hidden`.
- `js/core.js`: exact rational and linear-expression engine (`window.CoordCore`), `FORMS`, `KEYS`, `REAL_ORDER`, structure-preserving twin generator (`Yes` & `No` cases for `Mock`), `TRAPS`, inline `coordSvg` coordinate sketcher, `checkRow`, `rowAnswer`, `oneStep`, and `demoFrames`.
- `js/app.js`, `js/demo.js`, `css/fonts.css`, `vendor/`: page logic, animated demo, and embedded self-hosted fonts built via `tools/build.js`.

## tools/

- `node tools/build.js [folder]`: embeds fonts into `site/css/fonts.css` (and optional artifact copy).
- `node tools/check_core.js [N]`: checks all 10 real questions against HKEAA answers and `N` twins per form (default `2000`).
- `node tools/wraps.js [N]`: checks `<= 75` char short-line wraps and box spills across 5 MacBook/iPad sizes (`wrapprobe.js`).
- `node tools/audit.js [folder]`: checks contrast, font size, touch targets (`>= 44 px`), overflow, and line lengths.
- `node tools/tap.js`: full iPad touch walkthrough (`820×1180`).
- `node tools/more-tests/solve-real.js` & `node tools/more-tests/keyboard.js`: Stage 3 verification across all 10 real questions + `Mock` `Yes`/`No` twins (tray + keyboard).
