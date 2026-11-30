// Checks the question engine. Run: node tools/check_core.js [twins per form, default 2000]
// 1. Every real question gives the paper's own answers (KEYS: every stage 3 row, from the paper's solutions).
// 2. For the real questions and N twins of each form, every answer is worked out again a second way, by brute force
//    on the list of all the data (sorting for the median and quartiles, counting for the mode and probabilities,
//    searching every whole number for an unknown), and compared with the rows of stage 3.
// 3. Every step has four different choices with only the first right, each wrong one tagged with a known wrong move;
//    stage 3 accepts its own answers and refuses every wrong value it lists.
var C = require("../site/js/core.js");
var N = +(process.argv[2] || 2000), bad = 0, checked = 0;
function fail(msg) { bad++; if (bad < 40) console.log("FAIL " + msg); }

// ---- the second way: plain numbers on the list of data ----
function expand(xs, f) { var a = []; xs.forEach(function (x, i) { for (var j = 0; j < f[i]; j++) a.push(+x); }); return a; }
function med(a) { var b = a.slice().sort(function (x, y) { return x - y; }), k = b.length; return k % 2 ? b[(k - 1) / 2] : (b[k / 2 - 1] + b[k / 2]) / 2; }
function quart(a) { var b = a.slice().sort(function (x, y) { return x - y; }), h = Math.floor(b.length / 2); return [med(b.slice(0, h)), med(b.slice(b.length - h))]; }
function mean(a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }
function sd(a) { var m = mean(a); return Math.sqrt(a.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / a.length); }
function mode(a) { var c = {}; a.forEach(function (v) { c[v] = (c[v] || 0) + 1; }); var mx = Math.max.apply(null, Object.values(c)); var ms = Object.keys(c).filter(function (k) { return c[k] === mx; }); return ms.length === 1 ? +ms[0] : null; }
function close(a, b) { return Math.abs(a - b) < 1e-9; }
function rowVal(it, re) { var r = it.rows.filter(function (r) { return re.test(C.plain(C.mt(r.label))); })[0]; if (!r) return undefined; return r.acc === "sd" ? +r.ans : r.t === "verdict" ? r.ans : C.fnum(r.ans); }
function expect(it, tag, re, want, sdRow) {
  var got = rowVal(it, re);
  if (got === undefined) { fail(tag + ": no row " + re); return; }
  checked++;
  if (sdRow ? Number(want).toPrecision(3) !== Number(got).toPrecision(3) : !close(got, want)) fail(tag + ": " + re + " is " + got + ", the second way gives " + want);
}
function measures(it, tag, a) {
  var q = quart(a);
  expect(it, tag, /^(\(\w\) )?Mean$/, mean(a));
  expect(it, tag, /^(\(\w\) )?Median$/, med(a));
  if (rowVal(it, /^(\(\w\) )?Mode$/) !== undefined) expect(it, tag, /^(\(\w\) )?Mode$/, mode(a));
  expect(it, tag, /^(\(\w\) )?Range$/, Math.max.apply(null, a) - Math.min.apply(null, a));
  expect(it, tag, /Inter-quartile range$/, q[1] - q[0]);
  expect(it, tag, /^(\(\w\) )?Standard deviation$/, sd(a), true);
  expect(it, tag, /^(\(\w\) )?Total number/, a.length);
}
["Mean", "Median", "Range"].forEach(function () { });
function optional(it, re) { return rowVal(it, re) !== undefined; }
function exp2(it, tag, re, want, sdRow) { if (optional(it, re)) expect(it, tag, re, want, sdRow); }
function measures2(it, tag, a) {
  var q = quart(a);
  exp2(it, tag, /^(\(\w\) )?Mean$/, mean(a)); exp2(it, tag, /^(\(\w\) )?Median$/, med(a)); exp2(it, tag, /^(\(\w\) )?Mode$/, mode(a));
  exp2(it, tag, /^(\(\w\) )?Range$/, Math.max.apply(null, a) - Math.min.apply(null, a)); exp2(it, tag, /Inter-quartile range$/, q[1] - q[0]);
  exp2(it, tag, /^(\(\w\) )?Standard deviation$/, sd(a), true); exp2(it, tag, /^(\(\w\) )?Total number/, a.length);
}
function range(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }
var EV = { "2024": "gt", "Mock": "ge", "2021": "lt" };

