// Checks the question engine. Run: node tools/check_core.js [twins per form, default 2000]
// 1. Every real question gives the paper's own answers (KEYS: every stage 3 row, from the paper's solutions).
// 2. For the real questions and N twins of each form, every row of stage 3 is worked out again a second way:
//    the unknown constants by searching every whole number in a range until each condition of the question holds
//    (plain substitution, no identities), the roots by the rational root test, and "equal roots" or "three distinct
//    real roots" by the discriminant of the cubic.
// 3. Every step has four different choices with only the first right, each wrong one tagged with a known wrong move;
//    every piece a step shades is in the question; stage 3 accepts its own answers and refuses every wrong value it lists.
var C = require("../site/js/core.js");
var N = +(process.argv[2] || 2000), bad = 0, checked = 0;
function fail(msg) { bad++; if (bad < (+process.env.SHOW || 40)) console.log("FAIL " + msg); }

// ---- the second way ----
var F = C.F, pev = C.pev, pmul = C.pmul, padd = C.padd;
function ev(c, x) { return C.fnum(pev(c, x)); }
function zero(c, x) { return pev(c, x).n === 0; }
function range(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }
function one(list, what) { if (list.length !== 1) throw new Error(what + " has " + list.length + " solutions"); return list[0]; }
function find1(lo, hi, test, what) { return one(range(lo, hi).filter(test), what); }
function find2(lo, hi, test, what) { var o = []; range(lo, hi).forEach(function (a) { range(lo, hi).forEach(function (b) { if (test(a, b)) o.push([a, b]); }); }); return one(o, what); }
function divisors(n) { n = Math.abs(n); var o = []; for (var i = 1; i <= n; i++) if (n % i === 0) o.push(i); return o; }
// every rational root with its multiplicity (rational root test, then dividing out), and what is left (degree 2 or less)
function rationalRoots(c) {
  var roots = [], p = c.slice();
  while (p.length > 1) {
    if (p[p.length - 1] === 0) { roots.push(F(0)); p = p.slice(0, -1); continue; }
    var hit = null;
    divisors(p[p.length - 1]).forEach(function (u) { divisors(p[0]).forEach(function (v) { [u, -u].forEach(function (s) { if (!hit && zero(p, F(s, v))) hit = F(s, v); }); }); });
    if (!hit) break;
    roots.push(hit);
    var d = C.pdiv(pmul(p, [hit.d]), [hit.d, -hit.n]);
    p = d.q;
  }
  return { roots: roots, rest: p };
}
function rootInfo(c) {
  var r = rationalRoots(c), rest = r.rest, real = r.roots.length, irr = 0;
  if (rest.length === 3) { var D = rest[1] * rest[1] - 4 * rest[0] * rest[2]; if (D > 0) { real += 2; irr = 2; } }   // a perfect square Δ would have given rational roots
  else if (rest.length > 3) { var n = numRealRoots(rest); real += n; irr = n; }
  return { rational: r.roots, real: real, irr: irr, allInt: r.roots.length === c.length - 1 && r.roots.every(function (x) { return x.d === 1; }), allReal: real === c.length - 1, rest: rest };
}
// the roots of a polynomial numerically (Durand–Kerner), counting those with no imaginary part
function numRealRoots(c) {
  var n = c.length - 1, a = c.map(function (x) { return C.fnum(x) / C.fnum(c[0]); }), z = [];
  for (var i = 0; i < n; i++) z.push([Math.pow(0.4, i) * Math.cos(0.9 * i + 0.3), Math.pow(0.9, i) * Math.sin(0.9 * i + 0.3)]);
  function mul(p, q) { return [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]]; }
  function div(p, q) { var d = q[0] * q[0] + q[1] * q[1]; return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d]; }
  function ev(x) { var v = [1, 0]; for (var k = 1; k <= n; k++) { v = mul(v, x); v[0] += a[k]; } return v; }
  for (var it = 0; it < 2000; it++) z = z.map(function (zi, i) { var den = [1, 0]; z.forEach(function (zj, j) { if (j !== i) den = mul(den, [zi[0] - zj[0], zi[1] - zj[1]]); }); var d = div(ev(zi), den); return [zi[0] - d[0], zi[1] - d[1]]; });
  return z.filter(function (x) { return Math.abs(x[1]) < 1e-6; }).length;
}
function distinct(list) { var s = {}; list.forEach(function (x) { s[x.n + "/" + x.d] = 1; }); return Object.keys(s).length; }
function disc3(c) { var a = c[0], b = c[1], cc = c[2], d = c[3]; return 18 * a * b * cc * d - 4 * b * b * b * d + b * b * cc * cc - 4 * a * cc * cc * cc - 27 * a * a * d * d; }
function disc3F(c) {   // with fractions
  var a = F(c[0]), b = F(c[1]), cc = F(c[2]), d = F(c[3]), m = function () { var r = F(1); for (var i = 0; i < arguments.length; i++) r = fmul(r, arguments[i]); return r; };
  return C.fnum(m(F(18), a, b, cc, d)) - C.fnum(m(F(4), b, b, b, d)) + C.fnum(m(b, b, cc, cc)) - C.fnum(m(F(4), a, cc, cc, cc)) - C.fnum(m(F(27), a, a, d, d));
}
function fmul(a, b) { return F(a.n * b.n, a.d * b.d); }
function D2(q) { return q[1] * q[1] - 4 * q[0] * q[2]; }
function verdict(b) { return b ? "yes" : "no"; }
function quotientBy(p, lin) { var d = C.pdiv(p, lin); if (!d || d.r.some(function (x) { return x; })) throw new Error("not a factor"); return d.q; }

