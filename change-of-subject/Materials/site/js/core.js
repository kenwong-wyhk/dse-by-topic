/* Change of subject trainer: the 13 question forms, their twins, the universal-start steps and their wrong moves.
   A formula is parsed into a small expression tree (sums of terms, each a product of numbers, letters, brackets and
   fractions). The universal start is then run on it one move at a time, so every line of the working, every wrong
   choice and every check comes from the same code. All numbers are exact fractions.
   The real DSE questions are the forms fed the paper's own numbers and letters; twins are the same forms fed new ones.
   Maths strings use "−" for minus, "²" for squares and [[top/bottom]] for a fraction; mh() turns them into HTML.
   In prose, `...` marks maths (mt()). Works in the browser (window.CosCore) and in Node (tools/check_core.js). */
(function (root) {
  "use strict";

  /* ---------- Exact fractions ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }
  function lcm(a, b) { return Math.abs(a * b) / gcd(a, b); }
  function Q(n, d) {
    if (d === undefined) d = 1;
    if (d === 0) throw new Error("zero denominator");
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d); return { n: n / g, d: d / g };
  }
  function q(v) { return typeof v === "number" ? Q(v, 1) : v; }
  function add(a, b) { a = q(a); b = q(b); return Q(a.n * b.d + b.n * a.d, a.d * b.d); }
  function sub(a, b) { b = q(b); return add(a, Q(-b.n, b.d)); }
  function mul(a, b) { a = q(a); b = q(b); return Q(a.n * b.n, a.d * b.d); }
  function div(a, b) { a = q(a); b = q(b); if (b.n === 0) throw new Error("division by zero"); return Q(a.n * b.d, a.d * b.n); }
  function neg(a) { a = q(a); return Q(-a.n, a.d); }
  function absQ(a) { a = q(a); return Q(Math.abs(a.n), a.d); }
  function eq(a, b) { a = q(a); b = q(b); return a.n === b.n && a.d === b.d; }
  function isZero(a) { return q(a).n === 0; }
  function isInt(a) { return q(a).d === 1; }
  function val(a) { a = q(a); return a.n / a.d; }
  function powQ(a, p) { var r = Q(1); for (var i = 0; i < p; i++) r = mul(r, a); return r; }
  function terminates(a) { var d = q(a).d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; }
  function dec(a) {
    a = q(a);
    var negv = a.n < 0, n = Math.abs(a.n), d = a.d, s = String(Math.floor(n / d)), r = n % d, k = 0;
    if (r) { s += "."; while (r && k < 8) { r *= 10; s += Math.floor(r / d); r %= d; k++; } }
    return (negv ? "−" : "") + s;
  }
  function ns(n) { return n < 0 ? "−" + Math.abs(n) : String(n); }
  // a number as maths: a decimal when it ends, otherwise a fraction
  function num(a) { a = q(a); if (terminates(a)) return dec(a); return (a.n < 0 ? "−" : "") + "[[" + Math.abs(a.n) + "/" + a.d + "]]"; }
  // a number typed by a student: 4.5, −5, -9/2 (null if it is not a number)
  function parseQ(s) {
    s = String(s).replace(/[−–]/g, "-").replace(/\s+/g, "");
    var m = s.match(/^(-?)(\d+)\/(\d+)$/);
    if (m) { if (+m[3] === 0) return null; return Q((m[1] ? -1 : 1) * +m[2], +m[3]); }
    m = s.match(/^(-?)(\d*)\.?(\d*)$/);
    if (!m || (!m[2] && !m[3]) || (s.indexOf(".") < 0 && m[3])) return null;
    var whole = m[2] || "0", frac = m[3] || "", den = Math.pow(10, frac.length);
    return Q((m[1] ? -1 : 1) * (+whole * den + (frac ? +frac : 0)), den);
  }

  /* ---------- Random helpers ---------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  /* ---------- Maths to HTML ---------- */
  var HO = "‹", HC = "›";   // marks a shaded term (the demo shades the terms with the subject)
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  // every letter in maths is a variable, set in the maths italic
  function plainM(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (/[A-Za-z]/.test(c)) out += "<i>" + c + "</i>";
      else if (c === HO) out += "<span class=\"sv\">";
      else if (c === HC) out += "</span>";
      else out += esc(c);
    }
    return out;
  }
  function mhIn(s) {
    var out = "", i = 0;
    while (i < s.length) {
      var a = s.indexOf("[[", i);
      if (a < 0) { out += plainM(s.slice(i)); break; }
      out += plainM(s.slice(i, a));
      var b = s.indexOf("]]", a), inner = s.slice(a + 2, b), k = inner.lastIndexOf("/");
      out += "<span class=\"fr\"><span class=\"fn\">" + plainM(inner.slice(0, k)) + "</span><span class=\"fd\">" + plainM(inner.slice(k + 1)) + "</span></span>";
      i = b + 2;
    }
    return out;
  }
  function mh(s) { return "<span class=\"m\">" + mhIn(s) + "</span>"; }
  // prose with maths between backticks
  function mt(s) { return String(s).split("`").map(function (p, i) { return i % 2 ? mh(p) : esc(p); }).join(""); }

  /* ---------- Expressions ---------- */
  // Expr { t: "sum", terms: [Term] }; Term { s: 1 | −1, f: [Factor] } (a product); Factor: { t: "n", v } a number,
  // { t: "v", x, p } a letter to a power, { t: "b", e } a bracket, { t: "fr", n, d } a fraction.
  function N(v) { return { t: "n", v: q(v) }; }
  function V(x, p) { return { t: "v", x: x, p: p || 1 }; }
  function B(e) { return { t: "b", e: e }; }
  function FR(n, d) { return { t: "fr", n: n, d: d }; }
  function T(s, f) { return { s: s < 0 ? -1 : 1, f: f }; }
  function SUM(terms) { return { t: "sum", terms: terms }; }

  // reads a formula or a student's line: digits, letters, + −, brackets, ², and [[top / bottom]] for a fraction
  function tokens(str) {
    var out = [], i = 0; str = String(str);
    while (i < str.length) {
      var c = str[i], two = str.substr(i, 2);
      if (c === " ") { i++; continue; }
      if (two === "[[" || two === "]]") { out.push(two); i += 2; continue; }
      if (/[0-9]/.test(c)) { var j = i; while (j < str.length && /[0-9]/.test(str[j])) j++; out.push({ num: +str.slice(i, j) }); i = j; continue; }
      if (/[A-Za-z]/.test(c)) { out.push({ v: c }); i++; continue; }
      if (c === "-" || c === "–") c = "−";
      if (c === "^" && str[i + 1] === "2") { out.push("²"); i += 2; continue; }
      if ("+−()²/=".indexOf(c) >= 0) { out.push(c); i++; continue; }
      return null;
    }
    return out;
  }
  function pSum(p) {
    var terms = [], sign = 1, tk = p.tk;
    if (tk[p.i] === "+") p.i++; else if (tk[p.i] === "−") { sign = -1; p.i++; }
    for (;;) {
      var f = pTerm(p); if (!f) return null;
      terms.push(T(sign, f));
      var c = tk[p.i];
      if (c === "+" || c === "−") { sign = c === "−" ? -1 : 1; p.i++; continue; }
      break;
    }
    return SUM(terms);
  }
  function pTerm(p) {
    var f = [], tk = p.tk;
    while (p.i < tk.length) {
      var c = tk[p.i], fac = null;
      if (c && typeof c === "object" && c.num !== undefined) { fac = N(c.num); p.i++; }
      else if (c && typeof c === "object" && c.v) { fac = V(c.v, 1); p.i++; }
      else if (c === "(") { p.i++; var e = pSum(p); if (!e || tk[p.i] !== ")") return null; p.i++; fac = B(e); }
      else if (c === "[[") { p.i++; var n = pSum(p); if (!n || tk[p.i] !== "/") return null; p.i++; var d = pSum(p); if (!d || tk[p.i] !== "]]") return null; p.i++; fac = FR(n, d); }
      else break;
      if (tk[p.i] === "²") {
        p.i++;
        if (fac.t === "v") fac.p = 2; else if (fac.t === "n") fac.v = mul(fac.v, fac.v);
        else if (fac.t === "b") f.push(B(clone(fac.e))); else return null;
      }
      f.push(fac);
    }
    return f.length ? f : null;
  }
  function parseExpr(str) {
    var tk = tokens(str); if (!tk || !tk.length) return null;
    var p = { tk: tk, i: 0 }, e = pSum(p);
    return e && p.i === tk.length ? e : null;
  }
  function parseEq(str) {
    var parts = String(str).split("=");
    if (parts.length !== 2) return null;
    var L = parseExpr(parts[0]), R = parseExpr(parts[1]);
    return L && R ? { L: L, R: R } : null;
  }

  // writing an expression back as a maths string; hl shades the top-level terms holding that letter
  function numStr(v) { v = q(v); return v.d === 1 ? String(Math.abs(v.n)) : "[[" + Math.abs(v.n) + "/" + v.d + "]]"; }
  function termStr(t) {
    var parts = [], f = t.f;
    f.forEach(function (x) {
      if (x.t === "n") { if (eq(x.v, 1) && f.length > 1) return; parts.push({ k: "n", s: numStr(x.v) }); }
      else if (x.t === "v") parts.push({ k: "v", s: x.x + (x.p === 2 ? "²" : x.p === 3 ? "³" : x.p > 3 ? "^" + x.p : "") });
      else if (x.t === "b") parts.push({ k: "b", s: "(" + sumStr(x.e) + ")" });
      else parts.push({ k: "fr", s: "[[" + sumStr(x.n) + "/" + sumStr(x.d) + "]]" });
    });
    if (!parts.length) return "1";
    var out = "";
    parts.forEach(function (p, i) { if (i && p.k === "n") out += " × "; out += p.s; });
    return out;
  }
  function sumStr(e, hl) {
    return e.terms.map(function (t, i) {
      var sg = i ? (t.s < 0 ? " − " : " + ") : (t.s < 0 ? "−" : ""), body = termStr(t);
      return hl && termHas(t, hl) ? sg + HO + body + HC : sg + body;
    }).join("");
  }
  function eqStr(E, hl) { return sumStr(E.L, hl) + " = " + sumStr(E.R, hl); }
  function termHas(t, x) { return t.f.some(function (f) { return facHas(f, x); }); }
  function facHas(f, x) { return f.t === "v" ? f.x === x : f.t === "b" ? sumHas(f.e, x) : f.t === "fr" ? sumHas(f.n, x) || sumHas(f.d, x) : false; }
  function sumHas(e, x) { return e.terms.some(function (t) { return termHas(t, x); }); }
  function sumAny(e, test) { return e.terms.some(function (t) { return t.f.some(function (f) { return test(f) || (f.t === "b" && sumAny(f.e, test)) || (f.t === "fr" && (sumAny(f.n, test) || sumAny(f.d, test))); }); }); }
  function hasFrac(e) { return sumAny(e, function (f) { return f.t === "fr"; }); }
  function hasBracket(e) { return sumAny(e, function (f) { return f.t === "b"; }); }
  function lettersOf(e, out) {
    out = out || [];
    e.terms.forEach(function (t) { t.f.forEach(function (f) {
      if (f.t === "v" && out.indexOf(f.x) < 0) out.push(f.x);
      if (f.t === "b") lettersOf(f.e, out);
      if (f.t === "fr") { lettersOf(f.n, out); lettersOf(f.d, out); }
    }); });
    return out;
  }

  /* ---------- Polynomials: ordered lists of monomials ---------- */
  function mono(c, v) { return { c: q(c), v: v || {} }; }
  function mKey(m) { return Object.keys(m.v).sort().map(function (x) { return x + m.v[x]; }).join(""); }
  function mMul(a, b) {
    var v = {}, k;
    for (k in a.v) v[k] = a.v[k];
    for (k in b.v) v[k] = (v[k] || 0) + b.v[k];
    return mono(mul(a.c, b.c), v);
  }
  function pMul(A, Bp) { var out = []; A.forEach(function (a) { Bp.forEach(function (b) { out.push(mMul(a, b)); }); }); return out; }
  function pNeg(A) { return A.map(function (m) { return mono(neg(m.c), m.v); }); }
  function pScale(A, c) { return A.map(function (m) { return mono(mul(m.c, c), m.v); }); }
  function pCombine(A) {
    var out = [], at = {};
    A.forEach(function (m) {
      var k = mKey(m);
      if (at[k] === undefined) { at[k] = out.length; out.push(mono(m.c, m.v)); } else out[at[k]].c = add(out[at[k]].c, m.c);
    });
    return out.filter(function (m) { return !isZero(m.c); });
  }
  function isConst(P) { return P.length === 1 && !Object.keys(P[0].v).length; }
  function exprPoly(e) { var out = []; e.terms.forEach(function (t) { out = out.concat(termPoly(t)); }); return out; }
  function termPoly(t) { var P = [mono(t.s)]; t.f.forEach(function (f) { P = pMul(P, facPoly(f)); }); return P; }
  function facPoly(f) {
    if (f.t === "n") return [mono(f.v)];
    if (f.t === "v") { var v = {}; v[f.x] = f.p; return [mono(1, v)]; }
    if (f.t === "b") return exprPoly(f.e);
    var d = pCombine(exprPoly(f.d));
    if (isConst(d)) return pScale(exprPoly(f.n), div(1, d[0].c));
    throw new Error("not a polynomial");
  }
  function polyKey(P) { return pCombine(P).map(function (m) { return mKey(m) + ":" + dec(m.c); }).sort().join("|"); }
  function mHas(m, x) { return !!m.v[x]; }
  function mOnly(m, x) { var k = Object.keys(m.v); return k.length === 1 && k[0] === x && m.v[x] === 1; }   // a number times x
  function mDivX(m, x) { var v = {}; for (var k in m.v) { if (k !== x) v[k] = m.v[k]; else if (m.v[k] > 1) v[k] = m.v[k] - 1; } return mono(m.c, v); }
  function monoTerm(m) {
    var f = [], a = absQ(m.c), letters = Object.keys(m.v).sort();
    if (!eq(a, 1) || !letters.length) f.push(N(a));
    letters.forEach(function (x) { f.push(V(x, m.v[x])); });
    return T(m.c.n < 0 ? -1 : 1, f);
  }
  function polyExpr(P) { return SUM(P.length ? P.map(monoTerm) : [T(1, [N(0)])]); }
  function polyStr(P) { return sumStr(polyExpr(P)); }
  // computed lines put letter terms first, then start with a plus term when there is one: 7 − 5m, 2a + 5, 3B − A
  function tidyOrder(P) {
    var o = P.filter(function (m) { return Object.keys(m.v).length; }).concat(P.filter(function (m) { return !Object.keys(m.v).length; }));
    if (o.length && o[0].c.n < 0) {
      for (var j = 1; j < o.length; j++) if (o[j].c.n > 0) { var m = o.splice(j, 1)[0]; o.unshift(m); break; }
    }
    return o;
  }
  // a product of factors in the usual order: the number, the letters (A, B, …, a, b, …), then the brackets
  function canon(fs) {
    var c = Q(1), v = {}, br = [];
    fs.forEach(function (f) { if (f.t === "n") c = mul(c, f.v); else if (f.t === "v") v[f.x] = (v[f.x] || 0) + f.p; else br.push(f); });
    var out = [];
    if (!eq(c, 1) || (!Object.keys(v).length && !br.length)) out.push(N(c));
    Object.keys(v).sort().forEach(function (x) { out.push(V(x, v[x])); });
    return out.concat(br);
  }
  function fracOf(top, bot) { return SUM([T(1, [FR(polyExpr(top), polyExpr(bot))])]); }
  function justX(x) { return SUM([T(1, [V(x)])]); }

  /* ---------- Evaluating, and the subject a line gives ---------- */
  function evalE(e, vals) { var s = Q(0); e.terms.forEach(function (t) { s = add(s, evalT(t, vals)); }); return s; }
  function evalT(t, vals) { var v = Q(t.s); t.f.forEach(function (f) { v = mul(v, evalF(f, vals)); }); return v; }
  function evalF(f, vals) {
    if (f.t === "n") return f.v;
    if (f.t === "v") { if (!vals[f.x]) throw new Error("no value for " + f.x); return powQ(vals[f.x], f.p); }
    if (f.t === "b") return evalE(f.e, vals);
    return div(evalE(f.n, vals), evalE(f.d, vals));
  }
  // a line that is linear in the subject fixes it: the value it gives, or null (not linear, or no single value)
  function impliedS(E, s, vals) {
    function g(t) { var v = {}; for (var k in vals) v[k] = vals[k]; v[s] = Q(t); return sub(evalE(E.L, v), evalE(E.R, v)); }
    var g0, g1, g2;
    try { g0 = g(0); g1 = g(1); g2 = g(2); } catch (e) { return null; }
    if (!isZero(add(sub(g2, mul(2, g1)), g0))) return null;
    var c = sub(g1, g0); if (isZero(c)) return null;
    return div(neg(g0), c);
  }

  /* ---------- The universal start, one move at a time ---------- */
  function denInfo(F) {
    var dens = [], numD = 1;
    function scan(e) {
      e.terms.forEach(function (t) { t.f.forEach(function (f) {
        if (f.t !== "fr") return;
        var dp = pCombine(exprPoly(f.d));
        if (isConst(dp)) numD = lcm(numD, dp[0].c.n);
        else { var k = polyKey(dp); if (!dens.some(function (d) { return d.k === k; })) dens.push({ k: k, e: f.d }); }
      }); });
    }
    scan(F.L); scan(F.R);
    return { numD: numD, dens: dens };
  }
  function denFactors(e) { return e.terms.length === 1 && e.terms[0].s === 1 ? e.terms[0].f.slice() : [B(e)]; }
  function multFor(d, ctx) {
    var dp = pCombine(exprPoly(d)), out = [];
    if (isConst(dp)) { var n = ctx.numD / dp[0].c.n; if (n > 1) out.push(N(n)); ctx.dens.forEach(function (x) { out = out.concat(denFactors(x.e)); }); return out; }
    var k = polyKey(dp);
    if (ctx.numD > 1) out.push(N(ctx.numD));
    ctx.dens.forEach(function (x) { if (x.k !== k) out = out.concat(denFactors(x.e)); });
    return out;
  }
  function isOneF(fs) { return fs.every(function (f) { return f.t === "n" && eq(f.v, 1); }); }
  // one side with every term multiplied by M. opt.every: leave the terms without a fraction as they are;
  // opt.bad: the bracket with that number is expanded with only its first term multiplied
  function sideClear(side, ctx, opt) {
    var hasF = side.terms.some(function (t) { return t.f.some(function (f) { return f.t === "fr"; }); }), out = [];
    function bracketTerm(sg, mult, inner) {
      var id = ctx.nb++;
      if (opt.bad === id) inner.terms.forEach(function (it, j) { out.push(j ? T(sg * it.s, it.f) : T(sg * it.s, canon(mult.concat(it.f)))); });
      else out.push(T(sg, canon(mult).concat([B(inner)])));
    }
    if (!hasF) {
      if (opt.every) return SUM(side.terms.slice());
      if (side.terms.length === 1) out.push(T(side.terms[0].s, canon(side.terms[0].f.concat(ctx.mF))));
      else bracketTerm(1, ctx.mF, side);
      return SUM(out);
    }
    var left = false;
    side.terms.forEach(function (t) {
      var fr = t.f.filter(function (f) { return f.t === "fr"; })[0];
      if (!fr) {
        if (opt.every && !left) { left = true; out.push(t); return; }
        out.push(T(t.s, canon(t.f.concat(ctx.mF)))); return;
      }
      var rest = t.f.filter(function (f) { return f !== fr; }), mult = multFor(fr.d, ctx).concat(rest), n = fr.n;
      if (n.terms.length === 1) out.push(T(t.s * n.terms[0].s, canon(n.terms[0].f.concat(mult))));
      else if (isOneF(mult)) n.terms.forEach(function (nt) { out.push(T(t.s * nt.s, nt.f)); });
      else bracketTerm(t.s, mult, n);
    });
    return SUM(out);
  }
  function clearOf(F) {
    var di = denInfo(F);
    if (di.numD === 1 && !di.dens.length) return null;
    var mF = (di.numD > 1 ? [N(di.numD)] : []);
    di.dens.forEach(function (x) { mF = mF.concat(denFactors(x.e)); });
    var mExpr = SUM([T(1, canon(mF))]), mStr = sumStr(mExpr);
    function ctx() { return { numD: di.numD, dens: di.dens, mF: mF, nb: 0 }; }
    function run(opt, sideOpt) {
      var c = ctx();
      return { L: sideClear(F.L, c, sideOpt === "R" ? {} : opt), R: sideClear(F.R, c, sideOpt === "L" ? {} : opt), nb: c.nb };
    }
    var right = run({}), wrongs = [];
    // a whole side, or a term, with no fraction left unmultiplied
    ["L", "R"].forEach(function (k) {
      var side = F[k], fr = side.terms.some(function (t) { return t.f.some(function (f) { return f.t === "fr"; }); });
      if (!fr || side.terms.some(function (t) { return !t.f.some(function (f) { return f.t === "fr"; }); })) {
        var w = run({ every: true }, k);
        wrongs.push({ eq: { L: w.L, R: w.R }, trap: "every" });
      }
    });
    // a bracket with only its first term multiplied
    for (var b = 0; b < right.nb; b++) { var w2 = run({ bad: b }); wrongs.push({ eq: { L: w2.L, R: w2.R }, trap: "bracket" }); }
    // one fraction on each side, each top multiplied by its own bottom
    function single(side) { return side.terms.length === 1 && side.terms[0].f.length === 1 && side.terms[0].f[0].t === "fr" ? side.terms[0] : null; }
    var sl = single(F.L), sr = single(F.R);
    if (sl && sr) {
      var cr = function (t) { var fr = t.f[0], nf = fr.n.terms.length === 1 ? fr.n.terms[0].f : [B(fr.n)]; return SUM([T(t.s * (fr.n.terms.length === 1 ? fr.n.terms[0].s : 1), canon(denFactors(fr.d).concat(nf)))]); };
      wrongs.push({ eq: { L: cr(sl), R: cr(sr) }, trap: "cross" });
    }
    // a letter cancelled from one term on the top instead of multiplying
    ["L", "R"].forEach(function (k) {
      F[k].terms.forEach(function (t, ti) {
        var fr = t.f.length === 1 && t.f[0].t === "fr" ? t.f[0] : null;
        if (!fr || fr.n.terms.length < 2 || fr.d.terms.length !== 1 || fr.d.terms[0].f.length !== 1 || fr.d.terms[0].f[0].t !== "v") return;
        var x = fr.d.terms[0].f[0].x, hit = fr.n.terms.filter(function (nt) { return nt.f.some(function (f) { return f.t === "v" && f.x === x && f.p === 1; }); });
        if (hit.length !== 1) return;
        var newN = fr.n.terms.map(function (nt) {
          if (nt !== hit[0]) return nt;
          var f2 = nt.f.slice(), j = -1;
          f2.forEach(function (f, i) { if (j < 0 && f.t === "v" && f.x === x) j = i; });
          f2.splice(j, 1);
          return T(nt.s, f2.length ? f2 : [N(1)]);
        });
        var side = SUM([]); F[k].terms.forEach(function (tt, j) { if (j === ti) newN.forEach(function (nt) { side.terms.push(T(tt.s * nt.s, nt.f)); }); else side.terms.push(tt); });
        var E = { L: F.L, R: F.R }; E[k] = side;
        wrongs.push({ eq: clone(E), trap: "cancel" });
      });
    });
    return { eq: { L: right.L, R: right.R }, mStr: mStr, wrongs: wrongs };
  }

  // expanding, with one bracket wrong (only its first term multiplied)
  function expandSide(side, bad, ctr) {
    var out = [];
    side.terms.forEach(function (t) {
      var bi = -1;
      t.f.forEach(function (f, i) { if (f.t === "b") { if (ctr.n === bad && bi < 0) bi = i; ctr.n++; } });
      if (bi < 0) { out = out.concat(termPoly(t)); return; }
      var other = [mono(t.s)];
      t.f.forEach(function (f, i) { if (i !== bi) other = pMul(other, facPoly(f)); });
      var inner = exprPoly(t.f[bi].e);
      out = out.concat(pMul(other, [inner[0]])).concat(inner.slice(1));
    });
    return out;
  }
  function expandWrongs(E) {
    var wr = [], ctr = { n: 0 };
    expandSide(E.L, -1, ctr); expandSide(E.R, -1, ctr);
    for (var b = 0; b < ctr.n; b++) {
      var c = { n: 0 }, L = expandSide(E.L, b, c), R = expandSide(E.R, b, c);
      wr.push({ eq: { L: polyExpr(L), R: polyExpr(R) }, trap: "bracket" });
    }
    // k × k written as 2k
    var squared = sumAny(E.L, function (f) { return f.t === "v" && f.p > 1; }) || sumAny(E.R, function (f) { return f.t === "v" && f.p > 1; });
    if (!squared) {
      var sq = function (P) {
        var done = false;
        return P.map(function (m) {
          if (done) return m;
          for (var x in m.v) if (m.v[x] === 2) { var v = {}; for (var k in m.v) v[k] = m.v[k]; v[x] = 1; done = true; return mono(mul(m.c, 2), v); }
          return m;
        });
      };
      var L0 = exprPoly(E.L), R0 = exprPoly(E.R), L1 = sq(L0), R1 = sq(R0);
      if (polyKey(L0) !== polyKey(L1) || polyKey(R0) !== polyKey(R1)) wr.push({ eq: { L: polyExpr(L1), R: polyExpr(R1) }, trap: "square" });
    }
    return wr;
  }

  // the whole working for formula F with subject s
  function runSteps(F, s) {
    var steps = [], cur = F, cl = clearOf(F);
    if (cl) { steps.push({ kind: "clear", from: cur, to: cl.eq, note: "× `" + cl.mStr + "`", move: "Multiply every term on both sides by `" + cl.mStr + "`.", wrongs: cl.wrongs, m: cl.mStr }); cur = cl.eq; }
    if (hasBracket(cur.L) || hasBracket(cur.R)) {
      var ex = { L: polyExpr(exprPoly(cur.L)), R: polyExpr(exprPoly(cur.R)) };
      steps.push({ kind: "expand", from: cur, to: ex, note: "expand", move: "Expand the brackets.", wrongs: expandWrongs(cur) });
      cur = ex;
    }
    var Lp = exprPoly(cur.L), Rp = exprPoly(cur.R);
    var has = function (m) { return mHas(m, s); }, hasNot = function (m) { return !mHas(m, s); };
    var Ls = Lp.filter(has), Lo = Lp.filter(hasNot), Rs = Rp.filter(has), Ro = Rp.filter(hasNot);
    var S = Ls.concat(pNeg(Rs)), O = Lo.length || Rs.length ? tidyOrder(Ro.concat(pNeg(Lo))) : Ro;
    if (!S.length) return null;
    if (Lo.length || Rs.length) {
      var to = { L: polyExpr(S), R: polyExpr(O) }, wr = [];
      // a term moved without changing its sign
      Rs.forEach(function (m, i) { var S2 = S.slice(); S2[Ls.length + i] = m; wr.push({ eq: { L: polyExpr(S2), R: polyExpr(O) }, trap: "move" }); });
      Lo.forEach(function (m) { var O2 = tidyOrder(Ro.concat(pNeg(Lo).map(function (x) { return mKey(x) === mKey(m) ? m : x; }))); wr.push({ eq: { L: polyExpr(S), R: polyExpr(O2) }, trap: "move" }); });
      // dividing while the subject is still on both sides
      if (Ls.length === 1 && Rs.length) {
        var cm = mDivX(Ls[0], s), top = tidyOrder(Rp.concat(pNeg(Lo)));
        if (!mHas(cm, s)) {
          var ca = mono(absQ(cm.c), cm.v), R2 = isConst([ca]) && eq(ca.c, 1) ? polyExpr(top) : SUM([T(cm.c.n < 0 ? -1 : 1, [FR(polyExpr(top), polyExpr([ca]))])]);
          wr.push({ eq: { L: justX(s), R: R2 }, trap: "early" });
        }
      }
      steps.push({ kind: "collect", from: cur, to: to, note: "`" + s + "` terms to LHS", move: "Move the `" + s + "` terms to the left and the rest to the right.", wrongs: wr });
      cur = to;
    }
    // make the subject one term
    var family = S.length === 1 ? "one" : S.every(function (m) { return mOnly(m, s); }) ? "num" : "let";
    var Oc = tidyOrder(pCombine(O)), oChanged = Oc.length !== O.length, lhs, coef, fw = [];
    if (S.length > 1) {
      if (family === "num") {
        var c = S.reduce(function (a, m) { return add(a, m.c); }, Q(0));
        if (isZero(c)) return null;
        lhs = polyExpr([mono(c, mkv(s))]); coef = { num: c };
        var restSum = S.slice(1).reduce(function (a, m) { return add(a, m.c); }, Q(0));
        fw.push({ c: sub(S[0].c, restSum) }, { c: neg(c) });
        fw = fw.filter(function (w) { return !isZero(w.c) && !eq(w.c, c); }).map(function (w) { return { eq: { L: polyExpr([mono(w.c, mkv(s))]), R: polyExpr(Oc) }, trap: "combine" }; });
      } else {
        var E = pCombine(S.map(function (m) { return mDivX(m, s); }));
        if (E.length < 2 || E.some(function (m) { return mHas(m, s); })) return null;
        lhs = SUM([T(1, [V(s), B(polyExpr(E))])]); coef = { poly: E };
        var take = function (E2) { return E2.length === 1 ? polyExpr([mMul(E2[0], mono(1, mkv(s)))]) : SUM([T(1, [V(s), B(polyExpr(E2))])]); };
        var lone = S.filter(function (m) { return mOnly(m, s) && eq(absQ(m.c), 1); })[0];
        if (lone) { var E1 = pCombine(S.filter(function (m) { return m !== lone; }).map(function (m) { return mDivX(m, s); })); fw.push({ eq: { L: take(E1), R: polyExpr(Oc) }, trap: "one" }); }
        var Ef = E.slice(); Ef[Ef.length - 1] = mono(neg(Ef[Ef.length - 1].c), Ef[Ef.length - 1].v);
        fw.push({ eq: { L: take(Ef), R: polyExpr(Oc) }, trap: "factor" });
        var Ek = E.slice(); Ek[Ek.length - 1] = mMul(Ek[Ek.length - 1], mono(1, mkv(s)));
        fw.push({ eq: { L: take(Ek), R: polyExpr(Oc) }, trap: "factor" });
      }
    } else {
      lhs = polyExpr(S);
      coef = mOnly(S[0], s) ? { num: S[0].c } : { poly: [mDivX(S[0], s)] };
      if (coef.poly && mHas(coef.poly[0], s)) return null;
    }
    if (oChanged) {
      // like terms on the right combined with a sign slip
      for (var i = 0; i < O.length; i++) for (var j = i + 1; j < O.length; j++) {
        if (mKey(O[i]) !== mKey(O[j]) || fw.some(function (w) { return w.trap === "combine" && w.o; })) continue;
        var O3 = O.slice(); O3[j] = mono(neg(O[j].c), O[j].v);
        var Oc3 = tidyOrder(pCombine(O3));
        if (Oc3.length) fw.push({ eq: { L: lhs, R: polyExpr(Oc3) }, trap: "combine", o: true });
      }
    }
    if (S.length > 1 || oChanged) {
      var fnote = S.length > 1 ? (family === "num" ? "combine" : "take out `" + s + "`") : "combine";
      var fmove = S.length > 1 ? (family === "num" ? "Combine the coefficients of `" + s + "`." : "Factorize `" + s + "` out as a common factor.") : "";
      if (oChanged) fmove += (fmove ? " " : "") + "Combine the like terms on the right.";
      var to2 = { L: lhs, R: polyExpr(Oc) };
      steps.push({ kind: "factor", from: cur, to: to2, note: fnote, move: fmove, wrongs: fw });
      cur = to2;
    }
    // divide
    var ans, flip = false;
    if (coef.num) {
      var cn = coef.num;
      if (eq(cn, 1)) ans = { top: Oc, bot: null };
      else {
        var top0 = cn.n < 0 ? pNeg(Oc) : Oc.slice(), d = Math.abs(cn.n), g = d;
        if (cn.d !== 1) return null;
        top0.forEach(function (m) { g = m.c.d === 1 ? gcd(g, m.c.n) : 1; });
        var top1 = tidyOrder(pScale(top0, Q(1, g))), d1 = d / g;
        flip = cn.n < 0;
        ans = { top: top1, bot: d1 === 1 ? null : [mono(d1)] };
        var R3 = ans.bot ? fracOf(top1, ans.bot) : polyExpr(top1), dw = [];
        if (!flip && Oc.length > 1) {
          // only one term divided
          [0, Oc.length - 1].forEach(function (k) {
            var terms = Oc.map(function (m, i) {
              if (i !== k) return monoTerm(m);
              var r = div(m.c, cn);
              if (isInt(r)) return monoTerm(mono(r, m.v));
              return T(m.c.n < 0 ? -1 : 1, [FR(polyExpr([mono(absQ(m.c), m.v)]), polyExpr([mono(d)]))]);
            });
            dw.push({ eq: { L: justX(s), R: SUM(terms) }, trap: "part" });
          });
        }
        if (flip) { var tn = tidyOrder(pScale(Oc, Q(1, g))); dw.push({ eq: { L: justX(s), R: ans.bot ? fracOf(tn, ans.bot) : polyExpr(tn) }, trap: "neg" }); }
        dw.push({ eq: { L: justX(s), R: SUM([T(1, [FR(polyExpr([mono(cn)]), polyExpr(Oc))])]) }, trap: "inv" });
        dw.push({ eq: { L: justX(s), R: polyExpr(Oc.concat([mono(neg(cn))])) }, trap: "minus" });
        steps.push({ kind: "divide", from: cur, to: { L: justX(s), R: R3 }, note: "÷ `" + (cn.n < 0 ? "(" + ns(cn.n) + ")" : ns(cn.n)) + "`",
          move: cn.n < 0 ? "Divide both sides by `" + ns(cn.n) + "`.<br>Dividing by a negative number changes every sign on the other side." : "Divide both sides by `" + ns(cn.n) + "`.", wrongs: dw });
        cur = steps[steps.length - 1].to;
      }
    } else {
      var Ep = coef.poly, R4 = fracOf(Oc, Ep), pw = [], estr = polyStr(Ep), ewrap = Ep.length > 1 ? "(" + estr + ")" : estr;
      if (Ep.length > 1) pw.push({ eq: { L: justX(s), R: SUM([T(1, [FR(polyExpr(Oc), polyExpr([Ep[0]]))])].concat(Ep.slice(1).map(monoTerm))) }, trap: "bottom" });
      pw.push({ eq: { L: justX(s), R: fracOf(Ep, Oc) }, trap: "inv" });
      pw.push({ eq: { L: justX(s), R: polyExpr(Oc.concat(pNeg(Ep))) }, trap: "minus" });
      ans = { top: Oc, bot: Ep };
      steps.push({ kind: "divide", from: cur, to: { L: justX(s), R: R4 }, note: "÷ `" + ewrap + "`", move: "Divide both sides by `" + ewrap + "`.", wrongs: pw });
      cur = steps[steps.length - 1].to;
    }
    // tidy: every term on the top negative, over a bracket
    var tidy = false;
    if (ans.bot && !isConst(ans.bot) && ans.top.every(function (m) { return m.c.n < 0; })) {
      var t2 = tidyOrder(pNeg(ans.top)), b2 = tidyOrder(pNeg(ans.bot)), bf = ans.bot.slice();
      bf[0] = mono(neg(bf[0].c), bf[0].v);
      var tw = [{ eq: { L: justX(s), R: fracOf(t2, ans.bot) }, trap: "tidy" }, { eq: { L: justX(s), R: fracOf(ans.top, b2) }, trap: "tidy" }, { eq: { L: justX(s), R: fracOf(t2, tidyOrder(bf)) }, trap: "tidy" }];
      ans = { top: t2, bot: b2 }; tidy = true;
      var to3 = { L: justX(s), R: fracOf(t2, b2) };
      steps.push({ kind: "tidy", from: cur, to: to3, note: "top and bottom × `(−1)`", move: "Every term on the top has a minus sign.<br>Change every sign on the top and on the bottom.", wrongs: tw });
      cur = to3;
    }
    return { steps: steps, family: family, answer: ans, flip: flip, tidy: tidy, Lp: Lp, Rp: Rp, final: cur };
  }
  function mkv(x) { var v = {}; v[x] = 1; return v; }

  /* ---------- Wrong moves (names used on My progress; tips shown only there) ---------- */
  var TRAPS = {
    every:   { name: "Not multiplying every term", tip: "Multiply every term on both sides, including the terms with no fraction. `[[3/h]] − [[1/k]] = 2` times `hk` gives `3k − h = 2hk`." },
    bracket: { name: "Multiplying only the first term in a bracket", tip: "Multiply every term inside the bracket. `8(b − 1) = 8b − 8`, not `8b − 1`." },
    cross:   { name: "Cross-multiplying the wrong way", tip: "Each numerator is multiplied by the other denominator. `[[5/h + k]] = [[k/h − 3]]` gives `5(h − 3) = k(h + k)`." },
    cancel:  { name: "Cancelling a letter from one term of the numerator", tip: "You may cancel only a factor of the whole numerator. In `[[3x − y/y]]`, `y` is in one term only, so multiply both sides by `y`." },
    square:  { name: "Writing k × k as 2k", tip: "`k × k = k²`. So `k(h + k) = hk + k²`." },
    move:    { name: "Moving a term without changing its sign", tip: "A term changes sign when it crosses to the other side. `3a + b = 8b − 8` gives `3a = 8b − 8 − b`." },
    early:   { name: "Dividing while the subject is still on both sides", tip: "First move every term with the subject to the left. `ky = 3x − y` gives `ky + y = 3x`." },
    combine: { name: "Combining like terms wrongly", tip: "Combine the coefficients, keeping their signs. `5b − 8b = −3b` and `8b − b = 7b`." },
    one:     { name: "Losing the 1 when factorizing out the subject", tip: "`y` is `1 × y`, so factorizing `y` out of `ky + y` leaves `k + 1`: `y(k + 1)`." },
    factor:  { name: "Factorizing out the subject wrongly", tip: "Divide each subject term by the subject and keep its sign. `Ax − 4Cx = x(A − 4C)`." },
    part:    { name: "Dividing only one term", tip: "Divide every term on the other side. `3a = 7b − 8` gives `a = [[7b − 8/3]]`." },
    bottom:  { name: "Dividing by only part of the bracket", tip: "Divide by the whole bracket. `y(k + 1) = 3x` gives `y = [[3x/k + 1]]`." },
    neg:     { name: "Losing the minus sign when dividing", tip: "Dividing by a negative number changes every sign. `−3a = 5b − 4` gives `a = [[4 − 5b/3]]`." },
    inv:     { name: "Dividing in the wrong order", tip: "Divide the other side by what multiplies the subject. `3a = 7b − 8` gives `a = [[7b − 8/3]]`." },
    minus:   { name: "Subtracting instead of dividing", tip: "`3a` means `3 × a`, so divide both sides by `3`. Do not subtract `3`." },
    tidy:    { name: "Changing signs in only the numerator or denominator", tip: "Change every sign in both the numerator and denominator. `[[−C/A − 3B]] = [[C/3B − A]]`." },
    change:  { name: "Working out the change wrongly", tip: "Write the answer as `n = [[7/2]] − [[5/2]]m`. If `m` increases by `2`, `n` changes by `−[[5/2]] × 2 = −5`." }
  };

  var KINDS = { one: "Subject in one term", num: "Subject in two terms, numbers in front", let: "Subject in two terms, letters in front" };
  var KIND_ORDER = ["one", "num", "let"];
  var STEP_KINDS = { clear: "Clear the fractions", expand: "Expand the brackets", collect: "Collect the subject terms", factor: "Combine or factorize the subject", divide: "Divide" };
  var STEP_ORDER = ["clear", "expand", "collect", "factor", "divide"];
  function stepKind(k) { return k === "tidy" ? "divide" : k; }

  /* ---------- The 13 question forms (the paper's own numbers and letters) ---------- */
  // t: the formula, with #1, #2, … for numbers and @s (the subject), @1, @2, … for the other letters.
  // P: each number as [paper's value, lowest, highest] for twins (a 1 stays 1). lt: the letters twins use.
  var FORMS = {
    "2012": { paper: "2012 Q2", t: "[[#1@s + @1 / #2]] = @1 − #3", P: { 1: [3, 2, 9], 2: [8, 2, 9], 3: [1] }, L: { s: "a", o: ["b"] }, lt: "low2" },
    "2013": { paper: "2013 Q2", t: "[[#1 / @1]] − [[#2 / @s]] = #3", P: { 1: [3, 2, 9], 2: [1], 3: [2, 2, 9] }, L: { s: "k", o: ["h"] }, lt: "low2", recip: true },
    "2014": { paper: "2014 Q5", t: "#1(#2@1 + @s) = @1 + #3", P: { 1: [2, 2, 5], 2: [3, 2, 9], 3: [7, 2, 12], 4: [2, 2, 12] }, L: { s: "n", o: ["m"] }, lt: "low2", consider: true, b: true },
    "2015": { paper: "2015 Q2", t: "[[#1@1 + #2@s − #3 / @s]] = #4", P: { 1: [4, 2, 9], 2: [5, 2, 9], 3: [7, 2, 12], 4: [8, 2, 12] }, L: { s: "b", o: ["a"] }, lt: "low2" },
    "2016": { paper: "2016 Q2", t: "@1@s = (#1@s + @2)@3", P: { 1: [4, 2, 9] }, L: { s: "x", o: ["A", "B", "C"] }, lt: "cap" },
    "2017": { paper: "2017 Q1", t: "@1 = [[#1@2 − @s / @s]]", P: { 1: [3, 2, 9] }, L: { s: "y", o: ["k", "x"] }, lt: "low3" },
    "2018": { paper: "2018 Q1", t: "[[@1 + #1 / #2]] = [[@s + #3 / #4]]", P: { 1: [4, 2, 12], 2: [3, 2, 9], 3: [1], 4: [2, 2, 9] }, L: { s: "b", o: ["a"] }, lt: "low2" },
    "2019": { paper: "2019 Q1", t: "#1(@s + #2@1) = #3@s + #4", P: { 1: [9, 2, 12], 2: [6, 2, 9], 3: [7, 2, 12], 4: [8, 2, 20] }, L: { s: "h", o: ["k"] }, lt: "low2" },
    "2021": { paper: "2021 Q2", t: "[[#1 − #2@s / @1]] = #3", P: { 1: [4, 2, 12], 2: [3, 2, 9], 3: [5, 2, 9] }, L: { s: "a", o: ["b"] }, lt: "low2" },
    "2023": { paper: "2023 Q1", t: "[[#1 / @s + @1]] = [[@1 / @s − #2]]", P: { 1: [5, 2, 9], 2: [3, 2, 9] }, L: { s: "h", o: ["k"] }, lt: "low2" },
    "2024": { paper: "2024 Q2", t: "[[@1@s + @3 / @2]] = #1@s", P: { 1: [3, 2, 9] }, L: { s: "x", o: ["A", "B", "C"] }, lt: "cap" },
    "2026": { paper: "2026 Q1", t: "[[@s / #1]] − #2 = [[#3@s − @1 / #4]]", P: { 1: [2, 2, 9], 2: [1], 3: [5, 2, 9], 4: [3, 2, 9] }, L: { s: "m", o: ["n"] }, lt: "low2" },
    "Mock": { paper: "Mock 1 Q1", t: "[[#1@s + #2 / @1]] = #3@s − #4", P: { 1: [2, 2, 9], 2: [5, 2, 12], 3: [3, 2, 9], 4: [1] }, L: { s: "p", o: ["q"] }, lt: "low2" }
  };
  // the paper's answers, checked by tools/check_core.js ((b) for 2014: the change in n)
  var KEYS = {
    "2012": ["7b − 8", "3"], "2013": ["h", "3 − 2h"], "2014": ["7 − 5m", "2", "−5"], "2015": ["4a − 7", "3"], "2016": ["BC", "A − 4C"],
    "2017": ["3x", "k + 1"], "2018": ["2a + 5", "3"], "2019": ["4 − 27k", ""], "2021": ["4 − 5b", "3"], "2023": ["15 + k²", "5 − k"],
    "2024": ["C", "3B − A"], "2026": ["2n − 6", "7"], "Mock": ["q + 5", "3q − 2"]
  };
  var REAL_ORDER = ["2026", "2024", "2023", "2021", "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012", "Mock"];

  function fillT(t, nums, L) {
    return t.replace(/@s/g, L.s).replace(/@(\d)/g, function (a, i) { return L.o[+i - 1]; }).replace(/#(\d)/g, function (a, i) { return String(nums[+i]); });
  }
  function realNums(f) { var n = {}; for (var k in f.P) n[k] = f.P[k][0]; return n; }

  /* ---------- Building a question ---------- */
  // test values for the other letters, each with the subject the right answer gives there
  function ansVal(ans, vals) { var t = evalE(polyExpr(ans.top), vals); if (!ans.bot) return t; var b = evalE(polyExpr(ans.bot), vals); return isZero(b) ? null : div(t, b); }
  function makePts(F, s, others, ans) {
    var pts = [];
    for (var tries = 0; tries < 400 && pts.length < 4; tries++) {
      var vals = {};
      others.forEach(function (x) { vals[x] = Q(ri(2, 11) * (Math.random() < 0.2 ? -1 : 1)); });
      var sv = ansVal(ans, vals); if (!sv || isZero(sv)) continue;
      var v2 = {}; for (var k in vals) v2[k] = vals[k]; v2[s] = sv;
      try { if (!eq(evalE(F.L, v2), evalE(F.R, v2))) throw new Error("answer does not fit"); } catch (e) { if (/fit/.test(e.message)) throw e; continue; }
      if (pts.some(function (p) { return others.every(function (x) { return eq(p.vals[x], vals[x]); }); })) continue;
      pts.push({ vals: vals, s: sv });
    }
    return pts.length === 4 ? pts : null;
  }
  function sameS(E, it) { return it.pts.every(function (p) { var v = impliedS(E, it.s, p.vals); return v && eq(v, p.s); }); }
  function sameAs(E1, E2, it) {
    return it.pts.every(function (p) { var a = impliedS(E1, it.s, p.vals), b = impliedS(E2, it.s, p.vals); return a && b && eq(a, b); });
  }
  // the subject still on both sides of "subject = …"
  function stillBoth(E, s) { return E.L.terms.length === 1 && sumStr(E.L) === s && sumHas(E.R, s); }
  function slips(E) {
    var refs = [];
    function walk(e, path) {
      e.terms.forEach(function (t, i) {
        if (!path.length || i > 0) refs.push(path.concat([i]));
        t.f.forEach(function (f, j) {
          if (f.t === "b") walk(f.e, path.concat([i, j, "e"]));
          if (f.t === "fr") { walk(f.n, path.concat([i, j, "n"])); walk(f.d, path.concat([i, j, "d"])); }
        });
      });
    }
    var out = [];
    ["L", "R"].forEach(function (side) {
      refs = []; walk(E[side], []);
      refs.forEach(function (path) {
        var c = clone(E), e = c[side];
        for (var k = 0; k < path.length - 1; k += 3) e = e.terms[path[k]].f[path[k + 1]][path[k + 2]];
        var t = e.terms[path[path.length - 1]];
        if (t.f.length === 1 && t.f[0].t === "n" && t.f[0].v.n === 0) return;
        t.s = -t.s;
        out.push({ eq: c, trap: null });
      });
    });
    return shuffle(out);
  }
  function optsFor(step, it) {
    var right = { ok: true, eq: step.to, key: eqStr(step.to) }, opts = [right], seen = {};
    seen[right.key] = 1;
    function tryAdd(w) {
      if (opts.length >= 4) return;
      var k = eqStr(w.eq); if (seen[k]) return;
      if (w.trap === "early") { if (!stillBoth(w.eq, it.s)) return; }
      else if (sameS(w.eq, it)) return;
      seen[k] = 1; opts.push({ ok: false, eq: w.eq, key: k, trap: w.trap });
    }
    shuffle(step.wrongs).forEach(tryAdd);
    slips(step.to).forEach(tryAdd);
    opts.forEach(function (o) { o.html = mh(o.key); });
    return opts;
  }
  // part (b) of 2014: the change in n when m goes up by a number
  function changeOf(it, inc) {
    var o = it.others[0], top = it.answer.top, bot = it.answer.bot ? it.answer.bot[0].c : Q(1);
    var ct = top.filter(function (m) { return mOnly(m, o); }).reduce(function (a, m) { return add(a, m.c); }, Q(0));
    var coefv = div(ct, bot), ch = mul(coefv, inc);
    return { top: ct, coef: coefv, change: ch, inc: inc, bot: bot };
  }
  function changeText(v, s) { var x = q(v); return x.n < 0 ? "`" + s + "` decreases by `" + num(absQ(x)) + "`" : x.n > 0 ? "`" + s + "` increases by `" + num(x) + "`" : "`" + s + "` does not change"; }
  function changeStep(it, inc) {
    var c = changeOf(it, inc), s = it.s, o = it.others[0], opts = [{ ok: true, v: c.change, key: dec(c.change), trap: null }], seen = {};
    seen[dec(c.change)] = 1;
    [neg(c.change), mul(c.top, inc), c.coef, neg(mul(c.top, inc)), add(c.change, c.change), Q(inc), neg(c.coef)].forEach(function (v) {
      if (opts.length >= 4 || isZero(v) || seen[dec(v)]) return;
      seen[dec(v)] = 1; opts.push({ ok: false, v: v, key: dec(v), trap: "change" });
    });
    opts.forEach(function (x) { x.html = mt(changeText(x.v, s)); });
    var line = polyExpr(tidyOrder(pScale(it.answer.top, div(1, c.bot))));
    return { kind: "change", from: it.steps[it.steps.length - 1].to, inc: inc, change: c.change, opts: opts, info: c, split: line,
      ask: "If the value of `" + o + "` is increased by `" + inc + "`, write down the change in the value of `" + s + "`.",
      move: "Write the answer as `" + s + " = " + sumStr(line) + "`.<br>If `" + o + "` increases by `" + inc + "`, `" + s + "` changes by `" + num(c.coef) + " × " + inc + " = " + num(c.change) + "`." };
  }
  function stemOf(f, F, L, nums) {
    var fm = mh(eqStr(F)), s = mh(L.s);
    if (f.consider) return "Consider the formula <span class=\"qf\">" + fm + ".</span><span class=\"qpart\">(a) Make " + s + " the subject of the above formula.</span>" +
      "<span class=\"qpart\">(b) If the value of " + mh(L.o[0]) + " is increased by " + mh(String(nums[4])) + ", write down the change in the value of " + s + ".</span>";
    return "Make " + s + " the subject of the formula <span class=\"qf\">" + fm + ".</span>";
  }
  function plainKey(P) { return P ? polyStr(P) : ""; }

  // the working as rows [left, =, right, note], with { how } rows before each group of moves:
  // clear and expand, collect and make one term, divide and tidy
  function rowsOf(it) {
    var rows = [[sumStr(it.formula.L), "=", sumStr(it.formula.R), ""]], st = it.steps.filter(function (x) { return x.kind !== "change"; });
    var kinds = st.map(function (x) { return x.kind; }), has = function (k) { return kinds.indexOf(k) >= 0; }, s = it.s;
    var g1 = has("clear") ? (has("expand") ? "Clear the fractions, then expand:" : "Clear the fractions:") : "Expand the brackets:";
    var g2 = !has("factor") ? "Collect:" : it.family === "let" ? "Collect, then factorize `" + s + "` out:" : it.family === "num" ? "Collect, then combine the coefficients:" : "Collect, then combine like terms:";
    if (!has("collect")) g2 = it.family === "let" ? "Factorize `" + s + "` out:" : "Combine like terms:";
    var g3 = has("tidy") ? "Divide, then tidy the signs:" : "Divide:";
    var done = {};
    st.forEach(function (x) {
      var g = x.kind === "clear" || x.kind === "expand" ? g1 : x.kind === "collect" || x.kind === "factor" ? g2 : g3;
      if (!done[g]) { done[g] = 1; rows.push({ how: g }); }
      rows.push([sumStr(x.to.L), "=", sumStr(x.to.R), x.note]);
    });
    return rows;
  }
  // the universal start in short, as this question used it
  function shortStart(it) {
    var w = { clear: "clear the fractions", expand: "expand", collect: "collect", factor: it.family === "let" ? "factorize `" + it.s + "` out" : it.family === "num" ? "combine the coefficients" : "combine", divide: "divide", tidy: "tidy the signs" };
    var a = it.steps.filter(function (x) { return x.kind !== "change"; }).map(function (x) { return w[x.kind]; }).join(", ");
    return a.charAt(0).toUpperCase() + a.slice(1) + ".";
  }
  function solutionOf(it) {
    var out = [];
    if (it.b) out.push({ part: "(a)" });
    out.push({ eqs: rowsOf(it) });
    if (it.b) {
      var c = it.b.info, o = it.others[0], s = it.s;
      out.push({ part: "(b)" });
      out.push({ p: ["From (a), `" + s + " = " + sumStr(it.b.split) + "`.", "If `" + o + "` increases by `" + it.b.inc + "`,", "`" + s + "` changes by `" + num(c.coef) + " × " + it.b.inc + " = " + num(c.change) + "`.", "So " + changeText(c.change, s) + "."] });
    }
    return out;
  }
  // numbers for the check: small whole numbers (avoiding 0 and 1) for the other letters that give a clean subject
  function checkOf(it) {
    var others = it.others, best = null;
    function tryVals(vals) {
      var sv = ansVal(it.answer, vals); if (!sv || !terminates(sv) || sv.d > 8 || isZero(sv) || Math.abs(val(sv)) > 60) return;
      var v2 = {}; for (var k in vals) v2[k] = vals[k]; v2[it.s] = sv;
      try {
        var l = evalE(it.formula.L, v2), r = evalE(it.formula.R, v2);
        if (!eq(l, r) || !terminates(l) || l.d > 100) return;
        var score = Math.abs(val(sv)) + (isInt(sv) ? 0 : 25) + Math.abs(val(l)) / 4 + others.reduce(function (a, x) { return a + Math.abs(vals[x].n); }, 0) + (isInt(l) ? 0 : 5) + (isZero(l) ? 4 : 0);
        if (!best || score < best.score) best = { vals: vals, s: sv, side: l, score: score };
      } catch (e) { }
    }
    var R = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    if (others.length === 1) R.forEach(function (a) { var v = {}; v[others[0]] = Q(a); tryVals(v); });
    else if (others.length === 2) R.forEach(function (a) { R.forEach(function (b) { var v = {}; v[others[0]] = Q(a); v[others[1]] = Q(b); tryVals(v); }); });
    else R.forEach(function (a) { R.forEach(function (b) { R.slice(0, 6).forEach(function (c) { var v = {}; v[others[0]] = Q(a); v[others[1]] = Q(b); v[others[2]] = Q(c); tryVals(v); }); }); });
    if (!best) return null;
    var list = others.map(function (x) { return "`" + x + " = " + ns(best.vals[x].n) + "`"; });
    var take = list.length === 1 ? list[0] : list.slice(0, -1).join(", ") + " and " + list[list.length - 1];
    return "Check on the calculator: substitute " + take + ". The answer gives `" + it.s + " = " + dec(best.s) + "`. Substitute these into both sides of the formula: both give `" + dec(best.side) + "`.";
  }
  // optional routes, behind "Show a faster route"
  function fasterOf(it, run, f, nums) {
    var out = [], s = it.s;
    // keep the subject on the side where it stays positive, so no sign changes
    if (run.flip || run.tidy) {
      var Lp = run.Lp, Rp = run.Rp, has = function (m) { return mHas(m, s); }, hasNot = function (m) { return !mHas(m, s); };
      var S2 = Rp.filter(has).concat(pNeg(Lp.filter(has))), O2 = tidyOrder(pCombine(Lp.filter(hasNot).concat(pNeg(Rp.filter(hasNot)))));
      var side, top, bot;
      if (S2.every(function (m) { return mOnly(m, s); })) {
        var c = S2.reduce(function (a, m) { return add(a, m.c); }, Q(0));
        if (c.n > 0 && c.d === 1) { side = polyExpr([mono(c, mkv(s))]); var g = c.n; O2.forEach(function (m) { g = m.c.d === 1 ? gcd(g, m.c.n) : 1; }); top = pScale(O2, Q(1, g)); bot = c.n / g === 1 ? null : [mono(c.n / g)]; }
      } else {
        var E = pCombine(S2.map(function (m) { return mDivX(m, s); }));
        side = SUM([T(1, [V(s), B(polyExpr(tidyOrder(E)))])]); top = O2; bot = tidyOrder(E);
      }
      if (side && O2.every(function (m) { return m.c.n > 0 || O2.length > 1; })) {
        var res = bot ? fracOf(tidyOrder(top), bot) : polyExpr(tidyOrder(top));
        out.push("Or move the `" + s + "` terms to the right, where they stay positive. This gives `" + polyStr(O2) + " = " + sumStr(side) + "`. So `" + s + " = " + sumStr(res) + "`, with no signs to change.");
      }
    }
    // 2013: the paper gets 1/k on its own, then turns both sides upside down
    if (f.recip) {
      var h = it.others[0], a = nums[1], c1 = nums[2], c3 = nums[3];
      var lhs = c1 === 1 ? "[[1/" + s + "]]" : "[[" + c1 + "/" + s + "]]";
      out.push("Or isolate `" + lhs + "` first. This gives `" + lhs + " = [[" + a + "/" + h + "]] − " + c3 + " = [[" + a + " − " + c3 + h + "/" + h + "]]`. Then take the reciprocal of both sides" + (c1 === 1 ? "" : " and multiply by `" + c1 + "`") + ". So `" + s + " = " + sumStr(it.steps[it.steps.length - 1].to.R) + "`.");
    }
    if (it.b) {
      var o = it.others[0], vals0 = {}, vals1 = {};
      vals0[o] = Q(0); vals1[o] = Q(it.b.inc);
      var n0 = ansVal(it.answer, vals0), n1 = ansVal(it.answer, vals1);
      out.push("For (b), you may also substitute `" + o + " = 0` and `" + o + " = " + it.b.inc + "` into the answer. This gives `" + s + " = " + num(n0) + "` and `" + s + " = " + num(n1) + "`. So `" + s + "` changes by `" + num(sub(n1, n0)) + "`.");
    }
    if (it.check) out.push(it.check);
    return out;
  }

  function signature(run) {
    var a = run.answer;
    return run.steps.map(function (st) { return st.kind; }).join(",") + "|" + run.family + "|" + a.top.length + "|" + (a.bot ? (isConst(a.bot) ? "n" : "p" + a.bot.length) : "-") + "|" + run.flip + "|" + run.tidy +
      "|" + a.top.map(function (m) { return m.c.n < 0 ? "-" : "+"; }).join("");
  }
  function build(key, nums, L, real) {
    var f = FORMS[key], F = parseEq(fillT(f.t, nums, L));
    if (!F) throw new Error("cannot read the formula of " + key);
    var run;
    try { run = runSteps(F, L.s); } catch (e) { return null; }
    if (!run) return null;
    var others = lettersOf(F.L, lettersOf(F.R, [])).filter(function (x) { return x !== L.s; });
    others = L.o.filter(function (x) { return others.indexOf(x) >= 0; });
    var it = {
      form: key, paper: f.paper, label: real ? f.paper : "Like DSE " + f.paper, real: !!real, s: L.s, others: others, letters: [L.s].concat(others),
      formula: F, family: run.family, kind: run.family, steps: run.steps, answer: run.answer, sig: signature(run), nums: nums, L: L
    };
    it.kindName = KINDS[it.kind];
    it.hasFrac = hasFrac(F.L) || hasFrac(F.R);
    it.pts = makePts(F, L.s, others, run.answer);
    if (!it.pts) return null;
    for (var i = 0; i < it.steps.length; i++) { it.steps[i].opts = optsFor(it.steps[i], it); if (it.steps[i].opts.length < 4) return null; }
    if (f.b) {
      it.b = changeStep(it, nums[4]);
      if (it.b.opts.length < 4 || !isInt(it.b.change) || isZero(it.b.change)) return null;
      it.steps.push(it.b);
    }
    it.stem = stemOf(f, F, L, nums);
    it.start = shortStart(it);
    it.answerText = "`" + it.s + " = " + sumStr(fracOrPoly(it.answer)) + "`";
    it.check = checkOf(it);
    it.solution = solutionOf(it);
    it.faster = fasterOf(it, run, f, nums);
    it.rows = rowsSpec(it);
    return it;
  }
  function fracOrPoly(a) { return a.bot ? fracOf(a.top, a.bot) : polyExpr(a.top); }

  /* ---------- Twins: the same form with new numbers and letters ---------- */
  var PAIRS = [["a", "b"], ["h", "k"], ["m", "n"], ["p", "q"], ["x", "y"], ["r", "s"], ["u", "v"], ["s", "t"], ["c", "d"], ["x", "z"], ["a", "c"], ["p", "r"]];
  var CAPS = [["A", "B", "C"], ["P", "R", "S"], ["L", "M", "N"], ["H", "K", "T"], ["D", "E", "F"], ["G", "H", "K"]];
  function twinLetters(f) {
    if (f.lt === "cap") return { s: pick(["x", "y", "z"]), o: pick(CAPS).slice() };
    if (f.lt === "low3") { var t = shuffle("abchkmnpqrstuvxyz".split("")).slice(0, 3); return { s: t[0], o: t.slice(1) }; }
    var p = shuffle(pick(PAIRS)); return { s: p[0], o: p.slice(1) };
  }
  function twinNums(f) { var n = {}; for (var k in f.P) { var p = f.P[k]; n[k] = p[0] === 1 ? 1 : ri(p[1], p[2]); } return n; }
  function bigNumbers(it) {
    var big = false;
    function chk(e) { sumAny(e, function (f) { if (f.t === "n" && (Math.abs(f.v.n) > 99 || f.v.d > 20)) big = true; return false; }); }
    it.steps.forEach(function (st) { if (st.to && st.to.L) { chk(st.to.L); chk(st.to.R); } });
    return big;
  }
  // a fraction with a number on the bottom must not cancel, as on the paper: (4x + 6)/2 would be written 2x + 3
  function fractionsCancel(F) {
    var bad = false;
    [F.L, F.R].forEach(function (e) {
      sumAny(e, function (f) {
        if (f.t !== "fr") return false;
        var d = pCombine(exprPoly(f.d)); if (!isConst(d)) return false;
        var g = d[0].c.n; exprPoly(f.n).forEach(function (m) { g = gcd(g, m.c.n); });
        if (g > 1) bad = true;
        return false;
      });
    });
    return bad;
  }
  var realCache = {};
  function real(key) {
    if (!realCache[key]) { var f = FORMS[key]; realCache[key] = build(key, realNums(f), { s: f.L.s, o: f.L.o.slice() }, true); }
    return realCache[key];
  }
  function twin(key) {
    var ref = real(key), f = FORMS[key];
    for (var t = 0; t < 4000; t++) {
      var nums = twinNums(f), L = twinLetters(f);
      if (JSON.stringify(nums) === JSON.stringify(ref.nums)) continue;
      var F = parseEq(fillT(f.t, nums, L));
      if (!F || fractionsCancel(F)) continue;
      var it = build(key, nums, L, false);
      if (!it || it.sig !== ref.sig || bigNumbers(it) || !it.check) continue;
      return it;
    }
    throw new Error("no twin found for " + key);
  }

  /* ---------- Stage 3: the rows a student fills, and checking them ---------- */
  // first: the line with no fractions (or with no brackets when there is no fraction); one: the subject as one
  // term; ans: subject = top / bottom; b: the change in part (b)
  function rowsSpec(it) {
    // two subject terms: one row before they become one term and one after (owner, 2026-11-29)
    var s = it.s, r = [{ t: "first", label: it.hasFrac ? "Clear the fractions" : "Expand the brackets" }];
    if (it.family === "one") r.push({ t: "one", label: "Put the `" + s + "` term on one side" });
    else r.push({ t: "col", label: "Collect the `" + s + "` terms on the left" },
      { t: "one", label: it.family === "let" ? "Factorize `" + s + "` out as a common factor" : "Combine the coefficients of `" + s + "`" });
    r.push({ t: "ans", label: "Answer" });
    if (it.b) r.push({ t: "b", label: "(b) Change in `" + it.s + "`" });
    return r;
  }
  // a student's typed line: the characters from the tray (digits, letters, + − ( ) ²)
  function typed(str) { return parseExpr(String(str || "").replace(/−/g, "-")); }
  function subjectSide(e, s) {
    // one term: a product holding the subject once, as a plain factor
    if (e.terms.length !== 1) return false;
    var f = e.terms[0].f, n = 0, ok = true;
    f.forEach(function (x) { if (x.t === "v" && x.x === s) { if (x.p === 1) n++; else ok = false; } else if (facHas(x, s)) ok = false; });
    return ok && n === 1;
  }
  // the wrong move a typed line matches: only moves made by the time that row is reached count
  var ROW_KINDS = { first: null, col: ["clear", "expand", "collect"], one: ["clear", "expand", "collect", "factor"], ans: null };
  function trapFor(E, it, rt) {
    var kinds = rt === "first" ? [it.hasFrac ? "clear" : "expand"] : ROW_KINDS[rt] || null;
    for (var i = 0; i < it.steps.length; i++) {
      var st = it.steps[i]; if (!st.opts || st.kind === "change" || (kinds && kinds.indexOf(st.kind) < 0)) continue;
      for (var j = 0; j < st.opts.length; j++) { var o = st.opts[j]; if (!o.ok && o.trap && o.trap !== "early" && sameAs(E, o.eq, it)) return o.trap; }
    }
    return null;
  }
  // vals: { l, r } or { t, b } or { n }; gives { st: "right" | "wrong" | "empty", trap }
  function checkRow(it, rt, vals) {
    var s = it.s;
    if (rt === "b") {
      if (!vals.n) return { st: "empty" };
      var v = parseQ(vals.n); if (!v) return { st: "wrong" };
      if (eq(v, it.b.change)) return { st: "right" };
      var o = it.b.opts.filter(function (x) { return !x.ok && eq(x.v, v); })[0];
      return { st: "wrong", trap: o ? o.trap : "change" };
    }
    if (rt === "ans") {
      if (!vals.t) return { st: "empty" };
      var tp = typed(vals.t), bt = vals.b ? typed(vals.b) : SUM([T(1, [N(1)])]);
      if (!tp || !bt || sumHas(tp, s) || sumHas(bt, s)) return { st: "wrong" };
      var E = { L: justX(s), R: SUM([T(1, [FR(tp, bt)])]) };
      if (sameS(E, it)) return { st: "right" };
      return { st: "wrong", trap: trapFor(E, it, rt) };
    }
    if (!vals.l || !vals.r) return { st: "empty" };
    var L = typed(vals.l), R = typed(vals.r);
    if (!L || !R) return { st: "wrong" };
    var E2 = { L: L, R: R };
    if (rt === "first" && !it.hasFrac && (hasBracket(L) || hasBracket(R))) return { st: "wrong", trap: null };
    if (rt === "col") {
      // the subject terms collected on one side, still two or more terms: the line before they become one term
      var cl = sumHas(L, s), cr = sumHas(R, s), cs = cl ? L : R;
      var plain = cs.terms.length > 1 && cs.terms.every(function (t) { return sumHas(SUM([t]), s) && !t.f.some(function (x) { return x.t === "b" || x.t === "fr"; }); });
      if (cl === cr || !plain) return { st: "wrong", trap: cl && cr ? null : trapFor(E2, it, rt) };
    }
    if (rt === "one") {
      var lh = sumHas(L, s), rh = sumHas(R, s);
      if (lh === rh || !subjectSide(lh ? L : R, s)) return { st: "wrong", trap: lh && rh ? null : trapFor(E2, it, rt) };
    }
    if (sameS(E2, it)) return { st: "right" };
    return { st: "wrong", trap: trapFor(E2, it, rt) };
  }
  // what the tray would type for an expression with no fractions
  function typeStr(e) { return sumStr(e).replace(/ /g, ""); }
  function rowAnswer(it, rt) {
    var st = it.steps;
    function find(k) { for (var i = 0; i < st.length; i++) if (st[i].kind === k) return st[i]; return null; }
    if (rt === "first") { var a = it.hasFrac ? find("clear") : find("expand"); return { l: typeStr(a.to.L), r: typeStr(a.to.R) }; }
    if (rt === "col") { var cc = find("collect").to; return { l: typeStr(cc.L), r: typeStr(cc.R) }; }
    if (rt === "one") {
      var b = find("factor") || find("collect");
      var line = b ? b.to : (find("expand") || find("clear")).to;
      return { l: typeStr(line.L), r: typeStr(line.R) };
    }
    if (rt === "ans") return { t: typeStr(polyExpr(it.answer.top)), b: it.answer.bot ? typeStr(polyExpr(it.answer.bot)) : "" };
    return { n: dec(it.b.change) };
  }
  // the tray's typed characters shown as maths: spaces round + and − between terms
  function typedMath(str) {
    var out = "", s = String(str || "");
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if ((c === "+" || c === "−") && i > 0 && s[i - 1] !== "(") out += " " + c + " ";
      else out += c;
    }
    return out;
  }

  /* ---------- Stage 1, One step: one line, pick the next ---------- */
  function oneStep(kind, key) {
    for (var n = 0; n < 60; n++) {
      var k = key && n < 30 ? key : pick(REAL_ORDER), it = Math.random() < 0.3 ? real(k) : twin(k);
      var cands = it.steps.filter(function (st) { return st.kind !== "change" && (!kind || stepKind(st.kind) === kind); });
      if (!cands.length) continue;
      var st = pick(cands), first = st === it.steps[0];
      return { kind: stepKind(st.kind), src: it, step: st, opts: st.opts, first: first,
        show: (first ? "Make " + mh(it.s) + " the subject of the formula:" : "Current line (make " + mh(it.s) + " the subject):") + "<span class=\"qdisp\">" + mh(eqStr(st.from)) + "</span>",
        prompt: "What is the next line?" };
    }
    throw new Error("no step of kind " + kind);
  }

  var api = {
    Q: Q, add: add, sub: sub, mul: mul, div: div, eq: eq, val: val, dec: dec, num: num, ns: ns, isInt: isInt, parseQ: parseQ,
    shuffle: shuffle, pick: pick, esc: esc, mh: mh, mt: mt,
    FORMS: FORMS, KEYS: KEYS, REAL_ORDER: REAL_ORDER, TRAPS: TRAPS, KINDS: KINDS, KIND_ORDER: KIND_ORDER, STEP_KINDS: STEP_KINDS, STEP_ORDER: STEP_ORDER,
    parseExpr: parseExpr, parseEq: parseEq, sumStr: sumStr, eqStr: eqStr, evalE: evalE, impliedS: impliedS, exprPoly: exprPoly, polyExpr: polyExpr, polyStr: polyStr,
    sameS: sameS, sameAs: sameAs, stillBoth: stillBoth, hasFrac: hasFrac, hasBracket: hasBracket, sumHas: sumHas, stepKind: stepKind, fracOrPoly: fracOrPoly,
    real: real, twin: twin, oneStep: oneStep, formKeys: REAL_ORDER.slice(), checkRow: checkRow, rowAnswer: rowAnswer, typedMath: typedMath, typed: typed
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CosCore = api;
})(this);
