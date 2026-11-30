// Checks the question engine. Run: node tools/check_core.js [twins per form, default 2000]
// 1. Every real question gives the paper's own answers (KEYS: every stage 3 row, from the paper's solutions).
// 2. For the real questions and N twins of each form, every row of stage 3 is worked out again a second way, by brute
//    force on plain numbers: every unknown leaf, frequency or new datum is searched over all the whole numbers it could
//    be, the median and quartiles come from sorting, the mode and probabilities from counting.
// 3. Every step has four different choices with only the first right, each wrong one tagged with a known wrong move;
//    every piece a step shades is in the question; stage 3 accepts its own answers and refuses every wrong value it lists.
var C = require("../site/js/core.js");
var N = +(process.argv[2] || 2000), bad = 0, checked = 0;
function fail(msg) { bad++; if (bad < 40) console.log("FAIL " + msg); }

// ---- the second way: plain numbers ----
function srt(a) { return a.slice().sort(function (x, y) { return x - y; }); }
function med(a) { var b = srt(a), k = b.length; return k % 2 ? b[(k - 1) / 2] : (b[k / 2 - 1] + b[k / 2]) / 2; }
function quart(a) { var b = srt(a), h = Math.floor(b.length / 2); return [med(b.slice(0, h)), med(b.slice(b.length - h))]; }
function iqr(a) { var q = quart(a); return q[1] - q[0]; }
function sum(a) { return a.reduce(function (s, v) { return s + v; }, 0); }
function mean(a) { return sum(a) / a.length; }
function sd(a) { var m = mean(a); return Math.sqrt(sum(a.map(function (v) { return (v - m) * (v - m); })) / a.length); }
function rng(a) { return Math.max.apply(null, a) - Math.min.apply(null, a); }
function mode(a) { var c = {}; a.forEach(function (v) { c[v] = (c[v] || 0) + 1; }); var mx = Math.max.apply(null, Object.keys(c).map(function (k) { return c[k]; }));
  var ms = Object.keys(c).filter(function (k) { return c[k] === mx; }); return ms.length === 1 ? +ms[0] : null; }
