// Checks the factorisation trainer's core: node tools/check_core.js [twins per form, default 2000]
// 1. The 15 real questions: the printed question matches the paper, and the answer is the paper's, fully factorised.
// 2. Every real question and N twins per form: each line of working equals the line before; the answer is fully
//    factorised and every bracket in it cannot be factorised again; no earlier line is already fully factorised;
//    each "other terms" row is right; every option set has four options and exactly one right line; the First move
//    answer for the first line follows the rule (common factor first, then count the terms).
// 3. The reader of typed answers: right answers in other orders, and the usual wrong ones.
var C = require("../site/js/core.js");
var N = +(process.argv[2] || 2000), fails = 0;
function fail(msg) { fails++; if (fails <= 40) console.log("FAIL " + msg); }

// the papers' own questions (from the LaTeX stems) and answers (from the solutions)
var PAPER = {
  "2012": [["x^2 − 6xy + 9y^2", "(x − 3y)^2"], ["x^2 − 6xy + 9y^2 + 7x − 21y", "(x − 3y)(x − 3y + 7)"]],
  "2013": [["4m^2 − 25n^2", "(2m + 5n)(2m − 5n)"], ["4m^2 − 25n^2 + 6m − 15n", "(2m − 5n)(2m + 5n + 3)"]],
  "2014": [["a^2 − 2a − 3", "(a − 3)(a + 1)"], ["ab^2 + b^2 + a^2 − 2a − 3", "(a + 1)(b^2 + a − 3)"]],
  "2015": [["x^3 + x^2y − 7x^2", "x^2(x + y − 7)"], ["x^3 + x^2y − 7x^2 − x − y + 7", "(x + y − 7)(x + 1)(x − 1)"]],
  "2016": [["5m − 10n", "5(m − 2n)"], ["m^2 + mn − 6n^2", "(m + 3n)(m − 2n)"], ["m^2 + mn − 6n^2 − 5m + 10n", "(m − 2n)(m + 3n − 5)"]],
  "2017": [["x^2 − 4xy + 3y^2", "(x − y)(x − 3y)"], ["x^2 − 4xy + 3y^2 + 11x − 33y", "(x − 3y)(x − y + 11)"]],
  "2018": [["9r^3 − 18r^2s", "9r^2(r − 2s)"], ["9r^3 − 18r^2s − rs^2 + 2s^3", "(r − 2s)(3r + s)(3r − s)"]],
  "2019": [["4m^2 − 9", "(2m + 3)(2m − 3)"], ["2m^2n + 7mn − 15n", "n(2m − 3)(m + 5)"], ["4m^2 − 9 − 2m^2n − 7mn + 15n", "(2m − 3)(2m + 3 − mn − 5n)"]],
  "2020": [["α^2 + α − 6", "(α + 3)(α − 2)"], ["α^4 + α^3 − 6α^2", "α^2(α + 3)(α − 2)"]],
  "2021": [["6x^2 + xy − 2y^2", "(2x − y)(3x + 2y)"], ["8x − 4y − 6x^2 − xy + 2y^2", "(2x − y)(4 − 3x − 2y)"]],
  "2022": [["9c^2 − 6c + 1", "(3c − 1)^2"], ["(4c + d)^2 − 9c^2 + 6c − 1", "(7c + d − 1)(c + d + 1)"]],
  "2024": [["6r^2 − 13rs − 28s^2", "(2r − 7s)(3r + 4s)"], ["4r − 14s + 6r^2 − 13rs − 28s^2", "(2r − 7s)(3r + 4s + 2)"]],
  "2025": [["10pr − 6qr", "2r(5p − 3q)"], ["25p^2 − 9q^2", "(5p + 3q)(5p − 3q)"], ["25p^2 − 9q^2 − 10pr + 6qr", "(5p − 3q)(5p + 3q − 2r)"]],
  "2026": [["5x^2y + 17xy − 12y", "y(5x − 3)(x + 4)"], ["5x^2y + 17xy − 12y − 10x + 6", "(5x − 3)(xy + 4y − 2)"]],
  "Mock": [["3m^2 − 11mn − 4n^2", "(3m + n)(m − 4n)"], ["3m^2 − 11mn − 4n^2 + 6m − 24n", "(m − 4n)(3m + n + 6)"]]
};

