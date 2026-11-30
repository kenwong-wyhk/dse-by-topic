# Project Rules: DSE by topic

Shared conventions for HKDSE Mathematics (Compulsory Part) topic trainers and the hub (`kenwong-wyhk/dse-by-topic`). Both Claude and Orca/Antigravity agents should follow these rules so every trainer stays consistent, mathematically exact, and safe for GitHub Pages and iPad/Mac Safari Home Screen use.

## 1. Repository & Build Architecture

- **Hub root**: `index.html`, `hub/topics.js`, `hub/hub.js`, `shared/fonts.css`, `manifest.webmanifest`, `icons/`, `sw.js`, `tools/`.
- **Each live trainer** (`<dir>/`):
  - `<dir>/index.html`: Redirect stub to `Materials/site/index.html`.
  - `<dir>/Materials/site/`: Student-facing site (`index.html`, `css/fonts.css`, `js/core.js`, `js/app.js`, `js/demo.js`, `vendor/`).
  - `<dir>/Materials/tools/`: Per-trainer verification scripts (`check_core.js`, `audit.js`, `tap.js`, `build.js`, `wraps.js`, `wrapprobe.js`, `more-tests/`).
  - `<dir>/Materials/README.md`: Question inventory (`FORMS`, paper references, answers), solving routes, stage summary, and tool notes.
- **Dual build workflow (in-repo & external `TOPICS_DIR`)**:
  - `node tools/assemble.js .` rebuilds the GitHub Pages site in-place (idempotently strips and re-injects hub chrome and recomputes `sw.js` SHA-1 version).
  - `TOPICS_DIR=/path/to/trainers node tools/assemble.js <out>` builds from external trainer folders; `node tools/assemble.js <out> --artifact` builds a `claude.ai` artifact bundle (`page.html` + trainer `css/` & `js/`).
  - `node <dir>/Materials/tools/build.js [artifact-folder]` rebuilds `site/css/fonts.css` from `vendor/` fonts and optionally writes a single-trainer `claude.ai` artifact copy.
  - **Never hand-edit `sw.js`** or the hub-injected `appHead`, `.hub-back` style/link, or service worker registration lines inside trainer `Materials/site/index.html`—always regenerate via `tools/assemble.js`.
- **Keep repo root clean**: `node_modules/` is gitignored; do not commit `package.json`, `package-lock.json`, screenshots, or temp files.

## 2. Pedagogy & Mathematical Rules

- **Universal start**:
  - Teach one consistent opening strategy across the whole topic via foldable cards in the left column, each backed by a real HKDSE worked example (question in a white box, then *Solution* with blue italic *what-to-do* notes separated from the written algebra steps).
  - Put any shortcut (**Faster route**) behind an optional button after a question is completed, and show it only when it actually applies.
