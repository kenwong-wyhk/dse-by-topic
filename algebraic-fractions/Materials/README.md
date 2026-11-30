# Materials

## The questions

All 10 linear-denominator HKDSE Compulsory Part algebraic fractions questions (5 from Paper 1 Section A(1), 5 from Paper 2 Section A), checked against HKEAA answers by `tools/check_core.js`.

| Paper | Question | Family | Step 1 (Common denominator, 1M) | Step 2 (Expand numerator, 1M) | Answer (1A) |
|---|---|---|---|---|---|
| 2026 P2 Q1 | 1/(k + 2) + 3/(5k − 6) | Plus between | [(5k − 6) + 3(k + 2)] / [(k + 2)(5k − 6)] | [5k − 6 + 3k + 6] / [(k + 2)(5k − 6)] | 8k / [(k + 2)(5k − 6)] |
| 2025 Q2 | 1/(3d − 4) − 2/(6d + 5) | Minus, 1 on top | [(6d + 5) − 2(3d − 4)] / [(3d − 4)(6d + 5)] | [6d + 5 − 6d + 8] / [(3d − 4)(6d + 5)] | 13 / [(3d − 4)(6d + 5)] |
| 2024 Q1 | 2/(4h − 7) − 3/(6h − 5) | Minus, two numbers | [2(6h − 5) − 3(4h − 7)] / [(4h − 7)(6h − 5)] | [12h − 10 − 12h + 21] / [(4h − 7)(6h − 5)] | 11 / [(4h − 7)(6h − 5)] |
| 2023 P2 Q2 | 2/(5 − 4x) − 1/(5 + 4x) | Minus, 1 on top | [2(5 + 4x) − (5 − 4x)] / [(5 − 4x)(5 + 4x)] | [10 + 8x − 5 + 4x] / [(5 − 4x)(5 + 4x)] | (12x + 5) / [(5 − 4x)(5 + 4x)] |
| 2022 Q3 | 3/(k − 9) + 2/(5k + 6) | Plus between | [3(5k + 6) + 2(k − 9)] / [(k − 9)(5k + 6)] | [15k + 18 + 2k − 18] / [(k − 9)(5k + 6)] | 17k / [(k − 9)(5k + 6)] |
| 2021 P2 Q4 | 6/(n − 6) − 7/(n − 7) | Minus, two numbers | [6(n − 7) − 7(n − 6)] / [(n − 6)(n − 7)] | [6n − 42 − 7n + 42] / [(n − 6)(n − 7)] | −n / [(n − 6)(n − 7)] |
| 2020 P2 Q3 | 5/(4k + 3) − 2/(4k − 3) | Minus, two numbers | [5(4k − 3) − 2(4k + 3)] / [(4k + 3)(4k − 3)] | [20k − 15 − 8k − 6] / [(4k + 3)(4k − 3)] | (12k − 21) / [(4k + 3)(4k − 3)] |
| 2019 Q2 | 3/(7x − 6) − 2/(5x − 4) | Minus, two numbers | [3(5x − 4) − 2(7x − 6)] / [(7x − 6)(5x − 4)] | [15x − 12 − 14x + 12] / [(7x − 6)(5x − 4)] | x / [(7x − 6)(5x − 4)] |
| 2018 P2 Q4 | 1/(3x + 7) − 1/(3x − 7) | Minus, 1 on top | [(3x − 7) − (3x + 7)] / [(3x + 7)(3x − 7)] | [3x − 7 − 3x − 7] / [(3x + 7)(3x − 7)] | −14 / [(3x + 7)(3x − 7)] |
| 2016 Q3 | 2/(4x − 5) + 3/(1 − 6x) | Plus between | [2(1 − 6x) + 3(4x − 5)] / [(4x − 5)(1 − 6x)] | [2 − 12x + 12x − 15] / [(4x − 5)(1 − 6x)] | −13 / [(4x − 5)(1 − 6x)] |

Solving routes:
- **Universal start** (every question): take the LCM of the denominators as the common denominator, multiply each numerator correspondingly, expand and simplify, and cancel any common factor of the top and bottom at the end.
- **Other forms (optional):** shown after a question only when Paper 2 uses `a²x² − b²` / `b² − a²x²` for conjugate denominators or flips every sign on the top and in one bottom bracket (`2016`, `2018`, `2020`, `2021`, `2023`).
- **Calculator check:** substitute a small whole number `X = v` (never `SOLVE`) into both the question and the answer using exact `CALC` arithmetic.

## site/ (the students' page)

- `index.html`: Single universal-start card (`data-topic="start"`), animated demo (`From two fractions to one`), and Practise stages:
  - `#one-step` (1 One step): filterable by `Step` (`All`, `Common denominator`, `Expand`, `Simplify`), 4 choices, wrong pick shows the move and right working with no tip.
  - `#step-by-step` (2 Step by step): full 3-step working building under "So far", ending with the answer, type, universal start, calculator check, optional other forms, and `"Fill and solve this question"`.
  - `#fill-and-solve` (3 Fill and solve): 3 structured rows (`Common denominator (LCM)`, `Expand the numerator`, `Answer`) filled via tap tray or keyboard (`/` moves top → bottom, `^` / `²` writes `²`, `Enter`/`Tab` advances and checks). Accepts equivalent forms (including sign-flipped or conjugate-expanded bottoms); wrong rows get red crosses with no tip underneath.
  - `#progress` (My progress): `"Practise next"`, stage tiles, per-step and per-family tables with 5-question `"Practise"` sets, stored under `af-trainer-v1` / `af-topics` / `af-demo-hidden`.
- `js/core.js`: exact rational and polynomial engine (`window.AfCore`), 5-point rational equivalence, all 10 `FORMS`, exact-structure twin generator, `TRAPS`, `CALC`, `checkRow`, `rowAnswer`, `oneStep`, and `demoFrames`.
- `js/app.js`, `js/demo.js`, `css/fonts.css`, `vendor/`: page logic, demo animation, and embedded self-hosted fonts built via `tools/build.js`.

## tools/

- `node tools/build.js [folder]`: embeds fonts into `site/css/fonts.css` (and optional artifact copy).
- `node tools/check_core.js [N]`: checks all 10 real questions against HKEAA answers and `N` twins per form (default `2000`).
- `node tools/wraps.js [N]`: checks `<= 75` char short-line wraps and box spills across 5 MacBook/iPad sizes (`wrapprobe.js`).
- `node tools/audit.js [folder]`: checks contrast, font size, touch targets (`>= 44 px`), overflow, and line lengths.
- `node tools/tap.js`: full iPad touch walkthrough (`820×1180`).
- `node tools/more-tests/solve-real.js` & `node tools/more-tests/keyboard.js`: Stage 3 verification across all 10 real questions (tray + keyboard).
