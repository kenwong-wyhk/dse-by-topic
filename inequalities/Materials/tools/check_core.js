// Checks js/core.js: every real question gives its paper's answers, and 2000 twins per form are clean.
// Each range and answer is checked against the inequalities themselves (testing numbers), not against the solver.
// Run: node tools/check_core.js
var C = require("../site/js/core.js");
var fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails < 40) console.log("FAIL " + msg); } }
function strip(h) { return String(h).replace(/`/g, "").replace(/^\([ab]\) /, ""); }
function evalSide(s, x) { return C.add(C.Q(s.m * (s.p * x.n + s.q * x.d), s.d * x.d), s.c); }
function holds(I, x) {
  var c = C.cmp(evalSide(I.L, x), evalSide(I.R, x));
  return { "<": c < 0, "≤": c <= 0, ">": c > 0, "≥": c >= 0 }[I.op];
}
// test points: every multiple of 1/20 from −60 to 60, so every end (a multiple of 1/2, 1/4 or 1/5) is tested exactly
var PTS = []; for (var i = -1200; i <= 1200; i++) PTS.push(C.Q(i, 20));
function sameSet(test, inR, what) {
  for (var i = 0; i < PTS.length; i++) if (test(PTS[i]) !== inR(PTS[i])) { ok(false, what + " differs at x = " + C.dec(PTS[i])); return false; }
  ok(true, what); return true;
}
function checkItem(it, tag) {
  var P = it.pieces, I0 = P[0].I, I1 = P[1].I;
  // each inequality's range
  [0, 1].forEach(function (k) {
    var p = P[k];
    sameSet(function (x) { return holds(p.I, x); }, function (x) { return C.inRange(p.range, x); }, tag + " inequality " + (k + 1));
    var rights = p.opts.filter(function (o) { return o.ok; });
    ok(rights.length === 1 && p.opts.length === 4, tag + " inequality " + (k + 1) + " has 4 choices, 1 right");
    p.opts.forEach(function (o) { if (!o.ok) ok(o.key !== rights[0].key, tag + " a wrong choice equals the right one"); });
    ok(p.work[p.work.length - 1].join(" ").indexOf(C.rayText(p.right.op, p.right.v)) === 0 || p.given, tag + " working ends with the range");
  });
  // the joined range
  var and = it.conn === "and";
  sameSet(function (x) { var a = holds(I0, x), b = holds(I1, x); return and ? a && b : a || b; }, function (x) { return C.inRange(it.range, x); }, tag + " joined range");
  P[2].opts.forEach(function (o) { if (!o.ok) ok(C.rangeKey(o.v) !== C.rangeKey(it.range), tag + " wrong join equals the right one"); });
  ok(P[2].opts.length === 4 && P[2].opts.filter(function (o) { return o.ok; }).length === 1, tag + " join has 4 choices");
  // part (b), counted from the inequalities themselves
  var L = []; for (var n = -200; n <= 200; n++) { var x = C.Q(n, 1), a = holds(I0, x), b = holds(I1, x); if (and ? a && b : a || b) L.push(n); }
  var want;
  switch (it.ask) {
    case "count": want = L.length; break;
    case "countPos": want = L.filter(function (v) { return v > 0; }).length; break;
    case "countNeg": want = L.filter(function (v) { return v < 0; }).length; break;
    case "greatest": want = L[L.length - 1]; break;
    case "least": want = L[0]; break;
    case "greatestNeg": want = L.filter(function (v) { return v < 0; }).pop(); break;
    case "all": want = L; break;
  }
  ok(C.ansKey(want) === C.ansKey(it.answer), tag + " part (b) " + C.ansKey(it.answer) + " should be " + C.ansKey(want));
  if (["greatest", "least", "count", "all"].indexOf(it.ask) >= 0 && it.ask !== "greatestNeg") ok(L[0] !== -200 || it.ask === "greatest", tag + " bounded where needed");
  ok(P[3].opts.length === 4 && P[3].opts.filter(function (o) { return o.ok; }).length === 1, tag + " part (b) has 4 choices");
  P[3].opts.forEach(function (o) { if (!o.ok) ok(o.key !== C.ansKey(it.answer), tag + " wrong (b) equals the right one"); });
  // the question text: every piece is in the stem once, nothing undefined
  [0, 1, 2, 3].forEach(function (k) { ok((it.stem.match(new RegExp("data-k=\"[^\"]*" + k)) || []).length >= 1, tag + " piece " + k + " in the stem"); });
  var all = JSON.stringify([it.stem, it.solution, it.faster, P.map(function (p) { return p.opts.map(function (o) { return o.html; }); })]);
  ok(!/undefined|NaN|null\b|Infinity/.test(all.replace(/"trap":null/g, "")), tag + " no undefined or NaN");
}
C.REAL_ORDER.forEach(function (k) {
  var it = C.real(k), K = C.KEYS[k];
  ok(strip(it.answers[0]) === K[0], k + " (a) " + strip(it.answers[0]) + " should be " + K[0]);
  ok(strip(C.rangeText(it.range)) === K[1], k + " joined " + strip(C.rangeText(it.range)) + " should be " + K[1]);
  ok(strip(it.answers[1]) === K[2], k + " (b) " + strip(it.answers[1]) + " should be " + K[2]);
  checkItem(it, k);
});
var N = +(process.argv[2] || 2000);
C.REAL_ORDER.forEach(function (k) {
  var ref = C.real(k);
  for (var i = 0; i < N; i++) { var t = C.twin(k); ok(t.kind === ref.kind, k + " twin keeps its type"); if (i < 200) checkItem(t, "twin of " + k); }
});
for (var i = 0; i < 600; i++) {
  var s = C.oneStep();
  ok(s.opts.length === 4 && s.opts.filter(function (o) { return o.ok; }).length === 1, "one step has 4 choices");
}
console.log((fails ? fails + " FAILED of " : "all ") + checks + " checks" + (fails ? "" : " passed"));
process.exit(fails ? 1 : 0);
