// Checks js/core.js: all 5 real HKDSE Paper 1 questions match HKEAA answers and steps, and N twins per form (default 2000) are exact.
// Run: node tools/check_core.js [N]
var C = require("../site/js/core.js");
var fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 40) console.log("FAIL " + msg); } }

function checkItem(it, tag) {
  ok(!!it, tag + " builds");
  if (!it) return;
  ok(C.sameVal(it.answer, it.qExpr, it), tag + " answer equals the question");
  ok(it.steps.length === 3, tag + " has 3 steps");
  it.steps.forEach(function (st, i) {
    ok(C.sameVal(st.to, it.qExpr, it), tag + " step " + (i + 1) + " (" + st.kind + ") preserves exact value");
    ok(st.opts.length === 4 && st.opts.filter(function (o) { return o.ok; }).length === 1 && st.opts[0].ok, tag + " step " + (i + 1) + " has 4 options, first right");
    var seen = {};
    st.opts.forEach(function (o) {
      ok(!seen[o.key], tag + " step " + (i + 1) + " distinct choices");
      seen[o.key] = 1;
      if (!o.ok) {
        ok(!C.sameVal(o.eq, it.qExpr, it), tag + " step " + (i + 1) + " wrong choice is not equal: " + o.key);
        ok(!!C.TRAPS[o.trap], tag + " known trap " + o.trap);
      }
    });
    if (st.kind === "common") ok(C.hasBracket(st.to), tag + " common step keeps brackets");
    if (st.kind === "expand") {
      var n = st.from.terms[0].f[0].n;
      ok(C.hasBracket(n) && !C.hasBracket(st.to.terms[0].f[0].n), tag + " expand step removes top brackets");
    }
    if (st.kind === "collect") ok(st.to.terms[0].f[0].n.terms.length <= 2, tag + " collect step has <= 2 terms on top");
    ok(C.stripHl(st.hlFrom) === C.sumStr(st.from) && C.stripHl(st.hlTo) === C.sumStr(st.to), tag + " step " + (i + 1) + " highlight text matches exact algebra");
    [C.mh(st.hlFrom), C.mh(st.hlTo), st.move.split("<br>").map(C.mt).join("<br>")].forEach(function (html) {
      var o = (html.match(/<span class="sv/g) || []).length, c = (html.match(/<\/span>/g) || []).length;
      ok(o > 0 && c >= o, tag + " step " + (i + 1) + " balanced highlight spans");
    });
  });

  // Stage 3: accept right rows and alternative equivalent forms; reject slips
  it.rows.forEach(function (r) {
    var a = C.rowAnswer(it, r.t);
    ok(C.checkRow(it, r.t, a).st === "right", tag + " row " + r.t + " accepts its own answer " + JSON.stringify(a));
  });
  ok(C.checkRow(it, "common", C.rowAnswer(it, "expand")).st !== "right", tag + " common row rejects unbracketed expanded top");
  ok(C.checkRow(it, "expand", { t: C.sumStr(it.ansTopExpr).replace(/ /g, "") }).st !== "right", tag + " expand row rejects unexpanded answer");
  ok(C.checkRow(it, "ans", { t: C.sumStr(it.ansTopExpr).replace(/ /g, ""), b: "1" }).st === "wrong", tag + " ans row rejects dropped denominator");
  ok(C.checkRow(it, "ans", { t: C.sumStr(it.eTopExpr).replace(/ /g, ""), b: C.sumStr(it.botExpr).replace(/ /g, "") }).st === "wrong", tag + " ans row rejects uncollected top");

  var all = JSON.stringify([it.stem, it.solution, it.check, it.other, it.steps.map(function (s) { return s.opts.map(function (o) { return o.html; }); })]);
  ok(!/undefined|NaN|null\b|Infinity|\[object/.test(all.replace(/"trap":null/g, "")), tag + " no undefined/NaN");
  ok(it.check && it.check.length === 3, tag + " has 3-line CALC check");
  // two-line calculators work "a ÷ (b)(c)" left to right, so the whole bottom must sit in one bracket
  ok(!/÷\s*\([^()]*\)\s*\(/.test(it.check.join(" ")), tag + " CALC lines bracket the whole bottom");
  var frs = C.demoFrames(it);
  ok(frs.length === 5 && frs.every(function (f) { return f.rows.length >= 1 && !!f.cap; }), tag + " demo frames valid");
}

C.REAL_ORDER.forEach(function (k) {
  var it = C.real(k), K = C.KEYS[k];
  checkItem(it, k);
  ok(C.sumStr(it.steps[0].to) === C.PAPER_L1[k], k + " step 1 matches paper 1M");
  ok(C.sumStr(it.steps[1].to) === C.PAPER_L2[k], k + " step 2 matches paper 1M");
  var keyExpr = C.parseExpr("[[" + K[0] + "/" + K[1] + "]]");
  ok(C.sameVal(keyExpr, it.answer, it), k + " matches HKEAA key " + K[0] + " / " + K[1]);

  // Verify sign-flipped / expanded-denominator Stage 3 acceptance
  var bExp = C.sumStr(C.polyExpr(C.tidyOrder(it.botPoly))).replace(/ /g, "");
  ok(C.checkRow(it, "ans", { t: C.rowAnswer(it, "ans").t, b: bExp }).st === "right", k + " Stage 3 accepts expanded denominator " + bExp);
  var negTop = C.sumStr(C.polyExpr(C.tidyOrder(it.ansTopPoly.map(function (m) { return { c: C.sub(0, m.c), v: m.v }; })))).replace(/ /g, "");
  var negBot = C.sumStr(C.polyExpr(C.tidyOrder(it.botPoly.map(function (m) { return { c: C.sub(0, m.c), v: m.v }; })))).replace(/ /g, "");
  ok(C.checkRow(it, "ans", { t: negTop, b: negBot }).st === "right", k + " Stage 3 accepts sign-flipped top & bottom");
});

var N = +(process.argv[2] || 2000);
C.REAL_ORDER.forEach(function (k) {
  var ref = C.real(k), seen = {};
  for (var i = 0; i < N; i++) {
    var t = C.twin(k);
    ok(t.sig === ref.sig && t.family === ref.family, k + " twin keeps shape");
    seen[C.sumStr(t.qExpr)] = 1;
    if (i < 150) checkItem(t, "twin " + k + " #" + i);
  }
  ok(Object.keys(seen).length >= Math.min(N, 50), k + " twins vary (" + Object.keys(seen).length + " different)");
  if (N >= 100) console.log(k + ": " + Object.keys(seen).length + " different twins in " + N);
});

for (var i = 0; i < 600; i++) {
  var s = C.oneStep(i % 4 ? C.STEP_ORDER[i % 3] : null);
  ok(s.opts.length === 4 && s.opts.filter(function (o) { return o.ok; }).length === 1, "one step 4 choices");
}

console.log((fails ? fails + " FAILED of " : "all ") + checks + " checks" + (fails ? "" : " passed"));
process.exit(fails ? 1 : 0);