function polyOf(s, V) { var a = C.parse(s, V); return a ? C.astPoly(a) : null; }
function sameAs(s, p, V) { var q = polyOf(s, V); return q && C.peq(q, p); }
// a bracket that cannot be factorised again: no number factor, and linear in some letter with nothing in common
function irreducible(p) {
  if (C.pcontent(p) !== 1 || C.pterms(p) < 2) return false;
  if (C.pdeg(p) === 1) return true;
  for (var i = 0; i < 3; i++) {
    var A = {}, B = {}, ok = true;
    Object.keys(p).forEach(function (k) {
      var e = k.split(",").map(Number);
      if (e[i] > 1) ok = false;
      else if (e[i] === 1) { e[i] = 0; A[e.join(",")] = p[k]; }
      else B[k] = p[k];
    });
    if (!ok || !Object.keys(A).length || !Object.keys(B).length) continue;
    if (C.pterms(A) === 1) {   // A is c × letters: nothing of it may divide every term of B
      var ka = Object.keys(A)[0].split(",").map(Number), ca = A[Object.keys(A)[0]];
      if (C.gcd(ca, C.pcontent(B)) !== 1) return false;
      for (var j = 0; j < 3; j++) if (ka[j] && Object.keys(B).every(function (k) { return +k.split(",")[j] > 0; })) return false;
      return true;
    }
    if (C.pdeg(A) <= 1 && C.pdeg(B) <= 1) {   // two linear parts: they must not be multiples of each other
      var keys = Object.keys(A).concat(Object.keys(B)).filter(function (k, x, arr) { return arr.indexOf(k) === x; });
      var ratio = null, prop = keys.every(function (k) {
        var a = A[k] || 0, b = B[k] || 0; if (!a && !b) return true; if (!a || !b) return false;
        var r = b / a; if (ratio === null) ratio = r; return Math.abs(r - ratio) < 1e-12;
      });
      return !prop;
    }
  }
  return null;
}
function hasCommon(p) {   // a common factor of every term: a number or a letter
  if (C.pcontent(p) > 1) return true;
  var ks = Object.keys(p).map(function (k) { return k.split(",").map(Number); });
  for (var j = 0; j < 3; j++) if (ks.every(function (e) { return e[j] > 0; })) return true;
  return false;
}

function checkItem(it, tag) {
  var V = it.vars;
  it.parts.forEach(function (pt, i) {
    var T = tag + " " + pt.label;
    if (!sameAs(pt.q.s, pt.q.p, V)) fail(T + " question does not read back: " + pt.q.s);
    var prev = pt.q.p;
    pt.steps.forEach(function (st, n) {
      if (!sameAs(st.to.s, st.to.p, V)) fail(T + " step " + n + " does not read back: " + st.to.s);
      if (!C.peq(st.to.p, prev)) fail(T + " step " + n + " changes the value: " + st.to.s);
      if (st.spec.mid && !sameAs(st.spec.mid, st.to.p, V)) fail(T + " middle line is wrong: " + st.spec.mid);
      // options
      var o = st.opts, right = o.filter(function (x) { return x.ok; });
      if (o.length !== 4) fail(T + " step " + n + " has " + o.length + " options");
      if (right.length !== 1 || right[0].s !== st.to.s) fail(T + " step " + n + " right option");
      var strs = o.map(function (x) { return x.s; });
      if (strs.some(function (s, x) { return strs.indexOf(s) !== x; })) fail(T + " step " + n + " repeats an option");
      o.forEach(function (x) {
        if (!sameAs(x.s, x.p, V)) fail(T + " option does not read back: " + x.s);
        if (x.ok) return;
        if (!x.trap || !C.TRAPS[x.trap]) fail(T + " option without a wrong move: " + x.s);
        if (x.partial) {
          if (!C.peq(x.p, st.to.p) || C.judge(x.s, V, x.p, 99).why !== "hcfPart") fail(T + " partial option is not a partial common factor: " + x.s);
        } else if (C.peq(x.p, st.to.p)) fail(T + " wrong option equals the right line: " + x.s);
      });
      prev = st.to.p;
    });
    // the answer
    var j = C.judge(pt.answer.s, V, pt.q.p, pt.count);
    if (!j.ok) fail(T + " answer not fully factorised: " + pt.answer.s + " (" + j.why + ")");
    pt.f.b.forEach(function (x) { var r = irreducible(x.p); if (r !== true) fail(T + " bracket " + C.printPoly(x.p, V) + " can be factorised again (" + r + ")"); });
    // no earlier line is already the answer
    [pt.q].concat(pt.steps.slice(0, -1).map(function (st) { return st.to; })).forEach(function (l) {
      if (C.judge(l.s, V, pt.q.p, pt.count).ok) fail(T + " an earlier line is already fully factorised: " + l.s);
    });
    // the first move follows the rule
    var nt = C.pterms(pt.q.p), want = hasCommon(pt.q.p) ? "hcf" : nt === 2 ? "dos" : nt === 3 ? "cross" : "group";
    if (C.MOVE_OF[pt.steps[0].move] !== want) fail(T + " first move " + pt.steps[0].move + ", the rule gives " + want);
    // the last part's groups
    if (pt.chunks) {
      var sum = {}, text = pt.chunks.map(function (ch) { return ch.text; }).join(" ");
      if (text !== pt.q.s) fail(T + " groups do not make the question");
      pt.chunks.forEach(function (ch) {
        sum = C.padd(sum, ch.p);
        if (ch.src >= 0 && !C.peq(ch.p, C.pscale(it.parts[ch.src].q.p, ch.sign))) fail(T + " group is not " + (ch.sign < 0 ? "minus " : "") + it.parts[ch.src].label);
        if (ch.needs && !C.judge(C.fStr(ch.f, V), V, ch.p, ch.count).ok) fail(T + " group row answer: " + C.fStr(ch.f, V));
      });
      if (!C.peq(sum, pt.q.p)) fail(T + " groups do not add up");
    }
  });
  // the worked solution reads back
  it.solution.forEach(function (b) { if (b.work) b.work.forEach(function (r) { if (!polyOf(r[0], V)) fail(tag + " solution line does not read: " + r[0]); }); });
  // First move answers
  C.situations(it).forEach(function (s) {
    if (C.decideTrap(s.right, s.right, s.sk) !== null) fail(tag + " a right move has a wrong-move tag");
    C.MOVES.forEach(function (m) { if (m[0] !== s.right && !C.TRAPS[C.decideTrap(s.right, m[0], s.sk)]) fail(tag + " no wrong move for " + m[0]); });
  });
  if (!it.check || !/CALC/.test(it.check)) fail(tag + " has no calculator check");
  it.faster.forEach(function (t) { if (/CALC/.test(t)) fail(tag + " a calculator check is listed as a faster route"); });
}

