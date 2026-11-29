// Checks js/core.js: every real question gives its paper's answer, and N twins per form (default 2000) are clean.
// Answers and lines are checked by putting numbers into the formula itself, not by trusting the step code.
// Run: node tools/check_core.js [N]
var C = require("../site/js/core.js");
var fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails < 40) console.log("FAIL " + msg); } }
function letterVals(it) {
  var v = {}; it.others.forEach(function (x) { v[x] = C.Q(2 + Math.floor(Math.random() * 9)); }); return v;
}
// the answer put back into the formula at random values of the other letters
function fits(it, top, bot) {
  for (var n = 0, good = 0; n < 30 && good < 5; n++) {
    var v = letterVals(it), sv;
    try { sv = C.div(C.evalE(top, v), C.evalE(bot, v)); } catch (e) { continue; }
    v[it.s] = sv;
    try { if (!C.eq(C.evalE(it.formula.L, v), C.evalE(it.formula.R, v))) return false; } catch (e) { continue; }
    good++;
  }
  return good === 5;
}
function checkItem(it, tag) {
  var ans = it.answer, top = C.polyExpr(ans.top), bot = ans.bot ? C.polyExpr(ans.bot) : C.parseExpr("1");
  ok(fits(it, top, bot), tag + " answer fits the formula");
  it.steps.forEach(function (st, i) {
    if (st.kind === "change") {
      ok(st.opts.length === 4 && st.opts.filter(function (o) { return o.ok; }).length === 1, tag + " (b) has 4 choices, 1 right");
      var o = it.others[0], v0 = {}, v1 = {}; v0[o] = C.Q(3); v1[o] = C.Q(3 + st.inc);
      var n0 = C.div(C.evalE(top, v0), C.evalE(bot, v0)), n1 = C.div(C.evalE(top, v1), C.evalE(bot, v1));
      ok(C.eq(C.sub(n1, n0), st.change), tag + " (b) change is right");
      return;
    }
    ok(C.sameS(st.to, it), tag + " step " + (i + 1) + " (" + st.kind + ") line is true: " + C.eqStr(st.to));
    ok(st.opts.length === 4 && st.opts.filter(function (o) { return o.ok; }).length === 1 && st.opts[0].ok, tag + " step " + (i + 1) + " has 4 choices, the first right");
    var keys = {};
    st.opts.forEach(function (o) {
      ok(!keys[o.key], tag + " step " + (i + 1) + " choices differ"); keys[o.key] = 1;
      if (o.ok) return;
      if (o.trap === "early") ok(C.stillBoth(o.eq, it.s) && C.sameS(o.eq, it), tag + " early choice keeps the subject on both sides");
      else ok(!C.sameS(o.eq, it), tag + " step " + (i + 1) + " wrong choice is not also right: " + o.key);
    });
    // the line follows the move: no fractions after clearing, no brackets after expanding
    if (st.kind === "clear") ok(!C.hasFrac(st.to.L) && !C.hasFrac(st.to.R), tag + " cleared line has no fraction");
    if (st.kind === "expand") ok(!C.hasBracket(st.to.L) && !C.hasBracket(st.to.R), tag + " expanded line has no bracket");
    if (st.kind === "collect") ok(!C.sumHas(st.to.R, it.s) && st.to.L.terms.every(function (t) { return C.sumHas({ terms: [t] }, it.s); }), tag + " collected line has the subject on the left only");
  });
  // stage 3: the shown answers are accepted, and each wrong choice typed in is not
  it.rows.forEach(function (r) {
    var a = C.rowAnswer(it, r.t);
    ok(C.checkRow(it, r.t, a).st === "right", tag + " row " + r.t + " accepts its own answer " + JSON.stringify(a));
  });
  // the row before the subject becomes one term does not take the line after it
  if (it.rows.some(function (r) { return r.t === "col"; })) ok(C.checkRow(it, "col", C.rowAnswer(it, "one")).st === "wrong", tag + " collect row rejects the one-term line");
  var last = it.steps.filter(function (s) { return s.kind !== "change"; }).pop();
  last.opts.forEach(function (o) {
    if (o.ok || o.trap === "early" || C.hasFrac(o.eq.R) && o.eq.R.terms.length > 1) return;
    var R = o.eq.R, t = R.terms.length === 1 && R.terms[0].f.length === 1 && R.terms[0].f[0].t === "fr" ? R.terms[0].f[0] : null;
    if (!t || R.terms[0].s < 0) return;
    var vals = { t: C.sumStr(t.n).replace(/ /g, ""), b: C.sumStr(t.d).replace(/ /g, "") }, res = C.checkRow(it, "ans", vals);
    ok(res.st === "wrong", tag + " typed wrong answer is marked wrong");
  });
  var all = JSON.stringify([it.stem, it.solution, it.faster, it.steps.map(function (s) { return s.opts.map(function (o) { return o.html; }); })]);
  ok(!/undefined|NaN|null\b|Infinity|\[object/.test(all.replace(/"trap":null/g, "")), tag + " no undefined or NaN");
  ok(!!it.check, tag + " has a number check");
}
function strip(s) { return String(s).replace(/ /g, ""); }
C.REAL_ORDER.forEach(function (k) {
  var it = C.real(k), K = C.KEYS[k];
  ok(!!it, k + " builds");
  if (!it) return;
  var top = C.parseExpr(K[0]), bot = K[1] ? C.parseExpr(K[1]) : C.parseExpr("1");
  ok(fits(it, top, bot), k + " the paper's answer fits the formula");
  // the trainer's answer and the paper's agree
  var E = { L: C.parseExpr(it.s), R: { t: "sum", terms: [{ s: 1, f: [{ t: "fr", n: top, d: bot }] }] } };
  ok(C.sameS(E, it), k + " answer agrees with the paper's " + K[0] + " / " + (K[1] || 1));
  if (K[2]) ok(C.dec(it.b.change) === K[2], k + " (b) " + C.dec(it.b.change) + " should be " + K[2]);
  checkItem(it, k);
});
var N = +(process.argv[2] || 2000);
C.REAL_ORDER.forEach(function (k) {
  var ref = C.real(k), seen = {};
  for (var i = 0; i < N; i++) {
    var t = C.twin(k);
    ok(t.sig === ref.sig && t.family === ref.family, k + " twin keeps its shape");
    seen[C.eqStr(t.formula)] = 1;
    if (i < 150) checkItem(t, "twin of " + k + " (" + C.eqStr(t.formula) + ")");
  }
  ok(Object.keys(seen).length >= Math.min(N, 30), k + " twins vary (" + Object.keys(seen).length + " different)");
  if (N >= 100) console.log(k + ": " + Object.keys(seen).length + " different twins in " + N);
});
for (var i = 0; i < 600; i++) {
  var s = C.oneStep(i % 6 ? C.STEP_ORDER[i % 5] : null);
  ok(s.opts.length === 4 && s.opts.filter(function (o) { return o.ok; }).length === 1, "one step has 4 choices");
}
console.log((fails ? fails + " FAILED of " : "all ") + checks + " checks" + (fails ? "" : " passed"));
process.exit(fails ? 1 : 0);
