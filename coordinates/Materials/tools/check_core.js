// Checks js/core.js: all 6 real Paper 1 questions match HKEAA answers and steps, and N twins per form (default 2000) are exact.
// Run: node tools/check_core.js [N]
var C = require("../site/js/core.js");
var fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 40) console.log("FAIL " + msg); } }

function checkItem(it, tag) {
  ok(!!it, tag + " builds");
  if (!it) return;
  ok(it.steps.length >= 3 && it.steps.length <= 4, tag + " has 3-4 steps");
  it.steps.forEach(function (st, i) {
    ok(st.opts.length === 4 && st.opts.filter(function (o) { return o.ok; }).length === 1 && st.opts[0].ok, tag + " step " + (i + 1) + " has 4 options, first right");
    var seen = {};
    st.opts.forEach(function (o) {
      ok(!seen[o.key], tag + " step " + (i + 1) + " distinct choices (" + o.key + ")");
      seen[o.key] = 1;
      if (!o.ok) {
        ok(o.key !== st.opts[0].key, tag + " step " + (i + 1) + " wrong choice differs from right");
        ok(!!C.TRAPS[o.trap], tag + " known trap " + o.trap);
      }
    });
    ok(C.stripHl(st.hlFrom) === st.from, tag + " step " + (i + 1) + " hlFrom matches from: '" + C.stripHl(st.hlFrom) + "' vs '" + st.from + "'");
    ok(C.stripHl(st.hlTo) === st.to, tag + " step " + (i + 1) + " hlTo matches to: '" + C.stripHl(st.hlTo) + "' vs '" + st.to + "'");
    [C.mh(st.hlFrom), C.mh(st.hlTo), st.move.split("<br>").map(C.mt).join("<br>")].forEach(function (html) {
      var o = (html.match(/<span class="sv/g) || []).length, c = (html.match(/<\/span>/g) || []).length;
      ok(c >= o, tag + " step " + (i + 1) + " balanced highlight spans");
    });
  });

  // Stage 3: accept right rows and reject slips
  it.rows.forEach(function (r) {
    var a = C.rowAnswer(it, r.id);
    ok(C.checkRow(it, r.id, a).st === "right", tag + " row " + r.id + " accepts its own answer " + JSON.stringify(a));
    if (r.t === "num" && C.decShow(r.ans.q)) {
      ok(C.checkRow(it, r.id, { v: C.decShow(r.ans.q) }).st === "right", tag + " row " + r.id + " accepts decimal " + C.decShow(r.ans.q));
    }
    if (r.t === "num") {
      ok(C.checkRow(it, r.id, { v: C.fracInline(C.neg(r.ans.q)) }).st === "wrong", tag + " row " + r.id + " rejects negated answer");
    }
    if (r.t === "pt") {
      ok(C.checkRow(it, r.id, { x: "", y: a.y }).st === "empty", tag + " row " + r.id + " empty when x missing");
    }
    if (r.t === "yn") {
      ok(C.checkRow(it, r.id, { yn: a.yn === "Yes" ? "No" : "Yes" }).st === "wrong", tag + " row " + r.id + " rejects opposite yn");
    }
  });

  // Check SVG & no undefined/NaN
  var svg = it.solution[0] && it.solution[0].svg;
  ok(svg && svg.indexOf("<svg ") === 0 && svg.indexOf("</svg>") > 0, tag + " has valid inline SVG");
  // Work the calculator check out independently: the typed keys, with X as entered, give the value it says
  ok(it.check && it.check.length >= 2, tag + " has a calculator check");
  var chk = (it.check || []).join(" "), keys = (chk.match(/`([^`]*÷[^`]*)`/) || [])[1];
  ok(!!keys, tag + " calculator check has keys to type");
  if (keys) {
    var xv = /enter `X = (−?\d+)`|Enter `X = (−?\d+)`/.exec(chk), X = xv ? +(xv[1] || xv[2]).replace("−", "-") : null;
    ok(/X/.test(keys) === (X !== null), tag + " CALC check enters X when the keys use it");
    var js = keys.replace(/−/g, "-").replace(/÷/g, "/").replace(/×/g, "*").replace(/X/g, "(" + X + ")");
    var got = Function("return " + js)();
    var gv = /It gives `([^`]+)`/.exec(chk)[1].replace(/−/g, "-").replace(/\[\[(\d+)\/(\d+)\]\]/, "($1/$2)");
    var want = Function("return " + gv)();
    ok(Math.abs(got - want) < 1e-9, tag + " calculator keys give " + gv + " (got " + got + ")");
    ok(!/÷\s*\([^()]*\)\s*\(/.test(chk), tag + " calculator lines bracket the whole bottom");
  }
  var all = JSON.stringify([it.stem, it.solution, it.check, it.faster, it.steps.map(function (s) { return s.opts.map(function (o) { return o.html; }); })]);
  ok(!/undefined|NaN|null\b|Infinity|\[object/.test(all.replace(/"trap":null/g, "")), tag + " no undefined/NaN");
}

// Verify all 6 real Paper 1 questions against KEYS
C.REAL_ORDER.forEach(function (k) {
  var it = C.real(k), K = C.KEYS[k];
  checkItem(it, k);
  if (k === "2026") {
    ok(C.checkRow(it, "R", { x: "-6", y: "5-r" }).st === "right", "2026 R matches (-6, 5-r)");
    ok(C.checkRow(it, "R", { x: "-6", y: "-r+5" }).st === "right", "2026 R accepts -r+5");
    ok(C.checkRow(it, "m2", { t: "4-r", b: "-8" }).st === "right", "2026 m2 accepts (4-r)/(-8)");
    ok(C.checkRow(it, "m2", { t: "r-4", b: "8" }).st === "right", "2026 m2 accepts (r-4)/8");
    ok(C.checkRow(it, "ans", { v: String(K.r) }).st === "right", "2026 r = 20");
  } else if (k === "2025") {
    ok(C.checkRow(it, "B", { x: String(K.B[0]), y: String(K.B[1]) }).st === "right", "2025 B = (-2, -4)");
    ok(C.checkRow(it, "C", { x: "-2", y: "-4+t" }).st === "right", "2025 C = (-2, -4+t)");
    ok(C.checkRow(it, "C", { x: "-2", y: "t-4" }).st === "right", "2025 C accepts t-4");
    ok(C.checkRow(it, "ans", { v: String(K.t) }).st === "right", "2025 t = 5");
  } else if (k === "2022") {
    ok(C.checkRow(it, "p1i", { x: "5", y: "12" }).st === "right", "2022 S' = (5, 12)");
    ok(C.checkRow(it, "p2i", { x: "-3", y: "7" }).st === "right", "2022 T' = (-3, 7)");
    ok(C.checkRow(it, "m", { v: "5/8" }).st === "right", "2022 m = 5/8");
    ok(C.checkRow(it, "m", { v: "0.625" }).st === "right", "2022 m = 0.625");
  } else if (k === "2017") {
    ok(C.checkRow(it, "p1i", { x: "-4", y: "-3" }).st === "right", "2017 A' = (-4, -3)");
    ok(C.checkRow(it, "p2i", { x: "9", y: "9" }).st === "right", "2017 B' = (9, 9)");
    ok(C.checkRow(it, "m1", { v: "-13/12" }).st === "right", "2017 m_AB = -13/12");
    ok(C.checkRow(it, "m2", { v: "12/13" }).st === "right", "2017 m_A'B' = 12/13");
    ok(C.checkRow(it, "prod", { v: "-1" }).st === "right", "2017 prod = -1");
  } else if (k === "2014") {
    ok(C.checkRow(it, "p1i", { x: "5", y: "3" }).st === "right", "2014 P' = (5, 3)");
    ok(C.checkRow(it, "p2i", { x: "-19", y: "-7" }).st === "right", "2014 Q' = (-19, -7)");
    ok(C.checkRow(it, "m1", { v: "-12/5" }).st === "right", "2014 m_PQ = -12/5");
    ok(C.checkRow(it, "m2", { v: "5/12" }).st === "right", "2014 m_P'Q' = 5/12");
    ok(C.checkRow(it, "prod", { v: "-1" }).st === "right", "2014 prod = -1");
  } else if (k === "Mock") {
    ok(C.checkRow(it, "p1i", { x: "-1", y: "5" }).st === "right", "Mock P' = (-1, 5)");
    ok(C.checkRow(it, "p2i", { x: "2", y: "-2" }).st === "right", "Mock Q' = (2, -2)");
    ok(C.checkRow(it, "m1", { v: "3/7" }).st === "right", "Mock m_PQ = 3/7");
    ok(C.checkRow(it, "m2", { v: "-7/3" }).st === "right", "Mock m_P'Q' = -7/3");
    ok(C.checkRow(it, "prod", { v: "-1" }).st === "right", "Mock prod = -1");
    ok(C.checkRow(it, "yn", { yn: "Yes" }).st === "right", "Mock yn = Yes");
  }
});

// Verify demo questions
["2022", "2025", "2014"].forEach(function (ex) {
  var it = C.real(ex), frs = C.demoFrames(it), svg = C.demoSvg(it);
  ok(frs.length >= 4 && frs.every(function (f) { return !!f.cap; }), "demo " + ex + " frames valid");
  ok(svg && svg.indexOf("data-s=") > 0, "demo " + ex + " SVG has step groups");
});

// Verify N twins per form
var N = +(process.argv[2] || 2000);
var mockYes = 0, mockNo = 0;
C.REAL_ORDER.forEach(function (k) {
  var ref = C.real(k), seen = {};
  for (var i = 0; i < N; i++) {
    var t = C.twin(k);
    ok(t.sig === ref.sig && t.family === ref.family, k + " twin keeps shape");
    seen[t.stem] = 1;
    if (k === "Mock") {
      var yn = t.rows[t.rows.length - 1].ans.yn;
      if (yn === "Yes") mockYes++; else mockNo++;
    }
    if (k === "2026" || k === "2025") {
      var vAns = t.rows[t.rows.length - 1].ans.q;
      ok(C.isInt(vAns) && vAns.n > 0, k + " twin unknown is positive integer (" + vAns.n + ")");
    }
    if (i < 150) checkItem(t, "twin " + k + " #" + i);
  }
  ok(Object.keys(seen).length >= Math.min(N, 50), k + " twins vary (" + Object.keys(seen).length + " different)");
  if (N >= 100) console.log(k + ": " + Object.keys(seen).length + " different twins in " + N);
});
if (N >= 100) {
  ok(mockYes > 0 && mockNo > 0, "Mock twins generate both Yes (" + mockYes + ") and No (" + mockNo + ") cases");
  console.log("Mock Yes/No split: " + mockYes + " Yes, " + mockNo + " No");
}

for (var i = 0; i < 600; i++) {
  var s = C.oneStep(i % 4 ? C.STEP_ORDER[i % 3] : null);
  ok(s.opts.length === 4 && s.opts.filter(function (o) { return o.ok; }).length === 1, "one step 4 choices");
}

console.log((fails ? fails + " FAILED of " : "all ") + checks + " checks" + (fails ? "" : " passed"));
process.exit(fails ? 1 : 0);