// the answers of stage 3, worked out again
function second(key, nm) {
  if (key === "2012") {
    var K = nm.cub.slice(1), k = find1(-60, 60, function (k) { return zero([k].concat(K), nm.r); }, "k");
    var area = pmul([nm.s * k, nm.s * K[0], nm.s * K[1], 0], [1]), eq = padd(area, [-nm.area]), info = rationalRoots(eq);
    var pos = info.roots.filter(function (m) { return C.fnum(m) > 0 && ev([nm.s * k, nm.s * K[0], nm.s * K[1]], m) > 0; });
    var other = info.roots.filter(function (m) { return !C.feq(m, F(nm.r)); });
    return [k, C.fnum(one(other.filter(function (x, i) { return other.findIndex(function (y) { return C.feq(x, y); }) === i; }), "other root")), distinct(pos), verdict(distinct(pos) >= 3)];
  }
  if (key === "2013") {
    var f0 = pmul([1, -nm.r], nm.qd), kk = find1(-300, 300, function (k) { return zero([f0[0], f0[1], k, f0[3]], nm.r); }, "k"), f = [f0[0], f0[1], kk, f0[3]];
    var abc = []; range(-20, 20).forEach(function (a) { range(-20, 20).forEach(function (b) { range(-20, 20).forEach(function (c) { if (JSON.stringify(pmul([1, -nm.r], [a, b, c])) === JSON.stringify(f)) abc.push([a, b, c]); }); }); });
    var s = one(abc, "a, b, c");
    return [s[0], s[1], s[2], D2(s), verdict(rootInfo(f).allReal)];
  }
  if (key === "2014") {
    var f1 = nm.f, R = ev(f1, nm.r), c = find1(-500, 500, function (c) { return ev([f1[0], f1[1], f1[2], c], nm.r) === R; }, "c");
    var g = [f1[0], f1[1], f1[2], c], rest = quotientBy(g, [1, -nm.t]);
    return [c, verdict(zero(g, nm.t)), ev(g, nm.t), D2(rest), verdict(rootInfo(g).rational.length === 3)];
  }
  if (key === "2015") {
    function f15(h, k) { return padd(pmul(pmul([1, -nm.a], [1, -nm.a]), [1, h]), [k]); }
    var R15 = ev(f15(nm.h, nm.k), nm.a);
    var hk = find2(-80, 80, function (h, k) { return ev(f15(h, k), nm.a) === R15 && zero(f15(h, k), nm.t); }, "h, k"), ff = f15(hk[0], hk[1]);
    return [hk[0], hk[1], D2(quotientBy(ff, [1, -nm.t])), verdict(rootInfo(ff).allInt)];
  }
  if (key === "2016") {
    var p16 = pmul([nm.l, nm.B, nm.C], [2, nm.m, nm.n]), A4 = p16[0], A3 = p16[1], sols = [];
    range(-10, 10).forEach(function (l) { range(-10, 10).forEach(function (m) { range(-20, 20).forEach(function (n) {
      var q = pmul([l, nm.B, nm.C], [2, m, n]); if (q[0] !== A4 || q[1] !== A3) return;
      if (ev(q, -2) !== ev(q, 2)) return;   // a, b and c are free: the condition is on the product itself
      sols.push([l, m, n]);
    }); }); });
    var s16 = one(sols, "l, m, n"), q1 = [s16[0], nm.B, nm.C], q2 = [2, s16[1], s16[2]];
    return [s16[0], s16[1], s16[2], D2(q1), D2(q2), rootInfo(pmul(q1, q2)).real];
  }
  if (key === "2017") {
    var f17 = padd(pmul(nm.D, nm.qt), nm.rm);
    var a17 = find1(-60, 60, function (a) { var d = C.pdiv(f17, [nm.D[0], a, nm.D[2]]); return d && JSON.stringify(d.q) === JSON.stringify(nm.qt); }, "a");
    var Dq = [nm.D[0], a17, nm.D[2]], rr = rationalRoots(Dq).roots, ni = one(rr.filter(function (x) { return x.d !== 1; }), "non-integer root");
    return [a17, C.fnum(ni), verdict(rr.every(function (x) { return x.d === 1; }))];
  }
  if (key === "2018") {
    var base = pmul([nm.A, 0], pmul([1, 1], [1, 1]));
    var ab = find2(-300, 300, function (a, b) { var f = padd(base, [a, b]); return zero(f, nm.t) && ev(f, nm.s) === 2 * b + nm.K; }, "a, b"), f18 = padd(base, ab);
    var info18 = rootInfo(f18);
    return [ab[0], ab[1], D2(quotientBy(f18, [1, -nm.t])), verdict(info18.irr > 0)];
  }
  if (key === "2019") {
    var p19 = pmul(nm.D, [nm.u, nm.v]), R1 = ev(p19, nm.r1), R2 = ev(p19, nm.r2);
    var uv = find2(-40, 40, function (u, v) { var p = pmul(nm.D, [u, v]); return ev(p, nm.r1) === R1 && ev(p, nm.r2) === R2; }, "quotient");
    return [uv[0], uv[1], D2(nm.D), rootInfo(pmul(nm.D, uv)).rational.length];
  }
  if (key === "2020") {
    var f20 = pmul(pmul([1, -1], [1, -nm.t2]), [nm.u, nm.v]);
    // the remainder by x² − 1 is kx + c0: f(1) = k + c0 and f(−1) = −k + c0
    var k20 = find1(-100, 100, function (k) { return ev(f20, 1) === k + nm.c0 && ev(f20, -1) === -k + nm.c0; }, "k");
    var R0 = ev(f20, 0), fm1 = -k20 + nm.c0;
    var uv20 = find2(-40, 40, function (u, v) { var f = pmul(pmul([1, -1], [1, -nm.t2]), [u, v]); return ev(f, 0) === R0 && ev(f, -1) === fm1; }, "a, b");
    var g20 = pmul(pmul([1, -1], [1, -nm.t2]), uv20), info20 = rationalRoots(g20).roots, third = info20.filter(function (x) { return !C.feq(x, F(1)) && !C.feq(x, F(nm.t2)); });
    return [k20, uv20[1], uv20[0], C.fnum(one(third, "third root")), verdict(rootInfo(g20).allInt)];
  }
  if (key === "2021") {
    function p21(c) { return padd(pmul(nm.D, nm.qt), [c, c + nm.d]); }
    var c21 = find1(-400, 400, function (c) { return zero(p21(c), nm.s); }, "c"), p = p21(c21);
    return [c21, ev(p, nm.w), D2(quotientBy(p, pmul([1, -nm.s], [1, -nm.w]))), verdict(rootInfo(p).allReal)];
  }
  if (key === "2022") {
    var p22 = padd(pmul(nm.D, [2, nm.d]), nm.rem), K = p22[3];
    var ab22 = find2(-200, 200, function (a, b) { var d = C.pdiv([2, a, b, K], nm.D); return d && JSON.stringify(d.r) === JSON.stringify(nm.rem); }, "a, b"), g22 = [2, ab22[0], ab22[1], K];
    return [ab22[0], ab22[1], ev(g22, nm.s), verdict(zero(g22, nm.s)), D2(quotientBy(g22, [1, -nm.s])), verdict(rootInfo(g22).irr === 2)];
  }
  if (key === "2023") {
    var g23 = [1, nm.B, nm.C, -1], x2 = pmul([1, nm.B, nm.C, 0], [nm.A, nm.d])[2];
    // h ÷ g: quotient Ax + d and remainder Ax + d, and h has the given x² coefficient
    var d23 = find1(-60, 60, function (d) { var h = padd(pmul(g23, [nm.A, d]), [nm.A, d]); return h[2] === x2; }, "d");
    var h23 = padd(pmul(g23, [nm.A, d23]), [nm.A, d23]);
    return [d23, D2([1, nm.B, nm.C]), rootInfo(h23).rational.length];
  }
  if (key === "2024") {
    var Fp = pmul([nm.A, 1, nm.p], [nm.q, nm.r, nm.E]), cst = Fp[4], R24 = ev(Fp, nm.s);
    var p24 = find1(-60, 60, function (p) { return p * nm.E === cst; }, "p");
    var qr = find2(-30, 30, function (q, r) { var g = pmul([nm.A, 1, p24], [q, r, nm.E]); return ev(g, nm.s) === R24 && zero(g, nm.t); }, "q, r");
    var G = pmul([nm.A, 1, p24], [qr[0], qr[1], nm.E]);
    return [p24, qr[0], qr[1], D2([nm.A, 1, p24]), rootInfo(G).irr];
  }
  if (key === "2025") {
    var f25 = pmul([nm.pq[0], -nm.pq[1]], nm.qd), R25 = ev(f25, nm.s);
    var hk25 = find2(-150, 150, function (h, k) { var f = [f25[0], h, k, f25[3]]; return ev(f, nm.s) === R25 && zero(f, F(nm.pq[1], nm.pq[0])); }, "h, k"), g25 = [f25[0], hk25[0], hk25[1], f25[3]];
    return [hk25[0], hk25[1], D2(quotientBy(pmul(g25, [nm.pq[0]]), [nm.pq[0], -nm.pq[1]]).map(function (x) { return x / nm.pq[0]; })), verdict(rootInfo(g25).rational.length === 3)];
  }
  if (key === "2026") {
    function g26(a, b) { return padd(pmul([1, nm.B, a], [1, nm.E]), [b, -b * nm.s]); }
    var a26 = find1(-300, 300, function (a) { return zero(g26(a, 7), nm.s); }, "a");
    var bs = range(-1500, 1500).filter(function (b) { return disc3(g26(a26, b)) === 0; });
    if (bs.length !== 2) throw new Error(bs.length + " values of b");
    return orderB([a26, bs, verdict(bs.length === 1)], nm, a26);
  }
  if (key === "Mock") {
    var f0m = pmul([1, -nm.t], nm.qd), Rm = ev(f0m, nm.s);
    var abm = find2(-100, 100, function (a, b) { var f = [f0m[0], a, b, f0m[3]]; return ev(f, nm.s) === Rm && zero(f, nm.t); }, "a, b"), fM = [f0m[0], abm[0], abm[1], f0m[3]];
    function gk(k) { return padd(fM, [-k.n / k.d, k.n / k.d * nm.t].map(function (x) { return x; })); }
    // three distinct real roots ⇔ the discriminant of the cubic is positive: the boundary and the left-out value make it 0
    var cands = []; for (var num = -2000; num <= 2000; num++) { var k = F(num, 8), g = padd(fM.map(function (x) { return F(x); }).map(C.fnum), [-C.fnum(k), C.fnum(k) * nm.t]); if (Math.abs(disc3F(g)) < 1e-9) cands.push(k); }
    if (cands.length !== 2) throw new Error(cands.length + " zeros of the discriminant");
    var lo = cands.filter(function (k) { return disc3F(padd(fM, [-C.fnum(k) - 0.01, (C.fnum(k) + 0.01) * nm.t])) > 0 && disc3F(padd(fM, [-C.fnum(k) + 0.01, (C.fnum(k) - 0.01) * nm.t])) < 0; });
    var ex = cands.filter(function (k) { return disc3F(padd(fM, [-C.fnum(k) - 0.01, (C.fnum(k) + 0.01) * nm.t])) > 0 && disc3F(padd(fM, [-C.fnum(k) + 0.01, (C.fnum(k) - 0.01) * nm.t])) > 0; });
    return [abm[0], abm[1], C.fnum(one(lo, "the boundary")), C.fnum(one(ex, "the left-out value"))];
  }
  throw new Error("no second way for " + key);
}
// 2026: which b gives Δ = 0 of the quadratic factor, and which makes s a root of it (a double root at s)
function orderB(x, nm, a) {
  var bs = x[1], byS = bs.filter(function (b) { var g = padd(pmul([1, nm.B, a], [1, nm.E]), [b, -b * nm.s]); var q = quotientBy(g, [1, -nm.s]); return zero(q, nm.s); });
  var sB = one(byS, "b with a double root at s"), dB = one(bs.filter(function (b) { return b !== sB; }), "b with Δ = 0");
  return [a, dB, sB, x[2]];
}
function compare(it, tag) {
  var want; try { want = second(it.form, it.nums); } catch (e) { fail(tag + ": " + e.message); return; }
  if (want.length !== it.rows.length) { fail(tag + ": " + it.rows.length + " rows, the second way gives " + want.length); return; }
  it.rows.forEach(function (r, k) {
    var w = want[k]; checked++;
    if (r.t === "verdict") { if (r.ans !== w) fail(tag + " row " + k + ": " + r.ans + ", the second way gives " + w); return; }
    if (Math.abs(C.fnum(r.ans) - w) > 1e-9) fail(tag + " row " + k + " (" + C.plain(C.mt(r.label)) + "): " + C.fnum(r.ans) + ", the second way gives " + w);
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
    var all = st.move + " | " + st.prompt + " | " + h.join(" | ");
    if (/Σ|NaN|undefined|Infinity|\+ −|− −|\{-|\^1\b|(^|[^0-9])1[a-z]|(^|[\s(=])-[0-9a-z]|\+ 0\b|(^|[\s(=:`])−\d+\^/.test(C.plain(all))) fail(tag + " step " + i + ": odd text: " + C.plain(all).replace(/.*?(.{60}(Σ|NaN|undefined|Infinity|\+ −|− −|\{-|\^1\b|(^|[^0-9])1[a-z]|(^|[\s(=])-[0-9a-z]|\+ 0\b).{20}).*/, "$1"));
  });
  it.rows.forEach(function (r, k) {
    var a = C.rowAnswer(it, k), res = C.checkRow(it, k, a);
    if (res.st !== "right") fail(tag + " row " + k + " refuses its own answer " + JSON.stringify(a));
    (r.wrong || []).forEach(function (w) {
      if (w.v === null || w.v === undefined) return;
      var txt = C.fs(w.v).replace("−", "-"), res2 = C.checkRow(it, k, { n: txt });
      if (res2.st === "right") fail(tag + " row " + k + " accepts the wrong value " + txt);
      if (!C.TRAPS[w.trap]) fail(tag + " row " + k + " unknown trap " + w.trap);
    });
  });
  var sol = JSON.stringify(it.solution) + " | " + it.answers.join(" | ") + " | " + it.stem;
  if (/NaN|undefined|Infinity|\+ −|− −|\{-|(^|[\s(=])-[0-9a-z]|(^|[^0-9])1[a-z]/.test(sol)) fail(tag + ": odd text in the solution or the stem");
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
