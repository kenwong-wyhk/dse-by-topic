// Checks js/core.js: all 3 real HKDSE Paper 1 questions match HKEAA answers and steps, and N twins per form (default 2000) are exact.
// Run: node tools/check_core.js [N]
var C = require("../site/js/core.js");
var fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 40) console.log("FAIL " + msg); } }

function checkItem(it, tag) {
  ok(!!it, tag + " builds");
  if (!it) return;
  ok(it.steps.length >= 2 && it.steps.length <= 4, tag + " has 2..4 steps");
  ok(it.letters.every(function (L) { return ["I", "O", "Q", "i", "o", "q", "k", "K"].indexOf(L) < 0; }), tag + " no I/O/Q/k variables: " + it.letters.join(","));

  it.steps.forEach(function (st, i) {
    ok(st.opts.length === 4 && st.opts.filter(function (o) { return o.ok; }).length === 1 && st.opts[0].ok, tag + " step " + (i + 1) + " has 4 options, first right");
    var seen = {};
    st.opts.forEach(function (o) {
      ok(!seen[o.key], tag + " step " + (i + 1) + " distinct choices: " + o.key);
      seen[o.key] = 1;
      if (!o.ok) {
        ok(o.canon !== st.opts[0].canon, tag + " step " + (i + 1) + " wrong choice differs in value: " + o.key);
        ok(!!C.TRAPS[o.trap], tag + " known trap " + o.trap);
      }
    });
    ok(C.stripHl(st.hlFrom) === st.from, tag + " step " + (i + 1) + " hlFrom matches from (" + C.stripHl(st.hlFrom) + " vs " + st.from + ")");
    ok(C.stripHl(st.hlTo) === st.to, tag + " step " + (i + 1) + " hlTo matches to (" + C.stripHl(st.hlTo) + " vs " + st.to + ")");
    [C.mh(st.hlFrom), C.mh(st.hlTo), st.move.split("<br>").map(C.mt).join("<br>")].forEach(function (html) {
      var o = (html.match(/<span class="sv/g) || []).length, c = (html.match(/<\/span>/g) || []).length;
      ok(o > 0 && c >= o, tag + " step " + (i + 1) + " balanced highlight spans");
    });
  });

  // Stage 3: accept right rows & terminating decimals; reject empty, unreduced, swapped
  it.rows.forEach(function (r, k) {
    var a = C.rowAnswer(it, k);
    ok(C.checkRow(it, k, a).st === "right", tag + " row " + k + " accepts its own answer " + JSON.stringify(a));
    ok(C.checkRow(it, k, {}).st === "empty", tag + " row " + k + " rejects empty");
    if (r.t === "eq") {
      ok(C.checkRow(it, k, { a: String(2 * r.ans[0]), b: String(2 * r.ans[1]) }).st === "right", tag + " eq row accepts scaled multiple");
      if (r.ans[0] !== r.ans[1]) ok(C.checkRow(it, k, { a: String(r.ans[1]), b: String(r.ans[0]) }).trap === "noswap", tag + " eq row flags swap");
    } else if (r.t === "rat2") {
      ok(C.checkRow(it, k, { a: String(2 * r.ans[0]), b: String(2 * r.ans[1]) }).trap === "unsimp", tag + " rat2 row flags unreduced");
      if (r.ans[0] !== r.ans[1]) ok(C.checkRow(it, k, { a: String(r.ans[1]), b: String(r.ans[0]) }).trap === "noswap", tag + " rat2 row flags swap");
    } else if (r.t === "rat3") {
      ok(C.checkRow(it, k, { a: String(2 * r.ans[0]), b: String(2 * r.ans[1]), c: String(2 * r.ans[2]) }).trap === "unsimp", tag + " rat3 row flags unreduced");
      ok(C.checkRow(it, k, { a: String(r.ans[1]), b: String(r.ans[0]), c: String(r.ans[2]) }).trap === "wrongcol", tag + " rat3 row flags swapped columns");
    } else if (r.t === "val") {
      var dec = C.terminatingDec(r.ans);
      if (dec) ok(C.checkRow(it, k, { v: dec }).st === "right", tag + " val row accepts decimal " + dec);
      ok(C.checkRow(it, k, { v: (2 * r.ans.n) + "/" + (2 * r.ans.d) }).trap === "unsimp", tag + " val row flags unreduced fraction");
    }
  });

  var all = JSON.stringify([it.stem, it.solution, it.check, it.other, it.steps.map(function (s) { return s.opts.map(function (o) { return o.html; }); })]);
  ok(!/undefined|NaN|null\b|Infinity|\[object/.test(all.replace(/"trap":null/g, "")), tag + " no undefined/NaN");
  ok(!/\bSOLVE\b/.test(all), tag + " never mentions SOLVE");
  ok(it.check && it.check.length === 3, tag + " has 3-line CALC check");
  // Work each "Type … press CALC. It gives …" line out independently with the values entered for A, B, C
  var ent = /enter `A = (\d+)`, `B = (\d+)`, `C = (\d+)`/.exec(it.check[0]);
  ok(!!ent, tag + " CALC check says what to enter");
  if (ent) {
    var V = { A: +ent[1], B: +ent[2], C: +ent[3] }, typed = 0;
    it.check.join("<br>").replace(/CALC\.<br>It gives/g, "CALC. It gives").split("<br>").forEach(function (line) {
      var m = /Type `([^`]+)` and press CALC\. It gives `([^`]+)`/.exec(line);
      if (!m) return;
      typed++;
      var js = m[1].replace(/−/g, "-").replace(/÷/g, "/").replace(/(\d)([ABC(])/g, "$1*$2").replace(/\)\(/g, ")*(").replace(/[ABC]/g, function (L) { return "(" + V[L] + ")"; });
      var got = Function("return " + js)(), want = m[2].split("/");
      var wantV = want.length === 2 ? +want[0] / +want[1] : +want[0];
      ok(Math.abs(got - wantV) < 1e-9, tag + " CALC line works out: " + m[1] + " gives " + m[2] + " (got " + got + ")");
    });
    ok(typed === 3, tag + " CALC check types both given relations and the question");
  }
  var tgtLine = it.check[2].replace("CALC.<br>", "CALC. ");
  var tm = /It gives `([^`]+)`, the same as the answer/.exec(tgtLine);
  ok(!!tm && tm[1] === C.plainFrac(it.ansCheck.q || C.Q(1)), tag + " CALC check ends on the answer");
  var frs = C.demoFrames(it);
  ok(frs.length >= 4 && frs.length <= 6 && frs.every(function (f) { return f.rows.length >= 1 && !!f.cap; }), tag + " demo frames valid");
}

C.REAL_ORDER.forEach(function (k) {
  var it = C.real(k), K = C.KEYS[k];
  checkItem(it, k);
  ok(it.ansCheck.kind === K.kind, k + " answer kind matches key");
  if (K.kind === "rat2") {
    ok(it.ansCheck.vals[0] === K.vals[0] && it.ansCheck.vals[1] === K.vals[1], k + " matches HKEAA ratio key " + K.vals.join(":"));
    var rCheck = it.letters.length === 2 ? K.vals : it.rows.filter(function (r) { return r.t === "rat3"; })[0].ans;
    ok(it.qCheck(rCheck), k + " satisfies given equations at ratio values");
  } else {
    ok(C.eq(it.ansCheck.q, K.q), k + " matches HKEAA fraction/int key " + C.plainFrac(K.q));
    if (K.partA) {
      var r3 = it.rows.filter(function (r) { return r.t === "rat3"; })[0].ans;
      ok(r3[0] === K.partA[0] && r3[1] === K.partA[1] && r3[2] === K.partA[2], k + " part (a) matches " + K.partA.join(":"));
    }
    var rVals = it.letters.length === 2 ? it.rows.filter(function (r) { return r.t === "rat2"; })[0].ans : it.rows.filter(function (r) { return r.t === "rat3"; })[0].ans;
    ok(it.qCheck(rVals), k + " satisfies given equations at ratio values");
  }
});

var N = +(process.argv[2] || 2000);
C.REAL_ORDER.forEach(function (k) {
  var ref = C.real(k), seen = {};
  for (var i = 0; i < N; i++) {
    var t = C.twin(k);
    ok(t.sig === ref.sig && t.family === ref.family, k + " twin keeps shape");
    seen[t.stem] = 1;
    if (i < 150) checkItem(t, "twin " + k + " #" + i);
  }
  ok(Object.keys(seen).length >= Math.min(N, 50), k + " twins vary (" + Object.keys(seen).length + " different)");
  if (N >= 100) console.log(k + ": " + Object.keys(seen).length + " different twins in " + N);
});

for (var i = 0; i < 600; i++) {
  var s = C.oneStep(i % 5 ? C.STEP_ORDER[i % C.STEP_ORDER.length] : null);
  ok(s.opts.length === 4 && s.opts.filter(function (o) { return o.ok; }).length === 1, "one step 4 choices");
}

console.log((fails ? fails + " FAILED of " : "all ") + checks + " checks" + (fails ? "" : " passed"));
process.exit(fails ? 1 : 0);