function expand(xs, f) { var a = []; xs.forEach(function (x, i) { for (var j = 0; j < f[i]; j++) a.push(x); }); return a; }
function range(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }
function close(a, b) { return Math.abs(a - b) < 1e-9; }
// the data of a diagram with the letters set to val; null if the leaves are then out of order or not 0 to 9
function diagram(stems, rows, val) {
  var d = [], ok = true;
  rows.forEach(function (r, i) { var prev = -1; r.forEach(function (l) { var v = typeof l === "string" ? val[l] : l; if (v === undefined || v < 0 || v > 9 || v < prev) ok = false; prev = v; d.push(stems[i] * 10 + v); }); });
  return ok ? d : null;
}
// every assignment of whole numbers 0 to 9 to the letters that keeps the leaves in order and passes test
function search(stems, rows, letters, test) {
  var out = [];
  (function go(i, val) {
    if (i === letters.length) { var d = diagram(stems, rows, val); if (d && test(d, val)) out.push(Object.assign({}, val)); return; }
    for (var v = 0; v <= 9; v++) { val[letters[i]] = v; go(i + 1, val); }
  })(0, {});
  return out;
}
// the answers of stage 3, worked out again: a list of numbers, standard deviations ({sd: v}) and verdicts
function second(key, nm) {
  var st = nm.stems, rows = nm.rows, sols, d, E = [];
  function one(list, what) { if (list.length !== 1) throw new Error(what + " has " + list.length + " solutions"); return list[0]; }
  if (key === "2012") {
    d = diagram(st, rows, {}); var M = mean(d), S = 4 * nm.m4 - nm.k1 - nm.k2;
    var can = range(0, S).some(function (a) { return med(d.concat([nm.k1, nm.k2, a, S - a])) === med(d); });
    return [M, med(d), (sum(d) + 4 * nm.m4) / 24, S, can ? "yes" : "no"];
  }
  if (key === "2013") {
    var A = nm.A; sols = search(st, rows, ["a", "b"], function (x) { return rng(x) === nm.R; });
    var dif = sols.map(function (s) { return s.b - s.a; }); if (dif.some(function (v) { return v !== dif[0]; })) throw new Error("b − a not fixed");
    // (b)(ii): every pair of one member from each committee, for every possible (a, b)
    var favs = sols.map(function (s) { var B = diagram(st, rows, s), c = 0; B.forEach(function (y) { A.forEach(function (x) { if (Math.abs(x - y) > nm.gap) c++; }); }); return c; });
    if (favs.some(function (v) { return v !== favs[0]; })) throw new Error("the favourable pairs depend on (a, b)");
    var NB = diagram(st, rows, sols[0]).length;
    return [med(A), mode(A), dif[0], Math.min.apply(null, sols.map(function (s) { return s.a; })), Math.max.apply(null, sols.map(function (s) { return s.a; })), A.length * NB, favs[0], favs[0] / (A.length * NB)];
  }
  if (key === "2014") {
    var v = nm.v, r = nm.rem; if (!(r[0] < v[2] && r[1] < v[2] && r[2] > v[2] && r[3] > v[2])) throw new Error("two removed are not on each side");
    return [v[4] - v[0], v[3] - v[1], 33 * nm.M, (33 * nm.M - sum(r)) / 29, v[2]];
  }
  if (key === "2015" || key === "Mock") {
    if (key === "Mock") {
      var R0 = rng(diagram(st, rows, nm.val));
      sols = search(st, rows, ["a", "b"], function (x) { return rng(x) === R0 && close(mean(x), nm.M); });
      var s0 = one(sols, "(a, b)"); d = diagram(st, rows, s0); E = [s0.b, s0.a, med(d), iqr(d)];
    } else { d = diagram(st, rows, {}); E = [mean(d), med(d), rng(d)]; }
    var M1 = mean(d), M2 = key === "Mock" ? M1 : M1 + 1, R2 = rng(d) + (key === "Mock" ? nm.inc : 1), xy = [];
    for (var x = 0; x <= 200; x++) for (var y = x; y <= 200; y++) { var e = d.concat([x, y]); if (close(mean(e), M2) && rng(e) === R2) xy.push([x, y]); }
    var p = one(xy, "(x, y)");
    return E.concat([p[0] + p[1], p[0], p[1]]);
  }
  if (key === "2016") {
    var xs = range(nm.x0, nm.x0 + 4), f = nm.f, pairs = [];
    for (var a = 0; a <= 80; a++) for (var b = 0; b <= 80; b++) {
      if (!(a > nm.aLo && b > nm.bLo && b < nm.bHi)) continue;
      if (med(expand(xs, [f[0], a, f[2], b, f[4]])) === nm.x0 + 1.5) pairs.push([a, b]);
    }
    var dd = pairs.map(function (q) { return q[0] - q[1]; }); if (!pairs.length || dd.some(function (v) { return v !== dd[0]; })) throw new Error("a − b not fixed");
    var sets = [[0, 1, 2, 3], [0, 1, 2, 4], [0, 1, 3, 4], [0, 2, 3, 4], [1, 2, 3, 4]].map(function (s) { return s.map(function (i) { return xs[i]; }); });
    var gm = -1, lm = 1e9;
    pairs.forEach(function (q) { var base = expand(xs, [f[0], q[0], f[2], q[1], f[4]]); sets.forEach(function (s) { var e = base.concat(s); gm = Math.max(gm, med(e)); lm = Math.min(lm, mean(e)); }); });
    return [dd[0], pairs[0][0], pairs[pairs.length - 1][0], gm, lm];
  }
  if (key === "2017") {
    var R = rng(diagram(st, rows, nm.val));
    var s1 = one(search(st, rows, ["a", "b"], function (x) { return rng(x) === R && close(mean(x), nm.M); }), "(a, b)");
    d = diagram(st, rows, s1);
    return [s1.b, s1.a, med(d), { sd: sd(d) }, d.filter(function (x) { return x > nm.M; }).length / d.length];
  }
  if (key === "2018a") {
    var w = nm.v, lo = nm.y - nm.yr, best = 0;
    for (var m = nm.y - nm.yr; m <= nm.y; m++) { var team = [m, nm.y, nm.y, nm.y, m + nm.yr]; best = Math.max(best, Math.max(w[4], m + nm.yr) - Math.min(w[0], m)); }
    return [w[3], w[4], lo, best, best !== w[4] - w[0] ? "no" : "yes"];
  }
  if (key === "2018b") {
    var ff = nm.f, ks = range(1, 300);
    function data(k) { return expand([0, 1, 2, 3, 4], [k].concat(ff)); }
    var kMo = ks.filter(function (k) { return mode(data(k)) === 2; }), kMd = ks.filter(function (k) { return med(data(k)) === 2; }), kMn = ks.filter(function (k) { return close(mean(data(k)), 2); });
    return [kMo[0], kMo[kMo.length - 1], kMd[0], kMd[kMd.length - 1], one(kMn, "k")];
  }
  if (key === "2019") {
    var c = one(range(0, 9).filter(function (cv) { var x = diagram(st, rows, { a: 0, b: 9, c: cv }); return x && iqr(x) === nm.I; }), "c");
    sols = search(st, rows, ["a", "b"], function (x, val) { return rng(x) > nm.Rm && close(mean(x), nm.M); }).filter(function () { return true; });
    sols = []; for (var a2 = 0; a2 <= 9; a2++) for (var b2 = 0; b2 <= 9; b2++) { var x2 = diagram(st, rows, { a: a2, b: b2, c: c }); if (x2 && rng(x2) > nm.Rm && close(mean(x2), nm.M)) sols.push({ a: a2, b: b2, d: x2 }); }
    var ab = sols.map(function (s) { return s.a + s.b; });
    return [c, ab[0], sols[0].a, sols[sols.length - 1].a, { sd: Math.min.apply(null, sols.map(function (s) { return sd(s.d); })) }];
  }
  if (key === "2020" || key === "2026") {
    var test = key === "2020" ? function (x) { return rng(x) === 3 * iqr(x); } : function (x) { return close(rng(x) / iqr(x), nm.p / nm.q); };
    var s2 = one(search(st, rows, ["w"], test), "w"); d = diagram(st, rows, s2); var mo = mode(d);
    if (key === "2020") return [iqr(d), s2.w, mo, d.filter(function (x) { return x >= mo; }).length / d.length];
    // (b)(ii): every pair of two different drivers, the mean of the two more than the mode
    var all = 0, good = 0; for (var i = 0; i < d.length; i++) for (var j = i + 1; j < d.length; j++) { all++; if ((d[i] + d[j]) / 2 > mo) good++; }
    return [iqr(d), s2.w, mo, all, good, good / all];
  }
  if (key === "2021") {
    var xs1 = range(nm.x0, nm.x0 + nm.f.length - 1); d = expand(xs1, nm.f);
    function plus(n) { return d.concat(expand([nm.add], [n])); }
    var ns = range(0, 600);
    return [mean(d), med(d), mode(d), med(d) === mode(d) ? "yes" : "no", one(ns.filter(function (n) { return close(mean(plus(n)), mean(d) + 1); }), "n"),
      ns.filter(function (n) { return med(plus(n)) === med(d) + 2; })[0], Math.max.apply(null, ns.filter(function (n) { return mode(plus(n)) === mode(d); }))];
  }
  if (key === "2022") {
    var md0 = med(diagram(st, rows, nm.val));
    var s3 = one(search(st, rows, ["a", "b"], function (x) { return iqr(x) === nm.I && med(x) === md0; }), "(a, b)"); d = diagram(st, rows, s3);
    var mo0 = mode(d), change = d.some(function (x, i) { var e = d.slice(); e.splice(i, 1); return mode(e) !== mo0; });
    var sds = []; d.forEach(function (x, i) { var e = d.slice(); e.splice(i, 1); if (rng(e) < rng(d)) sds.push(sd(e)); });
    return [s3.a, s3.b, change ? "change" : "no", { sd: Math.max.apply(null, sds) }];
  }
  if (key === "2023") {
    var f3 = nm.f, xs3 = [1, 2, 3, 4];
    var n0 = one(range(0, 300).filter(function (n) { return close(mean(expand(xs3, [f3[0], f3[1], n, f3[2]])), nm.M); }), "n");
    d = expand(xs3, [f3[0], f3[1], n0, f3[2]]); var vr = sd(d) * sd(d), changed = false, two = [];
    for (var i = 0; i < d.length; i++) for (var j = i + 1; j < d.length; j++) { var e3 = d.filter(function (v, k) { return k !== i && k !== j; }); if (close(mean(e3), mean(d))) { two.push(d[i] + d[j]); if (rng(e3) !== rng(d)) changed = true; } }
    if (two.some(function (t) { return t !== two[0]; })) throw new Error("the two students' total is not fixed");
    return [n0, med(d), iqr(d), vr, two[0], changed ? "change" : "no"];
  }
  if (key === "2024") {
    sols = search(st, rows, ["a", "b"], function (x) { return close(mean(x), nm.M); });
    var t3 = sols.map(function (s) { return 3 * s.a + s.b; }); if (t3.some(function (v) { return v !== t3[0]; })) throw new Error("3a + b not fixed");
    var ds = sols.map(function (s) { return diagram(st, rows, s); });
    return [t3[0], sols[0].a, sols[sols.length - 1].a, Math.min.apply(null, ds.map(rng)), Math.max.apply(null, ds.map(iqr))];
  }
  if (key === "2025") {
    var d0 = diagram(st, rows, { w: nm.w }), Dg = rng(d0) - iqr(d0);
    var s4 = one(search(st, rows, ["w"], function (x) { return rng(x) - iqr(x) === Dg; }), "w"); d = diagram(st, rows, s4);
    var v2 = nm.after, q3 = quart(d)[1], less = (v2[4] - v2[0] < rng(d)) && (v2[3] - v2[1] < iqr(d));
    return [rng(d), s4.w, q3 - v2[3], iqr(d), v2[3] - v2[1], less ? "yes" : "no"];
  }
  throw new Error("no second way for " + key);
}
function compare(it, tag) {
  var want; try { want = second(it.form, it.nums); } catch (e) { fail(tag + ": " + e.message); return; }
  if (want.length !== it.rows.length) { fail(tag + ": " + it.rows.length + " rows, the second way gives " + want.length); return; }
  it.rows.forEach(function (r, k) {
    var w = want[k]; checked++;
    if (r.t === "verdict") { if (r.ans !== w) fail(tag + " row " + k + ": " + r.ans + ", the second way gives " + w); return; }
    if (w && w.sd !== undefined) { if (r.acc !== "sd" || Number(w.sd).toPrecision(3) !== String(r.ans)) fail(tag + " row " + k + ": " + r.ans + ", the second way gives " + w.sd); return; }
    if (!close(C.fnum(r.ans), w)) fail(tag + " row " + k + " (" + C.plain(C.mt(r.label)) + "): " + C.fnum(r.ans) + ", the second way gives " + w);
  });
}
function checkSteps(it, tag) {
  var marks = {}; (it.stem.match(/data-h=\"([^"]+)\"/g) || []).forEach(function (m) { marks[m.slice(8, -1)] = 1; });
  it.steps.forEach(function (st, i) {
    if (st.opts.length !== 4) fail(tag + " step " + i + " has " + st.opts.length + " choices");
    st.hl.forEach(function (h) { if (!marks[h]) fail(tag + " step " + i + " shades " + h + ", which is not in the question"); });
    if (!st.opts[0].ok || st.opts.slice(1).some(function (o) { return o.ok; })) fail(tag + " step " + i + ": not exactly one right choice");
    var h = st.opts.map(function (o) { return C.plain(o.html); });
    if (h.some(function (x, j) { return h.indexOf(x) !== j; })) fail(tag + " step " + i + ": two choices look the same: " + h.join(" | "));
    st.opts.forEach(function (o) { if (!o.ok && !C.TRAPS[o.trap]) fail(tag + " step " + i + ": unknown wrong move " + o.trap); });
    if (!C.STEP_KINDS[st.kind]) fail(tag + " step " + i + ": unknown kind " + st.kind);
    if (/Σ/.test(st.move + st.prompt + h.join(""))) fail(tag + " step " + i + ": uses Σ");
  });
  it.rows.forEach(function (r, k) {
    var a = C.rowAnswer(it, k), res = C.checkRow(it, k, a);
    if (res.st !== "right") fail(tag + " row " + k + " refuses its own answer " + JSON.stringify(a));
    (r.wrong || []).forEach(function (w) {
      if (w.v === null || w.v === undefined) return;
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
  checkSteps(it, k + " real"); compare(it, k + " real");
});
C.REAL_ORDER.forEach(function (k) { for (var i = 0; i < N; i++) { var it = C.twin(k), tag = k + " twin " + JSON.stringify(it.nums); checkSteps(it, tag); compare(it, tag); } });
// stage 1 draws a step of every kind
C.STEP_ORDER.forEach(function (k) { for (var i = 0; i < 20; i++) { var q = C.oneStep(k); if (q.kind !== k) fail("one step of kind " + k + " gave " + q.kind); } });
console.log(bad ? bad + " failures" : "all " + C.REAL_ORDER.length + " real questions match the papers; " + N + " twins of each form checked (" + checked + " answers worked out a second way)");
process.exit(bad ? 1 : 0);