// 1. the papers
C.REAL_ORDER.forEach(function (k) {
  var it = C.real(k), want = PAPER[k];
  if (it.parts.length !== want.length) { fail(k + " has " + it.parts.length + " parts"); return; }
  it.parts.forEach(function (pt, i) {
    if (pt.q.s !== want[i][0]) fail(k + " " + pt.label + " question: " + pt.q.s + " (paper: " + want[i][0] + ")");
    var j = C.judge(want[i][1], it.vars, pt.q.p, pt.count);
    if (!j.ok) fail(k + " " + pt.label + " paper's answer not accepted: " + want[i][1] + " (" + j.why + ")");
  });
  checkItem(it, k);
});
console.log("15 real questions checked.");

// 2. twins
var kinds = {};
C.REAL_ORDER.forEach(function (k) {
  var ref = C.real(k);
  for (var t = 0; t < N; t++) {
    var it = C.twin(k);
    if (it.kind !== ref.kind) fail(k + " twin of another type");
    checkItem(it, k + " twin " + it.parts.map(function (p) { return p.q.s; }).join(" / "));
    if (fails > 40) break;
  }
  kinds[ref.kind] = (kinds[ref.kind] || 0) + 1;
});
console.log(N + " twins per form checked. Types: " + JSON.stringify(kinds));

// 3. reading typed answers
var T = [
  ["2012", 1, "(x-3y)(x-3y+7)", true], ["2012", 1, "(x−3y)(7+x−3y)", true], ["2012", 1, "(x - 3y)^2 + 7(x - 3y)", false],
  ["2021", 1, "−(2x − y)(3x + 2y − 4)", true], ["2021", 1, "(y − 2x)(3x + 2y − 4)", true], ["2015", 1, "(x+y-7)(x²-1)", false],
  ["2015", 1, "(x+y-7)(x-1)(x+1)", true], ["2025", 0, "r(10p-6q)", false], ["2025", 0, "2r(5p − 3q)", true], ["2025", 0, "(2r)(5p-3q)", true],
  ["2026", 1, "(5x−3)(y(x+4)−2)", true], ["2026", 1, "(5x − 3)[y(x + 4) − 2]", true], ["2026", 0, "y(5x^2+17x-12)", false],
  ["2026", 0, "(5xy − 3y)(x + 4)", false], ["2018", 1, "(r-2s)(3r-s)(3r+s)", true], ["2018", 0, "9r^2(r-2s)", true], ["2018", 0, "9r(r^2-2rs)", false],
  ["2020", 1, "α^2(α+3)(α-2)", true], ["2020", 1, "αα(α+3)(α−2)", true], ["2022", 1, "(c+d+1)(7c+d-1)", true], ["2022", 0, "(1-3c)^2", true],
  ["2013", 0, "(2m+5n)(2m-5n", null], ["2013", 0, "2m+5n)(2m-5n)", null]
];
T.forEach(function (t) {
  var it = C.real(t[0]), pt = it.parts[t[1]], j = C.judge(t[2], it.vars, pt.q.p, pt.count);
  var got = j.why === "unread" ? null : j.ok;
  if (got !== t[3]) fail("typed " + t[0] + " " + pt.label + " " + t[2] + ": got " + got + " (" + (j.why || "ok") + ")");
});
console.log(T.length + " typed answers checked.");
console.log(fails ? fails + " FAILURES" : "All checks passed.");
process.exit(fails ? 1 : 0);