- **Calculator checks**:
  - Only use standard HKEAA-approved scientific calculator substitution (`CALC` with values like `X = 2, Y = 3`, avoiding `0` and `1` and avoiding division by zero).
  - **Never recommend or depend on `SOLVE`** (students' calculators do not have `SOLVE`).
  - Bracket the whole top and the whole bottom of every division in a `CALC` line, e.g. `(X + 3) ÷ ((2X − 1)(X + 4))`. Two-line calculators work left to right, so `1 ÷ (2X − 1)(X + 4)` multiplies by `(X + 4)` instead of dividing.
- **Paper 1 and Paper 2 stay separate (owner rule, 2026-11-30)**:
  - A Paper 1 Section A(1) trainer holds Paper 1 questions only. Paper 2 multiple-choice questions on the same topic belong to the Paper 2 trainers.
  - List any Paper 2 questions taken out of a trainer in its `README.md`, so the Paper 2 step can pick them up.
- **Polar coordinates are out of the syllabus (owner rule, 2026-11-30)**: no trainer, hub row or practice question uses polar coordinates, even where an old past paper has them.
- **Animated demo (`js/demo.js`)**:
  - Visual step-by-step bridge placed above Practise, using real question examples.
  - Auto-plays once on sight unless `prefers-reduced-motion: reduce`; `"I understand now"` folds it and persists `<prefix>demo-hidden` in `localStorage`.
- **Three practice stages + My progress**:
  1. **Stage 1** (`#one-step`, `#spot-the-base`, `#spot-the-equation`, or `#first-move`): One focused decision/step with 4–5 choices. A wrong pick shows **no tip**—only the move/formula and the right working.
  2. **Stage 2** (`#step-by-step`): Full question solved one step at a time, accumulating working under `"So far"`. End screen summarizes the answer, type, universal start, calculator check (if any), and a button carrying the exact same question into Stage 3.
  3. **Stage 3** (`#fill-and-solve` or `#write-it-out`): Structured step boxes filled via a **tap tray** (buttons, never dropdowns or drag-and-drop) plus full **keyboard entry** (`Enter`/`Tab` advances, last box checks). Marking shows red ticks/crosses with **no tip** underneath (wrong moves are still logged for *My progress*). Worked solution and optional faster route sit behind buttons.
  4. **My progress** (`#progress`): Starts with `"Practise next"` (wrong moves made ≥2 times in the last 50 answers *with* tip; types <80% right first time in the last 10 answers), launching focused 5-question practice sets. Below: per-stage totals and per-type breakdown tables with Practise buttons.
- **Timer & scroll focus**:
  - `clockOnSight()` starts the question clock only when the drill enters view (not while reading the Universal start or demo).
  - Hash links (`#one-step`, `#step-by-step`, `#fill-and-solve`, `#progress`) scroll cleanly to Practise (except on page reload).
- **`js/core.js` invariants**:
  - Use exact integer/fraction/polynomial arithmetic (never floating-point drift).
  - Every HKDSE Paper 1 A(1) past-paper question (`2012`–`2026` + `Mock 1`) must be generated from `FORMS` and verified against `KEYS`.
  - Twins must preserve the form's family, step structure, signs, and clean answers/bounds.
  - Every multiple-choice step has distinct options with **exactly one** mathematically valid/right option; every distractor and typed Stage 3 error maps cleanly to `TRAPS`.
  - Multiple-choice options are four plain boxes with **no `A`–`D` or `1`–`4` labels** (owner rule, 2026-11-29). Every distractor is a real common wrong move, never an equal-value form of the right answer.
  - Comparison/word problems define single capital letter unknowns explicitly in the stem and **never use `I`, `O`, or `Q`** as variables.

## 3. Visual, Typography & Layout Rules

- **Printed-paper light mode only**: `color-scheme: light`, `--bg: #ffffff`, `--ink: #231f20`, `--blue: #004898`, `--red: #d7000f`, sharp corners (`border-radius: 0` in trainers).
- **Self-hosted embedded fonts**: `Oswald` (headings), `DSE Times` (`local('Times New Roman')` first, embedded `Tinos` fallback), and `KaTeX_Main` / `KaTeX_Math` embedded as base64 data URIs via `build.js`. Zero external network requests; works offline and inside `claude.ai` artifacts.
- **No short sentence broken onto two lines (owner rule, 2026-11-29)**:
  - Across MacBook (`1440×900`, `1280×800`) and iPad (`1180×820`, `820×1180`, `744×1133`) viewports, no visible text segment of **≤75 characters** in a trainer (or **≤100 characters** on the hub) may wrap onto 2+ lines (`tools/wrapprobe.js`), and there must be **zero** sideways page overflow or box math spill (`scrollWidth > clientWidth + 1`).
  - Put each instruction, tip, start line, and worked-solution sentence on its own line (`lines()` / `<br>`); keep DSE question text faithful to paper wording.
- **Highlights over fractions (owner rule, 2026-11-30)**: a highlight must shade the whole of every stacked fraction inside it, top and bottom. The owner has had to point this out on every new trainer, so test it before any review.
  - Why it breaks: a shaded inline span (`.sv`, `.hp.on`, `.hlv`, `mark`, …) paints only its own line. A fraction (`.fr`, `inline-flex`) is taller than the line, so its top and bottom stick out unshaded.
  - The fix (copy it into every trainer's CSS): `.fr { background: var(--hlc, none); box-shadow: 0 0 0 .1em var(--hlc, transparent); }`, and every highlight class sets its colour in `--hlc` as well as in `background`, e.g. `.sv { --hlc: var(--hl); } .sv.c1 { --hlc: var(--hl1); }`. Long highlights still wrap. A short, maths-only highlight may also become one box with `.sv:has(.fr) { display: inline-block; }` (never on text that has to wrap).
  - Open and close every highlight marker on the same side of a fraction (both outside `[[…]]`, or both inside its top or its bottom), so the fraction markup never breaks.
  - Check: `node tools/fraction-highlights.js <trainer folder>` (works before the trainer is on the hub); it also runs as part 7 of `tools/test.js`.
- **Readability, Contrast & Touch**:
  - Body text ≥ `15.5px` (base `18px`), WCAG AA contrast (`≥4.5:1` normal text, `≥3:1` large/bold text).
  - Every interactive link, button, `<summary>`, tray key, and input box must be **≥44×44 px** on touch devices.
  - Guard all hover styles with `@media (hover: hover)` so tapped buttons never stay blue/highlighted on iPad.
- **Two-column desktop layout (`≥1100px`)**:
  - Universal start cards sit in the left column and **never have their own scrollbar** (`topics()` keeps it in view when short, or scrolls naturally with the page when expanded, keeping the tapped heading stationary).

## 4. Hub & `localStorage` Contract

- **`hub/topics.js`**:
  - Live topics set `dir`, `key`, `prefix`, and `way` (**45 characters or fewer**).
  - Coming-soon topics omit `dir` and list `sec` and `name` in paper order.
- **Storage schema**:
  - Each trainer stores `{ v, log: [{ d, ok, t, ms, ... }], prefs }` under `t.key` (capped at `3000` entries), plus UI preferences under `t.prefix + ...` (`demo-hidden`, `topics`).
  - Each `app.js` must contain `KEY = "<t.key>"` (verified by `tools/assemble.js`).
  - `hub/hub.js` reads records read-only and prioritizes *Practise next* by: (1) most wrong moves repeated ≥2 in last 50, (2) lowest last-20 score <80% (≥5 answered), (3) ≥7 days since last practice, (4) first unstarted live topic, (5) longest ago practised.
  - *Load progress* merges logs additively without deleting existing answers and restores missing preferences (`here === null`).

## 5. Verification Checklist

Run these checks before finalizing changes:
1. **Per-trainer math**: `node <dir>/Materials/tools/check_core.js 2000` (must pass all real DSE questions and 2,000 twins/form).
2. **Per-trainer browser checks**: `node <dir>/Materials/tools/audit.js /tmp/audit-shots`, `node <dir>/Materials/tools/tap.js`, `node <dir>/Materials/tools/wraps.js` (if present), `node <dir>/Materials/tools/more-tests/*.js`, and `node tools/fraction-highlights.js <dir>` (every highlight covers its fractions; required before a new trainer goes to review).
3. **Assemble & offline manifest**: `node tools/assemble.js .` (verify clean `sw.js` hash and no unexpected diffs).
4. **Full hub & cross-browser suite**: `node tools/test.js . --both` (Chromium + WebKit/Safari engine across MacBook & iPad sizes).
5. **Real device check**: Before releasing major Safari/PWA changes, spot-check on a physical Mac Safari Dock app and iPad Home Screen app.
