/* Rounding and errors trainer: the 6 question forms, their twins, the universal-start steps and their wrong moves.
   Two families: rounding a number (round up, down or off to decimal places, significant figures or the nearest
   integer, ten or hundred) and a measurement correct to the nearest unit (the maximum absolute error, the least
   possible value, and a claim about the total of many items).
   Every number is kept as a whole number at a fixed scale (no floating-point rounding), so every answer, every wrong
   choice and every check comes from the same exact code.
   The real DSE questions are the forms fed the paper's own numbers; twins are the same forms fed new ones.
   In prose, `...` marks maths (mt()). Works in the browser (window.RndCore) and in Node (tools/check_core.js). */
(function (root) {
  "use strict";

  /* ---------- Random helpers ---------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ---------- Maths to HTML ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  // numbers and signs in the maths font; a letter in maths is a variable, set in the maths italic
  function plainM(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) { var c = s[i]; out += /[A-Za-z]/.test(c) ? "<i>" + c + "</i>" : esc(c); }
    return out;
  }
  function mh(s) { return "<span class=\"m\">" + plainM(String(s)) + "</span>"; }
  // prose with maths between backticks
  function mt(s) { return String(s).split("`").map(function (p, i) { return i % 2 ? mh(p) : esc(p); }).join(""); }
  function plain(html) { return String(html).replace(/<[^>]*>/g, "").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&"); }

  /* ---------- Exact decimals ---------- */
  function p10(n) { return Math.pow(10, n); }
  // a decimal string as { I, d }: the whole number I at scale d (534.7698 is I = 5347698, d = 4)
  function parseDec(s) {
    s = String(s).replace(/[−–]/g, "-").replace(/\s+/g, "");
    var m = s.match(/^(-?)(\d*)(?:\.(\d*))?$/);
    if (!m || (!m[2] && !m[3])) return null;
    var whole = m[2] || "0", frac = m[3] || "";
    return { I: (m[1] ? -1 : 1) * (+whole * p10(frac.length) + (frac ? +frac : 0)), d: frac.length, neg: !!m[1] };
  }
  // value at scale d to a string with exactly k decimal places (k null: no trailing zeros)
  function fmt(I, d, k) {
    var neg = I < 0, a = Math.abs(I), w = Math.floor(a / p10(d)), f = String(a % p10(d));
    while (f.length < d) f = "0" + f;
    if (k === null || k === undefined) f = f.replace(/0+$/, ""); else f = f.slice(0, k);
    return (neg ? "−" : "") + w + (f ? "." + f : "");
  }
  // two decimal strings equal in value (3.10 = 3.1)
  function sameVal(a, b) {
    var x = parseDec(a), y = parseDec(b); if (!x || !y) return false;
    var d = Math.max(x.d, y.d); return x.I * p10(d - x.d) === y.I * p10(d - y.d);
  }

  /* ---------- Rounding ---------- */
  // a place: { t: "dp" | "sf" | "int" | "pow", n }; p = the decimal places kept (negative: tens, hundreds)
  var POW = { 10: "ten", 100: "hundred", 1000: "thousand" };
  function placeP(pl, nint) {
    if (pl.t === "dp") return pl.n;
    if (pl.t === "sf") return pl.n - nint;
    if (pl.t === "int") return 0;
    return -Math.round(Math.log(pl.n) / Math.LN10);
  }
  function placeText(pl) {
    if (pl.t === "dp") return "`" + pl.n + "` decimal place" + (pl.n > 1 ? "s" : "");
    if (pl.t === "sf") return "`" + pl.n + "` significant figure" + (pl.n > 1 ? "s" : "");
    if (pl.t === "int") return "the nearest integer";
    return "the nearest " + POW[pl.n];
  }
  var DIR_WORD = { up: "Round up", down: "Round down", off: "Round off" };
  function numInfo(s) { var d = parseDec(s), nint = s.split(".")[0].length; return { s: s, I: d.I, d: d.d, nint: nint, digits: s.replace(".", "") }; }
  // round x to p decimal places: down, up or off (half up); null if nothing would be cut
  function roundAt(x, dir, p) {
    var e = x.d - p; if (e <= 0 || p < 1 - x.nint) return null;   // at least the first digit is kept
    var U = p10(e), X = x.I, r;
    if (dir === "down") r = Math.floor(X / U) * U;
    else if (dir === "up") r = Math.ceil(X / U) * U;
    else r = Math.floor((X + U / 2) / U) * U;
    return fmt(r, x.d, Math.max(p, 0));
  }
  // rounding off one digit at a time from the end (a common slip: 534.7698 → 534.77 → 534.8 → 535 → 540)
  function chainAt(x, p) {
    var r = x.I;
    for (var e = 1; e <= x.d - p; e++) { var U = p10(e); r = Math.floor((r + U / 2) / U) * U; }
    return fmt(r, x.d, Math.max(p, 0));
  }
  // index (among the digits, the point left out) of the last digit kept
  function lastIdx(x, p) { return x.nint - 1 + p; }
  // the number cut after a digit: the kept digits, then the cut ones after a bar
  function cutParts(x, idx) {
    var s = x.s, seen = -1, pos = 0;
    for (var i = 0; i < s.length; i++) { if (s[i] !== ".") seen++; if (seen === idx) { pos = i; break; } }
    return { keep: s.slice(0, pos + 1), cut: s.slice(pos + 1) };
  }
  function cutHtml(x, idx) {
    var c = cutParts(x, idx);
    return "<span class=\"m cutn\"><span class=\"kp\">" + esc(c.keep) + "</span><span class=\"ct\">" + esc(c.cut) + "</span></span>";
  }
  function digitAt(x, idx) { return x.digits[idx]; }
  function nth(n) { return n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"); }
  var PLACE_NAME = { "2": "hundreds", "1": "tens", "0": "units" };

  /* ---------- Wrong moves (each a name, and a tip shown on My progress only) ---------- */
  var TRAPS = {
    place:   { name: "Cutting at the wrong place", tip: "Count decimal places from the decimal point. Count significant figures from the first non-zero digit." },
    sfdp:    { name: "Mixing up significant figures and decimal places", tip: "`2` decimal places: `534.76`. `2` significant figures: `530`." },
    dir:     { name: "Rounding the wrong way", tip: "Round down keeps the last digit. Round up adds `1` to it. Round off adds `1` only if the next digit is `5` or more." },
    chain:   { name: "Rounding one digit at a time", tip: "Look only at the first digit after the cut. `534.7698` to `2` significant figures is `530`, not `540`." },
    zeros:   { name: "Leaving out the zeros", tip: "Cut digits before the decimal point become `0`. `534.7698` rounded up to the nearest hundred is `600`, not `6`." },
    whole:   { name: "Using the whole scale interval", tip: "Maximum absolute error = half the scale interval. To the nearest `10` mL, it is `5` mL." },
    half:    { name: "Halving the wrong scale interval", tip: "Halve the scale interval in the question. To the nearest `10` mL, the error is `10 ÷ 2 = 5` mL." },
    greatest:{ name: "Adding the error", tip: "The least possible value is the measured value minus the error: `200 − 5 = 195` mL." },
    once:    { name: "Subtracting the error only once", tip: "Every item can be less by the error. `120` bottles can be less by `120 × 5` mL." },
    noerr:   { name: "Using the measured value for the total", tip: "Use the least possible value of each item: `120 × 195` mL, not `120 × 200` mL." },
    unit:    { name: "Changing units wrongly", tip: "`1` kg `= 1000` g and `1` L `= 1000` mL." },
    lower:   { name: "Using the wrong limit of the claim", tip: "Claim + half its scale interval is the upper limit: `23.3 + 0.05 = 23.35` L. Claim − half its scale interval is the lower limit: `23.3 − 0.05 = 23.25` L." },
    limit:   { name: "Comparing with the claim itself", tip: "Compare the least possible total with the upper limit of the claim, not with the claim." },
    decide:  { name: "Drawing the wrong conclusion", tip: "Least total ≥ claim's upper limit: the claim is wrong. Below it: total's upper limit must be > claim's lower limit." },
    ends:    { name: "Mixing up the two limits", tip: "Least possible total uses measured value − error. Upper limit of the total uses measured value + error." },
    oneend:  { name: "Checking only one limit", tip: "A least total below the claim's upper limit is not enough. The total's upper limit must also be > claim's lower limit." },
    decimal: { name: "Comparing decimals wrongly", tip: "Line up the decimal points. `23.4` is `23.40`, which is more than `23.35`." }
  };

  var KINDS = { round: "Rounding a number", err: "Measurement errors" };
  var KIND_ORDER = ["round", "err"];
  var STEP_KINDS = { cut: "Find the last digit kept", round: "Round up, down or off", error: "Maximum absolute error", least: "Least possible value", total: "Least possible total", limit: "Upper limit of the claim", great: "Upper limit of the total", lower: "Lower limit of the claim", decide: "Decide" };
  var STEP_ORDER = ["cut", "round", "error", "least", "total", "limit", "great", "lower", "decide"];
  var START = {
    round: ["Find the last digit you keep and cut after it.", "Round down keeps it. Round up adds 1 to it.", "Round off adds 1 if the next digit is 5 or more.", "Cut digits before the decimal point become 0."],
    err: ["Maximum absolute error = half the scale interval.", "Least possible total = number × (measured value − error).", "Least total ≥ claim's upper limit: the claim is wrong.", "Below it: find the upper limit of the total.", "Total's upper limit must be > claim's lower limit."]
  };

  /* ---------- The 6 question forms (the paper's own numbers) ---------- */
  // round: x the number, parts [direction, place]. err: one item measured as M (in unit) correct to the nearest u;
  // the claim: the total of N items measured as T (in big) correct to the nearest v. ask: how the paper asks (b).
  var FORMS = {
    "2014": { paper: "2014 Q3", fam: "round", x: "123.45", parts: [["up", { t: "sf", n: 1 }], ["off", { t: "int" }], ["down", { t: "dp", n: 1 }]] },
    "2018": { paper: "2018 Q3", fam: "round", x: "265.473", parts: [["up", { t: "int" }], ["down", { t: "dp", n: 1 }], ["off", { t: "sf", n: 2 }]] },
    "2020": { paper: "2020 Q3", fam: "round", x: "534.7698", parts: [["up", { t: "pow", n: 100 }], ["down", { t: "dp", n: 2 }], ["off", { t: "sf", n: 2 }]] },
    "2013": { paper: "2013 Q8", fam: "err", art: "A", item: "pack of sea salt", items: "packs of sea salt", term: "regular", qty: "weight", unit: "g", big: "kg",
              M: 100, u: 1, N: 32, T: "3.1", v: "0.1", ask: "possible", a: true },
    "2017": { paper: "2017 Q9", fam: "err", art: "A", item: "bottle", items: "bottles", term: "standard", qty: "capacity", unit: "mL", big: "L",
              M: 200, u: 10, N: 120, T: "23.3", v: "0.1", ask: "agree", a: true },
    "2023": { paper: "2023 Q3", fam: "err", art: "A", item: "packet of cheese", items: "packets of cheese", term: "regular", qty: "weight", unit: "g", big: "kg",
              M: 220, u: 10, N: 250, T: "53.6", v: "0.1", ask: "correct", a: false }
  };
  // the paper's answers, checked by tools/check_core.js (err: the least possible value, then the verdict of (b))
  var KEYS = {
    "2014": ["200", "123", "123.4"], "2018": ["266", "265.4", "270"], "2020": ["600", "534.76", "530"],
    "2013": ["99.5", "no"], "2017": ["195", "no"], "2023": ["215", "no"]
  };
  var REAL_ORDER = ["2023", "2020", "2018", "2017", "2014", "2013"];
  var ASK = {
    possible: { q: "Is it possible?", yes: "it is possible", no: "it is impossible", Yes: "It is possible", No: "It is impossible" },
    agree:    { q: "Do you agree?", yes: "I agree", no: "I disagree", Yes: "I agree", No: "I disagree" },
    correct:  { q: "Is the claim correct?", yes: "the claim is correct", no: "the claim is not correct", Yes: "The claim is correct", No: "The claim is not correct" }
  };

  /* ---------- Rounding questions ---------- */
  function partLetter(i) { return "(" + "abc"[i] + ")"; }
  function roundPart(x, dir, pl, i) {
    var p = placeP(pl, x.nint), idx = lastIdx(x, p), ans = roundAt(x, dir, p);
    var text = DIR_WORD[dir] + " `" + x.s + "` to " + placeText(pl) + ".";
    var next = digitAt(x, idx + 1);
    // where to cut, in words
    var cutMove = pl.t === "dp" ? placeText(pl) + ".<br>Count `" + pl.n + "` digit" + (pl.n > 1 ? "s" : "") + " after the decimal point."
      : pl.t === "sf" ? placeText(pl) + ".<br>Count `" + pl.n + "` digit" + (pl.n > 1 ? "s" : "") + " from the first non-zero digit."
      : pl.t === "int" ? "Nearest integer: keep the units digit."
      : "Nearest " + POW[pl.n] + ": keep the " + PLACE_NAME[String(-p)] + " digit.";
    cutMove = cutMove.charAt(0) === "`" ? cutMove : cutMove.charAt(0).toUpperCase() + cutMove.slice(1);
    var last = digitAt(x, idx), changed = ans !== roundAt(x, "down", p);
    var roundMove = dir === "down" ? "Round down: keep `" + last + "` as it is."
      : dir === "up" ? "Round up: add `1` to it, so `" + last + "` becomes `" + (+last + 1) + "`."
      : +next >= 5 ? "Round off: the next digit is `" + next + "`, so add `1` to `" + last + "`."
      : "Round off: the next digit is `" + next + "`, so keep `" + last + "`.";
    var fill = p < 0 ? "Cut digits before the decimal point become `0`." : p === 0 ? "Leave out the decimal point and digits after it." : "Leave out the cut digits.";
    // wrong cuts: decimal places for significant figures (and the other way), a digit either side
    var cuts = [];
    function addCut(j, trap) { if (j >= 0 && j <= x.digits.length - 2 && j !== idx && !cuts.some(function (c) { return c.j === j; })) cuts.push({ j: j, trap: trap }); }
    if (pl.t === "sf") addCut(lastIdx(x, pl.n), "sfdp");
    if (pl.t === "dp") addCut(lastIdx(x, pl.n - x.nint), "sfdp");
    if (pl.t === "pow") addCut(lastIdx(x, -p), "place");   // the nearest hundred, read as hundredths
    [idx + 1, idx - 1, idx + 2, idx - 2].forEach(function (j) { addCut(j, "place"); });
    var cutOpts = [{ html: cutHtml(x, idx), ok: true, j: idx }].concat(cuts.slice(0, 3).map(function (c) { return { html: cutHtml(x, c.j), ok: false, trap: c.trap, j: c.j }; }));
    // wrong answers
    var wr = [];
    function addW(v, trap) { if (v && v !== ans && v !== x.s && !wr.some(function (w) { return w.v === v; })) wr.push({ v: v, trap: trap }); }
    if (dir === "off") { addW(chainAt(x, p), "chain"); addW(roundAt(x, "up", p), "dir"); addW(roundAt(x, "down", p), "dir"); }
    else { addW(roundAt(x, dir === "up" ? "down" : "up", p), "dir"); }
    if (p < 0) addW(fmt(Math.round(parseDec(ans).I / p10(-p)), 0), "zeros");
    if (pl.t === "sf") addW(roundAt(x, dir, pl.n), "sfdp");
    if (pl.t === "dp") addW(roundAt(x, dir, pl.n - x.nint), "sfdp");
    if (pl.t === "pow") addW(roundAt(x, dir, -p), "place");
    addW(roundAt(x, dir, p + 1), "place"); addW(roundAt(x, dir, p - 1), "place");
    var ansOpts = [{ html: mh(ans), ok: true, v: ans }].concat(wr.slice(0, 3).map(function (w) { return { html: mh(w.v), ok: false, trap: w.trap, v: w.v }; }));
    return { i: i, dir: dir, pl: pl, p: p, idx: idx, ans: ans, text: text, cutMove: cutMove, roundMove: roundMove, fill: fill, changed: changed,
      cutOpts: cutOpts, ansOpts: ansOpts, wrongs: wr };
  }
  function buildRound(key, xs, real) {
    var f = FORMS[key], x = numInfo(xs);
    var parts = f.parts.map(function (pp, i) { return roundPart(x, pp[0], pp[1], i); });
    // the stem, with the direction and the place of each part marked for highlighting
    var stem = parts.map(function (pt, i) {
      return "<span class=\"qpart\" data-part=\"" + i + "\">" + partLetter(i) + " <span class=\"hp\" data-h=\"d" + i + "\">" + DIR_WORD[pt.dir] + "</span> " + mh(x.s) +
        " to <span class=\"hp\" data-h=\"p" + i + "\">" + mt(placeText(pt.pl)) + "</span>.</span>";
    }).join("");
    var steps = [];
    parts.forEach(function (pt, i) {
      var L = partLetter(i);
      steps.push({ kind: "cut", part: i, hl: ["p" + i], prompt: L + " Which digit is the last one you keep?", opts: pt.cutOpts,
        move: pt.cutMove, right: cutHtml(x, pt.idx), so: { l: L + " Last digit kept", r: cutHtml(x, pt.idx) },
        show: mt(pt.text) });
      steps.push({ kind: "round", part: i, hl: ["d" + i], prompt: L + " What is the answer?", opts: pt.ansOpts,
        move: pt.roundMove + "<br>" + pt.fill, right: mh(pt.ans), so: { l: L + " Answer", r: mh(pt.ans) },
        show: mt(pt.text) + "<br>" + "The last digit kept: " + cutHtml(x, pt.idx) });
    });
    var solution = [];
    parts.forEach(function (pt, i) {
      solution.push({ part: partLetter(i) + " " + plain(mt(pt.text)).replace(" " + x.s, "") });
      solution.push({ how: pt.cutMove });
      solution.push({ html: cutHtml(x, pt.idx) });
      solution.push({ how: pt.roundMove + "<br>" + pt.fill });
      solution.push({ html: mh(pt.ans) });
    });
    // checks: round down and round up give the numbers either side of x; round off is the nearer one
    var check = parts.map(function (pt) {
      var lo = roundAt(x, "down", pt.p), hi = roundAt(x, "up", pt.p);
      var t = partLetter(pt.i) + " `" + x.s + "` lies between `" + lo + "` and `" + hi + "`. ";
      if (pt.dir === "down") t += "Round down gives the smaller: `" + lo + "`.";
      else if (pt.dir === "up") t += "Round up gives the larger: `" + hi + "`.";
      else t += "Round off gives the nearer one: `" + pt.ans + "`.";
      return t;
    });
    var offs = parts.filter(function (pt) { return pt.dir === "off"; });
    offs.forEach(function (pt) {
      if (pt.pl.t === "sf") check.push("On the calculator, Sci `" + pt.pl.n + "` mode rounds off to `" + pt.pl.n + "` significant figures. It shows `" + x.s + "` as `" + sciText(pt.ans) + "`, which is `" + pt.ans + "`.");
      else if (pt.p >= 0) check.push("On the calculator, Fix `" + pt.p + "` mode rounds off to `" + pt.p + "` decimal place" + (pt.p === 1 ? "" : "s") + ". It shows `" + x.s + "` as `" + pt.ans + "`.");
    });
    if (offs.length) check.push("Set the calculator back to Norm afterwards.");
    return {
      form: key, paper: f.paper, label: real ? f.paper : "Like DSE " + f.paper, real: !!real, family: "round", x: x, parts: parts,
      stem: stem, steps: steps, solution: solution, start: START.round, faster: [], check: check,
      answers: parts.map(function (pt, i) { return partLetter(i) + " " + mh(pt.ans); }),
      rows: parts.map(function (pt, i) { return { t: "rnd", part: i, label: partLetter(i) + " " + DIR_WORD[pt.dir] + " to " + placeText(pt.pl) + "." }; }),
      sig: f.parts.map(function (pp) { return pp[0] + ":" + pp[1].t + (pp[1].n || ""); }).join(",")
    };
  }
  // 530 as 5.3 × 10² (what Sci mode shows)
  function sciText(a) {
    var d = a.replace(".", "").replace(/^0+/, ""), e = a.split(".")[0].length - 1;
    var sig = d.replace(/0+$/, "") || "0";
    return sig[0] + (sig.length > 1 ? "." + sig.slice(1) : "") + " × 10" + (e === 2 ? "²" : e === 3 ? "³" : "^" + e);
  }

  /* ---------- Measured correct to the nearest unit ---------- */
  // inside, every amount is a whole number of tenths of the small unit (g or mL): 99.5 g is 995, 3.1 kg is 31000
  var BIG = 1000, SC = 10;
  function small(I) { return fmt(I, 1, null); }             // tenths of a gram as grams
  function inBig(I) { return fmt(I, 4, null); }            // tenths of a gram as kilograms
  function fromBig(s) { var d = parseDec(s); return d.I * p10(4 - d.d); }
  function q(v, unit) { return "`" + v + "` " + unit; }
  function buildErr(key, nums, real) {
    var f = FORMS[key], M = nums.M, u = nums.u, N = nums.N, T = nums.T, v = f.v, U = f.unit, B = f.big, ask = ASK[f.ask];
    var e10 = u * SC / 2, M10 = M * SC, least10 = M10 - e10, tot10 = N * least10, T10 = fromBig(T), v10 = fromBig(v), lim10 = T10 + v10 / 2;
    // both: the least total is below the upper limit, so the other end decides (the upper limit of the total against
    // the lower limit of the claim); possible exactly when the two ranges meet
    var great10 = N * (M10 + e10), low10 = T10 - v10 / 2, both = tot10 < lim10, yes = both && great10 > low10;
    var e = small(e10), least = small(least10), tot = small(tot10), totB = inBig(tot10), lim = inBig(lim10), Ts = T, vs = v;
    var up1 = small(M10 + e10), great = small(great10), greatB = inBig(great10), low = inBig(low10);
    var nearest = u === 1 ? "the nearest " + U : "the nearest `" + u + "` " + U;
    // the stem: the measurement, the least value asked in (a), the items, the claim, and the question, each marked
    var s1 = f.art + " " + f.item + " is termed <i>" + f.term + "</i> if its " + f.qty + " is measured as <span class=\"hp\" data-h=\"m\">" + mt(q(M, U) + " correct to " + nearest) + "</span>.";
    var items = "<span class=\"hp\" data-h=\"n\">" + mh(N) + " <i>" + f.term + "</i> " + f.items + "</span>";
    var claim = "<span class=\"hp\" data-h=\"t\">" + mt(q(Ts, B) + " correct to the nearest `" + vs + "` " + B) + "</span>";
    var sb = f.ask === "possible"
      ? "<span class=\"hp\" data-h=\"k\">Is it possible</span> that the total " + f.qty + " of " + items + " is measured as " + claim + "? Explain your answer."
      : "Someone claims that the total " + f.qty + " of " + items + " can be measured as " + claim + ". <span class=\"hp\" data-h=\"k\">" + ask.q + "</span> Explain your answer.";
    var stem = f.a
      ? "<span class=\"qline\">" + s1 + "</span><span class=\"qpart\" data-part=\"0\">(a) Find the <span class=\"hp\" data-h=\"a\">least possible " + f.qty + "</span> of " + (/^[aeiou]/.test(f.term) ? "an" : "a") + " <i>" + f.term + "</i> " + f.item + ".</span>" +
        "<span class=\"qpart\" data-part=\"1\">(b) " + sb + "</span>"
      : "<span class=\"qline\">" + s1 + " " + sb + "</span>";
    var A = f.a ? "(a) " : "", Bp = f.a ? "(b) " : "";
    // wrong choices, each with its wrong move
    function opts(right, list, unit) {
      var seen = [right], out = [{ html: mt(q(right, unit)), ok: true, v: right }];
      list.forEach(function (w) { if (out.length < 4 && w.v !== null && seen.indexOf(w.v) < 0 && +parseDec(w.v).I >= 0) { seen.push(w.v); out.push({ html: mt(q(w.v, unit)), ok: false, trap: w.trap, v: w.v }); } });
      return out;
    }
    var eW = [{ v: small(u * SC), trap: "whole" }, { v: fmt(e10, 2, null), trap: "half" }, { v: fmt(u * SC, 2, null), trap: "whole" }, { v: small(u * SC * 2), trap: "whole" }];
    var lW = [{ v: small(M10 - u * SC), trap: "whole" }, { v: small(M10 + e10), trap: "greatest" }, { v: fmt(M10 * 10 - e10, 2, null), trap: "half" }, { v: small(M10 - 2 * u * SC), trap: "whole" }];
    var tW = [{ v: inBig(N * M10 - e10), trap: "once" }, { v: inBig(N * M10), trap: "noerr" }, { v: inBig(N * (M10 - u * SC)), trap: "whole" }, { v: fmt(tot10, 5, null), trap: "unit" }, { v: fmt(tot10, 3, null), trap: "unit" }];
    var mW = [{ v: inBig(T10 + v10), trap: "lower" }, { v: inBig(T10 - v10 / 2), trap: "lower" }, { v: Ts, trap: "limit" }];
    var gW = [{ v: inBig(N * M10), trap: "noerr" }, { v: inBig(N * M10 + e10), trap: "once" }, { v: inBig(N * (M10 + u * SC)), trap: "whole" }, { v: totB, trap: "ends" }, { v: fmt(great10, 5, null), trap: "unit" }];
    var oW = [{ v: lim, trap: "lower" }, { v: inBig(T10 - v10), trap: "lower" }, { v: Ts, trap: "limit" }];
    // the decision: the right comparison and conclusion; the same comparison with the other conclusion; a comparison
    // with the claim itself; and the comparison misread (23.35 taken as more than 23.4)
    function cmpHtml(a, op, b) { return mt("`" + a + "` " + B + " `" + op + "` `" + b + "` " + B); }
    var op = yes ? "<" : ">", nop = yes ? ">" : "<";
    var vY = ask.yes, vN = ask.no;
    var op2 = great10 > low10 ? ">" : "<", nop2 = great10 > low10 ? "<" : ">";
    var c12 = cmpHtml(totB, "<", lim) + " and<br>" + cmpHtml(greatB, op2, low);
    var dOpts = both ? [
      { html: c12 + ", so " + (yes ? vY : vN) + ".", ok: true },
      { html: c12 + ", so " + (yes ? vN : vY) + ".", ok: false, trap: "decide" },
      { html: cmpHtml(totB, "<", lim) + " and<br>" + cmpHtml(greatB, nop2, low) + ", so " + (yes ? vN : vY) + ".", ok: false, trap: "decimal" },
      { html: cmpHtml(totB, "<", lim) + ", so " + vY + ".", ok: false, trap: "oneend" }
    ] : [
      { html: cmpHtml(totB, op, lim) + ", so " + (yes ? vY : vN) + ".", ok: true },
      { html: cmpHtml(totB, op, lim) + ", so " + (yes ? vN : vY) + ".", ok: false, trap: "decide" },
      { html: cmpHtml(totB, ">", Ts) + ", so " + vN + ".", ok: false, trap: "limit" },
      { html: cmpHtml(totB, nop, lim) + ", so " + (yes ? vN : vY) + ".", ok: false, trap: "decimal" }
    ];
    var hlLeast = f.a ? ["m", "a"] : ["m"];
    var bothSteps = [
      { kind: "great", part: f.a ? 1 : 0, hl: ["m", "n"], prompt: Bp + "The least total is below the claim's upper limit. What is the upper limit of the total?", opts: opts(greatB, gW, B),
        move: "Each item is less than measured value + error.<br>Upper limit of the total `= " + N + " × " + up1 + " = " + great + "` " + U + " `=` " + q(greatB, B) + ".",
        right: mt(q(greatB, B)), so: { l: "Upper limit of the total", r: mt(q(greatB, B)) },
        show: mt("Each " + f.item.split(" ")[0] + " is measured as " + q(M, U) + " correct to " + nearest + ".") + "<br>" + mt("The least possible total is " + q(totB, B) + ", below the claim's upper limit " + q(lim, B) + ".") },
      { kind: "lower", part: f.a ? 1 : 0, hl: ["t"], prompt: Bp + "What is the lower limit of the claim?", opts: opts(low, oW, B),
        move: "Lower limit = claim − half its scale interval.<br>`" + Ts + " − " + fmt(v10 / 2, 4, null) + " = " + low + "` " + B + ".", right: mt(q(low, B)),
        so: { l: "Lower limit of the claim", r: mt(q(low, B)) },
        show: mt("The claim: the total " + f.qty + " is " + q(Ts, B) + " correct to the nearest `" + vs + "` " + B + ".") }
    ];
    var steps = [
      { kind: "error", part: 0, hl: ["m"], prompt: A + "What is the maximum absolute error?", opts: opts(e, eW, U),
        move: "To " + nearest + ", the error is half of " + (u === 1 ? "`1` " + U : "`" + u + "` " + U) + ".", right: mt(q(e, U)),
        so: { l: "Maximum absolute error", r: mt(q(e, U)) },
        show: mt(f.art + " " + f.item + " is measured as " + q(M, U) + " correct to " + nearest + ".") },
      { kind: "least", part: 0, hl: hlLeast, prompt: A + "What is the least possible " + f.qty + "?", opts: opts(least, lW, U),
        move: "Least possible value = measured value − error.", right: mt("`" + M + " − " + e + " = " + least + "` " + U),
        so: { l: "Least possible " + f.qty, r: mt(q(least, U)) },
        show: mt(f.art + " " + f.item + " is measured as " + q(M, U) + " correct to " + nearest + ".") + "<br>" + mt("The maximum absolute error is " + q(e, U) + ".") },
      { kind: "total", part: f.a ? 1 : 0, hl: ["n"], prompt: Bp + "What is the least possible total " + f.qty + ", in " + B + "?", opts: opts(totB, tW, B),
        move: "Every item can be at its least possible " + f.qty + ".<br>Least possible total `= " + N + " × " + least + " = " + tot + "` " + U + " `=` " + q(totB, B) + ".",
        right: mt(q(totB, B)), so: { l: "Least possible total " + f.qty, r: mt(q(totB, B)) },
        show: mt("Each " + f.item.split(" ")[0] + " is measured as " + q(M, U) + " correct to " + nearest + ".") + "<br>" + mt("Its least possible " + f.qty + " is " + q(least, U) + ".") },
      { kind: "limit", part: f.a ? 1 : 0, hl: ["t"], prompt: Bp + "What is the upper limit of the claim?", opts: opts(lim, mW, B),
        move: "Upper limit = claim + half its scale interval.<br>`" + Ts + " + " + fmt(v10 / 2, 4, null) + " = " + lim + "` " + B + ".", right: mt(q(lim, B)),
        so: { l: "Upper limit of the claim", r: mt(q(lim, B)) },
        show: mt("The claim: the total " + f.qty + " is " + q(Ts, B) + " correct to the nearest `" + vs + "` " + B + ".") },
      { kind: "decide", part: f.a ? 1 : 0, hl: ["k"], prompt: Bp + ask.q, opts: dOpts,
        move: !both ? "The least total is ≥ the claim's upper limit.<br>So no possible total rounds to the claim."
          : yes ? "The least total is < the claim's upper limit.<br>The total's upper limit is > the claim's lower limit.<br>So some possible totals round to the claim."
          : "The total's upper limit is ≤ the claim's lower limit.<br>So every possible total is below the claim's range.",
        right: dOpts[0].html, so: null,
        show: mt((f.ask === "possible" ? "Check if the total " + f.qty + " of `" + N + "` " + f.items + " can be measured as " : "Someone claims that the total " + f.qty + " of `" + N + "` " + f.items + " can be measured as ") + q(Ts, B) + " correct to the nearest `" + vs + "` " + B + ".") + "<br>" +
          mt("The least possible total " + f.qty + " is " + q(totB, B) + ".") + "<br>" + mt("The upper limit of the claim is " + q(lim, B) + ".") +
          (both ? "<br>" + mt("The upper limit of the total is " + q(greatB, B) + ".") + "<br>" + mt("The lower limit of the claim is " + q(low, B) + ".") : "") }
    ];
    if (both) steps.splice(steps.length - 1, 0, bothSteps[0], bothSteps[1]);
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    var solution = [];
    if (f.a) solution.push({ part: "(a)" });
    solution.push({ how: "The error is half of " + (u === 1 ? "`1` " + U : "`" + u + "` " + U) + "." });
    solution.push({ eqs: [["The maximum absolute error", "=", mt(q(e, U))]] });
    solution.push({ how: "Least possible value = measured value − error." });
    solution.push({ eqs: [["The least possible " + f.qty, "=", mt("`" + M + " − " + e + "`")], ["", "=", mt(q(least, U))]] });
    if (f.a) solution.push({ part: "(b)" });
    solution.push({ how: "Every " + f.item.split(" ")[0] + " can be at its least." });
    solution.push({ eqs: [["The least possible total " + f.qty, "=", mt("`" + N + " × " + least + "` " + U)], ["", "=", mt(q(tot, U))], ["", "=", mt(q(totB, B))]] });
    solution.push({ how: "The claim is to the nearest `" + vs + "` " + B + ".<br>Add half of `" + vs + "` " + B + "." });
    solution.push({ eqs: [["The upper limit of the claim", "=", mt("`" + Ts + " + " + fmt(v10 / 2, 4, null) + "` " + B)], ["", "=", mt(q(lim, B))]] });
    solution.push({ how: "Compare the least total with the claim's upper limit." });
    solution.push({ eqs: [[mt(q(totB, B)), op, mt(q(lim, B))]] });
    if (both) {
      solution.push({ how: "It is below, so check the other limits too.<br>Each " + f.item.split(" ")[0] + " is less than `" + M + " + " + e + " = " + up1 + "` " + U + "." });
      solution.push({ eqs: [["The upper limit of the total", "=", mt("`" + N + " × " + up1 + "` " + U)], ["", "=", mt(q(great, U))], ["", "=", mt(q(greatB, B))]] });
      solution.push({ how: "Subtract half of `" + vs + "` " + B + " from the claim." });
      solution.push({ eqs: [["The lower limit of the claim", "=", mt("`" + Ts + " − " + fmt(v10 / 2, 4, null) + "` " + B)], ["", "=", mt(q(low, B))]] });
      solution.push({ how: "Compare the two limits." });
      solution.push({ eqs: [[mt(q(greatB, B)), op2, mt(q(low, B))]] });
    }
    solution.push({ p: yes ? ["The two ranges overlap.", "The total can be measured as " + q(Ts, B) + ".", "So " + vY + "."] : ["No possible total is measured as " + q(Ts, B) + ".", "So " + vN + "."] });
    // another route: round the least possible total to the claim's unit (the 2013 paper does this)
    var R10 = Math.floor((tot10 + v10 / 2) / v10) * v10, R = inBig(R10);
    var g2 = great10 + v10 / 2, R2 = inBig(g2 % v10 === 0 ? g2 - v10 : g2 - g2 % v10);   // what a total just under the upper limit rounds to
    var faster = [
      !both ? "Round the least possible total instead (as in the 2013 marking scheme). `" + totB + "` " + B + " to the nearest `" + vs + "` " + B + " is `" + R + "` " + B + ". " +
        "Every possible total rounds to `" + R + "` " + B + " or more, never to `" + Ts + "` " + B + "."
        : "Round both limits instead. To the nearest `" + vs + "` " + B + ", the possible totals round to `" + R + "` " + B + " up to `" + R2 + "` " + B + ". " +
        (yes ? "`" + Ts + "` " + B + " is one of them, so the claim can be right." : "`" + Ts + "` " + B + " is not one of them, so the claim is wrong."),
      "Or convert to " + B + " first (as in the 2023 marking scheme): `(" + inBig(M10) + " − " + inBig(e10) + ") × " + N + " = " + totB + "` " + B + "."
    ];
    var check = [
      "The least possible " + f.qty + " rounds back to the measurement: `" + least + "` " + U + " to " + nearest + " is `" + M + "` " + U + ".",
      "The total of `" + N + "` " + f.items + " can be from `" + totB + "` " + B + " to just under `" + inBig(great10) + "` " + B + ".",
      "The claim covers totals from `" + inBig(T10 - v10 / 2) + "` " + B + " to just under `" + lim + "` " + B + ". " + (yes ? "The two ranges overlap." : "The two ranges do not overlap.")
    ];
    var rows = [];
    rows.push({ t: "num", f: "error", label: A + "Maximum absolute error", unit: U, ans: e });
    rows.push({ t: "num", f: "least", label: A + "Least possible " + f.qty, unit: U, ans: least });
    rows.push({ t: "num", f: "total", label: Bp + "Least possible total " + f.qty, unit: B, ans: totB });
    rows.push({ t: "num", f: "limit", label: Bp + "Upper limit of the claim", unit: B, ans: lim });
    if (both) {
      rows.push({ t: "num", f: "great", label: Bp + "Upper limit of the total", unit: B, ans: greatB });
      rows.push({ t: "num", f: "lower", label: Bp + "Lower limit of the claim", unit: B, ans: low });
    }
    rows.push({ t: "verdict", f: "decide", label: Bp + "So", ans: yes ? "yes" : "no", yes: ask.Yes, no: ask.No });
    return {
      form: key, paper: f.paper, label: real ? f.paper : "Like DSE " + f.paper, real: !!real, family: "err", nums: nums, yes: yes,
      stem: stem, steps: steps, solution: solution, start: START.err, faster: faster, check: check,
      answers: f.a ? ["(a) " + mt(q(least, U)), "(b) " + cap(yes ? vY : vN) + "."] : [cap(yes ? vY : vN) + "."], rows: rows,
      wrong: { error: eW, least: lW, total: tW, limit: mW, great: gW, lower: oW }, both: both,
      vals: { e: e, least: least, totB: totB, lim: lim, greatB: greatB, low: low, R: R }, sig: f.a ? "a" : "",
      claimBand: { lo: inBig(T10 - v10 / 2), hi: lim }, totalBand: { lo: totB, hi: inBig(great10) }, M: M, u: u, U: U, B: B, N: N, T: Ts, v: vs, f: f
    };
  }

  /* ---------- Real questions and twins ---------- */
  var realCache = {};
  function real(key) {
    if (!realCache[key]) {
      var f = FORMS[key];
      realCache[key] = f.fam === "round" ? buildRound(key, f.x, true) : buildErr(key, { M: f.M, u: f.u, N: f.N, T: f.T }, true);
    }
    return realCache[key];
  }
  // a real measurement question with its claim changed (for the worked examples that need both ends)
  function withClaim(key, T) { var f = FORMS[key]; return buildErr(key, { M: f.M, u: f.u, N: f.N, T: T }, true); }
  // a new number for a rounding form: three digits before the point and as many after it as the paper
  function roundOk(it) {
    var x = it.x, ok = true, seenAns = {};
    it.parts.forEach(function (pt) {
      var cut = x.digits.slice(pt.idx + 1);
      if (!/[1-9]/.test(cut)) ok = false;                                   // something must be cut
      if (pt.dir === "up" && x.digits[pt.idx] === "9") ok = false;          // no carry into the next digit
      if (pt.dir === "off" && x.digits[pt.idx] === "9" && +x.digits[pt.idx + 1] >= 5) ok = false;
      if (pt.p > 0 && /0$/.test(pt.ans)) ok = false;                         // no trailing zero after the point
      if (pt.ansOpts.length < 4 || pt.cutOpts.length < 4) ok = false;
      if (seenAns[pt.ans]) ok = false; seenAns[pt.ans] = true;
    });
    if (/0/.test(x.digits.slice(0, 2))) ok = false;                          // keep zeros out of the first two digits
    return ok;
  }
  function twinRound(key) {
    var f = FORMS[key], d = f.x.split(".")[1].length;
    for (var t = 0; t < 4000; t++) {
      var s = String(ri(101, 989)) + "." + Array.apply(null, Array(d)).map(function () { return ri(0, 9); }).join("");
      if (/0$/.test(s) || s === f.x) continue;
      var it = buildRound(key, s, false);
      if (roundOk(it)) return it;
    }
    throw new Error("no twin for " + key);
  }
  // new numbers for a measurement form: the same units and unit size. Three kinds of claim: too high for the least
  // total (as in every paper, about 70%), possible (about 15%), and too low for the upper limit of the total (about 15%).
  // Owner (2026-11-29): mostly like the papers.
  // Never on a boundary, and never a claim such as 106.0 kg.
  function twinErr(key) {
    var f = FORMS[key], r0 = Math.random(), want = r0 < 0.7 ? "low" : r0 < 0.85 ? "yes" : "high";
    for (var t = 0; t < 6000; t++) {
      var u = f.u, M = u === 1 ? ri(40, 160) : 10 * ri(10, 50), N = u === 1 ? ri(12, 80) : ri(40, 320);
      if (M === f.M && N === f.N) continue;
      var M10 = M * SC, e10 = u * SC / 2, tot10 = N * (M10 - e10), great10 = N * (M10 + e10), v10 = fromBig(f.v);
      if (tot10 % SC !== 0) continue;   // a whole number of grams (at most 3 decimal places in kg)
      var rnd = function (x) { return Math.floor((x + v10 / 2) / v10) * v10; }, T10;
      if (want === "low") T10 = rnd(tot10) - v10 * ri(1, 2);
      else if (want === "yes") {
        var g2 = great10 + v10 / 2, top = g2 % v10 === 0 ? g2 - v10 : g2 - g2 % v10, lo = rnd(tot10);
        T10 = lo + v10 * ri(0, Math.round((top - lo) / v10));
      } else T10 = rnd(great10) + v10 * ri(1, 2);
      if (T10 <= 0 || (T10 / v10) % 10 === 0) continue;
      if (tot10 === T10 + v10 / 2 || great10 === T10 - v10 / 2) continue;
      var it = buildErr(key, { M: M, u: u, N: N, T: inBig(T10) }, false);
      if ((want === "low") !== !it.both || (want === "yes") !== it.yes) continue;
      if (it.steps.some(function (st) { return st.opts.length < 4; })) continue;
      return it;
    }
    throw new Error("no twin for " + key);
  }
  function twin(key) { return FORMS[key].fam === "round" ? twinRound(key) : twinErr(key); }

  /* ---------- Stage 3: checking a row ---------- */
  // rnd: { c: the index of the last digit kept, n: the answer }; num: { n }; verdict: { v: "yes" | "no" }
  function cleanNum(s) { return String(s || "").replace(/[−–]/g, "-").replace(/\s+/g, ""); }
  function checkRow(it, k, fs) {
    var r = it.rows[k];
    if (r.t === "rnd") {
      var pt = it.parts[r.part], n = cleanNum(fs.n);
      if (fs.c === "" || fs.c === undefined || fs.c === null || !n) return { st: "empty" };
      var cutOk = +fs.c === pt.idx, ansOk = n === pt.ans;
      if (cutOk && ansOk) return { st: "right" };
      var trap = null;
      if (!cutOk) { var co = pt.cutOpts.filter(function (o) { return !o.ok && o.j === +fs.c; })[0]; trap = co ? co.trap : "place"; }
      else { var w = pt.wrongs.filter(function (x) { return x.v === n; })[0]; trap = w ? w.trap : null; if (!trap && sameVal(n, pt.ans)) trap = "zeros"; }
      return { st: "wrong", trap: trap, cutOk: cutOk, ansOk: ansOk };
    }
    if (r.t === "verdict") {
      if (!fs.v) return { st: "empty" };
      return fs.v === r.ans ? { st: "right" } : { st: "wrong", trap: "decide" };
    }
    var v = cleanNum(fs.n); if (!v) return { st: "empty" };
    if (!parseDec(v)) return { st: "wrong", trap: null };
    if (sameVal(v, r.ans)) return { st: "right" };
    var ws = it.wrong[r.f] || [], hit = ws.filter(function (w) { return w.v !== null && sameVal(v, w.v); })[0];
    return { st: "wrong", trap: hit ? hit.trap : null };
  }
  function rowAnswer(it, k) {
    var r = it.rows[k];
    if (r.t === "rnd") { var pt = it.parts[r.part]; return { c: String(pt.idx), n: pt.ans }; }
    if (r.t === "verdict") return { v: r.ans };
    return { n: r.ans };
  }

  /* ---------- Stage 1, One step ---------- */
  function oneStep(kind, key) {
    for (var n = 0; n < 80; n++) {
      var keys = REAL_ORDER.filter(function (k) { return !kind || (FORMS[k].fam === "round") === (kind === "cut" || kind === "round"); });
      var k = key && n < 30 && keys.indexOf(key) >= 0 ? key : pick(keys), it = Math.random() < 0.3 ? real(k) : twin(k);
      var cands = it.steps.filter(function (st) { return !kind || st.kind === kind; });
      if (!cands.length) continue;
      var st = pick(cands);
      return { kind: st.kind, src: it, step: st, opts: st.opts, show: st.show, prompt: st.prompt.replace(/^\([abc]\) /, "") };
    }
    throw new Error("no step of kind " + kind);
  }

  var api = {
    parseDec: parseDec, fmt: fmt, sameVal: sameVal, roundAt: roundAt, chainAt: chainAt, numInfo: numInfo, placeP: placeP, cutHtml: cutHtml, cutParts: cutParts,
    shuffle: shuffle, pick: pick, esc: esc, mh: mh, mt: mt, plain: plain, sciText: sciText,
    FORMS: FORMS, KEYS: KEYS, REAL_ORDER: REAL_ORDER, TRAPS: TRAPS, KINDS: KINDS, KIND_ORDER: KIND_ORDER, STEP_KINDS: STEP_KINDS, STEP_ORDER: STEP_ORDER, START: START, ASK: ASK,
    real: real, withClaim: withClaim, twin: twin, oneStep: oneStep, formKeys: REAL_ORDER.slice(), checkRow: checkRow, rowAnswer: rowAnswer
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.RndCore = api;
})(this);
