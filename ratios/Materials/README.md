# Materials

## The questions

All 10 HKDSE Compulsory Part ratios questions (3 from Paper 1 Section A(1), 7 from Paper 2 Section A), checked against HKEAA answers by `tools/check_core.js`.

| Paper | Question | Family | Key ratio steps | Answer |
|---|---|---|---|---|
| 2026 P2 Q10 | Rice brand `S` (`$12/kg`) & `T` (`$18/kg`) → `$16/kg`, find `s : t` | Two letters | `12s + 18t = 16(s + t)` → `4s = 2t` | `1 : 2` |
| 2024 Q5 | `5a = 6c`, `(2b + 7c)/(b + c) = 4`, find `(5a + 8b)/(2b + 3c)` | Equation first, then ratio | `2b = 3c`, `a : c = 6 : 5`, `b : c = 3 : 2`, `a : b : c = 12 : 15 : 10` | `3` |
| 2023 Q6 | `7a = 6b`, `(4a − 3c)/(2b − c) = 9`, find (a) `a : b : c`, (b) `(5a + 8b)/(7b + 3c)` | Equation first, then ratio | `a : b = 6 : 7`, `6c = 102k` → `c = 17k`, `a : b : c = 6 : 7 : 17` | (a) `6 : 7 : 17`<br>(b) `43/50` (`0.86`) |
| 2022 P2 Q12 | `x : y = 8 : 5`, `2x = 4z − 3y`, find `y : z` | Equation first, then ratio | `4z = 31k`, `x : y : z = 32 : 20 : 31` | `20 : 31` |
| 2021 P2 Q11 | `(2α + 3β)/(3α + 2β) = 7/10`, find `(2α + β)/(α + 2β)` | Two letters | `α = 16β` → `α : β = 16 : 1` | `11/6` |
| 2020 Q4 | `a/b = 6/7`, `3a = 4c`, find `(b + 2c)/(a + 2b)` | Join three letters | `a : b = 6 : 7`, `a : c = 4 : 3`, `a : b : c = 12 : 14 : 9` | `4/5` (`0.8`) |
| 2018 P2 Q10 | `3a = 4b`, `a : c = 2 : 5`, find `(a + 3b)/(b + 3c)` | Join three letters | `a : b = 4 : 3`, `a : b : c = 4 : 3 : 10` | `13/33` |
| 2016 P2 Q11 | `(3y − 4x) : (2x + y) = 5 : 6`, find `x : y` | Two letters | `34x = 13y` | `13 : 34` |
| 2015 P2 Q11 | `a : c = 5 : 3`, `b : c = 3 : 2`, find `(a + c) : (b + c)` | Join three letters | `a : b : c = 10 : 9 : 6` | `16 : 15` |
| 2012 P2 Q9 | `(6x + 5y)/(3y − 2x) = 7`, find `x : y` | Two letters | `20x = 16y` | `4 : 5` |

Solving routes:
- **Universal start** (every question): write pairwise ratios first (`pa = qb` gives `a : b = q : p`), match the shared letter using the LCM to join `a : b : c`, then put in `k` and simplify.
- **Other forms (optional):** shown after a question when the reduced fraction answer terminates as an exact decimal (`0.8` for `4/5`, `0.86` for `43/50`).
- **Calculator check:** substitute exact non-zero, non-one values (doubling `p, q, r` if any term is `1`) into every given relation and the target expression using `CALC` (never `SOLVE`).

## site/ (the students' page)

- `index.html`: Single universal-start card (`data-topic="start"`), animated demo (`From equations to one ratio`), and Practise stages:
  - `#one-step` (1 One step): filterable by `Step` (`All`, `Pairwise ratio`, `Match by LCM`, `Substitute k`), 4 choices, wrong pick shows the move and colour-paired working with no tip.
  - `#step-by-step` (2 Step by step): full step-by-step solving building under "So far", ending with the answer, type, universal start, calculator check, optional decimal form, and `"Fill and solve this question"`.
  - `#fill-and-solve` (3 Fill and solve): structured equation, ratio (`[box] : [box]` / `[box] : [box] : [box]`), and value (`[box]`) rows filled via tap tray (`1–9, 0, /, ., ⌫, Next`) or keyboard (`:`, `=`, `/`, `.`, `Backspace`, `Enter`/`Tab`). Accepts reduced fractions or exact terminating decimals; wrong rows get red crosses with no tip underneath.
  - `#progress` (My progress): `"Practise next"`, stage tiles, per-step and per-family tables with 5-question `"Practise"` sets, stored under `rat-trainer-v1` / `rat-topics` / `rat-demo-hidden`.
- `js/core.js`: exact integer/rational engine (`window.RatCore`), all 10 `FORMS`, `KEYS`, exact-structure twin generator, `TRAPS`, `CALC`, `checkRow`, `rowAnswer`, `oneStep`, and `demoFrames`.
- `js/app.js`, `js/demo.js`, `css/fonts.css`, `vendor/`: page logic, demo animation, and embedded self-hosted fonts built via `tools/build.js`.

## tools/

- `node tools/build.js [folder]`: embeds fonts into `site/css/fonts.css` (and optional artifact copy).
- `node tools/check_core.js [N]`: checks all 10 real questions against HKEAA answers and `N` twins per form (default `2000`).
- `node tools/wraps.js [N]`: checks `<= 75` char short-line wraps and box spills across 5 MacBook/iPad sizes (`wrapprobe.js`).
- `node tools/audit.js [folder]`: checks contrast, font size, touch targets (`>= 44 px`), overflow, and line lengths.
- `node tools/tap.js`: full iPad touch walkthrough (`820×1180`).
- `node tools/more-tests/solve-real.js` & `node tools/more-tests/keyboard.js`: Stage 3 verification across all 10 real questions (tray + keyboard).
