/* Factorisation trainer: the 15 question forms, their twins, the line options and the First move drill.
   A question is "Factorize (a) …, (b) …" where the last part holds the terms of a part before ("hence").
   Every expression is an exact polynomial with integer coefficients in up to three letters, so lines, options and
   typed answers are compared by expanding them. The real DSE questions are the forms fed the paper's own numbers;
   twins are the same forms fed new numbers.
   Maths strings use "−" for minus, "^2" for a power and [[num/den]] for a fraction; mh() turns them into HTML.
   In prose, `...` marks maths (mt()). Works in the browser (window.FactCore) and in Node (tools/check_core.js). */
(function (root) {
  "use strict";

  /* ---------- Numbers and random helpers ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function ns(n) { return n < 0 ? "−" + Math.abs(n) : String(n); }   // an integer with a true minus sign
  function divisors(n) { var out = []; n = Math.abs(n); for (var d = 1; d <= n; d++) if (n % d === 0) out.push(d); return out; }

  /* ---------- Polynomials: { "e0,e1,e2": integer coefficient } ---------- */
  var Z3 = [0, 0, 0];
  function key(e) { return e.join(","); }
  function unkey(k) { return k.split(",").map(Number); }
  function pmono(c, e) { var p = {}; if (c) p[key(e || Z3)] = c; return p; }
  function pc(c) { return pmono(c, Z3); }
  function pv(i, k) { var e = [0, 0, 0]; e[i] = k || 1; return pmono(1, e); }
  function padd(a, b) { var p = {}, k; for (k in a) p[k] = a[k]; for (k in b) { p[k] = (p[k] || 0) + b[k]; if (!p[k]) delete p[k]; } return p; }
  function pscale(a, c) { var p = {}; if (!c) return p; for (var k in a) p[k] = a[k] * c; return p; }
  function psub(a, b) { return padd(a, pscale(b, -1)); }
  function pmul(a, b) {
    var p = {};
    for (var i in a) for (var j in b) {
      var e1 = unkey(i), e2 = unkey(j), k = key([e1[0] + e2[0], e1[1] + e2[1], e1[2] + e2[2]]);
      p[k] = (p[k] || 0) + a[i] * b[j]; if (!p[k]) delete p[k];
    }
    return p;
  }
  function ppow(a, n) { var p = pc(1); for (var i = 0; i < n; i++) p = pmul(p, a); return p; }
  function peq(a, b) { var k; for (k in a) if (a[k] !== (b[k] || 0)) return false; for (k in b) if (b[k] !== (a[k] || 0)) return false; return true; }
  function pterms(a) { return Object.keys(a).length; }
  function edeg(e) { return e[0] + e[1] + e[2]; }
  function pdeg(a) { var d = -1; for (var k in a) d = Math.max(d, edeg(unkey(k))); return d; }
  function pIsConst(a) { return pdeg(a) <= 0; }
  function pcontent(a) { var g = 0; for (var k in a) g = gcd(g, a[k]); return g; }
  // a(x) + b(y) + c(z) + k
  function plin(cs, k) { var p = pc(k || 0); cs.forEach(function (c, i) { if (c) p = padd(p, pscale(pv(i), c)); }); return p; }
  function pval(a, vals) { var s = 0; for (var k in a) { var e = unkey(k), t = a[k]; for (var i = 0; i < 3; i++) t *= Math.pow(vals[i] || 0, e[i]); s += t; } return s; }
  // terms in the papers' order: higher total degree first, then a higher power of the first letter, then the next
  function terms(a) {
    return Object.keys(a).map(function (k) { return [a[k], unkey(k)]; }).sort(function (x, y) {
      var d = edeg(y[1]) - edeg(x[1]); if (d) return d;
      for (var i = 0; i < 3; i++) if (x[1][i] !== y[1][i]) return y[1][i] - x[1][i];
      return 0;
    });
  }
  function termsPoly(ts) { return ts.reduce(function (p, t) { return padd(p, pmono(t[0], t[1])); }, {}); }

  /* ---------- Printing ---------- */
  function letters(e, vars) { var s = ""; for (var i = 0; i < 3; i++) if (e[i]) s += vars[i] + (e[i] > 1 ? "^" + e[i] : ""); return s; }
  function termBody(c, e, vars) { var L = letters(e, vars); return L ? (c === 1 ? "" : String(c)) + L : String(c); }
  function printTerms(ts, vars) {
    if (!ts.length) return "0";
    return ts.map(function (t, i) {
      var c = t[0], body = termBody(Math.abs(c), t[1], vars);
      return i === 0 ? (c < 0 ? "−" : "") + body : (c < 0 ? " − " : " + ") + body;
    }).join("");
  }
  function printPoly(a, vars) { return printTerms(terms(a), vars); }
  // several polynomials written one after another, each in the papers' order: "2m + 3 − mn − 5n"
  function chunkTerms(list) { var ts = []; list.forEach(function (p) { ts = ts.concat(terms(p)); }); return ts; }

  /* A factorised form c·(letters)·(bracket)^k…: { c, e, b: [{ p, k, s }] }; s is a bracket's own display, if any */
  function F(c, e, b) { return { c: c, e: e || Z3, b: b || [] }; }
  function Br(p, k, s) { return { p: p, k: k || 1, s: s || null }; }
  function fPoly(f) { var p = pmono(f.c, f.e); f.b.forEach(function (x) { p = pmul(p, ppow(x.p, x.k)); }); return p; }
  function brStr(x, vars) { return "(" + (x.s || printPoly(x.p, vars)) + ")" + (x.k > 1 ? "^" + x.k : ""); }
  function fStr(f, vars) {
    var rest = letters(f.e, vars) + f.b.map(function (x) { return brStr(x, vars); }).join("");
    if (!rest) return ns(f.c);
    return (f.c === 1 ? "" : f.c === -1 ? "−" : ns(f.c)) + rest;
  }
  function fCount(f) { return edeg(f.e) + f.b.reduce(function (n, x) { return n + x.k; }, 0); }
  function fNeg(f) { return F(-f.c, f.e, f.b); }
  // groups joined by + or −: "(x − 3y)^2 + 7(x − 3y)"
  function sumStr(fs, vars) {
    return fs.map(function (f, i) {
      if (!i) return fStr(f, vars);
      return (f.c < 0 ? " − " : " + ") + fStr(f.c < 0 ? fNeg(f) : f, vars);
    }).join("");
  }
  function sumPoly(fs) { return fs.reduce(function (p, f) { return padd(p, fPoly(f)); }, {}); }
  function line(s, p) { return { s: s, p: p }; }
  function fLine(f, vars) { var l = line(fStr(f, vars), fPoly(f)); l.f = f; return l; }

  /* ---------- Maths to HTML ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function plainM(s) {
    var out = "", i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (ch === "^") { var j = i + 1; while (j < s.length && /[0-9]/.test(s[j])) j++; out += "<sup>" + (s.slice(i + 1, j) || "&#8203;") + "</sup>"; i = j; continue; }
      if (/[A-Za-zα]/.test(ch)) out += "<i>" + ch + "</i>";
      else out += esc(ch);
      i++;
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
  function plain(t) { return String(t).replace(/`/g, "").replace(/\^2/g, "²").replace(/\^3/g, "³").replace(/\^4/g, "⁴"); }

  /* ---------- Reading a typed expression ---------- */
  // Accepts digits, the question's letters, + − ( ) [ ], powers as ^2 or ², and × * · (or nothing) for times.
  function tokenize(s, vars) {
    s = String(s).replace(/[−–—]/g, "-").replace(/[×·*]/g, "*").replace(/[\[{]/g, "(").replace(/[\]}]/g, ")")
      .replace(/²/g, "^2").replace(/³/g, "^3").replace(/⁴/g, "^4");
    var out = [], i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9]/.test(ch)) { var j = i; while (j < s.length && /[0-9]/.test(s[j])) j++; out.push({ t: "n", v: +s.slice(i, j) }); i = j; continue; }
      var vi = vars.indexOf(ch); if (vi >= 0) { out.push({ t: "v", i: vi }); i++; continue; }
      if ("+-()^*".indexOf(ch) >= 0) { out.push({ t: ch }); i++; continue; }
      return null;
    }
    return out;
  }
  function parse(s, vars) {
    var tk = tokenize(s, vars); if (!tk || !tk.length) return null;
    var pos = 0;
    function peek() { return tk[pos]; }
    function atomStart(p) { return p && (p.t === "n" || p.t === "v" || p.t === "("); }
    function expr() {
      var ts = [], neg = false, p = peek();
      if (p && (p.t === "+" || p.t === "-")) { neg = p.t === "-"; pos++; }
      var t = term(); if (!t) return null; ts.push({ neg: neg, f: t });
      while ((p = peek()) && (p.t === "+" || p.t === "-")) {
        pos++; t = term(); if (!t) return null; ts.push({ neg: p.t === "-", f: t });
      }
      return { t: "add", ts: ts };
    }
    function term() {
      var fs = [];
      for (;;) {
        var p = peek();
        if (p && p.t === "*") { if (!fs.length || !atomStart(tk[pos + 1])) return null; pos++; continue; }
        if (!atomStart(p)) break;
        var f = factor(); if (!f) return null; fs.push(f);
      }
      return fs.length ? fs : null;
    }
    function factor() {
      var p = tk[pos++], a;
      if (p.t === "n") a = { t: "n", v: p.v };
      else if (p.t === "v") a = { t: "v", i: p.i };
      else { var e = expr(); if (!e || !peek() || peek().t !== ")") return null; pos++; a = { t: "br", e: e }; }
      while (peek() && peek().t === "^") {
        pos++; var q = peek(); if (!q || q.t !== "n" || q.v > 9) return null; pos++;
        a = { t: "pow", b: a, k: q.v };
      }
      return a;
    }
    var e = expr();
    return e && pos === tk.length ? e : null;
  }
  function astPoly(a) {
    if (a.t === "add") return a.ts.reduce(function (p, t) {
      var q = t.f.reduce(function (r, f) { return pmul(r, astPoly(f)); }, pc(1));
      return padd(p, t.neg ? pscale(q, -1) : q);
    }, {});
    if (a.t === "n") return pc(a.v);
    if (a.t === "v") return pv(a.i);
    if (a.t === "br") return astPoly(a.e);
    return ppow(astPoly(a.b), a.k);
  }
  // a number or a letter in every term of a bracket: 5(2m − 4n), 9r(r^2 − 2rs)
  function commonIn(p) {
    if (pcontent(p) > 1) return true;
    var ks = Object.keys(p).map(unkey);
    for (var j = 0; j < 3; j++) if (ks.every(function (e) { return e[j] > 0; })) return true;
    return false;
  }
  // A typed answer: its value, whether it is one product, how many factors that are not numbers (r^2 counts 2), and
  // whether every bracket is free of a common factor (5(2m − 4n) and 9r(r^2 − 2rs) are not). Null if it cannot be read.
  function analyse(s, vars) {
    var a = parse(s, vars); if (!a) return null;
    var res = { poly: astPoly(a), product: a.ts.length === 1, count: 0, primitive: true };
    if (!res.product) return res;
    function walk(f, k) {
      if (f.t === "n") return;
      if (f.t === "v") { res.count += k; return; }
      if (f.t === "pow") { walk(f.b, k * f.k); return; }
      if (f.e.ts.length === 1) { f.e.ts[0].f.forEach(function (g) { walk(g, k); }); return; }   // ((x + 1)(x − 1)) or (2r)
      var p = astPoly(f.e);
      if (pIsConst(p)) return;
      if (pterms(p) === 1) { res.count += k * pdeg(p); return; }
      res.count += k;
      if (commonIn(p)) res.primitive = false;
    }
    a.ts[0].f.forEach(function (f) { walk(f, 1); });
    return res;
  }
  // "right": equal and fully factorised; otherwise why not
  function judge(s, vars, target, count) {
    var r = analyse(s, vars);
    if (!r) return { ok: false, why: "unread" };
    if (!peq(r.poly, target)) return { ok: false, why: "value", poly: r.poly };
    if (!r.product) return { ok: false, why: "notProduct", poly: r.poly };
    if (!r.primitive) return { ok: false, why: "hcfPart", poly: r.poly };
    if (r.count < count) return { ok: false, why: "notFull", poly: r.poly };
    return { ok: true, poly: r.poly };
  }

  /* ---------- Wrong moves (names used on My progress; tips shown only there) ---------- */
  var TRAPS = {
    skipHcf:      { name: "Skipping the common factor", tip: "Take out the common factor first. `2m^2n + 7mn − 15n = n(2m^2 + 7m − 15)` Then use the cross-method on the bracket." },
    stopEarly:    { name: "Stopping too early", tip: "Check every bracket again. `x^2 − 1` is a difference of two squares. `(x + y − 7)(x^2 − 1) = (x + y − 7)(x + 1)(x − 1)`" },
    count:        { name: "Choosing a method without counting the terms", tip: "Count the terms after taking out the common factor. 2 terms, `A^2 − B^2`, use the difference of two squares. 3 terms, `ax^2 + bx + c`, use the cross-method." },
    noCommon:     { name: "Taking out a factor that is not common", tip: "A common factor must be in every term. `(4c + d)^2 − (3c − 1)^2` has no common bracket. It is a difference of two squares." },
    noGroup:      { name: "Not using the earlier part", tip: "The last part contains the terms of an earlier part. Find them, then group the other terms." },
    bracketNext:  { name: "Not taking out the common bracket", tip: "After grouping, both groups share a bracket. Take it out. `(x − 3y)^2 + 7(x − 3y) = (x − 3y)(x − 3y + 7)`" },
    notDone:      { name: "Going on after it is fully factorized", tip: "Stop when no bracket can be factorized further. `x + y − 7` and `x − 3y + 7` cannot be factorized." },
    hcfPart:      { name: "Not taking out the full HCF", tip: "Take out the HCF of the numbers and common letters (lowest power). `9r^3 − 18r^2s = 9r^2(r − 2s)`, not `9r(r^2 − 2rs)`." },
    hcfDivide:    { name: "Dividing a term wrongly", tip: "Divide every term by the common factor. Expand your line to check it. `7x − 21y = 7(x − 3y)`" },
    sign:         { name: "A sign slip in a bracket", tip: "Expand your line in your head. Compare every sign with the line before." },
    negOut:       { name: "Taking out a negative factor wrongly", tip: "A negative factor changes the sign of every term inside. `−10x + 6 = −2(5x − 3)`" },
    groupSign:    { name: "Losing the minus in front of the earlier part", tip: "The terms of the earlier part may all have opposite signs. Put a minus in front of its answer. `−6x^2 − xy + 2y^2 = −(2x − y)(3x + 2y)`" },
    dosSq:        { name: "Writing a perfect square for a difference of two squares", tip: "`A^2 − B^2 = (A + B)(A − B)`, not `(A − B)^2`." },
    dosRoot:      { name: "Not taking the square roots", tip: "In `4m^2 − 25n^2`, `A = 2m` and `B = 5n`. `4m^2 − 25n^2 = (2m + 5n)(2m − 5n)`" },
    cross:        { name: "Cross-method: the middle term is wrong", tip: "Expand the two brackets and check the middle term. `(2r − 7s)(3r + 4s)` gives `8rs − 21rs = −13rs`." },
    one:          { name: "Forgetting the 1", tip: "A bracket on its own is 1 × the bracket. `x^2(x + y − 7) − (x + y − 7) = (x + y − 7)(x^2 − 1)`" },
    times:        { name: "Multiplying instead of adding", tip: "Taking out the bracket leaves a sum. `(x − 3y)^2 + 7(x − 3y) = (x − 3y)(x − 3y + 7)`" },
    wrongBracket: { name: "Taking out the wrong bracket", tip: "Take out the bracket that is in both groups. In `(x − y)(x − 3y) + 11(x − 3y)`, it is `(x − 3y)`." },
    expand:       { name: "Factorizing the remaining terms wrongly", tip: "`y(x + 4) − 2` has no common factor. Expand it to `xy + 4y − 2`. It is not `(x + 4)(y − 2)`." },
    minusBracket: { name: "Forgetting the minus changes every sign", tip: "A minus in front of a bracket changes every sign inside. `(4c + d) − (3c − 1) = 4c + d − 3c + 1 = c + d + 1`" },
    notProduct:   { name: "Answer not written as a product", tip: "A factorized answer is one product. No + or − may stand outside the brackets. `x^2(x + y − 7) − (x + y − 7)` is not finished." }
  };

  // question types for stages 2 and 3, by what the last part needs
  var KINDS = {
    plus: "Same bracket, plus",
    minus: "Same bracket, minus",
    again: "Factorize again",
    squares: "Two squares",
    hcf: "Common factor first"
  };
  var KIND_ORDER = ["plus", "minus", "again", "squares", "hcf"];
  // stage 1 situations
  var STEP_KINDS = { two: "Two terms", three: "Three terms", long: "Long last part", half: "Partly factorized" };
  // stage 1 buttons, always in this order
  var MOVES = [["hcf", "Common factor"], ["dos", "Difference of two squares"], ["cross", "Cross-method"], ["group", "Group the terms"], ["done", "Fully factorized"]];
  var MOVE_OF = { hcf: "hcf", bracket: "hcf", dos: "dos", again: "dos", cross: "cross", group: "group", done: "done" };
  var NOTE = { hcf: "common factor", cross: "cross-method", dos: "difference of two squares", group: "group the terms", bracket: "common bracket", again: "factorize again" };
  // the universal start, one sentence a line (the same words as the left column of the page)
  var START = ["Common factor first, then count the terms.", "In the last part, find the terms from an earlier part.", "Write them as that part's answer.",
    "Take out a common factor from the rest.", "Then take out the common bracket.", "Check every bracket again."];
  var START_SHORT = ["Common factor first, then count the terms.", "Check every bracket again."];
  var PARTS = ["(a)", "(b)", "(c)"];

  /* ---------- Steps: each step is one line of working, with its move and what it needs to explain ---------- */
  function Step(move, to, spec, how) { return { move: move, to: to, spec: spec, how: how }; }
  function mstr(c, e, vars) { return fStr(F(c, e), vars); }   // a common factor written alone: 9r^2, −2, y
  function hcfStep(vars, c, e, rest) {
    return Step("hcf", fLine(F(c, e, [Br(rest)]), vars), { c: c, e: e, rest: rest },
      "Take out the common factor `" + mstr(c, e, vars) + "`.");
  }
  // cross-method on p1·p2 u^2 + … + q1·q2 v^2 (v < 0: a number), kept after the prefix pre = { c, e, b }
  function crossBr(vars, u, v, p, q) { var cs = [0, 0, 0]; cs[u] = p; if (v >= 0) cs[v] = q; return plin(cs, v >= 0 ? 0 : q); }
  function crossStep(vars, pre, u, v, p1, q1, p2, q2) {
    var b1 = crossBr(vars, u, v, p1, q1), b2 = crossBr(vars, u, v, p2, q2);
    var brs = peq(b1, b2) ? [Br(b1, 2)] : [Br(b1), Br(b2)];
    var spec = { pre: pre, u: u, v: v, p1: p1, q1: q1, p2: p2, q2: q2, a: p1 * p2, b: p1 * q2 + p2 * q1, c: q1 * q2 };
    return Step("cross", fLine(F(pre.c, pre.e, pre.b.concat(brs)), vars), spec, peq(b1, b2) ? "3 terms: cross-method (the two brackets are the same)." : "3 terms: cross-method.");
  }
  function dosStep(vars, pre, A, B, move) {
    var f = F(pre.c, pre.e, pre.b.concat([Br(padd(A, B)), Br(psub(A, B))]));
    var st = Step(move || "dos", fLine(f, vars), { pre: pre, A: A, B: B },
      move === "again" ? "Check every bracket again. `" + printPoly(psub(ppow(A, 2), ppow(B, 2)), vars) + "` is a difference of two squares. `A = " + printPoly(A, vars) + "` and `B = " + printPoly(B, vars) + "`."
        : "2 terms, square − square. `A = " + printPoly(A, vars) + "` and `B = " + printPoly(B, vars) + "`.");
    return st;
  }
  function groupStep(vars, fs, how) { return Step("group", line(sumStr(fs, vars), sumPoly(fs)), { fs: fs }, how); }
  // take out the common bracket B; qs are what each group leaves, as factorised forms
  // B × (what the groups leave), the second bracket written group by group: (2m − 3)(2m + 3 − mn − 5n)
  function innerF(B, qs, vars) {
    var ts = chunkTerms(qs.map(fPoly)), merged = termsPoly(ts);
    if (pterms(merged) !== ts.length) ts = terms(merged);   // like terms met: write it in the usual order
    if (ts.length > 1 && pIsConst(fPoly(qs[0])) && qs[0].c > 0 && ts[1][0] > 0) ts = ts.slice(1).concat([ts[0]]);   // 2 + 3r + 4s is written 3r + 4s + 2
    return F(1, Z3, [Br(B), Br(merged, 1, printTerms(ts, vars))]);
  }
  function bracketStep(vars, B, qs) {
    var f = innerF(B, qs, vars);
    var mid = qs.some(function (q) { return q.b.length; }) ? "(" + printPoly(B, vars) + ")[" + sumStr(qs, vars) + "]" : null;
    return Step("bracket", fLine(f, vars), { B: B, qs: qs, mid: mid }, "Take out the common bracket `(" + printPoly(B, vars) + ")`.");
  }

  /* ---------- The 15 question forms ---------- */
  // Each form: paper, letters, the paper's numbers (ref), a twin rule (rand, returning null to try again), and build(v),
  // which gives the parts. A part: { q: the expression as printed, chunks (last part only), steps }.
  // A chunk is a group of terms in the last part: src = the part it repeats (sign −1 if every sign is the opposite), or −1.
  function co(a, b) { return gcd(a, b) === 1; }
  function shortPart(vars, poly, steps) { return { q: line(printPoly(poly, vars), poly), chunks: null, steps: steps }; }
  function hencePart(vars, chunks, steps, hows) {
    var ts = [], s = "", poly = {};
    chunks.forEach(function (ch, j) {
      var cs = ch.show === "f" ? fStr(ch.f, vars) : printPoly(fPoly(ch.f), vars);
      if (ch.show === "f" && j) cs = (ch.f.c < 0 ? "−" : "") + fStr(ch.f.c < 0 ? fNeg(ch.f) : ch.f, vars);
      ch.text = j ? (cs.charAt(0) === "−" ? "− " + cs.slice(1) : "+ " + cs) : cs;
      ch.p = fPoly(ch.f);
      poly = padd(poly, ch.p);
      ts.push(ch.text);
    });
    s = ts.join(" ");
    return { q: line(s, poly), chunks: chunks, steps: steps, hence: true };
  }
  var X = function (i) { return pv(i); };
  var FORMS = {
    "2012": { paper: "2012 Q3", vars: "xy", kind: "plus", ref: { p: 1, a: 3, b: 7 },
      rand: function () { var p = pick([1, 1, 1, 2, 3]), a = ri(2, 6), b = ri(2, 9); return co(p, a) ? { p: p, a: a, b: b } : null; },
      build: function (v, V) {
        var B = plin([v.p, -v.a]), sq = F(1, Z3, [Br(B, 2)]);
        return [
          shortPart(V, ppow(B, 2), [crossStep(V, F(1), 0, 1, v.p, -v.a, v.p, -v.a)]),
          hencePart(V, [{ src: 0, sign: 1, f: sq }, { src: -1, f: F(v.b, Z3, [Br(B)]) }],
            [groupStep(V, [sq, F(v.b, Z3, [Br(B)])]), bracketStep(V, B, [F(1, Z3, [Br(B)]), F(v.b)])])
        ];
      } },
    "2013": { paper: "2013 Q3", vars: "mn", kind: "plus", ref: { p: 2, q: 5, k: 3 },
      rand: function () { var p = ri(1, 4), q = ri(1, 7), k = ri(2, 9); return co(p, q) && p * q > 1 ? { p: p, q: q, k: k } : null; },
      build: function (v, V) {
        var A = pscale(X(0), v.p), B = pscale(X(1), v.q), d = dosStep(V, F(1), A, B), fa = F(1, Z3, [Br(padd(A, B)), Br(psub(A, B))]);
        return [
          shortPart(V, psub(ppow(A, 2), ppow(B, 2)), [d]),
          hencePart(V, [{ src: 0, sign: 1, f: fa }, { src: -1, f: F(v.k, Z3, [Br(psub(A, B))]) }],
            [groupStep(V, [fa, F(v.k, Z3, [Br(psub(A, B))])]), bracketStep(V, psub(A, B), [F(1, Z3, [Br(padd(A, B))]), F(v.k)])])
        ];
      } },
    "2014": { paper: "2014 Q2", vars: "ab", kind: "plus", ref: { r: 3, s: 1 },
      rand: function () { var r = ri(2, 9), s = ri(1, r - 1); return { r: r, s: s }; },
      build: function (v, V) {
        var B1 = plin([1], -v.r), B2 = plin([1], v.s), fa = F(1, Z3, [Br(B1), Br(B2)]), fr = F(1, [0, 2, 0], [Br(B2)]);
        return [
          shortPart(V, pmul(B1, B2), [crossStep(V, F(1), 0, -1, 1, -v.r, 1, v.s)]),
          hencePart(V, [{ src: -1, f: fr }, { src: 0, sign: 1, f: fa }],
            [groupStep(V, [fr, fa]), bracketStep(V, B2, [F(1, [0, 2, 0]), F(1, Z3, [Br(B1)])])])
        ];
      } },
    "2015": { paper: "2015 Q4", vars: "xy", kind: "again", ref: { a: 1, c: 7, d: 1 },
      rand: function () { return { a: pick([1, 1, 2, 3]), c: ri(2, 9), d: pick([1, 1, 2, 3]) }; },
      build: function (v, V) {
        var B = plin([1, v.a], -v.c), fa = F(1, [2, 0, 0], [Br(B)]), fr = F(-v.d * v.d, Z3, [Br(B)]);
        return [
          shortPart(V, fPoly(fa), [hcfStep(V, 1, [2, 0, 0], B)]),
          hencePart(V, [{ src: 0, sign: 1, f: fa }, { src: -1, f: fr }],
            [groupStep(V, [fa, fr]), bracketStep(V, B, [F(1, [2, 0, 0]), F(-v.d * v.d)]),
             dosStep(V, F(1, Z3, [Br(B)]), X(0), pc(v.d), "again")])
        ];
      } },
    "2016": { paper: "2016 Q4", vars: "mn", kind: "minus", ref: { k: 5, a: 2, b: 3 },
      rand: function () { var a = ri(2, 6), b = ri(a + 1, 9); return { k: ri(2, 9), a: a, b: b }; },
      build: function (v, V) {
        var B = plin([1, -v.a]), C = plin([1, v.b]), fb = F(1, Z3, [Br(C), Br(B)]), fr = F(-v.k, Z3, [Br(B)]);
        return [
          shortPart(V, pscale(B, v.k), [hcfStep(V, v.k, Z3, B)]),
          shortPart(V, pmul(C, B), [crossStep(V, F(1), 0, 1, 1, v.b, 1, -v.a)]),
          hencePart(V, [{ src: 1, sign: 1, f: fb }, { src: 0, sign: -1, f: fr }],
            [groupStep(V, [fb, fr]), bracketStep(V, B, [F(1, Z3, [Br(C)]), F(-v.k)])])
        ];
      } },
    "2017": { paper: "2017 Q3", vars: "xy", kind: "plus", ref: { p: 1, q: 3, k: 11 },
      rand: function () { var p = ri(1, 4), q = ri(p + 1, 9); return { p: p, q: q, k: ri(2, 15) }; },
      build: function (v, V) {
        var B1 = plin([1, -v.p]), B2 = plin([1, -v.q]), fa = F(1, Z3, [Br(B1), Br(B2)]), fr = F(v.k, Z3, [Br(B2)]);
        return [
          shortPart(V, pmul(B1, B2), [crossStep(V, F(1), 0, 1, 1, -v.p, 1, -v.q)]),
          hencePart(V, [{ src: 0, sign: 1, f: fa }, { src: -1, f: fr }],
            [groupStep(V, [fa, fr]), bracketStep(V, B2, [F(1, Z3, [Br(B1)]), F(v.k)])])
        ];
      } },
    "2018": { paper: "2018 Q5", vars: "rs", kind: "again", ref: { p: 3, a: 2 },
      rand: function () { return { p: ri(2, 5), a: ri(2, 7) }; },
      build: function (v, V) {
        var B = plin([1, -v.a]), fa = F(v.p * v.p, [2, 0, 0], [Br(B)]), fr = F(-1, [0, 2, 0], [Br(B)]);
        return [
          shortPart(V, fPoly(fa), [hcfStep(V, v.p * v.p, [2, 0, 0], B)]),
          hencePart(V, [{ src: 0, sign: 1, f: fa }, { src: -1, f: fr }],
            [groupStep(V, [fa, fr]), bracketStep(V, B, [F(v.p * v.p, [2, 0, 0]), F(-1, [0, 2, 0])]),
             dosStep(V, F(1, Z3, [Br(B)]), pscale(X(0), v.p), X(1), "again")])
        ];
      } },
    "2019": { paper: "2019 Q4", vars: "mn", kind: "minus", ref: { p: 2, q: 3, t: 5 },
      rand: function () { var p = pick([2, 3, 4]), q = ri(1, 9), t = ri(1, 9); return co(p, q) && p * t - q > 0 ? { p: p, q: q, t: t } : null; },
      build: function (v, V) {
        var A = pscale(X(0), v.p), Bm = plin([v.p], -v.q), Bp = plin([v.p], v.q), T = plin([1], v.t);
        var fa = F(1, Z3, [Br(Bp), Br(Bm)]), fb = F(1, [0, 1, 0], [Br(Bm), Br(T)]), inner = pmul(Bm, T);
        return [
          shortPart(V, psub(ppow(A, 2), pc(v.q * v.q)), [dosStep(V, F(1), A, pc(v.q))]),
          shortPart(V, fPoly(fb), [hcfStep(V, 1, [0, 1, 0], inner), crossStep(V, F(1, [0, 1, 0]), 0, -1, v.p, -v.q, 1, v.t)]),
          hencePart(V, [{ src: 0, sign: 1, f: fa }, { src: 1, sign: -1, f: fNeg(fb) }],
            [groupStep(V, [fa, fNeg(fb)]), bracketStep(V, Bm, [F(1, Z3, [Br(Bp)]), F(-1, [0, 1, 0], [Br(T)])])])
        ];
      } },
    "2020": { paper: "2020 Q2", vars: "α", kind: "hcf", ref: { p: 3, q: 2 },
      rand: function () { var p = ri(2, 9); return { p: p, q: ri(1, p - 1) }; },
      build: function (v, V) {
        var A = pmul(plin([1], v.p), plin([1], -v.q));
        var b = shortPart(V, pmul(pv(0, 2), A), [hcfStep(V, 1, [2, 0, 0], A), crossStep(V, F(1, [2, 0, 0]), 0, -1, 1, v.p, 1, -v.q)]);
        b.hence = true;
        return [shortPart(V, A, [crossStep(V, F(1), 0, -1, 1, v.p, 1, -v.q)]), b];
      } },
    "2021": { paper: "2021 Q3", vars: "xy", kind: "minus", ref: { p: 2, q: 1, r: 3, s: 2, k: 4 },
      rand: function () {
        var p = ri(1, 3), q = ri(1, 5), r = ri(1, 4), s = ri(1, 5);
        return co(p, q) && co(r, s) && p * r >= 2 && p * s - q * r > 0 ? { p: p, q: q, r: r, s: s, k: ri(2, 9) } : null;
      },
      build: function (v, V) {
        var B = plin([v.p, -v.q]), C = plin([v.r, v.s]), fa = F(1, Z3, [Br(B), Br(C)]), fr = F(v.k, Z3, [Br(B)]);
        return [
          shortPart(V, pmul(B, C), [crossStep(V, F(1), 0, 1, v.p, -v.q, v.r, v.s)]),
          hencePart(V, [{ src: -1, f: fr }, { src: 0, sign: -1, f: fNeg(fa) }],
            [groupStep(V, [fr, fNeg(fa)]), bracketStep(V, B, [F(v.k), F(-1, Z3, [Br(C)])])])
        ];
      } },
    "2022": { paper: "2022 Q4", vars: "cd", kind: "squares", ref: { p: 3, q: 1, r: 4 },
      rand: function () { var p = ri(2, 6), q = pick([1, 1, 2, 3]), r = ri(p + 1, p + 4); return co(p, q) ? { p: p, q: q, r: r } : null; },
      build: function (v, V) {
        var A = plin([v.r, 1]), B = plin([v.p], -v.q), fr = F(1, Z3, [Br(A, 2)]), fa = F(1, Z3, [Br(B, 2)]);
        var d = dosStep(V, F(1), A, B);
        d.how = "No common bracket, but square − square. `A = " + printPoly(A, V) + "` and `B = " + printPoly(B, V) + "`.";
        d.spec.mid = "[(" + printPoly(A, V) + ") + (" + printPoly(B, V) + ")][(" + printPoly(A, V) + ") − (" + printPoly(B, V) + ")]";
        return [
          shortPart(V, ppow(B, 2), [crossStep(V, F(1), 0, -1, v.p, -v.q, v.p, -v.q)]),
          hencePart(V, [{ src: -1, f: fr, show: "f" }, { src: 0, sign: -1, f: fNeg(fa) }], [groupStep(V, [fr, fNeg(fa)]), d])
        ];
      } },
    "2024": { paper: "2024 Q3", vars: "rs", kind: "plus", ref: { p: 2, q: 7, t: 3, u: 4, k: 2 },
      rand: function () {
        var p = ri(1, 4), q = ri(1, 9), t = ri(1, 4), u = ri(1, 9);
        return co(p, q) && co(t, u) && p * t >= 2 && p * u - q * t < 0 ? { p: p, q: q, t: t, u: u, k: ri(2, 9) } : null;
      },
      build: function (v, V) {
        var B = plin([v.p, -v.q]), C = plin([v.t, v.u]), fa = F(1, Z3, [Br(B), Br(C)]), fr = F(v.k, Z3, [Br(B)]);
        return [
          shortPart(V, pmul(B, C), [crossStep(V, F(1), 0, 1, v.p, -v.q, v.t, v.u)]),
          hencePart(V, [{ src: -1, f: fr }, { src: 0, sign: 1, f: fa }],
            [groupStep(V, [fr, fa]), bracketStep(V, B, [F(v.k), F(1, Z3, [Br(C)])])])
        ];
      } },
    "2025": { paper: "2025 Q5", vars: "pqr", kind: "minus", ref: { a: 5, b: 3, k: 2 },
      rand: function () { var a = ri(2, 7), b = ri(1, 7); return co(a, b) ? { a: a, b: b, k: ri(2, 6) } : null; },
      build: function (v, V) {
        var A = pscale(X(0), v.a), B = pscale(X(1), v.b), Bm = psub(A, B), fa = F(v.k, [0, 0, 1], [Br(Bm)]), fb = F(1, Z3, [Br(padd(A, B)), Br(Bm)]);
        return [
          shortPart(V, fPoly(fa), [hcfStep(V, v.k, [0, 0, 1], Bm)]),
          shortPart(V, psub(ppow(A, 2), ppow(B, 2)), [dosStep(V, F(1), A, B)]),
          hencePart(V, [{ src: 1, sign: 1, f: fb }, { src: 0, sign: -1, f: fNeg(fa) }],
            [groupStep(V, [fb, fNeg(fa)]), bracketStep(V, Bm, [F(1, Z3, [Br(padd(A, B))]), F(-v.k, [0, 0, 1])])])
        ];
      } },
    "2026": { paper: "2026 Q4", vars: "xy", kind: "minus", ref: { p: 5, q: 3, t: 4, k: 2 },
      rand: function () { var p = ri(2, 7), q = ri(1, 9), t = ri(1, 9); return co(p, q) && p * t - q > 0 ? { p: p, q: q, t: t, k: ri(2, 5) } : null; },
      build: function (v, V) {
        var B = plin([v.p], -v.q), T = plin([1], v.t), fa = F(1, [0, 1, 0], [Br(B), Br(T)]), fr = F(-v.k, Z3, [Br(B)]);
        return [
          shortPart(V, fPoly(fa), [hcfStep(V, 1, [0, 1, 0], pmul(B, T)), crossStep(V, F(1, [0, 1, 0]), 0, -1, v.p, -v.q, 1, v.t)]),
          hencePart(V, [{ src: 0, sign: 1, f: fa }, { src: -1, f: fr }],
            [groupStep(V, [fa, fr]), bracketStep(V, B, [F(1, [0, 1, 0], [Br(T)]), F(-v.k)])])
        ];
      } },
    "Mock": { paper: "Mock 1 Q3", vars: "mn", kind: "plus", ref: { p: 3, q: 1, t: 4, k: 6 },
      rand: function () { var p = ri(2, 5), q = ri(1, 5), t = ri(1, 9); return co(p, q) && q - p * t < 0 ? { p: p, q: q, t: t, k: ri(2, 9) } : null; },
      build: function (v, V) {
        var C = plin([v.p, v.q]), B = plin([1, -v.t]), fa = F(1, Z3, [Br(C), Br(B)]), fr = F(v.k, Z3, [Br(B)]);
        return [
          shortPart(V, pmul(C, B), [crossStep(V, F(1), 0, 1, v.p, v.q, 1, -v.t)]),
          hencePart(V, [{ src: 0, sign: 1, f: fa }, { src: -1, f: fr }],
            [groupStep(V, [fa, fr]), bracketStep(V, B, [F(1, Z3, [Br(C)]), F(v.k)])])
        ];
      } }
  };
  var REAL_ORDER = ["2026", "2025", "2024", "2022", "2021", "2020", "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012", "Mock"];

  /* ---------- The options for one step: the right line and three wrong ones, each with its wrong move ---------- */
  function flipTerm(p, idx) {   // the term at idx (papers' order; negative counts from the end) with its sign changed
    var ts = terms(p); if (!ts.length) return p;
    var i = idx < 0 ? ts.length + idx : idx; if (i < 0 || i >= ts.length) return p;
    return padd(p, pmono(-2 * ts[i][0], ts[i][1]));
  }
  function scaleTerm(p, idx, k, e) {   // the term at idx multiplied by k (and by the letters e)
    var ts = terms(p), i = idx < 0 ? ts.length + idx : idx, t = ts[i], ne = e ? [t[1][0] + e[0], t[1][1] + e[1], t[1][2] + e[2]] : t[1];
    return padd(psub(p, pmono(t[0], t[1])), pmono(t[0] * k, ne));
  }
  function mapBr(f, j, fn) { return F(f.c, f.e, f.b.map(function (x, i) { return i === j ? Br(fn(x.p), x.k) : Br(x.p, x.k, x.s); })); }
  function W(s, p, trap, partial) { return { s: s, p: p, trap: trap || null, partial: !!partial }; }
  function wf(f, vars, trap, partial) { return W(fStr(f, vars), fPoly(f), trap, partial); }
  function ws(fs, vars, trap) { return W(sumStr(fs, vars), sumPoly(fs), trap); }
  function gen(step, vars) {
    var sp = step.spec, out = [];
    if (step.move === "hcf") {
      var rest = sp.rest, partials = [];
      for (var i = 0; i < 3; i++) if (sp.e[i]) {
        var e2 = sp.e.slice(); e2[i]--;
        if (sp.c !== 1 || edeg(e2)) partials.push(wf(F(sp.c, e2, [Br(pmul(rest, pv(i)))]), vars, "hcfPart", true));
        break;
      }
      var pr = divisors(sp.c).filter(function (d) { return d > 1; })[0];
      if (pr && (Math.abs(sp.c) / pr !== 1 || edeg(sp.e))) partials.push(wf(F(sp.c / pr, sp.e, [Br(pscale(rest, pr))]), vars, "hcfPart", true));
      if (partials.length) out.push(pick(partials));
      out.push(wf(F(sp.c, sp.e, [Br(flipTerm(rest, -1))]), vars, "sign"));
      if (Math.abs(sp.c) > 1) out.push(wf(F(sp.c, sp.e, [Br(scaleTerm(rest, -1, Math.abs(sp.c)))]), vars, "hcfDivide"));
      if (edeg(sp.e)) {
        var li = sp.e.findIndex(function (x) { return x > 0; }), ee = [0, 0, 0]; ee[li] = 1;
        for (var ti = terms(rest).length - 1; ti >= 0; ti--) { var r2 = scaleTerm(rest, ti, 1, ee); if (pterms(r2) === pterms(rest)) { out.push(wf(F(sp.c, sp.e, [Br(r2)]), vars, "hcfDivide")); break; } }
      }
      if (terms(rest).length > 2) out.push(wf(F(sp.c, sp.e, [Br(flipTerm(rest, 1))]), vars, "sign"));
      out.push(wf(F(-sp.c, sp.e, [Br(rest)]), vars, "sign"));
      if (Math.abs(sp.c) > 1) out.push(wf(F(sp.c, sp.e, [Br(scaleTerm(rest, 0, Math.abs(sp.c)))]), vars, "hcfDivide"));
    } else if (step.move === "cross") {
      var cands = [], seen = {};
      divisors(sp.a).forEach(function (p1) {
        var p2 = sp.a / p1;
        divisors(sp.c).forEach(function (d) {
          [d, -d].forEach(function (q1) {
            var q2 = sp.c / q1, mid = p1 * q2 + p2 * q1;
            if (mid === sp.b || !co(p1, q1) || !co(p2, q2)) return;
            var b1 = crossBr(vars, sp.u, sp.v, p1, q1), b2 = crossBr(vars, sp.u, sp.v, p2, q2);
            var brs = peq(b1, b2) ? [Br(b1, 2)] : [Br(b1), Br(b2)], k = [printPoly(b1, vars), printPoly(b2, vars)].sort().join("|");
            if (seen[k]) return; seen[k] = 1;
            cands.push({ w: wf(F(sp.pre.c, sp.pre.e, sp.pre.b.concat(brs)), vars, mid === -sp.b ? "sign" : "cross"), d: mid === -sp.b ? -1 : Math.abs(mid - sp.b) });
          });
        });
      });
      cands.sort(function (x, y) { return x.d - y.d; });
      var flips = cands.filter(function (c) { return c.d < 0; }), rest2 = shuffle(cands.filter(function (c) { return c.d >= 0; }).slice(0, 5));
      flips.concat(rest2).forEach(function (c) { out.push(c.w); });
    } else if (step.move === "dos" || step.move === "again") {
      var A = sp.A, B = sp.B, pre = sp.pre;
      function P(brs, trap) { out.push(wf(F(pre.c, pre.e, pre.b.concat(brs)), vars, trap)); }
      if (pterms(A) === 1 && pterms(B) === 1 && (pcontent(A) > 1 || pcontent(B) > 1)) {
        var A2 = pscale(A, pcontent(A)), B2 = pscale(B, pcontent(B));
        P([Br(padd(A2, B2)), Br(psub(A2, B2))], "dosRoot");
      }
      if (pterms(B) > 1) P([Br(padd(A, B)), Br(psub(A, flipTerm(B, -1)))], "minusBracket");
      P([Br(psub(A, B), 2)], "dosSq");
      P([Br(padd(A, B), 2)], "dosSq");
      if (pterms(B) > 1) P([Br(padd(A, flipTerm(B, -1))), Br(psub(A, B))], "sign");
      if (pre.b.length) out.push(wf(F(pre.c, pre.e, [Br(flipTerm(pre.b[0].p, -1))].concat([Br(padd(A, B)), Br(psub(A, B))])), vars, "sign"));
      P([Br(padd(A, B)), Br(psub(B, A))], "sign");
    } else if (step.move === "group") {
      var fs = sp.fs;
      fs.forEach(function (f, j) {
        var ch = step.chunks[j];
        if ((ch.src >= 0 && ch.sign === 1) || ch.show === "f") return;   // the part before as it was, or a square already written
        function rep(g, trap) { var c = fs.slice(); c[j] = g; out.push(ws(c, vars, trap)); }
        var restChunk = ch.src < 0, inTrap = restChunk && f.c < 0 ? "negOut" : "sign";
        rep(fNeg(f), restChunk ? (f.c < 0 ? "negOut" : "sign") : "groupSign");
        f.b.forEach(function (x, bi) { if (pterms(x.p) > 1) rep(mapBr(f, bi, function (p) { return flipTerm(p, -1); }), inTrap); });
        if (Math.abs(f.c) > 1 && f.b.length === 1) rep(mapBr(f, 0, function (p) { return scaleTerm(p, -1, Math.abs(f.c)); }), "hcfDivide");
        if (restChunk && f.c < 0) rep(F(-f.c, f.e, f.b.map(function (x) { return Br(pscale(x.p, -1), x.k); })), "negOut");
        if (edeg(f.e)) { var e2 = f.e.slice(), li = e2.findIndex(function (x) { return x > 0; }); e2[li]--; rep(F(f.c, e2, f.b), "hcfDivide"); }
        if (!restChunk) f.b.forEach(function (x, bi) { if (pterms(x.p) > 1) rep(fNeg(mapBr(f, bi, function (p) { return flipTerm(p, -1); })), "groupSign"); });
        f.b.forEach(function (x, bi) { if (pterms(x.p) > 2) rep(mapBr(f, bi, function (p) { return flipTerm(p, 1); }), inTrap); });
      });
    } else if (step.move === "bracket") {
      var Bk = sp.B, qs = sp.qs, last = qs.length - 1;
      function two(list, trap) { out.push(wf(innerF(Bk, list, vars), vars, trap)); }
      function flipQ(q, idx) { return q.b.length ? F(q.c, q.e, q.b.map(function (x) { return Br(flipTerm(x.p, idx), x.k); })) : q; }
      two(qs.slice(0, last).concat([fNeg(qs[last])]), "sign");
      qs.forEach(function (q, j) {
        if (q.b.length || edeg(q.e) || Math.abs(q.c) !== 1) return;   // a bare ±1 left behind
        var others = qs.filter(function (x, i) { return i !== j; });
        if (others.length === 1) out.push(wf(F(others[0].c, others[0].e, others[0].b.concat([Br(Bk)])), vars, "one"));
      });
      // taking out another bracket: the first group's own bracket C, leaving B + (the rest)
      qs.forEach(function (q, j) {
        if (q.b.length !== 1 || edeg(q.e) || q.c !== 1 || peq(q.b[0].p, Bk)) return;
        var restQ = qs.filter(function (x, i) { return i !== j; });
        out.push(wf(innerF(q.b[0].p, [F(1, Z3, [Br(Bk)])].concat(restQ), vars), vars, "wrongBracket"));
      });
      // y(x + 4) − 2 taken as (x + 4)(y − 2)
      if (qs.length === 2 && qs[0].b.length === 1 && edeg(qs[0].e) && pIsConst(fPoly(qs[1])))
        out.push(wf(F(1, Z3, [Br(Bk), Br(qs[0].b[0].p), Br(padd(pmono(qs[0].c, qs[0].e), fPoly(qs[1])))]), vars, "expand"));
      // multiplied instead of added: B × (what the first group leaves) × (what the second leaves)
      var cc = 1, ee = [0, 0, 0], bb = [Br(Bk)];
      qs.forEach(function (q) { cc *= q.c; ee = [ee[0] + q.e[0], ee[1] + q.e[1], ee[2] + q.e[2]]; bb = bb.concat(q.b); });
      var same = bb.filter(function (x) { return peq(x.p, Bk); }).length;
      if (same > 1) bb = [Br(Bk, same)].concat(bb.filter(function (x) { return !peq(x.p, Bk); }));
      out.push(wf(F(cc, ee, bb), vars, "times"));
      two([flipQ(qs[0], -1)].concat(qs.slice(1)), "sign");
      two(qs.slice(0, last).concat([fNeg(flipQ(qs[last], -1))]), "sign");
      two([fNeg(qs[0])].concat(qs.slice(1)), "sign");
    }
    return out;
  }
  function optsFor(step, vars) {
    var right = { ok: true, s: step.to.s, p: step.to.p }, opts = [right], seen = {};
    seen[right.s] = 1;
    var polys = [right.p];
    function take(w) {
      if (opts.length >= 4 || seen[w.s]) return;
      if (w.partial ? !peq(w.p, right.p) : polys.some(function (p) { return peq(p, w.p); })) return;
      seen[w.s] = 1; polys.push(w.p);
      opts.push({ ok: false, s: w.s, p: w.p, trap: w.trap, partial: w.partial });
    }
    gen(step, vars).forEach(take);
    // fillers: a sign changed somewhere in the right line
    if (opts.length < 4 && step.to.f) {
      var f = step.to.f;
      f.b.forEach(function (x, bi) { if (pterms(x.p) > 1) take(wf(mapBr(f, bi, function (p) { return flipTerm(p, -1); }), vars, "sign")); });
      if (f.b.length > 1) take(wf(F(f.c, f.e, f.b.map(function (x) { return Br(flipTerm(x.p, -1), x.k); })), vars, "sign"));
      f.b.forEach(function (x, bi) { terms(x.p).forEach(function (t, ti) { take(wf(mapBr(f, bi, function (p) { return flipTerm(p, ti); }), vars, "sign")); }); });
    }
    opts.forEach(function (o) { o.html = mh(o.s); });
    return opts;
  }

  /* ---------- One question ---------- */
  var COLS = ["c0", "c1", "c3"];   // each part's colour; the other terms of the last part are c2
  function piece(k, h) { return "<span class=\"pc\" data-k=\"" + k + "\">" + h + "</span>"; }
  function stemOf(item) {
    return "Factorize" + item.parts.map(function (pt, i) {
      var expr = pt.chunks
        ? piece("P" + i, pt.chunks.map(function (ch, j) {
            var t = ch.text, lead = "";
            if (j && t.indexOf("+ ") === 0) { lead = "+ "; t = t.slice(2); }
            return (j ? " " : "") + (lead ? mh("+") + " " : "") + piece("C" + i + "." + j, mh(t));
          }).join(""))
        : piece("P" + i, mh(pt.q.s));
      return "<span class=\"qpart\">" + piece("L" + i, PARTS[i]) + " " + expr + (i === item.parts.length - 1 ? "." : ",") + "</span>";
    }).join("");
  }
  // the colour of a chunk: the colour of the part it repeats, or c2 for the other terms
  function chunkCol(ch) { return ch.src >= 0 ? COLS[ch.src] : "c2"; }
  function srcWords(ch) { return PARTS[ch.src]; }

  function hencePlan(item, i) {   // the "how" lines for the group step of part i
    var pt = item.parts[i], V = item.vars, out = [];
    pt.chunks.forEach(function (ch) {
      if (ch.src >= 0) out.push("The terms of " + srcWords(ch) + (ch.sign < 0 ? ", with opposite signs," : "") + " give `" + fStr(ch.f, V) + "`.");
      else if (ch.show === "f") out.push("`" + fStr(ch.f, V) + "` is already a square.");
      else out.push("Take out `" + (ch.f.c === -1 && !edeg(ch.f.e) ? "−1" : mstr(ch.f.c, ch.f.e, V)) + "` from the other terms.", "`" + printPoly(ch.p, V) + " = " + fStr(ch.f, V) + "`");
    });
    return out;
  }
  function crossCheck(sp, V) {   // "Check the middle term." then "2r × 4s + (−7s) × 3r = −13rs"
    function t(c, i) { var s = i >= 0 ? (c === 1 ? "" : c === -1 ? "−" : ns(c)) + V[i] : ns(c); return c < 0 ? "(" + s + ")" : s; }
    var uv = sp.v >= 0 ? (sp.u < sp.v ? V[sp.u] + V[sp.v] : V[sp.v] + V[sp.u]) : V[sp.u];
    function m(c) { return (c === 1 ? "" : c === -1 ? "−" : ns(c)) + uv; }
    return "Check the middle term. `" + t(sp.p1, sp.u) + " × " + t(sp.q2, sp.v) + " + " + t(sp.q1, sp.v) + " × " + t(sp.p2, sp.u) + " = " + m(sp.b) + "`";
  }
  // the worked solution as blocks: part, how (what to do, blue italic), work (aligned lines), p (written steps)
  function solutionOf(item) {
    var V = item.vars, out = [];
    item.parts.forEach(function (pt, i) {
      out.push({ part: PARTS[i], pi: i });
      var rows = [[pt.q.s, ""]], hows = [], after = [];
      pt.steps.forEach(function (st) {
        if (st.move === "group") hows = hows.concat(hencePlan(item, i));
        else if (st.move === "bracket") { hows.push("Take out the common bracket `(" + printPoly(st.spec.B, V) + ")`."); if (st.spec.mid) rows.push([st.spec.mid, ""]); }
        else if (st.move === "dos" && st.spec.mid) { hows.push(st.how); rows.push([st.spec.mid, ""]); }
        else hows.push(st.how);
        rows.push([st.to.s, NOTE[st.move]]);
        if (st.move === "cross") after.push(crossCheck(st.spec, V));
      });
      if (pt.hence && !pt.chunks) hows.push("The bracket is the expression of (a), so use the answer of (a).");
      out.push({ how: hows, pi: i });
      out.push({ work: rows, pi: i });
      if (after.length) out.push({ p: after, pi: i });
    });
    return out;
  }
  // what a step does, one sentence a line (shown after a wrong pick and in the worked solution)
  function stepHow(item, st) {
    if (st.move === "group") return hencePlan(item, st.part);
    if (st.move === "cross") return [st.how, crossCheck(st.spec, item.vars)];
    return [st.how];
  }
  // optional faster routes, behind "Show a faster route"
  var CALC_SETS = [[2, 3, 5], [3, 2, 5], [2, 5, 3], [3, 5, 2], [5, 2, 3], [4, 3, 2]];
  function calcLetters(V) {
    if (V === "xy") return ["X", "Y"]; if (V === "ab") return ["A", "B"]; if (V === "cd") return ["C", "D"];
    return ["X", "Y", "A"].slice(0, V.length);
  }
  function fasterOf(item) {
    var V = item.vars, out = [], seen = {};
    item.parts.forEach(function (pt) {
      pt.steps.forEach(function (st) {
        if (st.move !== "cross" || seen.cross) return;
        var sp = st.spec, b1 = crossBr(V, sp.u, sp.v, sp.p1, sp.q1), b2 = crossBr(V, sp.u, sp.v, sp.p2, sp.q2);
        var quad = printPoly(padd(padd(pscale(pv(sp.u, 2), sp.a), sp.v >= 0 ? pscale(pmul(pv(sp.u), pv(sp.v)), sp.b) : pscale(pv(sp.u), sp.b)), sp.v >= 0 ? pscale(pv(sp.v, 2), sp.c) : pc(sp.c)), V);
        var u = V[sp.u];
        if (peq(b1, b2)) {
          seen.cross = 1;
          var A = printPoly(pscale(pv(sp.u), sp.p1), V), Bs = sp.v >= 0 ? printPoly(pscale(pv(sp.v), Math.abs(sp.q1)), V) : String(Math.abs(sp.q1));
          out.push("It is a perfect square. `" + quad + " = (" + A + ")^2 " + (sp.q1 < 0 ? "−" : "+") + " 2(" + A + ")(" + Bs + ") + " + (/^[0-9]+$/.test(Bs) ? Bs + "^2" : "(" + Bs + ")^2") + " = (" + printPoly(b1, V) + ")^2`.");
          return;
        }
        seen.cross = 1;
        if (sp.a === 1) {
          out.push("Two numbers with product `" + ns(sp.c) + "` and sum `" + ns(sp.b) + "`: `" + ns(sp.q1) + "` and `" + ns(sp.q2) + "`. So `" + quad + " = (" + printPoly(b1, V) + ")(" + printPoly(b2, V) + ")`.");
        } else {
          function root(p, q) { var g = gcd(p, q), n = -q / g, d = p / g; return d === 1 ? ns(n) : (n < 0 ? "−" : "") + "[[" + Math.abs(n) + "/" + d + "]]"; }
          var one = sp.v >= 0 ? " Substitute `" + V[sp.v] + " = 1`." : "";
          var eqn = sp.v >= 0 ? printPoly(padd(padd(pscale(pv(sp.u, 2), sp.a), pscale(pv(sp.u), sp.b)), pc(sp.c)), V) : quad;
          out.push("Quadratic formula program on the calculator." + one + " `" + eqn + " = 0` gives `" + u + " = " + root(sp.p1, sp.q1) + "` or `" + u + " = " + root(sp.p2, sp.q2) + "`. So the brackets are `(" + printPoly(b1, V) + ")` and `(" + printPoly(b2, V) + ")`.");
        }
      });
    });
    return out;
  }
  // a way to check the answer on the calculator with CALC (the students' calculators have no SOLVE); not a faster route (owner)
  function calcCheckOf(item) {
    var V = item.vars;
    var L = calcLetters(V), pt = item.parts[item.parts.length - 1], vals = null;
    for (var i = 0; i < CALC_SETS.length && !vals; i++) if (pval(pt.q.p, CALC_SETS[i]) !== 0) vals = CALC_SETS[i];
    function toCalc(s) { return s.replace(/[a-zα]/g, function (ch) { var k = V.indexOf(ch); return k >= 0 ? L[k] : ch; }); }
    var nm = V.split("").map(function (ch, k) { return L[k] + " for " + ch; }), names = nm.length > 1 ? nm.slice(0, -1).join(", ") + " and " + nm[nm.length - 1] : nm[0];
    var at = V.split("").map(function (ch, k) { return L[k] + " = " + vals[k]; }).join(", ");
    var val = ns(pval(pt.q.p, vals));
    return "Use " + names + ". Type the question `" + toCalc(pt.q.s) + "`. Press CALC and enter " + at + ": it gives `" + val + "`. Type your answer `" + toCalc(pt.steps[pt.steps.length - 1].to.s) + "` and press CALC again. It must also give `" + val + "`.";
  }

  function build(key, v, real) {
    var f = FORMS[key], V = f.vars, parts = f.build(v, V);
    var item = { form: key, paper: f.paper, label: real ? f.paper : "Like DSE " + f.paper, real: !!real, kind: f.kind, kindName: KINDS[f.kind],
      vars: V, v: v, parts: parts, start: parts.some(function (pt) { return pt.chunks; }) ? START : START_SHORT };
    parts.forEach(function (pt, i) {
      pt.i = i; pt.label = PARTS[i]; pt.col = COLS[i];
      pt.answer = pt.steps[pt.steps.length - 1].to;
      pt.f = pt.steps[pt.steps.length - 1].to.f;
      pt.count = fCount(pt.f);
      pt.steps.forEach(function (st) { if (st.move === "group") st.chunks = pt.chunks; });
      if (pt.chunks) pt.chunks.forEach(function (ch) { ch.col = chunkCol(ch); ch.count = fCount(ch.f); ch.needs = !(ch.src >= 0 && ch.sign === 1) && ch.show !== "f"; });
    });
    item.steps = [];
    parts.forEach(function (pt, i) { pt.steps.forEach(function (st, n) { st.part = i; st.n = n; st.opts = optsFor(st, V); item.steps.push(st); }); });
    item.stem = stemOf(item);
    item.answers = parts.map(function (pt) { return pt.label + " " + pt.answer.s; });
    item.solution = solutionOf(item);
    item.faster = fasterOf(item);
    item.check = calcCheckOf(item);
    return item;
  }
  function twinOk(item, ref) {
    if (!item.steps.every(function (st) { return st.opts.length === 4; })) return false;
    if (item.parts.some(function (pt, i) { return pt.q.s === ref.parts[i].q.s; })) return false;
    // every bracket of an answer is free of a number factor, and no bracket is a plain letter
    return item.parts.every(function (pt) { return pt.f.b.every(function (x) { return pcontent(x.p) === 1 && pterms(x.p) > 1; }); });
  }
  var realCache = {};
  function real(key) { if (!realCache[key]) realCache[key] = build(key, FORMS[key].ref, true); return realCache[key]; }
  function twin(key) {
    var ref = real(key);
    for (var t = 0; t < 4000; t++) {
      var v = FORMS[key].rand(); if (!v) continue;
      var item = build(key, v, false);
      if (twinOk(item, ref)) return item;
    }
    throw new Error("no twin found for " + key);
  }

  /* ---------- Stage 1, First move: one line, five moves ---------- */
  function situations(item) {
    var out = [];
    item.parts.forEach(function (pt, i) {
      var lines = [pt.q].concat(pt.steps.map(function (st) { return st.to; }));
      lines.forEach(function (l, j) {
        var nt = pterms(l.p);
        var sk = j ? "half" : nt === 2 ? "two" : nt === 3 ? "three" : "long";
        var st = pt.steps[j];
        out.push({ sk: sk, part: i, j: j, line: l, right: st ? MOVE_OF[st.move] : "done", step: st || null, final: !st });
      });
    });
    return out;
  }
  function decideTrap(right, chosen, sk) {
    if (right === chosen) return null;
    if (right === "done") return "notDone";
    if (chosen === "done") return right === "group" ? "noGroup" : "stopEarly";
    if (right === "hcf") return sk === "half" ? "bracketNext" : "skipHcf";
    if (right === "group") return chosen === "hcf" ? "noCommon" : "noGroup";
    if (chosen === "hcf") return "noCommon";
    return "count";
  }
  function context(item, i) {   // what the parts before give, shown when part i uses them
    if (!item.parts[i].hence) return [];
    return item.parts.slice(0, i).map(function (pt) { return "From " + pt.label + ": `" + pt.q.s + " = " + pt.answer.s + "`."; });
  }
  function oneStep(sk, key) {
    key = key || pick(REAL_ORDER);
    var it = Math.random() < 0.3 ? real(key) : twin(key), all = situations(it);
    var kinds = sk ? [sk] : Object.keys(STEP_KINDS).filter(function (k) { return all.some(function (s) { return s.sk === k; }); });
    var k = pick(kinds), cands = all.filter(function (s) { return s.sk === k; });
    if (!cands.length) return oneStep(sk, null);
    if (k === "half") {   // as many lines that need another move as finished ones
      var go = cands.filter(function (s) { return !s.final; }), stop = cands.filter(function (s) { return s.final; });
      cands = go.length && (Math.random() < 0.55 || !stop.length) ? go : stop;
    }
    var s = pick(cands);
    return { kind: k, src: it, part: s.part, line: s.line, right: s.right, step: s.step, ctx: context(it, s.part),
      prompt: "What is the next move?" };
  }

  var api = {
    gcd: gcd, ns: ns, shuffle: shuffle, pick: pick, esc: esc, mh: mh, mt: mt, plain: plain,
    pc: pc, pv: pv, padd: padd, psub: psub, pmul: pmul, ppow: ppow, pscale: pscale, peq: peq, pterms: pterms, pdeg: pdeg, pcontent: pcontent, pval: pval, terms: terms,
    printPoly: printPoly, fStr: fStr, F: F, fPoly: fPoly, fCount: fCount, sumStr: sumStr,
    parse: parse, astPoly: astPoly, analyse: analyse, judge: judge,
    START: START, FORMS: FORMS, REAL_ORDER: REAL_ORDER, TRAPS: TRAPS, KINDS: KINDS, KIND_ORDER: KIND_ORDER, STEP_KINDS: STEP_KINDS, MOVES: MOVES, MOVE_OF: MOVE_OF, NOTE: NOTE, PARTS: PARTS, COLS: COLS,
    real: real, twin: twin, build: build, oneStep: oneStep, stepHow: stepHow, situations: situations, decideTrap: decideTrap, context: context, crossCheck: crossCheck,
    formKeys: REAL_ORDER.slice()
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FactCore = api;
})(this);
