# More tests

Extra Playwright run-throughs, on top of `tools/audit.js` and `tools/tap.js`.

- `solve-real.js`: fills Stage 3 for all 15 real DSE questions using only the tap tray, with one row wrong on alternate questions. Every row should come out right on the right runs and only the first row wrong on the wrong runs. Then it screenshots My progress.
- `keyboard.js`: types a sign, `=` and a number with the keyboard in Stage 3 (a typed digit moves on from the sign box by itself).

Run with `node tools/more-tests/<file> [screenshot folder]`.
- `wrap.js`: owner's rule that a short sentence never wraps. It walks every stage at five MacBook and iPad sizes and prints each line (text between line breaks, outside the paper's question text) that takes more than one line on screen. It should print nothing.
