/* Algebraic fractions trainer: the 10 linear-denominator HKDSE forms, their twins, the universal-start steps and their wrong moves.
   Every question is "Simplify a1/d1 ± a2/d2": two fractions with linear denominators d1 and d2.
   A question is represented structurally and the universal start runs one step at a time, so every line of working,
   every wrong choice, every check and every Stage 3 mark comes from exact rational and polynomial arithmetic.
   Maths strings use "−" for minus, "²" for squares and [[top/bottom]] for a stacked fraction; ‹ › shades parts in the demo.
   In prose, `...` marks maths (mt()). Works in the browser (window.AfCore) and in Node (tools/check_core.js). */
(function (root) {
  "use strict";

  /* ---------- Exact fractions ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }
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
  function powQ(a, p) { var r = Q(1); for (var i = 0; i < p; i++) r = mul(r, a); return r; }
  function ns(n) { return n < 0 ? "−" + Math.abs(n) : String(n); }
  function fracShow(a) {
    a = q(a);
    if (isInt(a)) return ns(a.n);
    return (a.n < 0 ? "−" : "") + "[[" + Math.abs(a.n) + "/" + a.d + "]]";
  }

  /* ---------- Random helpers ---------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  /* ---------- Maths to HTML ---------- */
  var HO = "‹", H1 = "«", H2 = "⟪", H3 = "⟬", HC = "›";   // colour-paired highlights in demo & step feedback
  var HL_CLS = { "‹": "sv", "«": "sv c1", "⟪": "sv c2", "⟬": "sv c3" };
  function stripHl(s) { return String(s).replace(/[‹«⟪⟬›]/g, ""); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function plainM(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (/[A-Za-z]/.test(c)) out += "<i>" + c + "</i>";
      else if (HL_CLS[c]) out += "<span class=\"" + HL_CLS[c] + "\">";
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
  function mt(s) { return String(s).split("`").map(function (p, i) { return i % 2 ? mh(p) : esc(p); }).join(""); }

  /* ---------- Expressions ---------- */
  // Expr { t: "sum", terms: [Term] }; Term { s: 1 | −1, f: [Factor] }; Factor: n | v | b | fr.
  function N(v) { return { t: "n", v: q(v) }; }
  function V(x, p) { return { t: "v", x: x, p: p || 1 }; }
  function B(e) { return { t: "b", e: e }; }
  function FR(n, d) { return { t: "fr", n: n, d: d }; }
  function T(s, f) { return { s: s < 0 ? -1 : 1, f: f }; }
  function SUM(terms) { return { t: "sum", terms: terms }; }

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
      if ("+−()²/".indexOf(c) >= 0) { out.push(c); i++; continue; }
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
        if (fac.t === "v") fac.p = 2;
        else if (fac.t === "n") fac.v = mul(fac.v, fac.v);
        else if (fac.t === "b") { f.push(fac); f.push(B(clone(fac.e))); continue; }
        else return null;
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

  function numStr(v) { v = q(v); return String(Math.abs(v.n)); }
  function termStr(t) {
    var out = "", f = t.f;
    f.forEach(function (x, i) {
      if (x.t === "n") {
        if (eq(x.v, 1) && f.length > 1) return;
        out += numStr(x.v);
      } else if (x.t === "v") {
        out += x.x + (x.p === 2 ? "²" : "");
      } else if (x.t === "b") {
        out += "(" + sumStr(x.e) + ")";
      } else {
        out += "[[" + sumStr(x.n) + "/" + sumStr(x.d) + "]]";
      }
    });
    return out || "1";
  }
  function sumStr(e, hl) {
    return e.terms.map(function (t, i) {
      var sg = i ? (t.s < 0 ? " − " : " + ") : (t.s < 0 ? "−" : "");
      var body = termStr(t);
      return hl && hl(t, i) ? sg + HO + body + HC : sg + body;
    }).join("");
  }
  function sumAny(e, test) {
    return e.terms.some(function (t) {
      return t.f.some(function (f) {
        return test(f) || (f.t === "b" && sumAny(f.e, test)) || (f.t === "fr" && (sumAny(f.n, test) || sumAny(f.d, test)));
      });
    });
  }
  function hasFrac(e) { return sumAny(e, function (f) { return f.t === "fr"; }); }
  function hasBracket(e) { return sumAny(e, function (f) { return f.t === "b"; }); }
  function lettersOf(e, out) {
    out = out || [];
    e.terms.forEach(function (t) {
      t.f.forEach(function (f) {
        if (f.t === "v" && out.indexOf(f.x) < 0) out.push(f.x);
        if (f.t === "b") lettersOf(f.e, out);
        if (f.t === "fr") { lettersOf(f.n, out); lettersOf(f.d, out); }
      });
    });
    return out;
  }

  /* ---------- Polynomials (used for numerator/denominator shape and combining) ---------- */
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
  function pCombine(A) {
    var out = [], at = {};
    A.forEach(function (m) {
      var k = mKey(m);
      if (at[k] === undefined) { at[k] = out.length; out.push(mono(m.c, m.v)); }
      else out[at[k]].c = add(out[at[k]].c, m.c);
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
    throw new Error("not a polynomial");
  }
  function polyKey(P) { return pCombine(P).map(function (m) { return mKey(m) + ":" + m.c.n + "/" + m.c.d; }).sort().join("|"); }
  function monoTerm(m) {
    var f = [], a = absQ(m.c), letters = Object.keys(m.v).sort();
    if (!eq(a, 1) || !letters.length) f.push(N(a));
    letters.forEach(function (x) { f.push(V(x, m.v[x])); });
    return T(m.c.n < 0 ? -1 : 1, f);
  }
  function polyExpr(P) { return SUM(P.length ? P.map(monoTerm) : [T(1, [N(0)])]); }
  function tidyOrder(P) {
    var o = P.filter(function (m) { return Object.keys(m.v).length; }).concat(P.filter(function (m) { return !Object.keys(m.v).length; }));
    o.sort(function (a, b) {
      var da = 0, db = 0, k;
      for (k in a.v) da += a.v[k];
      for (k in b.v) db += b.v[k];
      return db - da;
    });
    if (o.length === 2 && o[0].c.n < 0 && o[1].c.n > 0) return [o[1], o[0]];
    return o;
  }

  /* ---------- Exact evaluation at rational/integer test points ---------- */
  function evalE(e, vals) { var s = Q(0); e.terms.forEach(function (t) { s = add(s, evalT(t, vals)); }); return s; }
  function evalT(t, vals) { var v = Q(t.s); t.f.forEach(function (f) { v = mul(v, evalF(f, vals)); }); return v; }
  function evalF(f, vals) {
    if (f.t === "n") return f.v;
    if (f.t === "v") { if (!vals[f.x]) throw new Error("no value for " + f.x); return powQ(vals[f.x], f.p); }
    if (f.t === "b") return evalE(f.e, vals);
    return div(evalE(f.n, vals), evalE(f.d, vals));
  }
  function makePts(x, d1E, d2E) {
    var pts = [];
    for (var v = -5; v <= 12 && pts.length < 5; v++) {
      if (v === 0 || v === 1 || v === -1) continue;
      var mp = {}; mp[x] = Q(v);
      try {
        if (isZero(evalE(d1E, mp)) || isZero(evalE(d2E, mp))) continue;
        pts.push(mp);
      } catch (e) { }
    }
    return pts.length === 5 ? pts : null;
  }
  function sameVal(e1, e2, it) {
    return it.pts.every(function (mp) {
      try { return eq(evalE(e1, mp), evalE(e2, mp)); } catch (e) { return false; }
    });
  }

  /* ---------- Linear denominator helpers ---------- */
  // d = { order: "vx" | "cv", p: nonzero int, q: nonzero int } representing p·x + q
  function linTerms(d, x) {
    var vx = monoTerm({ c: Q(d.p), v: (function () { var o = {}; o[x] = 1; return o; })() });
    var ct = monoTerm({ c: Q(d.q), v: {} });
    return d.order === "cv" ? [ct, vx] : [vx, ct];
  }
  function linExpr(d, x) { return SUM(linTerms(d, x)); }
  function linEval(d, n) { return d.p * n + d.q; }
  function linFlip(d) { return { order: d.order === "vx" ? "cv" : "vx", p: -d.p, q: -d.q }; }
  function linStr(d, x) { return sumStr(linExpr(d, x)); }
  function prodTerms(a, d, x, sg) {
    var ts = linTerms(d, x);
    return ts.map(function (t) {
      var P = termPoly(t);
      return monoTerm(mono(mul(P[0].c, sg * a), P[0].v));
    });
  }
  function numProd(a, dExpr) {
    return a === 1 ? T(1, [B(dExpr)]) : T(1, [N(a), B(dExpr)]);
  }
  function botExpr(d1E, d2E) {
    return SUM([T(1, [B(d1E), B(d2E)])]);
  }
  function isConjugate(d1, d2) {
    return d1.order === d2.order && Math.abs(d1.p) === Math.abs(d2.p) && Math.abs(d1.q) === Math.abs(d2.q) && (d1.p * d2.p) * (d1.q * d2.q) < 0;
  }

  function hlLike(e, x) {
    return e.terms.map(function (t, i) {
      var hasX = t.f.some(function (f) { return f.t === "v" && f.x === x; });
      var open = hasX ? H1 : HO;
      var signed = (i === 0 ? (t.s < 0 ? "−" : "") : (t.s < 0 ? "− " : "+ ")) + termStr(t);
      return (i ? " " : "") + open + signed + HC;
    }).join("");
  }

  /* ---------- The universal start, one step at a time, and its wrong moves ---------- */
  function runSteps(spec) {
    var a1 = spec.a1, a2 = spec.a2, op = spec.op, x = spec.x, s2 = op === "−" ? -1 : 1;
    var d1E = linExpr(spec.d1, x), d2E = linExpr(spec.d2, x), botE = botExpr(d1E, d2E);
    var d1Raw = linStr(spec.d1, x), d2Raw = linStr(spec.d2, x), d1S = "(" + d1Raw + ")", d2S = "(" + d2Raw + ")", botS = sumStr(botE), opMid = op === "−" ? " − " : " + ";
    var qE = SUM([T(1, [FR(SUM([T(1, [N(a1)])]), d1E)]), T(s2, [FR(SUM([T(1, [N(a2)])]), d2E)])]);

    // Step 1: One denominator -> [a1(d2) ± a2(d1)] / [(d1)(d2)]
    var t1A = numProd(a1, d2E), t1B = numProd(a2, d1E); t1B.s = s2;
    var cTopE = SUM([t1A, t1B]), commonE = SUM([T(1, [FR(cTopE, botE)])]);
    var hlFrom1 = "[[" + a1 + "/" + H1 + d1Raw + HC + "]]" + opMid + "[[" + a2 + "/" + H2 + d2Raw + HC + "]]";
    var hlTo1 = "[[" + (a1 === 1 ? "" : a1) + H2 + d2S + HC + opMid + (a2 === 1 ? "" : a2) + H1 + d1S + HC + "/" + H1 + d1S + HC + H2 + d2S + HC + "]]";

    // Common-denominator wrong moves
    var cw = [];
    // 1. Adding/subtracting denominators directly
    var botSumP = tidyOrder(pCombine(op === "−" ? exprPoly(d1E).concat(pNeg(exprPoly(d2E))) : exprPoly(d1E).concat(exprPoly(d2E))));
    if (botSumP.length) {
      var nDirect = a1 + s2 * a2;
      if (nDirect !== 0) cw.push({ eq: SUM([T(nDirect < 0 ? -1 : 1, [FR(SUM([T(1, [N(Math.abs(nDirect))])]), polyExpr(botSumP))])]), trap: "addbot" });
      cw.push({ eq: SUM([T(1, [FR(SUM([T(1, [N(a1 + a2)])]), polyExpr(botSumP))])]), trap: "addbot" });
    }
    // 2. Putting a1 ± a2 straight over (d1)(d2)
    var nTop = a1 + s2 * a2;
    if (nTop !== 0) cw.push({ eq: SUM([T(1, [FR(polyExpr([mono(nTop)]), botE)])]), trap: "notop" });
    cw.push({ eq: SUM([T(1, [FR(polyExpr([mono(a1 + a2)]), botE)])]), trap: "notop" });
    // 3. Multiplying each top by its own bottom instead of the other's
    var smA = numProd(a1, d1E), smB = numProd(a2, d2E); smB.s = s2;
    cw.push({ eq: SUM([T(1, [FR(SUM([smA, smB]), botE)])]), trap: "same" });
    // 4. Minus in front with no brackets around d1 when a2 = 1
    if (op === "−" && a2 === 1) {
      var dt = linTerms(spec.d1, x);
      cw.push({ eq: SUM([T(1, [FR(SUM([t1A, T(-1, dt[0].f), dt[1]]), botE)])]), trap: "nobrk" });
    }
    // 5. Swapped subtraction order: a2(d1) − a1(d2)
    if (op === "−") {
      var swA = numProd(a2, d1E), swB = numProd(a1, d2E); swB.s = -1;
      cw.push({ eq: SUM([T(1, [FR(SUM([swA, swB]), botE)])]), trap: "swap" });
    }
    // 6. Wrong sign between the two parts on top
    var flB = numProd(a2, d1E); flB.s = -s2;
    cw.push({ eq: SUM([T(1, [FR(SUM([t1A, flB]), botE)])]), trap: "opflip" });

    var commonMove = "Use the LCM `" + H1 + d1S + HC + H2 + d2S + HC + "` as the common denominator.<br>First top `× " + H2 + d2S + HC + "`; second top `× " + H1 + d1S + HC + "`." +
      (op === "−" && a2 === 1 ? "<br>Keep brackets around `" + H1 + d1S + HC + "` after `−`." : "");

    // Step 2: Expand the top (4 expanded terms in order)
    var pA = prodTerms(a1, spec.d2, x, 1), pB = prodTerms(a2, spec.d1, x, s2);
    var eTopE = SUM(pA.concat(pB)), expandE = SUM([T(1, [FR(eTopE, botE)])]);
    var t1Str = termStr(t1A), t2Str = termStr(t1B), c2Open = op === "−" ? H3 : H2;
    var g1 = sumStr(SUM(pA));
    var g2 = (pB[0].s < 0 ? "− " : "+ ") + termStr(pB[0]) + (pB[1].s < 0 ? " − " : " + ") + termStr(pB[1]);
    var g2Tight = (pB[0].s < 0 ? "−" : "+") + termStr(pB[0]) + (pB[1].s < 0 ? " − " : " + ") + termStr(pB[1]);
    var hlFrom2 = "[[" + H1 + t1Str + HC + " " + c2Open + op + " " + t2Str + HC + "/" + botS + "]]";
    var hlTo2 = "[[" + H1 + g1 + HC + " " + c2Open + g2 + HC + "/" + botS + "]]";

    // Expand wrong moves
    var ew = [];
    // 1. Minus before bracket not flipping the second term inside
    if (op === "−") {
      var wSign = SUM(pA.concat([pB[0], T(-pB[1].s, pB[1].f)]));
      ew.push({ eq: SUM([T(1, [FR(wSign, botE)])]), trap: "sign" });
    }
    // 2. Multiplying only the first term of a bracket
    if (a2 > 1) {
      var d1t = linTerms(spec.d1, x);
      ew.push({ eq: SUM([T(1, [FR(SUM(pA.concat([pB[0], d1t[1]])), botE)])]), trap: "first" });
      ew.push({ eq: SUM([T(1, [FR(SUM(pA.concat([pB[0], T(-d1t[1].s, d1t[1].f)])), botE)])]), trap: "first" });
    }
    if (a1 > 1) {
      var d2t = linTerms(spec.d2, x);
      ew.push({ eq: SUM([T(1, [FR(SUM([pA[0], d2t[1]].concat(pB)), botE)])]), trap: "first" });
    }
    // 3. Sign slip inside the first bracket or middle sign flipped
    ew.push({ eq: SUM([T(1, [FR(SUM([pA[0], T(-pA[1].s, pA[1].f)].concat(pB)), botE)])]), trap: "plusminus" });
    ew.push({ eq: SUM([T(1, [FR(SUM(pA.concat([T(-pB[0].s, pB[0].f), pB[1]])), botE)])]), trap: "plusminus" });

    var expandMove = (a1 === 1 ? "First bracket: " : "Expand ") + "`" + H1 + t1Str + HC + " = " + H1 + g1 + HC + "`.<br>" +
      (op === "−" ? "Watch the minus: " : "Second bracket: ") + "`" + c2Open + op + t2Str + HC + " = " + c2Open + g2Tight + HC + "`.";

    // Step 3: Collect like terms on the top, keeping (d1)(d2) in brackets on the bottom
    var ansTopP = tidyOrder(pCombine(exprPoly(eTopE)));
    if (!ansTopP.length) return null;
    var ansTopE = polyExpr(ansTopP), collectE = SUM([T(1, [FR(ansTopE, botE)])]);
    var topPoly = pCombine(exprPoly(eTopE));
    var bP = pCombine(exprPoly(botE));

    // Collect wrong moves
    var clw = [];
    // Combining like terms with a sign slip
    var altP = [
      pCombine([termPoly(pA[0])[0], termPoly(pA[1])[0], termPoly(T(-pB[0].s, pB[0].f))[0], termPoly(pB[1])[0]]),
      pCombine([termPoly(pA[0])[0], termPoly(pA[1])[0], termPoly(pB[0])[0], termPoly(T(-pB[1].s, pB[1].f))[0]]),
      pCombine([termPoly(T(-pA[0].s, pA[0].f))[0], termPoly(pA[1])[0], termPoly(pB[0])[0], termPoly(pB[1])[0]])
    ];
    altP.forEach(function (P) {
      if (!P.length) return;
      clw.push({ eq: SUM([T(1, [FR(polyExpr(tidyOrder(P)), botE)])]), trap: "combine" });
    });
    // Dropping the denominator completely
    clw.push({ eq: ansTopE, trap: "dropbot" });
    // Sign flip on top without changing bottom
    clw.push({ eq: SUM([T(1, [FR(polyExpr(tidyOrder(pNeg(topPoly))), botE)])]), trap: "combine" });
    // Cancelling x from top and one bottom term when numerator is c·x
    if (ansTopP.length === 1 && ansTopP[0].v[x]) {
      var noX = polyExpr([mono(ansTopP[0].c, {})]);
      var candB = botExpr(SUM([T(1, [N(spec.d1.p)]), linTerms(spec.d1, x)[1]]), d2E);
      clw.push({ eq: SUM([T(1, [FR(noX, candB)])]), trap: "cancel" });
    }

    var xTerms = eTopE.terms.filter(function (t) { return t.f.some(function (f) { return f.t === "v" && f.x === x; }); });
    var cTerms = eTopE.terms.filter(function (t) { return !t.f.some(function (f) { return f.t === "v" && f.x === x; }); });
    var xResM = ansTopP.filter(function (m) { return !!m.v[x]; })[0];
    var cResM = ansTopP.filter(function (m) { return !m.v[x]; })[0];
    var xResPart = xResM ? H1 + sumStr(SUM([monoTerm(xResM)])) + HC : "0";
    var cResPart = cResM ? HO + sumStr(SUM([monoTerm(cResM)])) + HC : "0";
    var hlFrom3 = "[[" + hlLike(eTopE, x) + "/" + botS + "]]";
    var hlTo3 = "[[" + hlLike(ansTopE, x) + "/" + botS + "]]";
    var collectMove = "Like terms: `" + H1 + sumStr(SUM(xTerms)) + HC + " = " + xResPart + "`, `" + HO + sumStr(SUM(cTerms)) + HC + " = " + cResPart + "`.<br>No common factor cancels with `" + botS + "`.";

    var steps = [
      { kind: "common", from: qE, to: commonE, hlFrom: hlFrom1, hlTo: hlTo1, move: commonMove, how: "Use the LCM as common denominator:", wrongs: cw },
      { kind: "expand", from: commonE, to: expandE, hlFrom: hlFrom2, hlTo: hlTo2, move: expandMove, how: "Expand the numerator:", wrongs: ew },
      { kind: "collect", from: expandE, to: collectE, hlFrom: hlFrom3, hlTo: hlTo3, move: collectMove, how: "Simplify (collect like terms):", wrongs: clw }
    ];
    return {
      qExpr: qE, d1Expr: d1E, d2Expr: d2E, botExpr: botE, botPoly: bP,
      cTopExpr: cTopE, eTopExpr: eTopE, expTopPoly: pCombine(exprPoly(eTopE)),
      ansTopPoly: ansTopP, ansTopExpr: ansTopE, answer: collectE, steps: steps
    };
  }

  /* ---------- Wrong moves (names used on My progress; tips shown only there) ---------- */
  var TRAPS = {
    addbot:    { name: "Adding the denominators", tip: "Do not add denominators. Take their LCM `(4k + 3)(4k − 3)` as the common denominator." },
    notop:     { name: "Not multiplying each numerator", tip: "Use the LCM `(d₁)(d₂)` as the common denominator. Multiply each numerator correspondingly." },
    same:      { name: "Multiplying by your own denominator", tip: "Compare each denominator with the LCM. Multiply its numerator by the other factor." },
    nobrk:     { name: "Leaving out brackets after a minus", tip: "Keep brackets after `−`: `− (5 − 4x)` means `−5 + 4x`." },
    swap:      { name: "Subtracting the wrong way round", tip: "Keep the two tops in order: `a₁(d₂) − a₂(d₁)`." },
    opflip:    { name: "Using + instead of − on the top", tip: "Keep the `+` or `−` sign between the two fractions." },
    sign:      { name: "Forgetting the minus flips the next sign", tip: "Multiply both terms by `−a`: `−2(3d − 4) = −6d + 8`." },
    first:     { name: "Multiplying only the first term in a bracket", tip: "Multiply every term inside the bracket: `3(4x − 5) = 12x − 15`." },
    plusminus: { name: "Sign slip when expanding a bracket", tip: "Check each product’s sign carefully as you expand the brackets." },
    combine:   { name: "Sign slip when collecting like terms", tip: "Add the like terms with their signs: `2 − 15 = −13`." },
    dropbot:   { name: "Dropping the denominator", tip: "This is an expression, not an equation. Keep the bottom in your answer." },
    cancel:    { name: "Cancelling a single term with the top", tip: "Cancel only a factor of the whole top and whole bottom." }
  };

  var KINDS = {
    plus: "Plus between the fractions",
    minus: "Minus between, numbers on both tops",
    one: "Minus between, 1 on a top"
  };
  var FAM_SHORT = {
    plus: "Plus between",
    minus: "Minus, two numbers",
    one: "Minus, 1 on top"
  };
  var KIND_ORDER = ["plus", "minus", "one"];
  var STEP_KINDS = {
    common: "Common denominator",
    expand: "Expand",
    collect: "Simplify"
  };
  var STEP_ORDER = ["common", "expand", "collect"];
  function stepKind(k) { return k; }
  function familyOf(spec) {
    if (spec.op === "+") return "plus";
    return spec.a1 === 1 || spec.a2 === 1 ? "one" : "minus";
  }

  /* ---------- The 10 real HKDSE questions ---------- */
  function vx(p, qv) { return { order: "vx", p: p, q: qv }; }
  function cv(qv, p) { return { order: "cv", p: p, q: qv }; }

  var FORMS = {
    "2026": { paper: "2026 P2 Q1", spec: { a1: 1, d1: vx(1, 2), op: "+", a2: 3, d2: vx(5, -6), x: "k" } },
    "2025": { paper: "2025 Q2",    spec: { a1: 1, d1: vx(3, -4), op: "−", a2: 2, d2: vx(6, 5), x: "d" } },
    "2024": { paper: "2024 Q1",    spec: { a1: 2, d1: vx(4, -7), op: "−", a2: 3, d2: vx(6, -5), x: "h" } },
    "2023": { paper: "2023 P2 Q2", spec: { a1: 2, d1: cv(5, -4), op: "−", a2: 1, d2: cv(5, 4), x: "x" } },
    "2022": { paper: "2022 Q3",    spec: { a1: 3, d1: vx(1, -9), op: "+", a2: 2, d2: vx(5, 6), x: "k" } },
    "2021": { paper: "2021 P2 Q4", spec: { a1: 6, d1: vx(1, -6), op: "−", a2: 7, d2: vx(1, -7), x: "n" } },
    "2020": { paper: "2020 P2 Q3", spec: { a1: 5, d1: vx(4, 3),  op: "−", a2: 2, d2: vx(4, -3), x: "k" } },
    "2019": { paper: "2019 Q2",    spec: { a1: 3, d1: vx(7, -6), op: "−", a2: 2, d2: vx(5, -4), x: "x" } },
    "2018": { paper: "2018 P2 Q4", spec: { a1: 1, d1: vx(3, 7),  op: "−", a2: 1, d2: vx(3, -7), x: "x" } },
    "2016": { paper: "2016 Q3",    spec: { a1: 2, d1: vx(4, -5), op: "+", a2: 3, d2: cv(1, -6), x: "x" } }
  };

  var PAPER_L1 = {
    "2026": "[[(5k − 6) + 3(k + 2)/(k + 2)(5k − 6)]]",
    "2025": "[[(6d + 5) − 2(3d − 4)/(3d − 4)(6d + 5)]]",
    "2024": "[[2(6h − 5) − 3(4h − 7)/(4h − 7)(6h − 5)]]",
    "2023": "[[2(5 + 4x) − (5 − 4x)/(5 − 4x)(5 + 4x)]]",
    "2022": "[[3(5k + 6) + 2(k − 9)/(k − 9)(5k + 6)]]",
    "2021": "[[6(n − 7) − 7(n − 6)/(n − 6)(n − 7)]]",
    "2020": "[[5(4k − 3) − 2(4k + 3)/(4k + 3)(4k − 3)]]",
    "2019": "[[3(5x − 4) − 2(7x − 6)/(7x − 6)(5x − 4)]]",
    "2018": "[[(3x − 7) − (3x + 7)/(3x + 7)(3x − 7)]]",
    "2016": "[[2(1 − 6x) + 3(4x − 5)/(4x − 5)(1 − 6x)]]"
  };
  var PAPER_L2 = {
    "2026": "[[5k − 6 + 3k + 6/(k + 2)(5k − 6)]]",
    "2025": "[[6d + 5 − 6d + 8/(3d − 4)(6d + 5)]]",
    "2024": "[[12h − 10 − 12h + 21/(4h − 7)(6h − 5)]]",
    "2023": "[[10 + 8x − 5 + 4x/(5 − 4x)(5 + 4x)]]",
    "2022": "[[15k + 18 + 2k − 18/(k − 9)(5k + 6)]]",
    "2021": "[[6n − 42 − 7n + 42/(n − 6)(n − 7)]]",
    "2020": "[[20k − 15 − 8k − 6/(4k + 3)(4k − 3)]]",
    "2019": "[[15x − 12 − 14x + 12/(7x − 6)(5x − 4)]]",
    "2018": "[[3x − 7 − 3x − 7/(3x + 7)(3x − 7)]]",
    "2016": "[[2 − 12x + 12x − 15/(4x − 5)(1 − 6x)]]"
  };
  var KEYS = {
    "2026": ["8k", "(k + 2)(5k − 6)"],
    "2025": ["13", "(3d − 4)(6d + 5)"],
    "2024": ["11", "(4h − 7)(6h − 5)"],
    "2023": ["12x + 5", "(5 − 4x)(5 + 4x)"],
    "2022": ["17k", "(k − 9)(5k + 6)"],
    "2021": ["−n", "(n − 6)(n − 7)"],
    "2020": ["12k − 21", "(4k + 3)(4k − 3)"],
    "2019": ["x", "(7x − 6)(5x − 4)"],
    "2018": ["−14", "(3x + 7)(3x − 7)"],
    "2016": ["−13", "(4x − 5)(1 − 6x)"]
  };
  var REAL_ORDER = ["2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2016"];

  /* ---------- Building options, calculator check, other forms & solution ---------- */
  function optsFor(right, wrongs, it) {
    var rStr = sumStr(right), opts = [{ ok: true, eq: right, key: rStr, trap: null }], seen = {};
    seen[rStr] = 1;
    var good = wrongs.filter(function (w) {
      var k = sumStr(w.eq);
      if (seen[k] || sameVal(w.eq, it.qExpr, it)) return false;
      seen[k] = 1; w.key = k; return true;
    });
    var byTrap = {}, traps = [];
    good.forEach(function (w) { if (!byTrap[w.trap]) { byTrap[w.trap] = []; traps.push(w.trap); } byTrap[w.trap].push(w); });
    var picked = [];
    shuffle(traps).forEach(function (t) { if (picked.length < 3) picked.push(byTrap[t].shift()); });
    var rest = shuffle(good.filter(function (w) { return picked.indexOf(w) < 0; }));
    while (picked.length < 3 && rest.length) picked.push(rest.shift());
    picked.forEach(function (w) { opts.push({ ok: false, eq: w.eq, key: w.key, trap: w.trap }); });
    opts.forEach(function (o) { o.html = mh(o.key); });
    return opts;
  }
  function stemOf(spec, qE) { return "Simplify <span class=\"qf\">" + mh(sumStr(qE)) + ".</span>"; }
  function shortStart() {
    return "Factorise all denominators and take their LCM.<br>Multiply numerators correspondingly, expand and simplify.<br>Factorise the numerator at the end if needed.";
  }
  function rowsOf(it) {
    var rows = [], left = sumStr(it.qExpr);
    it.steps.forEach(function (st, i) {
      rows.push({ how: st.how });
      rows.push([i === 0 ? left : "", "=", sumStr(st.to), ""]);
    });
    return rows;
  }
  function oneGroup(s) {   // "(…)" with its opening bracket closed only by the last character
    if (s.charAt(0) !== "(") return false;
    for (var i = 0, d = 0; i < s.length; i++) { if (s[i] === "(") d++; else if (s[i] === ")") { d--; if (d === 0 && i < s.length - 1) return false; } }
    return true;
  }
  function calcStr(e, x) {
    return sumStr(e).replace(new RegExp(x, "g"), "X").replace(/\[\[([^\]]+)\]\]/g, function (all, inner) {
      var k = inner.lastIndexOf("/"), top = inner.slice(0, k), bot = inner.slice(k + 1);
      var tWrap = /\s[+−]\s/.test(top) ? "(" + top + ")" : top;
      // bracket the whole bottom unless it is a plain number or one bracket: on two-line calculators
      // (fx-50FH II, fx-3650P II) "13 ÷ (3X − 4)(6X + 5)" is worked left to right as (13 ÷ (3X − 4)) × (6X + 5)
      var bWrap = /^\d+$/.test(bot) || oneGroup(bot) ? bot : "(" + bot + ")";
      return tWrap + " ÷ " + bWrap;
    });
  }
  function calcCheckOf(spec, it) {
    var x = spec.x, v = 2;
    while (v < 20 && (linEval(spec.d1, v) === 0 || linEval(spec.d2, v) === 0 || evalE(it.ansTopExpr, (function () { var o = {}; o[x] = Q(v); return o; })()).n === 0)) v++;
    var mp = {}; mp[x] = Q(v);
    var res = fracShow(evalE(it.qExpr, mp));
    var qIn = "`" + calcStr(it.qExpr, x) + "`", aIn = "`" + calcStr(it.answer, x) + "`";
    return [
      "Replace `" + x + "` with `X` and put `X = " + v + "`.",
      "Type " + qIn + " and press CALC.<br>It gives `" + res + "`.",
      "Now type " + aIn + " and press CALC.<br>It also gives `" + res + "`."
    ];
  }
  function otherFormsOf(spec, it) {
    var out = [], x = spec.x, topP = it.ansTopPoly;
    var allNeg = topP.every(function (m) { return m.c.n < 0; });
    if (allNeg) {
      var flipTop = polyExpr(tidyOrder(pNeg(topP)));
      var flipD2 = linFlip(spec.d2);
      var flipBot = botExpr(linExpr(spec.d1, x), linExpr(flipD2, x));
      var flipped = SUM([T(1, [FR(flipTop, flipBot)])]);
      out.push("Every term on top is negative.<br>You can flip the top and one bottom: `" + sumStr(flipped) + "`.");
    }
    if (isConjugate(spec.d1, spec.d2)) {
      var botExp = polyExpr(it.botPoly);
      var topUse = allNeg ? polyExpr(tidyOrder(pNeg(topP))) : it.ansTopExpr;
      var botUse = allNeg ? polyExpr(pNeg(it.botPoly).map(function (m) { return m; })) : botExp;
      if (allNeg) botUse = polyExpr(tidyOrder(pNeg(it.botPoly)));
      var sqForm = SUM([T(1, [FR(topUse, botUse)])]);
      out.push("Two conjugate brackets `(a + b)(a − b)` multiply out to `a² − b²`.<br>Paper 2 often writes `" + sumStr(sqForm) + "`.");
    }
    if (out.length) out.unshift("Keeping `" + sumStr(it.botExpr) + "` in brackets already gets full marks.");
    return out;
  }

  function topShape(topP, x) {
    if (topP.length === 1) {
      var hasX = !!topP[0].v[x], s = topP[0].c.n > 0 ? "+" : "-";
      return (hasX ? "x" : "c") + s;
    }
    var xT = topP.filter(function (m) { return !!m.v[x]; })[0];
    var cT = topP.filter(function (m) { return !m.v[x]; })[0];
    return (xT.c.n > 0 ? "+" : "-") + (cT.c.n > 0 ? "+" : "-");
  }
  function signature(spec, run) {
    var d12 = spec.d1.order + "," + spec.d2.order;
    var tops = (spec.a1 === 1 ? "1" : "n") + "," + (spec.a2 === 1 ? "1" : "n");
    var conj = isConjugate(spec.d1, spec.d2) ? "1" : "0";
    return familyOf(spec) + "|" + d12 + "|" + tops + "|" + conj + "|" + topShape(run.ansTopPoly, spec.x);
  }

  function build(key, spec, real) {
    var run = runSteps(spec);
    if (!run) return null;
    var x = spec.x, pts = makePts(x, run.d1Expr, run.d2Expr);
    if (!pts) return null;
    var it = {
      form: key, paper: FORMS[key].paper, label: real ? FORMS[key].paper : "Twin of " + FORMS[key].paper, real: !!real,
      spec: clone(spec), x: x, letters: [x], family: familyOf(spec), kind: familyOf(spec), pts: pts,
      qExpr: run.qExpr, d1Expr: run.d1Expr, d2Expr: run.d2Expr, botExpr: run.botExpr, botPoly: run.botPoly,
      cTopExpr: run.cTopExpr, eTopExpr: run.eTopExpr, expTopPoly: run.expTopPoly,
      ansTopPoly: run.ansTopPoly, ansTopExpr: run.ansTopExpr, answer: run.answer, steps: run.steps
    };
    it.kindName = KINDS[it.family];
    for (var i = 0; i < it.steps.length; i++) {
      it.steps[i].opts = optsFor(it.steps[i].to, it.steps[i].wrongs, it);
      if (it.steps[i].opts.length < 4) return null;
    }
    it.sig = signature(spec, run);
    it.stem = stemOf(spec, run.qExpr);
    it.start = shortStart();
    it.answerText = "`" + sumStr(it.answer) + "`";
    it.solution = [{ eqs: rowsOf(it) }];
    it.check = calcCheckOf(spec, it);
    it.other = otherFormsOf(spec, it);
    it.rows = rowsSpec(it);
    return it;
  }

  /* ---------- Twins: preserve form structure, signs, cancellation class, clean numbers ---------- */
  var LETTERS = ["x", "k", "h", "d", "n", "m", "a", "p", "u"];
  function pickTwo(lo, hi, not) {
    for (var i = 0; i < 40; i++) { var v = ri(lo, hi); if (v !== not) return v; }
    return lo;
  }
  function twinSpec(key) {
    var x = pick(LETTERS), p1, q1, p2, q2, a1, a2, t;
    if (key === "2026") {
      a1 = 1; a2 = ri(2, 6); q1 = ri(2, 9); p2 = ri(2, 8); q2 = -a2 * q1;
      if (gcd(p2, q2) !== 1 || Math.abs(q2) > 25) return null;
      return { a1: a1, d1: vx(1, q1), op: "+", a2: a2, d2: vx(p2, q2), x: x };
    }
    if (key === "2025") {
      a1 = 1; a2 = ri(2, 5); p1 = ri(2, 6); p2 = a2 * p1; q1 = -ri(1, 9); q2 = ri(1, 9);
      if (gcd(p1, q1) !== 1 || gcd(p2, q2) !== 1 || p2 > 18) return null;
      return { a1: a1, d1: vx(p1, q1), op: "−", a2: a2, d2: vx(p2, q2), x: x };
    }
    if (key === "2024") {
      a1 = ri(2, 5); a2 = pickTwo(2, 6, a1); t = ri(1, 3); p1 = a1 * t; p2 = a2 * t;
      if (p1 === 1 || p2 === 1 || p1 > 12 || p2 > 12) return null;
      q1 = -ri(2, 9); q2 = -ri(2, 9);
      if (gcd(p1, q1) !== 1 || gcd(p2, q2) !== 1) return null;
      return { a1: a1, d1: vx(p1, q1), op: "−", a2: a2, d2: vx(p2, q2), x: x };
    }
    if (key === "2023") {
      a1 = ri(2, 6); a2 = 1; p1 = ri(2, 7); q1 = ri(2, 9);
      if (gcd(p1, q1) !== 1) return null;
      return { a1: a1, d1: cv(q1, -p1), op: "−", a2: a2, d2: cv(q1, p1), x: x };
    }
    if (key === "2022") {
      a1 = ri(2, 5); a2 = pickTwo(2, 5, a1); p2 = ri(2, 7); t = ri(2, 6);
      q1 = -a1 * t; q2 = a2 * t;
      if (gcd(p2, q2) !== 1 || Math.abs(q1) > 20 || q2 > 20) return null;
      return { a1: a1, d1: vx(1, q1), op: "+", a2: a2, d2: vx(p2, q2), x: x };
    }
    if (key === "2021") {
      a1 = ri(2, 9); a2 = a1 + pick([1, 1, 2]); t = ri(1, 2); q1 = -a1 * t; q2 = -a2 * t;
      if (Math.abs(q2) > 16) return null;
      return { a1: a1, d1: vx(1, q1), op: "−", a2: a2, d2: vx(1, q2), x: x };
    }
    if (key === "2020") {
      a1 = ri(3, 8); a2 = ri(2, a1 - 1); p1 = ri(2, 7); q1 = ri(1, 7);
      if (gcd(p1, q1) !== 1) return null;
      return { a1: a1, d1: vx(p1, q1), op: "−", a2: a2, d2: vx(p1, -q1), x: x };
    }
    if (key === "2019") {
      a1 = ri(2, 6); a2 = pickTwo(2, 6, a1); p1 = ri(2, 9); p2 = ri(2, 9);
      if (a1 * p2 - a2 * p1 <= 0) return null;
      t = ri(1, 4); q1 = -a1 * t; q2 = -a2 * t;
      if (gcd(p1, q1) !== 1 || gcd(p2, q2) !== 1) return null;
      return { a1: a1, d1: vx(p1, q1), op: "−", a2: a2, d2: vx(p2, q2), x: x };
    }
    if (key === "2018") {
      p1 = ri(2, 9); q1 = ri(2, 11);
      if (gcd(p1, q1) !== 1) return null;
      return { a1: 1, d1: vx(p1, q1), op: "−", a2: 1, d2: vx(p1, -q1), x: x };
    }
    // 2016
    a1 = ri(2, 5); a2 = pickTwo(2, 6, a1); t = ri(1, 2); p1 = a1 * t; p2 = a2 * t;
    if (p1 === 1 || p2 === 1 || p1 > 12 || p2 > 12) return null;
    q1 = -ri(2, 9); q2 = ri(1, 6);
    if (gcd(p1, q1) !== 1 || gcd(p2, q2) !== 1) return null;
    return { a1: a1, d1: vx(p1, q1), op: "+", a2: a2, d2: cv(q2, -p2), x: x };
  }
  function maxNum(e) {
    var m = 0;
    sumAny(e, function (f) { if (f.t === "n") m = Math.max(m, Math.abs(f.v.n)); return false; });
    return m;
  }
  function tidyNums(it) {
    return maxNum(it.eTopExpr) <= 60 && it.ansTopPoly.every(function (m) { return Math.abs(m.c.n) <= 60; });
  }
  var realCache = {};
  function real(key) {
    if (!realCache[key]) { var f = FORMS[key]; realCache[key] = build(key, f.spec, true); }
    return realCache[key];
  }
  function twin(key) {
    var ref = real(key), refStr = JSON.stringify(ref.spec);
    for (var i = 0; i < 4000; i++) {
      var sp = twinSpec(key);
      if (!sp || JSON.stringify(sp) === refStr) continue;
      var it = build(key, sp, false);
      if (it && it.sig === ref.sig && tidyNums(it)) return it;
    }
    throw new Error("no twin found for " + key);
  }

  /* ---------- Stage 3: Fill and solve ---------- */
  function rowsSpec(it) {
    return [
      { t: "common", label: "Common denominator (LCM)", fields: ["t", "b"] },
      { t: "expand", label: "Expand the numerator", fields: ["t"] },
      { t: "ans", label: "Answer", fields: ["t", "b"] }
    ];
  }
  function typed(str) { return parseExpr(String(str || "").replace(/−/g, "-")); }
  function polyClean(e) { return !hasFrac(e) && !hasBracket(e); }
  function rowTrap(E, it, stepIdx) {
    var opts = it.steps[stepIdx].opts;
    for (var i = 0; i < opts.length; i++) {
      if (!opts[i].ok && opts[i].trap && sameVal(E, opts[i].eq, it)) return opts[i].trap;
    }
    return null;
  }
  function checkRow(it, rt, vals) {
    var botStr = sumStr(it.botExpr);
    if (rt === "expand") {
      if (!vals.t) return { st: "empty" };
      var tp2 = typed(vals.t);
      if (!tp2 || !polyClean(tp2)) return { st: "wrong", trap: null };
      var E2 = SUM([T(1, [FR(tp2, it.botExpr)])]);
      if (tp2.terms.length >= 3 && polyKey(exprPoly(tp2)) === polyKey(it.expTopPoly)) return { st: "right" };
      return { st: "wrong", trap: rowTrap(E2, it, 1) };
    }
    if (!vals.t || !vals.b) return { st: "empty" };
    var tp = typed(vals.t), bt = typed(vals.b);
    if (!tp || !bt || hasFrac(tp) || hasFrac(bt)) return { st: "wrong", trap: null };
    if (rt === "common") {
      if (!hasBracket(tp) || !hasBracket(bt)) {
        var bP0 = pCombine(exprPoly(bt));
        if (polyKey(bP0) !== polyKey(it.botPoly)) return { st: "wrong", trap: "addbot" };
        if (!hasBracket(tp)) return { st: "wrong", trap: rowTrap(SUM([T(1, [FR(tp, bt)])]), it, 0) };
      }
      var bOk = hasBracket(bt) && bt.terms.length === 1 && polyKey(exprPoly(bt)) === polyKey(it.botPoly);
      var E1 = SUM([T(1, [FR(tp, bt)])]);
      if (bOk && sameVal(E1, it.qExpr, it)) return { st: "right" };
      return { st: "wrong", trap: rowTrap(E1, it, 0) };
    }
    // rt === "ans"
    var tP = pCombine(exprPoly(tp)), bP = pCombine(exprPoly(bt));
    if (isConst(bP) && eq(bP[0].c, 1)) return { st: "wrong", trap: "dropbot" };
    var tOk = hasBracket(tp) ? tp.terms.length === 1 : tp.terms.length <= tP.length;
    var bOk2 = hasBracket(bt) ? bt.terms.length === 1 : bt.terms.length <= bP.length;
    var botMatches = polyKey(bP) === polyKey(it.botPoly) || polyKey(bP) === polyKey(pNeg(it.botPoly));
    var E3 = SUM([T(1, [FR(tp, bt)])]);
    if (tOk && bOk2 && botMatches && sameVal(E3, it.qExpr, it)) return { st: "right" };
    return { st: "wrong", trap: rowTrap(E3, it, 2) };
  }
  function typeStr(e) { return sumStr(e).replace(/ /g, ""); }
  function rowAnswer(it, rt) {
    if (rt === "common") return { t: typeStr(it.cTopExpr), b: typeStr(it.botExpr) };
    if (rt === "expand") return { t: typeStr(it.eTopExpr) };
    return { t: typeStr(it.ansTopExpr), b: typeStr(it.botExpr) };
  }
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
      var k = key && n < 30 ? key : pick(REAL_ORDER), it = Math.random() < 0.35 ? real(k) : twin(k);
      var cands = it.steps.filter(function (st) { return !kind || st.kind === kind; });
      if (!cands.length) continue;
      var st = pick(cands), first = st === it.steps[0];
      return {
        kind: st.kind, src: it, step: st, opts: st.opts, first: first,
        show: (first ? "Simplify" : "Simplifying, the last line is") + "<span class=\"qdisp\">" + mh(sumStr(st.from)) + "</span>",
        prompt: "What is the next line?"
      };
    }
    throw new Error("no step of kind " + kind);
  }

  /* ---------- The demo: the universal start, one move at a time ---------- */
  function demoFrames(it) {
    var qStr = sumStr(it.qExpr), d1Raw = sumStr(it.d1Expr), d2Raw = sumStr(it.d2Expr);
    var d1S = "(" + d1Raw + ")", d2S = "(" + d2Raw + ")";
    var s0 = it.steps[0], s1 = it.steps[1], s2 = it.steps[2];
    var l1 = sumStr(s0.to), l2 = sumStr(s1.to), l3 = sumStr(s2.to);
    function ch(arr) {
      if (arr.length === 1) return [[arr[0], "", "", ""]];
      return arr.slice(1).map(function (r, i) { return [i ? "" : arr[0], "=", r, ""]; });
    }
    return [
      { rows: ch([s0.hlFrom]), cap: "Both denominators are factorised: `" + H1 + d1Raw + HC + "` and `" + H2 + d2Raw + HC + "`.<br>Their LCM is `" + H1 + d1S + HC + H2 + d2S + HC + "`." },
      { rows: ch([s0.hlFrom, s0.hlTo]), cap: s0.move },
      { rows: ch([qStr, s1.hlFrom, s1.hlTo]), cap: s1.move },
      { rows: ch([qStr, l1, s2.hlFrom, s2.hlTo]), cap: s2.move },
      { rows: ch([qStr, l1, l2, l3]), cap: "So the answer is `" + l3 + "`.<br>Type: " + KINDS[it.family].toLowerCase() + "." }
    ];
  }

  var api = {
    Q: Q, add: add, sub: sub, mul: mul, div: div, eq: eq, val: function (a) { return q(a).n / q(a).d; }, isInt: isInt, gcd: gcd,
    shuffle: shuffle, pick: pick, esc: esc, mh: mh, mt: mt, ns: ns, fracShow: fracShow,
    FORMS: FORMS, KEYS: KEYS, PAPER_L1: PAPER_L1, PAPER_L2: PAPER_L2, REAL_ORDER: REAL_ORDER,
    TRAPS: TRAPS, KINDS: KINDS, FAM_SHORT: FAM_SHORT, KIND_ORDER: KIND_ORDER, STEP_KINDS: STEP_KINDS, STEP_ORDER: STEP_ORDER,
    parseExpr: parseExpr, sumStr: sumStr, evalE: evalE, exprPoly: exprPoly, pCombine: pCombine, polyExpr: polyExpr, polyKey: polyKey,
    hasFrac: hasFrac, hasBracket: hasBracket, lettersOf: lettersOf, tidyOrder: tidyOrder,
    sameVal: sameVal, stepKind: stepKind, linEval: linEval, real: real, twin: twin, oneStep: oneStep, formKeys: REAL_ORDER.slice(),
    checkRow: checkRow, rowAnswer: rowAnswer, typedMath: typedMath, typed: typed, demoFrames: demoFrames, HO: HO, H1: H1, H2: H2, H3: H3, HC: HC, stripHl: stripHl
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.AfCore = api;
})(this);
