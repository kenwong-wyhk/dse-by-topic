# More tests

Extra Playwright run-throughs, on top of `tools/check_core.js`, `tools/audit.js`, `tools/tap.js` and `tools/wraps.js`.

- `solve-real.js`: fills Stage 3 for all 13 real DSE questions using only the tap tray, typing each row key by key. On alternate questions the first row has one sign swapped. Every row should come out right on the right runs, and only the first row wrong on the wrong runs. Then it screenshots a finished question, a wrong run and My progress.
- `keyboard.js`: types DSE 2023 Q1 in Stage 3 with the keyboard only (`=` moves to the right side, `/` to the bottom, `^2` is a square, Enter moves on and checks).

Run with `node tools/more-tests/<file> [screenshot folder]`.