function second(key, it, tag) {
  var nm = it.nums;
  if (key === "2014" || key === "2020" || key === "2013") {
    var xs = key === "2013" ? range(1, nm.f.length) : range(nm.x0, nm.x0 + nm.f.length - 1), a = expand(xs, nm.f);
    measures2(it, tag, a);
    if (key === "2020") { var b = a.concat([nm.add]); exp2(it, tag, /New median$/, med(b)); exp2(it, tag, /Decrease in the median$/, med(a) - med(b)); if (!(med(a) > med(b))) fail(tag + ": the median does not decrease"); }
    if (key === "2013") { var b2 = a.slice(); b2.splice(b2.lastIndexOf(xs[xs.length - 1]), 1); exp2(it, tag, /New standard deviation$/, sd(b2), true); exp2(it, tag, /Decrease in the standard deviation$/, sd(a) - sd(b2), true); }
  } else if (EV[key]) {
    var xs2 = range(nm.x0, nm.x0 + nm.f.length - 1), a2 = expand(xs2, nm.f), ev = EV[key];
    var inE = a2.filter(function (x) { return ev === "gt" ? x > nm.cut : ev === "lt" ? x < nm.cut : x >= nm.cut; }).length;
    // the unknown again: the only whole number k that gives the probability in the question
    var p = it.p, ks = range(0, 200).filter(function (k) {
      var f = nm.f.slice(); f[nm.ku] = k; var b = expand(xs2, f), e = b.filter(function (x) { return ev === "gt" ? x > nm.cut : ev === "lt" ? x < nm.cut : x >= nm.cut; }).length;
      return b.length && e * p.d === p.n * b.length; });
    if (ks.length !== 1 || ks[0] !== nm.f[nm.ku]) fail(tag + ": k from the probability is " + ks.join(",") + ", not " + nm.f[nm.ku]);
    if (inE * p.d !== p.n * a2.length) fail(tag + ": the probability in the question is wrong");
    expect(it, tag, /^\(a\) k$/, nm.f[nm.ku]);
    measures2(it, tag, a2);
  } else if (key === "2019") {
    var A = nm.ang.concat([90]), a3 = expand(nm.xs, A);
    if (A.reduce(function (s, v) { return s + v; }, 0) !== 360) fail(tag + ": angles do not add to 360");
    expect(it, tag, /Angle for/, nm.ang[2]); exp2(it, tag, /Mode$/, mode(a3)); exp2(it, tag, /Mean$/, mean(a3));
    expect(it, tag, /Probability$/, a3.filter(function (x) { return x > nm.xs[1]; }).length / 360);
  } else if (key === "2015") {
    var all = 0, good = 0; nm.A.forEach(function (x) { nm.B.forEach(function (y) { all++; if (x + y < nm.t) good++; }); });
    expect(it, tag, /Number of outcomes/, all); expect(it, tag, /sum less than/, good); expect(it, tag, /Probability$/, good / all);
  } else if (key === "2017") {
    var w = 360 - 90 - nm.x - nm.s; expect(it, tag, /^\(a\) x$/, nm.x); expect(it, tag, /winter/, w); expect(it, tag, /Number of students/, nm.c * 360 / w);
    if (Math.abs(nm.x / 360 - C.fnum(it.p)) > 1e-12) fail(tag + ": p");
    if ((nm.c * 360 / w) % 1) fail(tag + ": the total is not whole");
  } else if (key === "2018") {
    var ns = range(0, 300).filter(function (n) { return nm.r * it.p.d === it.p.n * (n + nm.b + nm.r); });
    if (ns.length !== 1 || ns[0] !== nm.n) fail(tag + ": n is " + ns.join(","));
    expect(it, tag, /^n$/, nm.n);
  } else if (key === "2016") {
    var c = [], s = 0; nm.f.forEach(function (v) { s += v; c.push(s); });
    expect(it, tag, /^\(a\) x$/, c[1]); expect(it, tag, /^\(a\) y$/, c[3]); expect(it, tag, /^\(a\) z$/, c[5]);
    var hs = expand([0.2, 0.5, 0.8, 1.1, 1.4, 1.7], nm.f); expect(it, tag, /Probability$/, hs.filter(function (h) { return h >= 0.65 && h < 1.25; }).length / hs.length);
  } else if (key === "2022") {
    var t = expand([12, 17, 22, 27], nm.f); expect(it, tag, /^\(a\) x$/, nm.f[0] + nm.f[1]); expect(it, tag, /^\(b\) b$/, nm.f[2]);
    expect(it, tag, /Mean$/, mean(t)); expect(it, tag, /Probability$/, t.filter(function (x) { return x < 19.5; }).length / t.length);
  } else if (key === "2026") {
    var wts = expand([95.5, 105.5, 115.5, 125.5, 135.5], nm.f);
    expect(it, tag, /^\(a\) a$/, nm.f[1]); expect(it, tag, /^\(a\) b$/, nm.f[0] + nm.f[1] + nm.f[2] + nm.f[3]); expect(it, tag, /^\(b\) h$/, nm.f[4]); expect(it, tag, /Mean$/, mean(wts));
  } else if (key === "2012") {
    var v = ["mn", "q1", "md", "q3", "mx"].map(function (k) { return +nm[k]; }), nl = v[4] - +nm.d;
    expect(it, tag, /^\(a\) a$/, v[0]); expect(it, tag, /^\(a\) b$/, v[3]); expect(it, tag, /New longest/, nl);
    if (!(nl < v[3] - 1e-9 && nl > v[2])) fail(tag + ": the new longest time is not between the median and Q3");
    if (!(v[0] < v[1] && v[1] < v[2] && v[2] < v[3] && v[3] < v[4])) fail(tag + ": five numbers out of order");
  } else if (key === "2023") {
    var d = []; nm.rows.forEach(function (r, i) { r.forEach(function (l) { d.push((i + 2) * 10 + l); }); });
    expect(it, tag, /^\(a\) a$/, nm.rows[0][0]); expect(it, tag, /Mean$/, mean(d)); expect(it, tag, /Mode$/, mode(d));
    expect(it, tag, /Probability$/, d.filter(function (x) { return x > mode(d); }).length / d.length);
  } else if (key === "2025") {
    var xs5 = range(nm.x0, nm.x0 + 4), ok = range(0, 80).filter(function (s) { var f = nm.f.slice(); f[3] = s; return med(expand(xs5, f)) === xs5[2]; });
    expect(it, tag, /Least possible/, ok[0]); expect(it, tag, /Greatest possible `?s/, ok[ok.length - 1]);
    if (ok.some(function (s, i) { return i && s !== ok[i - 1] + 1; })) fail(tag + ": the possible s are not a run");
    var best = Math.max.apply(null, ok.map(function (s) { var f = nm.f.slice(); f[3] = s; return sd(expand(xs5, f)); }));
    expect(it, tag, /standard deviation$/, best, true);
  }
}
function checkSteps(it, tag) {
  it.steps.forEach(function (st, i) {
    if (st.opts.length !== 4) fail(tag + " step " + i + " has " + st.opts.length + " choices");
    if (!st.opts[0].ok || st.opts.slice(1).some(function (o) { return o.ok; })) fail(tag + " step " + i + ": not exactly one right choice");
    var h = st.opts.map(function (o) { return C.plain(o.html); });
    if (h.some(function (x, j) { return h.indexOf(x) !== j; })) fail(tag + " step " + i + ": two choices look the same: " + h.join(" | "));
    st.opts.forEach(function (o) { if (!o.ok && !C.TRAPS[o.trap]) fail(tag + " step " + i + ": unknown wrong move " + o.trap); });
    if (!C.STEP_KINDS[st.kind]) fail(tag + " step " + i + ": unknown kind " + st.kind);
  });
  it.rows.forEach(function (r, k) {
    var a = C.rowAnswer(it, k), res = C.checkRow(it, k, a);
    if (res.st !== "right") fail(tag + " row " + k + " refuses its own answer " + JSON.stringify(a));
    (r.wrong || []).forEach(function (w) {
      if (w.v === null) return;
      var txt = r.acc === "sd" ? String(w.v) : C.fs(w.v).replace("−", "-");
      var res2 = C.checkRow(it, k, { n: txt });
      if (res2.st === "right") fail(tag + " row " + k + " accepts the wrong value " + txt);
      if (!C.TRAPS[w.trap]) fail(tag + " row " + k + " unknown trap " + w.trap);
    });
    if (r.acc === "prob") { var dec = C.fdec(r.ans); if (dec && C.checkRow(it, k, { n: dec }).st !== "right") fail(tag + " row " + k + " refuses the decimal " + dec); }
  });
}
C.REAL_ORDER.forEach(function (k) {
  var it = C.real(k), got = it.rows.map(C.rowText);
  if (JSON.stringify(got) !== JSON.stringify(C.KEYS[k])) fail(k + " real: " + got.join(" | ") + " but the paper has " + C.KEYS[k].join(" | "));
  checkSteps(it, k + " real"); second(k, it, k + " real");
});
C.REAL_ORDER.forEach(function (k) { for (var i = 0; i < N; i++) { var it = C.twin(k); checkSteps(it, k + " twin " + JSON.stringify(it.nums)); second(k, it, k + " twin " + JSON.stringify(it.nums)); } });
// stage 1 draws a step of every kind
C.STEP_ORDER.forEach(function (k) { for (var i = 0; i < 20; i++) { var q = C.oneStep(k); if (q.kind !== k) fail("one step of kind " + k + " gave " + q.kind); } });
console.log(bad ? bad + " failures" : "all " + C.REAL_ORDER.length + " real questions match the papers; " + N + " twins of each form checked (" + checked + " answers worked out a second way)");
process.exit(bad ? 1 : 0);
