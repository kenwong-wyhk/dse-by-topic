# More tests

Extra Playwright run-throughs, on top of `tools/check_core.js`, `tools/audit.js`, `tools/tap.js` and `tools/wraps.js`.

- `solve-real.js`: fills Stage 3 for all 14 real DSE questions using only the tap tray, key by key. On alternate questions the first index has its sign changed. Every row should come out right on the right runs, and only the first row wrong on the slip runs. Then it screenshots a finished question and My progress.
- `keyboard.js`: types DSE 2021 Q1 (α and β, typed as a and b) and DSE 2025 Q1 in Stage 3 with the keyboard only.

Run with `node tools/more-tests/<file> [screenshot folder]`.
