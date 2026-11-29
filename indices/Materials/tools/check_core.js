// Checks js/core.js: every real question gives its paper's first line and answer, and N twins per form (default 2000)
// are clean. Lines are compared by each letter's index overall (top minus bottom), which is exact for these questions.
// Run: node tools/check_core.js [N]
var C = require("../site/js/core.js");
var fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails < 40) console.log("FAIL " + msg); } }
function positiveOnly(L) {
  var lists = L.t === "prod" ? [L.items] : [L.top, L.bot];
  return lists.every(function (l) { return l.every(function (i) { return !i.br && i.p > 0; }); });
}
function checkItem(it, tag) {
  ok(C.sameNet(it.answer, it.q), tag + " answer equals the question");
  ok(positiveOnly(it.answer), tag + " answer has positive indices only");
  it.steps.forEach(function (st, i) {
    ok(C.sameNet(st.to, it.q), tag + " step " + (i + 1) + " (" + st.kind + ") line is equal: " + C.lineStr(st.to));
    ok(st.opts.length === 4 && st.opts.filter(function (o) { return o.ok; }).length === 1 && st.opts[0].ok, tag + " step " + (i + 1) + " has 4 choices, the first right");
    var keys = {};
    st.opts.forEach(function (o) {
      ok(!keys[o.key], tag + " step " + (i + 1) + " choices differ"); keys[o.key] = 1;
      if (!o.ok) { ok(!C.sameNet(o.line, it.q), tag + " step " + (i + 1) + " wrong choice is really wrong: " + o.key); ok(!!C.TRAPS[o.trap], tag + " wrong choice has a named move"); }
    });
  });
  // stage 3: the shown answers are accepted; wrong choices typed in are not, and are matched to their move
  it.rows.forEach(function (r) {
    var a = C.rowAnswer(it, r.t);
    ok(C.checkRow(it, r.t, a).st === "right", tag + " row " + r.t + " accepts its own answer " + JSON.stringify(a));
  });
  var ans = C.rowAnswer(it, "ans");
  ok(C.checkRow(it, "ans", { t: ans.b || "1", b: ans.t }).st === "wrong", tag + " upside-down answer is wrong");
  var pos = it.steps.filter(function (s) { return s.kind === "positive"; })[0];
  if (pos) {
    var neg = pos.from.items.map(function (i) { return i.x + (i.p === 1 ? "" : String(i.p)); }).join("");
    var r0 = C.checkRow(it, "ans", { t: neg, b: "" });
    ok(r0.st === "wrong" && r0.trap === "notmoved", tag + " a negative index left in the answer is caught (" + neg + ")");
  }
  var cr = it.rows.filter(function (r) { return r.t === "comb"; })[0], cs = it.steps.filter(function (s) { return s.kind === "combine"; })[0];
  cs.opts.forEach(function (o) {
    if (o.ok) return;
    var net = C.netOf(o.line), v = {};
    it.letters.forEach(function (x, i) { v["c" + i] = String(net[x] || 0); });
    var r = C.checkRow(it, "comb", v);
    ok(r.st === "wrong" && r.trap === o.trap, tag + " typed combine slip " + o.key + " is marked " + o.trap + " (got " + r.trap + ")");
  });
  // the calculator check and the worked solution exist; the faster route is only there when a letter moves
  ok(/Press CALC/.test(it.check) && !/SOLVE/.test(it.check), tag + " has a CALC check");
  ok(it.faster.length === 0 || !!pos, tag + " faster route only when a letter moves");
}
var real = 0;
C.formKeys.forEach(function (k) {
  var it = C.real(k);
  ok(C.lineStr(it.answer) === C.KEYS[k], k + " answer is the paper's " + C.KEYS[k] + " (got " + C.lineStr(it.answer) + ")");
  if (C.PAPER_L1[k]) ok(C.lineStr(it.steps[0].to) === C.PAPER_L1[k], k + " first line is the paper's " + C.PAPER_L1[k]);
  else ok(it.steps[0].kind === "combine", k + " has no bracket to remove");
  checkItem(it, k); real++;
});
var N = +(process.argv[2] || 2000), twins = 0, t0 = Date.now();
C.formKeys.forEach(function (k) {
  var ref = C.real(k);
  for (var n = 0; n < N; n++) {
    var it = C.twin(k);
    ok(it.family === ref.family, k + " twin keeps the family");
    ok(it.steps.map(function (s) { return s.kind; }).join() === ref.steps.map(function (s) { return s.kind; }).join(), k + " twin keeps the steps");
    checkItem(it, k + " twin " + C.lineStr(it.q)); twins++;
  }
});
for (var s = 0; s < 300; s++) { var q = C.oneStep(C.pick([null, "bracket", "combine", "positive"])); ok(q.opts.length === 4, "one step has 4 choices"); }
console.log(real + " real questions, " + twins + " twins, " + checks + " checks, " + fails + " failed (" + Math.round((Date.now() - t0) / 1000) + " s)");
process.exit(fails ? 1 : 0);
