// Checks the question engine. Run: node tools/check_core.js [twins per form, default 2000]
// 1. Every real question gives the paper's own answers (KEYS).
// 2. Rounding: every answer is checked against a second, independent rounding (decimal strings, digit by digit);
//    every cut and every answer has four different choices with only the first right; stage 3 accepts its own answers.
// 3. Measured: the error, the least value, the total, the upper limit and (when the least total is below it) the upper
//    limit of the total and the lower limit of the claim are checked against plain sums in the small
//    unit; the conclusion against the range of possible totals (from N(M − e) up to N(M + e)) and the claim's range.
// 4. The same for N twins of each form; twins never end a claim in .0, never put the least total on the boundary,
//    and about a third of the claims are possible.
var C = require("../site/js/core.js");
var N = +(process.argv[2] || 2000), bad = 0;
function fail(msg) { bad++; if (bad < 30) console.log("FAIL " + msg); }

// an independent rounding: digits as an array, the place as the count of digits kept
function roundRef(s, dir, keepDigits) {
  var ip = s.split(".")[0], dp = s.split(".")[1] || "", all = (ip + dp).split("").map(Number);
  var kept = all.slice(0, keepDigits), rest = all.slice(keepDigits);
  var up = dir === "up" ? rest.some(function (d) { return d > 0; }) : dir === "off" ? rest[0] >= 5 : false;
  if (up) { var i = kept.length - 1; while (i >= 0) { if (kept[i] < 9) { kept[i]++; break; } kept[i] = 0; i--; } if (i < 0) { kept.unshift(1); ip = "1" + ip; } }
  if (keepDigits <= ip.length) { while (kept.length < ip.length) kept.push(0); return kept.join("").replace(/^0+(?=\d)/, ""); }
  var w = kept.slice(0, ip.length).join(""), f = kept.slice(ip.length).join("");
  return w.replace(/^0+(?=\d)/, "") + "." + f;
}
function distinct(opts) { var h = opts.map(function (o) { return o.html; }); return h.every(function (x, i) { return h.indexOf(x) === i; }); }
function checkStepOpts(it, tag) {
  it.steps.forEach(function (st, i) {
    if (st.opts.length !== 4) fail(tag + " step " + i + " has " + st.opts.length + " choices");
    if (!st.opts[0].ok || st.opts.slice(1).some(function (o) { return o.ok; })) fail(tag + " step " + i + ": not exactly one right choice");
    if (!distinct(st.opts)) fail(tag + " step " + i + ": two choices look the same: " + st.opts.map(function (o) { return C.plain(o.html); }).join(" | "));
    st.opts.forEach(function (o) { if (!o.ok && !C.TRAPS[o.trap]) fail(tag + " step " + i + ": a wrong choice without a known wrong move"); });
  });
}
function checkRound(it, tag) {
  var x = it.x;
  it.parts.forEach(function (pt) {
    var keepDigits = pt.idx + 1, ref = roundRef(x.s, pt.dir, keepDigits);
    if (ref !== pt.ans) fail(tag + " " + pt.dir + " " + JSON.stringify(pt.pl) + ": " + pt.ans + " but the check gives " + ref);
    // every wrong answer really is different from the right one in value and in writing
    pt.ansOpts.slice(1).forEach(function (o) { if (o.v === pt.ans) fail(tag + ": a wrong answer equals the right one"); });
    // stage 3 accepts the right cut and answer, and refuses a wrong cut
    var k = pt.i, fs = C.rowAnswer(it, k);
    if (C.checkRow(it, k, fs).st !== "right") fail(tag + " stage 3 refuses its own answer for part " + k);
    var wrongCut = { c: String(pt.cutOpts[1].j), n: pt.ans };
    if (C.checkRow(it, k, wrongCut).st !== "wrong") fail(tag + " stage 3 accepts a wrong cut");
    var wrongAns = { c: String(pt.idx), n: pt.ansOpts[1].v };
    var r = C.checkRow(it, k, wrongAns);
    if (r.st !== "wrong" || r.trap !== pt.ansOpts[1].trap) fail(tag + " stage 3 marks a wrong answer as " + r.st + "/" + r.trap);
  });
}
function checkErr(it, tag) {
  var n = it.nums, f = it.f, e = n.u / 2, least = n.M - e, totSmall = n.N * least, tot = totSmall / 1000;
  var T = +n.T, v = +f.v, lim = T + v / 2, great = n.N * (n.M + e) / 1000;
  function near(a, b) { return Math.abs(a - b) < 1e-9; }
  if (!near(+it.vals.e, e)) fail(tag + " error " + it.vals.e);
  if (!near(+it.vals.least, least)) fail(tag + " least " + it.vals.least);
  if (!near(+it.vals.totB, tot)) fail(tag + " total " + it.vals.totB);
  if (!near(+it.vals.lim, lim)) fail(tag + " limit " + it.vals.lim);
  // possible exactly when the range of totals [tot, great) meets the claim's range [T − v/2, T + v/2)
  var meets = tot < lim && great > T - v / 2;
  if (meets !== it.yes) fail(tag + " verdict " + it.yes + " but the ranges say " + meets);
  if (near(tot, lim)) fail(tag + " the least total is on the boundary");
  if (near(great, T - v / 2)) fail(tag + " the upper limit of the total is on the boundary");
  // the second end is asked exactly when the least total is below the upper limit, and then it is checked too
  if (it.both !== tot < lim) fail(tag + " both ends asked: " + it.both);
  if (it.both) {
    if (!near(+it.vals.greatB, great)) fail(tag + " upper limit of the total " + it.vals.greatB);
    if (!near(+it.vals.low, T - v / 2)) fail(tag + " lower limit " + it.vals.low);
    if (it.rows.length !== 7 || it.steps.length !== 7) fail(tag + " not 7 rows and steps");
  } else if (it.rows.length !== 5 || it.steps.length !== 5) fail(tag + " not 5 rows and steps");
  it.rows.forEach(function (r, k) {
    if (C.checkRow(it, k, C.rowAnswer(it, k)).st !== "right") fail(tag + " stage 3 refuses its own answer in row " + k);
  });
  // wrong values typed in stage 3 are marked wrong, with the wrong move
  it.rows.forEach(function (row, k) {
    if (row.t !== "num") return;
    var w = it.wrong[row.f].filter(function (x) { return !C.sameVal(x.v, row.ans); })[0];
    var r = C.checkRow(it, k, { n: w.v });
    if (r.st !== "wrong") fail(tag + " stage 3 accepts the wrong " + row.f + " " + w.v);
  });
  if (C.checkRow(it, it.rows.length - 1, { v: it.yes ? "no" : "yes" }).st !== "wrong") fail(tag + " stage 3 accepts the wrong conclusion");
}

// 1. the real questions
C.REAL_ORDER.forEach(function (k) {
  var it = C.real(k), key = C.KEYS[k], tag = "DSE " + k;
  if (it.family === "round") {
    var got = it.parts.map(function (pt) { return pt.ans; });
    if (got.join(",") !== key.join(",")) fail(tag + ": " + got.join(", ") + " but the paper gives " + key.join(", "));
    checkRound(it, tag);
  } else {
    if (it.vals.least !== key[0]) fail(tag + ": least " + it.vals.least + " but the paper gives " + key[0]);
    if ((it.yes ? "yes" : "no") !== key[1]) fail(tag + ": conclusion " + it.yes);
    checkErr(it, tag);
  }
  checkStepOpts(it, tag);
});
console.log("real questions checked: " + C.REAL_ORDER.length);

// 2. twins
var yes = 0, errN = 0, high = 0;
C.REAL_ORDER.forEach(function (k) {
  for (var i = 0; i < N; i++) {
    var it = C.twin(k), tag = "twin " + k + " #" + i;
    if (it.family === "round") checkRound(it, tag + " " + it.x.s);
    else { checkErr(it, tag); errN++; if (it.yes) yes++; else if (it.both) high++; if (/\.0$/.test(it.nums.T)) fail(tag + " claim ends in .0"); }
    checkStepOpts(it, tag);
  }
});
console.log("twins checked: " + N + " per form; possible claims " + Math.round(yes / errN * 100) + "%, wrong at the lower limit " + Math.round(high / errN * 100) + "%");
// 3. stage 1
for (var i = 0; i < 400; i++) C.STEP_ORDER.forEach(function (sk) { var q = C.oneStep(sk); if (q.kind !== sk || q.opts.length !== 4) fail("stage 1 " + sk); });
console.log("stage 1 checked");
console.log(bad ? bad + " problems" : "all good");
process.exit(bad ? 1 : 0);
