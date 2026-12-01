/* Compound inequalities trainer: the 15 question forms, their twins, and the One step drill.
   A question is two linear inequalities in x, joined by "and" (or "both", or a double inequality) or "or",
   then a part (b) about integers. Every number is an exact fraction, so ends and answers are checked without rounding.
   The real DSE questions are the forms fed the paper's own numbers; twins are the same forms fed new numbers.
   Maths strings use "−" for minus and [[num/den]] for a fraction; mh() turns them into HTML.
   In prose, `...` marks maths (mt()). Works in the browser (window.IneqCore) and in Node (tools/check_core.js). */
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
  function eq(a, b) { a = q(a); b = q(b); return a.n === b.n && a.d === b.d; }
  function cmp(a, b) { a = q(a); b = q(b); var x = a.n * b.d - b.n * a.d; return x < 0 ? -1 : x > 0 ? 1 : 0; }
  function isInt(a) { return q(a).d === 1; }
  function val(a) { a = q(a); return a.n / a.d; }
  function floorQ(a) { a = q(a); return Math.floor(a.n / a.d); }
  function ceilQ(a) { a = q(a); return Math.ceil(a.n / a.d); }
  function terminates(a) { var d = q(a).d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; }
  function dec(a) {
    a = q(a);
    var neg = a.n < 0, n = Math.abs(a.n), d = a.d, s = String(Math.floor(n / d)), r = n % d, k = 0;
    if (r) { s += "."; while (r && k < 8) { r *= 10; s += Math.floor(r / d); r %= d; k++; } }
    return (neg ? "−" : "") + s;
  }
  // a number as maths: a decimal when it ends (4.8, −4.25), otherwise a fraction
  function num(a) {
    a = q(a);
    if (terminates(a)) return dec(a);
    return (a.n < 0 ? "−" : "") + "[[" + Math.abs(a.n) + "/" + a.d + "]]";
  }
  function ns(n) { return n < 0 ? "−" + Math.abs(n) : String(n); }   // an integer with a true minus sign
  // a number typed by a student: 4.8, −4.5, -9/2, 24/5 (null if it is not a number)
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
  function sgn(n) { return n < 0 ? -1 : n > 0 ? 1 : 0; }

  /* ---------- Maths to HTML ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function plainM(s) { return esc(s).replace(/x/g, "<i>x</i>").replace(/X/g, "<i>X</i>"); }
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

  /* ---------- One inequality ---------- */
  // a side: m(px + q)/d + c; cf writes the number first (19 − 7x). A number alone is p = 0.
  function S(m, p, q, d, c, cf) { return { m: m, p: p, q: q, d: d || 1, c: c || 0, cf: !!cf }; }
  function K(v) { return S(1, 0, v, 1, 0); }
  var FLIP = { "<": ">", ">": "<", "≤": "≥", "≥": "≤" };
  var SWAP = { "<": "≤", "≤": "<", ">": "≥", "≥": ">" };   // the same direction, the other end rule
  function isLess(op) { return op === "<" || op === "≤"; }
  function xt(p) { return p === 1 ? "x" : p === -1 ? "−x" : ns(p) + "x"; }
  function lin(p, q0, cf) {
    if (p === 0) return ns(q0);
    if (q0 === 0) return xt(p);
    var ax = Math.abs(p) === 1 ? "x" : Math.abs(p) + "x";
    return cf ? ns(q0) + (p > 0 ? " + " : " − ") + ax : xt(p) + (q0 > 0 ? " + " : " − ") + Math.abs(q0);
  }
  function sideText(s) {
    if (s.p === 0 && s.m === 1 && s.d === 1) return ns(s.q + s.c);
    var core = lin(s.p, s.q, s.cf);
    if (s.m !== 1) core = (s.m === -1 ? "−" : ns(s.m)) + "(" + core + ")";
    var t = s.d > 1 ? "[[" + core + "/" + s.d + "]]" : core;
    if (s.c) t += (s.c > 0 ? " + " : " − ") + Math.abs(s.c);
    return t;
  }
  function ineqText(I) { return sideText(I.L) + " " + I.op + " " + sideText(I.R); }
  function isGiven(I) { return I.L.p !== 0 && I.L.m === 1 && I.L.d === 1 && I.L.q === 0 && I.L.p === 1 && I.R.p === 0; }   // already x ≤ −5
  function coef(s, D) { var f = D / s.d; return { a: s.m * s.p * f, b: s.m * s.q * f + s.c * D }; }
  function solve(I) {
    var D = lcm(I.L.d, I.R.d), L = coef(I.L, D), R = coef(I.R, D), A = L.a - R.a, B = R.b - L.b;
    if (A === 0) return null;
    return { D: D, L: L, R: R, A: A, B: B, op: A < 0 ? FLIP[I.op] : I.op, v: Q(B, A) };
  }
  // after multiplying both sides by D, before expanding
  function clearedText(s, D) {
    if (s.d === D) {
      var core = lin(s.p, s.q, s.cf);
      if (s.m !== 1) core = (s.m === -1 ? "−" : ns(s.m)) + "(" + core + ")";
      return s.c ? core + (s.c * D > 0 ? " + " : " − ") + Math.abs(s.c * D) : core;
    }
    if (s.p === 0) return ns(D * s.q);
    var M = s.m * D / s.d;
    return ns(M) + "(" + lin(s.p, s.q, s.cf) + ")";
  }
  // the working, one line per step: [left, sign, right, what was done]
  function working(I) {
    var s = solve(I), rows = [[sideText(I.L), I.op, sideText(I.R), ""]];
    function push(l, op, r, note) { var last = rows[rows.length - 1]; if (last[0] === l && last[1] === op && last[2] === r) return; rows.push([l, op, r, note]); }
    if (s.D > 1) push(clearedText(I.L, s.D), I.op, clearedText(I.R, s.D), "× " + s.D);
    push(lin(s.L.a, s.L.b, I.L.cf), I.op, lin(s.R.a, s.R.b, I.R.cf), "expand");
    var mx = s.R.a !== 0, mn = s.L.b !== 0;
    push(xt(s.A), I.op, ns(s.B), mx && mn ? "x terms left, numbers right" : mx ? "x terms to the left" : "numbers to the right");
    if (s.A !== 1) push("x", s.op, num(s.v), "÷ " + (s.A < 0 ? "(" + ns(s.A) + "), reverse" : s.A));
    return rows;
  }
  function rayText(op, v) { return "x " + op + " " + num(v); }

  // the usual wrong ranges for one inequality, each with the mistake it shows
  function wrongSolves(I) {
    var s = solve(I), out = [];
    function W(A, B, trap) {
      if (!A || !isFinite(A) || !isFinite(B)) return;
      out.push({ op: A < 0 ? FLIP[I.op] : I.op, v: Q(B, A), trap: trap });
    }
    if (s.A < 0) out.push({ op: I.op, v: s.v, trap: "noflip" });
    else out.push({ op: FLIP[I.op], v: s.v, trap: "flip" });
    // only the fraction multiplied by the denominator
    if (s.D > 1) {
      var fl = I.L.d > 1, F = fl ? I.L : I.R, O = fl ? I.R : I.L, Fc, Oc;
      if (F.c) { Fc = { a: F.m * F.p, b: F.m * F.q + F.c }; Oc = coef(O, s.D); }
      else { Fc = { a: F.m * F.p, b: F.m * F.q }; Oc = coef(O, 1); }
      var Lc = fl ? Fc : Oc, Rc = fl ? Oc : Fc;
      W(Lc.a - Rc.a, Rc.b - Lc.b, "frac");
    }
    // a bracket expanded wrongly: 2(x − 3) as 2x − 3, −2(3x + 2) as −6x + 4
    ["L", "R"].forEach(function (k) {
      var sd = I[k], M = sd.m * s.D / sd.d;
      if (sd.p === 0 || sd.q === 0 || Math.abs(M) === 1 || (sd.m === 1 && sd.d === s.D)) return;
      var b = (M < 0 ? -M * sd.q : sd.q) + sd.c * s.D, L = k === "L" ? { a: s.L.a, b: b } : s.L, R = k === "R" ? { a: s.R.a, b: b } : s.R;
      W(L.a - R.a, R.b - L.b, "bracket");
    });
    // a number moved without changing its sign
    if (s.L.b !== 0) W(s.A, s.R.b + s.L.b, "move");
    // divided the wrong way round
    if (s.B !== 0 && Math.abs(s.A) !== 1) out.push({ op: s.op, v: Q(s.A, s.B), trap: "inv" });
    return out;
  }

  /* ---------- Ranges: x < a, a < x ≤ b, all real numbers, ... ---------- */
  // { t: "lt" | "gt", v, inc } | { t: "btw", lo, loInc, hi, hiInc } | { t: "all" } | { t: "except", v } | { t: "none" } | { t: "two" } | { t: "point" }
  function ray(op, v) { return { t: isLess(op) ? "lt" : "gt", v: q(v), inc: op === "≤" || op === "≥" }; }
  function rayOp(r) { return r.t === "lt" ? (r.inc ? "≤" : "<") : (r.inc ? "≥" : ">"); }
  function AND(a, b) {
    if (a.t === b.t) {
      var c = cmp(a.v, b.v), keepA = a.t === "lt" ? c < 0 : c > 0;
      if (c === 0) return { t: a.t, v: a.v, inc: a.inc && b.inc };
      return keepA ? a : b;
    }
    var lo = a.t === "gt" ? a : b, hi = a.t === "lt" ? a : b, c2 = cmp(lo.v, hi.v);
    if (c2 < 0) return { t: "btw", lo: lo.v, loInc: lo.inc, hi: hi.v, hiInc: hi.inc };
    if (c2 === 0 && lo.inc && hi.inc) return { t: "point", v: lo.v };
    return { t: "none" };
  }
  function OR(a, b) {
    if (a.t === b.t) {
      var c = cmp(a.v, b.v), keepA = a.t === "lt" ? c > 0 : c < 0;
      if (c === 0) return { t: a.t, v: a.v, inc: a.inc || b.inc };
      return keepA ? a : b;
    }
    var lo = a.t === "gt" ? a : b, hi = a.t === "lt" ? a : b, c2 = cmp(lo.v, hi.v);
    if (c2 < 0) return { t: "all" };
    if (c2 === 0) return lo.inc || hi.inc ? { t: "all" } : { t: "except", v: lo.v };
    return { t: "two" };
  }
  function join(conn, a, b) { return conn === "or" ? OR(a, b) : AND(a, b); }
  function rangeText(r) {
    switch (r.t) {
      case "lt": case "gt": return "`x " + rayOp(r) + " " + num(r.v) + "`";
      case "btw": return "`" + num(r.lo) + " " + (r.loInc ? "≤" : "<") + " x " + (r.hiInc ? "≤" : "<") + " " + num(r.hi) + "`";
      case "all": return "all real numbers";
      case "except": return "`x ≠ " + num(r.v) + "`";
      case "none": return "no solution";
    }
    return "?";
  }
  function rangeKey(r) {
    switch (r.t) {
      case "lt": case "gt": return r.t + rayOp(r) + dec(mul(r.v, 1e6));
      case "btw": return "btw" + dec(mul(r.lo, 1e6)) + (r.loInc ? "i" : "e") + dec(mul(r.hi, 1e6)) + (r.hiInc ? "i" : "e");
      case "except": return "ex" + dec(mul(r.v, 1e6));
    }
    return r.t;
  }
  function inRange(r, x) {
    switch (r.t) {
      case "lt": return r.inc ? cmp(x, r.v) <= 0 : cmp(x, r.v) < 0;
      case "gt": return r.inc ? cmp(x, r.v) >= 0 : cmp(x, r.v) > 0;
      case "btw": return (r.loInc ? cmp(x, r.lo) >= 0 : cmp(x, r.lo) > 0) && (r.hiInc ? cmp(x, r.hi) <= 0 : cmp(x, r.hi) < 0);
      case "all": return true;
      case "except": return !eq(x, r.v);
    }
    return false;
  }
  function bounded(r, side) { return r.t === "btw" || (side === "up" ? r.t === "lt" : r.t === "gt"); }
  // the integers in a range, within −200 to 200
  function ints(r) { var a = []; for (var i = -200; i <= 200; i++) if (inRange(r, i)) a.push(i); return a; }

  /* ---------- Part (b): integers ---------- */
  var ASKS = {
    count: { name: "how many integers", q: "How many integers satisfy (*)?" },
    countPos: { name: "how many positive integers", q: "How many positive integers satisfy (*)?" },
    countNeg: { name: "how many negative integers", q: "How many negative integers satisfy (*)?" },
    greatest: { name: "the greatest integer", q: "What is the greatest integer satisfying (*)?" },
    least: { name: "the least integer", q: "What is the least integer satisfying (*)?" },
    greatestNeg: { name: "the greatest negative integer", q: "What is the greatest negative integer satisfying (*)?" },
    all: { name: "all the integers", q: "Which integers satisfy (*)?" }
  };
  function askAnswer(ask, r) {
    var L = ints(r);
    switch (ask) {
      case "count": return bounded(r, "up") && bounded(r, "down") ? L.length : null;
      case "countPos": return bounded(r, "up") ? L.filter(function (i) { return i > 0; }).length : null;
      case "countNeg": return bounded(r, "down") ? L.filter(function (i) { return i < 0; }).length : null;
      case "greatest": return bounded(r, "up") && L.length ? L[L.length - 1] : null;
      case "least": return bounded(r, "down") && L.length ? L[0] : null;
      case "greatestNeg": { var n = L.filter(function (i) { return i < 0; }); return n.length ? n[n.length - 1] : null; }
      case "all": return bounded(r, "up") && bounded(r, "down") ? L : null;
    }
    return null;
  }
  function ansText(a) { return Array.isArray(a) ? "`" + a.map(ns).join(", ") + "`" : "`" + ns(a) + "`"; }
  function ansKey(a) { return Array.isArray(a) ? a.join(",") : String(a); }
  // the same range with one end changed (end rule swapped, or a fractional end pushed to the integer outside it)
  function endVariants(r) {
    var out = [];
    function copy(x) { var c = {}; for (var k in x) c[k] = x[k]; return c; }
    if (r.t === "lt" || r.t === "gt") {
      if (isInt(r.v)) { var a = copy(r); a.inc = !r.inc; out.push([a, "end"]); }
      else { var b = copy(r); b.v = q(r.t === "lt" ? ceilQ(r.v) : floorQ(r.v)); b.inc = true; out.push([b, "side"]); }
    } else if (r.t === "btw") {
      ["lo", "hi"].forEach(function (e) {
        var c = copy(r);
        if (isInt(r[e])) { c[e + "Inc"] = !r[e + "Inc"]; out.push([c, "end"]); }
        else { c[e] = q(e === "lo" ? floorQ(r.lo) : ceilQ(r.hi)); c[e + "Inc"] = true; out.push([c, "side"]); }
      });
    } else if (r.t === "except") out.push([{ t: "all" }, "end"]);
    return out;
  }
  function wrongAnswers(ask, r) {
    var out = [];
    endVariants(r).forEach(function (x) { out.push([askAnswer(ask, x[0]), x[1]]); });
    var L = ints(r);
    if (ask === "countPos") out.push([L.filter(function (i) { return i >= 0; }).length, "zero"]);
    if (ask === "countNeg") out.push([L.filter(function (i) { return i <= 0; }).length, "zero"]);
    if (ask === "greatestNeg" && inRange(r, 0)) out.push([0, "zero"]);
    if (ask === "greatest") out.push([askAnswer("least", r), "which"]);
    if (ask === "least") out.push([askAnswer("greatest", r), "which"]);
    if (ask === "countPos") { out.push([askAnswer("count", r), "which"]); if (bounded(r, "down")) out.push([L.filter(function (i) { return i < 0; }).length, "which"]); }
    if (ask === "countNeg" && bounded(r, "up")) out.push([L.filter(function (i) { return i > 0; }).length, "which"]);
    if (ask === "greatestNeg") out.push([askAnswer("least", r), "which"]);
    // near misses, with no named mistake
    var a = askAnswer(ask, r);
    if (Array.isArray(a)) { out.push([a.slice(1), null], [[a[0] - 1].concat(a), null], [a.concat([a[a.length - 1] + 1]), null]); }
    else out.push([a + 1, null], [a - 1, null], [a + 2, null]);
    if (ask.indexOf("count") === 0) out = out.filter(function (w) { return w[0] === null || w[0] >= 0; });
    return out;
  }
  // the integers, written out for a worked solution
  function intsExplain(ask, r) {
    var L = ints(r), a = askAnswer(ask, r), lines = [], list;
    function li(arr) { return arr.length > 7 ? arr.slice(0, 3).map(ns).join(", ") + ", …, " + ns(arr[arr.length - 1]) : arr.map(ns).join(", "); }
    if (r.t === "all") lines.push("Every integer satisfies the inequality.");
    else if (r.t === "except") lines.push("Every integer except `" + num(r.v) + "` satisfies the inequality.");
    else if (r.t === "lt") { list = L.slice(-3).reverse(); lines.push("The integers are `" + list.map(ns).join(", ") + ", …`"); }
    else if (r.t === "gt") { list = L.slice(0, 3); lines.push("The integers are `" + list.map(ns).join(", ") + ", …`"); }
    else lines.push("The integers are `" + li(L) + "`.");
    switch (ask) {
      case "count": lines.push("There are `" + a + "` integers."); break;
      case "countPos": lines.push("The positive ones are `" + li(L.filter(function (i) { return i > 0; })) + "`.", "So there are `" + a + "`."); break;
      case "countNeg": lines.push("The negative ones are `" + li(L.filter(function (i) { return i < 0; })) + "`.", "So there are `" + a + "`."); break;
      case "greatest": lines.push("The greatest integer is `" + ns(a) + "`."); break;
      case "least": lines.push("The least integer is `" + ns(a) + "`."); break;
      case "greatestNeg": lines.push("The greatest negative integer is `" + ns(a) + "`."); break;
      case "all": break;
    }
    return lines;
  }

  /* ---------- Wrong moves (names used on My progress; tips shown only there) ---------- */
  var TRAPS = {
    noflip:  { name: "Not reversing the inequality sign", tip: "Reverse the inequality sign when you multiply or divide by a negative. `−10x > −48` gives `x < 4.8`." },
    flip:    { name: "Reversing the inequality sign wrongly", tip: "Reverse the inequality sign only if you multiply or divide by a negative. `4x < −17` gives `x < −4.25`: the sign stays, even though −17 is negative." },
    frac:    { name: "Multiplying only the fraction", tip: "Multiply every term on both sides by the denominator. `(5x + 7) ÷ 4 − 1 < 2x` gives `5x + 7 − 4 < 8x`." },
    bracket: { name: "Expanding a bracket wrongly", tip: "Multiply every term in the bracket, with its sign. `−2(3x + 2) = −6x − 4` and `2(x − 3) = 2x − 6`." },
    move:    { name: "Moving a number without changing its sign", tip: "A term changes sign when it moves to the other side. `4x + 6 > 14x − 42` gives `4x − 14x > −42 − 6`." },
    inv:     { name: "Dividing in the wrong order", tip: "Divide the constant by the coefficient of `x`. `2x > −9` gives `x > −9 ÷ 2`, so `x > −4.5`." },
    andor:   { name: "Mixing up “and” and “or”", tip: "“And” (or “both”) keeps only the numbers that satisfy both. “Or” keeps every number that satisfies at least one." },
    keep:    { name: "Keeping the wrong range", tip: "Two ranges pointing the same way. “And” keeps the overlap; “or” keeps the larger range. `x < 3` and `x ≤ −4` gives `x ≤ −4`." },
    none:    { name: "Writing “no solution” for “or”", tip: "With “or”, a number only needs to satisfy one of the two. `x > −12` or `x ≤ −5` covers every number." },
    end:     { name: "Getting an endpoint wrong", tip: "`<` and `>` exclude the endpoint. `≤` and `≥` include it. `1 < x ≤ 5` includes 2, 3, 4 and 5." },
    zero:    { name: "Counting 0 as positive or negative", tip: "0 is neither positive nor negative. Positive integers start at 1, and negative integers end at −1." },
    side:    { name: "Taking the integer on the wrong side of the endpoint", tip: "The integer must be inside the range. Below −2.2 the greatest integer is −3, not −2. Above 6.25 the least is 7." },
    which:   { name: "Answering the wrong part (b) question", tip: "Reread part (b): greatest or least, how many, positive or negative." }
  };

  var KINDS = {
    andBtw: "And: between two endpoints",
    andIn: "And: one range inside the other",
    orIn: "Or: one range inside the other",
    orAll: "Or: all real numbers, or x ≠ a"
  };
  var KIND_ORDER = ["andBtw", "andIn", "orIn", "orAll"];
  var STEP_KINDS = { solve: "Solve one inequality", join: "Join two ranges", ints: "Integers in part (b)" };
  function kindOf(conn, r1, r2, r) {
    if (conn === "or") return r.t === "all" || r.t === "except" ? "orAll" : "orIn";
    return r.t === "btw" ? "andBtw" : "andIn";
  }
  // shown after "Universal start:" once a question is done
  var START = {
    and: "solve each, then keep what satisfies both.",
    or: "solve each, then keep what satisfies at least one."
  };

  /* ---------- The 15 question forms (the paper's own numbers) ---------- */
  // style: both ("Find the range of values of x which satisfy both … and …"), solveBoth ((a) solves one, (b) joins),
  // compound ("Consider the compound inequality … and/or … (*)"), double (a < … ≤ b). b: part (b), {A:…} is the ask.
  var FORMS = {
    "2012": { paper: "2012 Q6", conn: "and", style: "both", ask: "countPos", ci: 0,
      I: [{ L: S(1, 4, 6, 7), op: ">", R: S(2, 1, -3) }, { L: S(1, 2, -10), op: "≤", R: K(0) }],
      b: "{A:How many positive integers} satisfy both the inequalities in (a)?" },
    "2013": { paper: "2013 Q5", conn: "and", style: "solveBoth", ask: "all", ci: 0,
      I: [{ L: S(1, -7, 19, 3, 0, true), op: ">", R: S(1, -5, 23, 1, 0, true) }, { L: S(1, -2, 18, 1, 0, true), op: "≥", R: K(0) }],
      b: "{A:Find all integers} satisfying {J:both} the inequalities {I1} and {I2}." },
    "2015": { paper: "2015 Q5", conn: "and", style: "both", ask: "least", ci: 0,
      I: [{ L: S(1, -3, 7, 5, 0, true), op: "≤", R: S(2, 1, 2) }, { L: S(1, 4, -13), op: ">", R: K(0) }],
      b: "Write down the {A:least integer} which satisfies both inequalities in (a)." },
    "2016": { paper: "2016 Q6", conn: "or", style: "compound", ask: "greatestNeg", ci: 0,
      I: [{ L: S(1, 1, 6), op: "<", R: S(6, 1, 11) }, { L: S(1, 1, 0), op: "≤", R: K(-5) }],
      b: "Write down the {A:greatest negative integer} satisfying (*)." },
    "2017": { paper: "2017 Q5", conn: "and", style: "both", ask: "count", ci: 0,
      I: [{ L: S(7, 1, -2), op: "≤", R: S(1, 11, 8, 3) }, { L: S(1, -1, 6, 1, 0, true), op: "<", R: K(5) }],
      b: "{A:How many integers} satisfy both inequalities in (a)?" },
    "2018": { paper: "2018 Q6", conn: "and", style: "both", ask: "greatest", ci: 0,
      I: [{ L: S(1, -1, 3, 2, 0, true), op: ">", R: S(1, 2, 7) }, { L: S(1, 1, 8), op: "≥", R: K(0) }],
      b: "Write down the {A:greatest integer} satisfying both inequalities in (a)." },
    "2019": { paper: "2019 Q6", conn: "and", style: "solveBoth", ask: "count", ci: 0,
      I: [{ L: S(1, 7, 26, 4), op: "≤", R: S(2, 3, -1) }, { L: S(1, -5, 45, 1, 0, true), op: "≥", R: K(0) }],
      b: "{A:Find the number of integers} satisfying {J:both} inequalities {I1} and {I2}." },
    "2020": { paper: "2020 Q6", conn: "or", style: "compound", ask: "greatestNeg", ci: 0,
      I: [{ L: S(1, -1, 3, 1, 0, true), op: ">", R: S(1, -1, 7, 2, 0, true) }, { L: S(1, 1, 5, 1, 0, true), op: ">", R: K(4) }],
      b: "Write down the {A:greatest negative integer} satisfying (*)." },
    "2021": { paper: "2021 Q4", conn: "and", style: "both", ask: "countPos", ci: 0,
      I: [{ L: S(7, 1, -2, 5, 11), op: ">", R: S(3, 1, -1) }, { L: S(1, 1, 4), op: "≥", R: K(0) }],
      b: "{A:How many positive integers} satisfy both inequalities in (a)?" },
    "2022": { paper: "2022 Q6", conn: "or", style: "compound", ask: "greatest", ci: 0,
      I: [{ L: S(-2, 3, 2), op: ">", R: S(1, 1, 10) }, { L: S(1, 2, 0), op: "≤", R: K(-8) }],
      b: "Write down the {A:greatest integer} satisfying (*)." },
    "2023": { paper: "2023 Q4", conn: "and", style: "compound", ask: "countNeg", ci: 0,
      I: [{ L: S(1, 3, 2), op: ">", R: S(1, 4, -5, 2) }, { L: S(1, 3, -2), op: "<", R: K(7) }],
      b: "{A:How many negative integers} satisfy (*)?" },
    "2024": { paper: "2024 Q4", conn: "and", style: "both", ask: "least", ci: 0,
      I: [{ L: S(1, 5, 7, 4, -1), op: "<", R: S(1, 2, 0) }, { L: S(1, 3, 9), op: "≥", R: K(0) }],
      b: "Write down the {A:least integer} satisfying both inequalities in (a)." },
    "2025": { paper: "2025 Q6", conn: "or", style: "compound", ask: "greatest", ci: 0,
      I: [{ L: S(1, 6, 1, 2), op: "<", R: S(1, 1, -8) }, { L: S(1, 3, 0), op: "≤", R: K(-21) }],
      b: "Write down the {A:greatest integer} satisfying (*)." },
    "2026": { paper: "2026 Q6", conn: "and", style: "double", ask: "greatest", ci: 1,
      I: [{ L: S(1, 3, -4), op: "<", R: K(5) }, { L: K(5), op: "≤", R: S(1, -7, 2, 6, 0, true) }],
      b: "Write down the {A:greatest integer} satisfying (*)." },
    "Mock": { paper: "Mock 1 Q4", conn: "and", style: "compound", ask: "count", ci: 0,
      I: [{ L: S(1, -3, 5, 2, 0, true), op: "≥", R: S(1, 1, -5) }, { L: S(1, 4, 9), op: ">", R: K(1) }],
      b: "{A:How many integers} satisfy (*)?" }
  };
  // the paper's answers, checked by tools/check_core.js
  // (a) as the paper asks it (2013 and 2019 solve one inequality in (a)), the joined range, and (b)
  var KEYS = {
    "2012": ["x < 4.8", "x < 4.8", "4"], "2013": ["x > 6.25", "6.25 < x ≤ 9", "7, 8, 9"], "2015": ["x > 3.25", "x > 3.25", "4"],
    "2016": ["all real numbers", "all real numbers", "−1"], "2017": ["1 < x ≤ 5", "1 < x ≤ 5", "4"], "2018": ["−8 ≤ x < −2.2", "−8 ≤ x < −2.2", "−3"],
    "2019": ["x ≥ 2", "2 ≤ x ≤ 9", "8"], "2020": ["x ≠ −1", "x ≠ −1", "−2"], "2021": ["−4 ≤ x < 7", "−4 ≤ x < 7", "6"], "2022": ["x < −2", "x < −2", "−3"],
    "2023": ["−4.5 < x < 3", "−4.5 < x < 3", "4"], "2024": ["x > 1", "x > 1", "2"], "2025": ["x < −4.25", "x < −4.25", "−5"], "2026": ["x ≤ −4", "x ≤ −4", "−4"],
    "Mock": ["−2 < x ≤ 3", "−2 < x ≤ 3", "5"]
  };
  var REAL_ORDER = ["2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "2016", "2015", "2013", "2012", "Mock"];

  function copyI(I) { return { L: S(I.L.m, I.L.p, I.L.q, I.L.d, I.L.c, I.L.cf), op: I.op, R: S(I.R.m, I.R.p, I.R.q, I.R.d, I.R.c, I.R.cf) }; }

  /* ---------- Twins: the same form with new numbers ---------- */
  function same(n, lo, hi) { return n === 0 ? 0 : Math.abs(n) === 1 ? n : sgn(n) * ri(lo, hi); }
  function niceV(v) { var d = q(v).d; return d === 1 || d === 2 || d === 4 || d === 5; }
  function okSolve(I, ref) {
    var s = solve(I), r = solve(ref);
    if (!s || sgn(s.A) !== sgn(r.A) || !niceV(s.v) || isInt(s.v) !== isInt(r.v) || sgn(val(s.v)) !== sgn(val(r.v))) return false;
    if (Math.abs(val(s.v)) > 12 || Math.abs(val(s.v)) < 0.5 || Math.abs(s.B) > 240) return false;
    // a fraction that does not cancel: (4x + 6)/2 would be written 2x + 3
    var F = I.L.d > 1 ? I.L : I.R.d > 1 ? I.R : null;
    if (F && gcd(gcd(F.m * F.p, F.m * F.q || F.d), F.d) !== 1) return false;
    if (F && F.d > 1 && I.L.d > 1 && I.R.d > 1) return false;
    return true;
  }
  // the inequality with x on both sides, new numbers of the same signs (1, −1 and 0 stay)
  function randComplex(ref, shared) {
    for (var t = 0; t < 400; t++) {
      var I = copyI(ref);
      ["L", "R"].forEach(function (k) {
        var s = I[k];
        if (s.p === 0) { s.q = shared !== undefined ? shared : same(s.q, 1, 12); return; }
        s.m = same(s.m, 2, 8); s.p = same(s.p, 2, 9); s.q = same(s.q, 1, 25);
        if (s.d > 1) s.d = ri(2, 9);
        s.c = same(s.c, 1, 12);
      });
      if (okSolve(I, ref)) return I;
    }
    return null;
  }
  // the simple inequality (px + q ≥ r), built backwards from its end v2
  function randSimple(ref, v1, refV1, shared) {
    var rs = solve(ref), rv2 = rs.v, rel = cmp(rv2, refV1);
    for (var t = 0; t < 400; t++) {
      var I = copyI(ref), s = I.L, p = Math.abs(s.p) === 1 ? s.p : sgn(s.p) * ri(2, 6);
      var v2 = isInt(rv2) ? q(ri(-14, 14)) : Q(ri(-40, 40), Math.abs(p));
      if (!isInt(rv2) && (isInt(v2) || !niceV(v2))) continue;
      if (rel === 0) v2 = q(v1);
      if (cmp(v2, v1) !== rel || sgn(val(v2)) !== sgn(val(rv2)) || Math.abs(val(v2)) > 14) continue;
      var pv = mul(p, v2); if (!isInt(pv)) continue;
      pv = pv.n;
      s.p = p;
      if (shared !== undefined) { I.R.q = shared; s.q = shared - pv; if (sgn(s.q) !== sgn(ref.L.q)) continue; }
      else if (ref.R.q === 0) { s.q = -pv; if (sgn(s.q) !== sgn(ref.L.q)) continue; }
      else if (ref.L.q === 0) { s.q = 0; I.R.q = pv; if (sgn(I.R.q) !== sgn(ref.R.q)) continue; }
      else { s.q = same(ref.L.q, 1, 14); I.R.q = pv + s.q; if (sgn(I.R.q) !== sgn(ref.R.q) || Math.abs(I.R.q) > 40) continue; }
      if (I.R.q === s.q && ref.L.q !== 0) continue;
      var ss = solve(I);
      if (!ss || !eq(ss.v, v2) || sgn(ss.A) !== sgn(rs.A)) continue;
      return I;
    }
    return null;
  }
  // a double inequality a < … ≤ b is written once, its middle number shared
  function randDouble(f) {
    var shared = same(f.I[0].R.q, 1, 12), I2 = randComplex(f.I[1], shared);
    if (!I2) return null;
    var v2 = solve(I2).v, I1 = randSimple(f.I[0], v2, solve(f.I[1]).v, shared);
    // randSimple fixed I1 relative to I2: swap the roles back (I1 is first in the question)
    return I1 ? [I1, I2] : null;
  }
  function randomI(f) {
    if (f.style === "double") return randDouble(f);
    var c = randComplex(f.I[0]);
    if (!c) return null;
    var s = randSimple(f.I[1], solve(c).v, solve(f.I[0]).v);
    return s ? [c, s] : null;
  }

  /* ---------- Building a question ---------- */
  function iHtml(I) { return mh(ineqText(I)); }
  var DOTS = "⋯⋯⋯⋯";
  // a piece holding a fraction is marked "tall", so its highlight covers the whole fraction (owner, 2026-11-29)
  function tall(h) { return h.indexOf("class=\"fr\"") >= 0 ? " tall" : ""; }
  function piece(k, h) { return "<span class=\"pc" + tall(h) + "\" data-k=\"" + k + "\">" + h + "</span>"; }
  function fillB(t, I) {
    return esc(t).replace(/\{A:([^}]*)\}/, function (a, w) { return piece(3, w); })
      .replace(/\{J:([^}]*)\}/, function (a, w) { return piece(2, w); })
      .replace("{I1}", iHtml(I[0])).replace("{I2}", piece(1, iHtml(I[1])));
  }
  function stemOf(f, I) {
    var x = mh("x");
    if (f.style === "both") return "<span class=\"qpart\">(a) Find the range of values of " + x + " which satisfy " + piece(2, "both") + " " + piece(0, iHtml(I[0])) + " and " + piece(1, iHtml(I[1])) + ".</span>" +
      "<span class=\"qpart\">(b) " + fillB(f.b, I) + "</span>";
    if (f.style === "solveBoth") return "<span class=\"qpart\">(a) Solve the inequality " + piece(0, iHtml(I[0])) + ".</span><span class=\"qpart\">(b) " + fillB(f.b, I) + "</span>";
    var disp;
    if (f.style === "double") {
      disp = piece(0, mh(sideText(I[0].L) + " " + I[0].op + " ")) + "<span class=\"pc duo" + tall(mh(sideText(I[0].R))) + "\" data-k=\"0 1\">" + mh(sideText(I[0].R)) + "</span>" + piece(1, mh(" " + I[1].op + " " + sideText(I[1].R)));
    } else disp = piece(0, iHtml(I[0])) + " " + piece(2, f.conn) + " " + piece(1, iHtml(I[1]));
    return "Consider the compound inequality<span class=\"qdisp\">" + disp + " <span class=\"dots\"><span class=\"dd\">" + DOTS + "</span>(*)</span>.</span>" +
      "<span class=\"qpart\">(a) " + (f.style === "double" ? piece(2, "Solve (*)") : "Solve (*)") + ".</span><span class=\"qpart\">(b) " + fillB(f.b, I) + "</span>";
  }

  function optsFrom(right, wrongs, keyOf, htmlOf, n) {
    var opts = [{ ok: true, key: keyOf(right), html: htmlOf(right), v: right }], seen = {};
    seen[opts[0].key] = 1;
    wrongs.forEach(function (w) {
      if (opts.length >= (n || 4) || w[0] === null || w[0] === undefined) return;
      var k = keyOf(w[0]); if (seen[k]) return;
      seen[k] = 1; opts.push({ ok: false, key: k, html: htmlOf(w[0]), v: w[0], trap: w[1] });
    });
    return opts;
  }
  function rayKey(r) { return r.op + dec(mul(r.v, 1e6)); }
  function ineqPiece(I, k) {
    var s = solve(I), right = { op: s.op, v: s.v };
    var wr = wrongSolves(I).map(function (w) { return [{ op: w.op, v: w.v }, w.trap]; });
    // fillers: the right end with the other end rule, then the other way round
    wr.push([{ op: SWAP[s.op], v: s.v }, null], [{ op: FLIP[SWAP[s.op]], v: s.v }, null]);
    return { t: "ineq", k: k, I: I, given: isGiven(I), html: iHtml(I), right: right, range: ray(s.op, s.v), sol: s, work: working(I),
      opts: optsFrom(right, wr, rayKey, function (r) { return mh(rayText(r.op, r.v)); }) };
  }
  function joinPiece(conn, r1, r2) {
    var right = join(conn, r1, r2), other = join(conn === "or" ? "and" : "or", r1, r2), wr = [[other, "andor"]];
    if (r1.t === r2.t) wr.push([rangeKey(right) === rangeKey(r1) ? r2 : r1, "keep"]);
    if (conn === "or" && (right.t === "all" || right.t === "except")) wr.push([{ t: "none" }, "none"]);
    endVariants(right).forEach(function (x) { wr.push([x[0], x[1] === "side" ? null : "end"]); });
    wr.push([r1, "keep"], [r2, "keep"], [{ t: "none" }, null]);
    // fillers: the two ends written as one range between them, and the right range turned round
    if (r1.t === r2.t && cmp(r1.v, r2.v) !== 0) {
      var lo = cmp(r1.v, r2.v) < 0 ? r1 : r2, hi = lo === r1 ? r2 : r1;
      wr.push([{ t: "btw", lo: lo.v, loInc: lo.inc, hi: hi.v, hiInc: hi.inc }, null]);
    }
    if (right.t === "lt" || right.t === "gt") wr.push([{ t: right.t === "lt" ? "gt" : "lt", v: right.v, inc: right.inc }, null]);
    return { t: "join", k: 2, conn: conn, r1: r1, r2: r2, right: right,
      opts: optsFrom(right, wr.filter(function (w) { return ["two", "point"].indexOf(w[0].t) < 0; }), rangeKey, function (r) { return mt(rangeText(r)); }) };
  }
  function askPiece(ask, r) {
    var right = askAnswer(ask, r);
    return { t: "ask", k: 3, ask: ask, range: r, right: right, explain: intsExplain(ask, r),
      opts: optsFrom(right, wrongAnswers(ask, r), ansKey, function (a) { return mt(ansText(a)); }) };
  }
  function partsWords(i) { return ["first", "second"][i]; }

  // the worked solution as blocks: how (what to do, blue italic), eqs (aligned rows), p (written steps)
  function solutionOf(item) {
    var f = FORMS[item.form], P = item.pieces, out = [];
    function ineqBlocks(pc, i, label) {
      if (pc.given) { out.push({ p: ["The " + partsWords(i) + " inequality is already solved: `" + rayText(pc.right.op, pc.right.v) + "`."] }); return; }
      out.push({ how: label || "Solve the " + partsWords(i) + " inequality:" });
      out.push({ eqs: pc.work });
    }
    var w = item.conn === "or" ? "Join with “or”: keep what satisfies at least one." : "Join with “and”: keep what satisfies both.";
    if (f.style === "solveBoth") {
      out.push({ part: "(a)" }); ineqBlocks(P[0], 0, "Solve the inequality:");
      out.push({ part: "(b)" }); ineqBlocks(P[1], 1, "Solve the second inequality:");
    } else {
      out.push({ part: "(a)" });
      if (f.style === "double") out.push({ p: ["Read (*) as `" + ineqText(P[0].I) + "` and `" + ineqText(P[1].I) + "`."] });
      ineqBlocks(P[0], 0); ineqBlocks(P[1], 1);
    }
    out.push({ how: w });
    out.push({ p: ["`" + rayText(P[0].right.op, P[0].right.v) + "` " + item.conn + " `" + rayText(P[1].right.op, P[1].right.v) + "` gives " + rangeText(P[2].right) + "."], nl: { r1: P[2].r1, r2: P[2].r2, r: P[2].right, conn: item.conn } });
    if (f.style !== "solveBoth") out.push({ part: "(b)" });
    out.push({ p: P[3].explain });
    return out;
  }

  // optional routes, behind "Show a faster route"
  function calcExpr(s) {   // a side as typed on the calculator
    function cl(p, q0, cf) { return lin(p, q0, cf).replace(/x/g, "X"); }
    if (s.p === 0) return ns(s.q + s.c);
    var core = cl(s.p, s.q, s.cf);
    if (s.m !== 1) core = (s.m === -1 ? "−" : ns(s.m)) + "(" + core + ")";
    var t = s.d > 1 ? "(" + core + ") ÷ " + s.d : core;
    if (s.c) t += (s.c > 0 ? " + " : " − ") + Math.abs(s.c);
    return t;
  }
  function evalSide(s, x) { return add(mul(Q(s.m * (s.p * x + s.q), s.d), 1), s.c); }
  function round3(v) { var t = Math.round(val(v) * 1000) / 1000; return String(t).replace("-", "−"); }
  function fasterOf(item) {
    var P = item.pieces, out = [];
    // keep x where its number is larger: nothing to reverse
    for (var i = 0; i < 2; i++) {
      var s = P[i].sol; if (P[i].given || s.A > 0) continue;
      var lop = P[i].I.op, xc = -s.A, nb = s.L.b - s.R.b;
      out.push(["Move `x` to the side that gives a positive coefficient.", "Then nothing is reversed: `" + ns(nb) + " " + lop + " " + xt(xc) + "`" + (xc === 1 ? "" : ", so `" + num(Q(nb, xc)) + " " + lop + " x`") + ".", "That is `" + rayText(s.op, s.v) + "`."].join(" "));
      break;
    }
    var a = P[3], r = a.range;
    if ((a.ask === "count" || a.ask === "all") && r.t === "btw") {
      var L = ints(r); if (L.length > 1) out.push("Counting from `" + ns(L[0]) + "` to `" + ns(L[L.length - 1]) + "`: `" + ns(L[L.length - 1]) + " − " + (L[0] < 0 ? "(" + ns(L[0]) + ")" : ns(L[0])) + " + 1 = " + L.length + "` integers.");
    }
    // a calculator check with CALC (the students' calculators have no SOLVE): the end integer and the next one out
    if (a.ask === "greatest" || a.ask === "least") {
      var up = a.ask === "greatest", e = a.right, o = up ? e + 1 : e - 1, j = -1;
      for (var k = 0; k < 2; k++) if (!P[k].given && !inRange(P[k].range, o) && inRange(P[k].range, e)) j = k;
      if (j >= 0) {
        // the side with x first, so the expression starts with x
        var I = P[j].I, A = I.L.p !== 0 ? I.L : I.R, B = A === I.L ? I.R : I.L, op = A === I.L ? I.op : FLIP[I.op];
        var d1 = sub(evalSide(A, e), evalSide(B, e)), d2 = sub(evalSide(A, o), evalSide(B, o));
        var need = { ">": "more than 0", "≥": "0 or more", "<": "less than 0", "≤": "0 or less" }[op];
        var bx = calcExpr(B), bt = B.p === 0 && B.q + B.c >= 0 ? bx : "(" + bx + ")";
        out.push("Type `" + calcExpr(A) + " − " + bt + "` and press CALC. For `" + ineqText({ L: A, op: op, R: B }) + "`, it must be " + need + ". Enter `X = " + ns(e) + "`: it gives `" + round3(d1) + "` (satisfies). Enter `X = " + ns(o) + "`: it gives `" + round3(d2) + "` (does not).");
      }
    }
    return out;
  }

  function build(key, I, real) {
    var f = FORMS[key];
    var p0 = ineqPiece(I[0], 0), p1 = ineqPiece(I[1], 1), pj = joinPiece(f.conn, p0.range, p1.range), r = pj.right;
    if (["two", "point", "none"].indexOf(r.t) >= 0) return null;
    var pa = askPiece(f.ask, r);
    if (pa.right === null) return null;
    var item = {
      form: key, paper: f.paper, label: real ? f.paper : "Like DSE " + f.paper, real: !!real, conn: f.conn, family: f.conn, style: f.style,
      kind: kindOf(f.conn, p0.range, p1.range, r), stem: stemOf(f, I),
      legend: f.style === "double" ? "Read (*) as `" + ineqText(I[0]) + "` and `" + ineqText(I[1]) + "`." : null,
      pieces: [p0, p1, pj, pa], ask: f.ask, answer: pa.right, range: r, start: START[f.conn]
    };
    item.kindName = KINDS[item.kind];
    item.answers = ["(a) " + rangeText(f.style === "solveBoth" ? p0.range : r), "(b) " + ansText(pa.right)];
    item.solution = solutionOf(item);
    item.faster = fasterOf(item);
    return item;
  }
  // a twin must keep the paper's shape: the same type of join and a part (b) of a sensible size
  function twinOk(item, ref) {
    if (item.kind !== ref.kind) return false;
    var a = item.answer, r = item.range, L = ints(r);
    if (item.ask === "count") { if (a < 3 || a > 10) return false; }
    if (item.ask === "all") { if (a.length < 2 || a.length > 5) return false; }
    if (item.ask === "countPos" || item.ask === "countNeg") { if (a < 2 || a > 10 || !inRange(r, 0)) return false; }
    if (item.ask === "greatestNeg") { if (a < -6 || (a === -1) !== (ref.answer === -1)) return false; }   // 2020 keeps −1 left out
    if (L.length === 0) return false;
    if (!item.pieces.every(function (p) { return p.opts.length === 4; })) return false;
    return true;
  }
  var realCache = {};
  function real(key) { if (!realCache[key]) realCache[key] = build(key, FORMS[key].I.map(copyI), true); return realCache[key]; }
  function twin(key) {
    var ref = real(key);
    for (var t = 0; t < 4000; t++) {
      var I = randomI(FORMS[key]);
      if (!I) continue;
      var item = build(key, I, false);
      if (item && twinOk(item, ref)) return item;
    }
    throw new Error("no twin found for " + key);
  }

  /* ---------- Stage 1, One step: one inequality, one join, or one part (b) ---------- */
  function oneStep(kind, key) {
    kind = kind || pick(["solve", "join", "ints"]);
    key = key || pick(REAL_ORDER);
    var it = Math.random() < 0.3 ? real(key) : twin(key), P = it.pieces;
    if (kind === "solve") {
      var cands = [P[0], P[1]].filter(function (p) { return !p.given && p.opts.length === 4; }), p = pick(cands);
      return { kind: "solve", src: it, prompt: "Which range does this inequality give?", show: p.html, opts: p.opts, piece: p, work: p.work, right: p.right };
    }
    if (kind === "join") {
      var j = P[2], show = mh(rayText(P[0].right.op, P[0].right.v)) + " <span class=\"conn\">" + it.conn + "</span> " + mh(rayText(P[1].right.op, P[1].right.v));
      return { kind: "join", src: it, prompt: "Which range satisfies this?", show: show, opts: j.opts, piece: j, conn: it.conn };
    }
    var a = P[3];
    return { kind: "ints", src: it, prompt: ASKS[a.ask].q, show: mt("The solution of (*) is " + rangeText(a.range) + "."), opts: a.opts, piece: a };
  }

  /* ---------- A number line: one row per range, the answer row last (an SVG string) ---------- */
  // rows: [{ r: range, label: maths string or a word, main: true for the answer row }]
  function svgM(t) { return esc(t).replace(/x/g, "<tspan class=\"nlx\">x</tspan>"); }
  function numberLine(rows, aria) {
    var vals = [];
    rows.forEach(function (w) { [w.r.v, w.r.lo, w.r.hi].forEach(function (v) { if (v !== undefined && !vals.some(function (u) { return eq(u, v); })) vals.push(q(v)); }); });
    vals.sort(cmp);
    var X0 = 100, X1 = 336, RH = 32, TOP = 8, AX = TOP + rows.length * RH + 6, H = AX + 26;
    function X(v) { var i = 0; vals.forEach(function (u, j) { if (eq(u, v)) i = j; }); return vals.length === 1 ? (X0 + X1) / 2 : X0 + 46 + i * (X1 - X0 - 92) / (vals.length - 1); }
    var g = "";
    vals.forEach(function (v) {
      var x = X(v);
      g += "<line class=\"nlg\" x1=\"" + x + "\" y1=\"" + TOP + "\" x2=\"" + x + "\" y2=\"" + AX + "\"/>" +
        "<line class=\"nlt\" x1=\"" + x + "\" y1=\"" + (AX - 5) + "\" x2=\"" + x + "\" y2=\"" + (AX + 5) + "\"/>" +
        "<text class=\"nln\" x=\"" + x + "\" y=\"" + (AX + 21) + "\" text-anchor=\"middle\">" + esc(dec(v)) + "</text>";
    });
    g += "<line class=\"nla\" x1=\"" + X0 + "\" y1=\"" + AX + "\" x2=\"" + X1 + "\" y2=\"" + AX + "\"/>";
    rows.forEach(function (w, i) {
      var y = TOP + i * RH + RH / 2, r = w.r, cls = w.main ? "nlr main" : "nlr", segs = [], dots = [];
      function dot(v, inc) { dots.push("<circle class=\"" + (inc ? "in" : "out") + "\" cx=\"" + X(v) + "\" cy=\"" + y + "\" r=\"5.5\"/>"); }
      if (r.t === "lt") { segs.push([X0, X(r.v)]); dot(r.v, r.inc); }
      else if (r.t === "gt") { segs.push([X(r.v), X1]); dot(r.v, r.inc); }
      else if (r.t === "btw") { segs.push([X(r.lo), X(r.hi)]); dot(r.lo, r.loInc); dot(r.hi, r.hiInc); }
      else if (r.t === "all") segs.push([X0, X1]);
      else if (r.t === "except") { segs.push([X0, X1]); dot(r.v, false); }
      var lab = /^[a-z]+$/.test(w.label) ? "<text class=\"nll w\" x=\"4\" y=\"" + (y + 5) + "\">" + esc(w.label) + "</text>"
        : "<text class=\"nll\" x=\"4\" y=\"" + (y + 5) + "\">" + svgM(w.label) + "</text>";
      g += "<g class=\"" + cls + "\" data-row=\"" + i + "\">" + lab +
        segs.map(function (s2) { return "<line class=\"nls\" x1=\"" + s2[0] + "\" y1=\"" + y + "\" x2=\"" + s2[1] + "\" y2=\"" + y + "\"/>"; }).join("") +
        (r.t === "none" ? "<text class=\"nll w\" x=\"" + X0 + "\" y=\"" + (y + 5) + "\">no solution</text>" : "") + dots.join("") + "</g>";
    });
    return "<svg class=\"nl\" viewBox=\"0 0 340 " + H + "\" role=\"img\" aria-label=\"" + esc(aria || "Number line") + "\">" + g + "</svg>";
  }
  function plain(t) { return String(t).replace(/`/g, "").replace(/\[\[([^\]]*)\/(\d+)\]\]/g, "$1/$2"); }
  // Two ranges joined by "and"/"or" (owner, 2026-11-29): one number line, each range hatched above it in its own
  // direction and colour (/ for the first, \ for the second, so where they overlap the lines cross), the kept part
  // outlined, and the answer drawn under the numbers. A legend on the left names each hatching.
  // Groups carry data-s (1 first range, 2 second, 3 kept part, 4 answer) so the demo can show them one at a time.
  var hatchN = 0;
  function joinLine(r1, r2, r, conn) {
    var id = "hz" + (++hatchN) + "-", W = 360, L = 104, R = 352, T = 8, B = 92, AX = 104, AY = AX + 44, p = [r1, r2];
    var vals = [];
    [r1.v, r2.v].forEach(function (v) { if (!vals.some(function (u) { return eq(u, v); })) vals.push(q(v)); });
    vals.sort(cmp);
    function X(v) { var i = 0; vals.forEach(function (u, j) { if (eq(u, v)) i = j; }); return vals.length === 1 ? (L + R) / 2 : L + (R - L) * (i + 1) / 3; }
    function span(w) {
      if (w.t === "lt") return [[L, X(w.v)]];
      if (w.t === "gt") return [[X(w.v), R]];
      if (w.t === "btw") return [[X(w.lo), X(w.hi)]];
      if (w.t === "all" || w.t === "except") return [[L, R]];
      return [];
    }
    function rect(x1, x2, y1, y2, cls, fill) { return "<rect class=\"" + cls + "\" x=\"" + x1 + "\" y=\"" + y1 + "\" width=\"" + Math.max(0, x2 - x1) + "\" height=\"" + (y2 - y1) + "\"" + (fill ? " fill=\"" + fill + "\"" : "") + "/>"; }
    function dot(v, inc, y) { return "<circle class=\"" + (inc ? "in" : "out") + "\" cx=\"" + X(v) + "\" cy=\"" + y + "\" r=\"5.5\"/>"; }
    function grp(n, cls, h) { return "<g class=\"rgs" + (cls ? " " + cls : "") + "\" data-s=\"" + n + "\">" + h + "</g>"; }
    var g = "<defs>" + [45, -45].map(function (a, i) {
      return "<pattern id=\"" + id + (i + 1) + "\" width=\"8\" height=\"8\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(" + a + ")\">" +
        "<line class=\"hat h" + (i + 1) + "\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"8\"/></pattern>";
    }).join("") + "</defs>";
    // the hatched regions, then each range's end line, the legend, the kept part, the axis, the end circles, the answer
    p.forEach(function (w, i) { var sp = span(w)[0]; g += grp(i + 1, "", rect(sp[0], sp[1], T, B, "rg r" + (i + 1), "url(#" + id + (i + 1) + ")")); });
    p.forEach(function (w, i) {
      var ly = i ? B - 22 : T + 8;
      g += grp(i + 1, "", "<line class=\"rge e" + (i + 1) + "\" x1=\"" + X(w.v) + "\" y1=\"" + T + "\" x2=\"" + X(w.v) + "\" y2=\"" + AX + "\"/>" +
        rect(4, 18, ly, ly + 14, "rgsw r" + (i + 1), "url(#" + id + (i + 1) + ")") +
        "<text class=\"nll\" x=\"24\" y=\"" + (ly + 12) + "\">" + svgM(rayText(rayOp(w), w.v)) + "</text>");
    });
    var keep = span(r), veil = [], at = L;
    keep.forEach(function (k) { if (k[0] > at) veil.push([at, k[0]]); at = Math.max(at, k[1]); });
    if (at < R) veil.push([at, R]);
    g += grp(3, "", veil.map(function (v) { return rect(v[0], v[1], T - 2, B + 2, "rgv"); }).join("") + keep.map(function (k) { return rect(k[0], k[1], T, B, "rgk"); }).join(""));
    g += "<line class=\"nla\" x1=\"" + L + "\" y1=\"" + AX + "\" x2=\"" + R + "\" y2=\"" + AX + "\"/>";
    vals.forEach(function (v) {
      g += "<line class=\"nlt\" x1=\"" + X(v) + "\" y1=\"" + (AX - 5) + "\" x2=\"" + X(v) + "\" y2=\"" + (AX + 5) + "\"/>" +
        "<text class=\"nln\" x=\"" + X(v) + "\" y=\"" + (AX + 21) + "\" text-anchor=\"middle\">" + esc(dec(v)) + "</text>";
    });
    p.forEach(function (w, i) { g += grp(i + 1, "", dot(w.v, w.inc, AX)); });
    var ans = "<text class=\"nll w\" x=\"4\" y=\"" + (AY + 5) + "\">" + esc(conn) + "</text>";
    keep.forEach(function (k) { ans += "<line class=\"nls\" x1=\"" + k[0] + "\" y1=\"" + AY + "\" x2=\"" + k[1] + "\" y2=\"" + AY + "\"/>"; });
    if (r.t === "lt" || r.t === "gt") ans += dot(r.v, r.inc, AY);
    if (r.t === "btw") ans += dot(r.lo, r.loInc, AY) + dot(r.hi, r.hiInc, AY);
    if (r.t === "except") ans += dot(r.v, false, AY);
    if (r.t === "none") ans += "<text class=\"nll w\" x=\"" + L + "\" y=\"" + (AY + 5) + "\">no solution</text>";
    g += grp(4, "main", ans);
    var aria = plain(rayText(rayOp(r1), r1.v) + " " + conn + " " + rayText(rayOp(r2), r2.v) + " gives " + rangeText(r));
    return "<svg class=\"nl rgn\" viewBox=\"0 0 " + W + " " + (AY + 12) + "\" role=\"img\" aria-label=\"" + esc(aria) + "\">" + g + "</svg>";
  }

  var api = {
    Q: Q, add: add, sub: sub, mul: mul, eq: eq, cmp: cmp, val: val, dec: dec, num: num, ns: ns, isInt: isInt, parseQ: parseQ,
    shuffle: shuffle, pick: pick, esc: esc, mh: mh, mt: mt,
    FORMS: FORMS, KEYS: KEYS, REAL_ORDER: REAL_ORDER, TRAPS: TRAPS, KINDS: KINDS, KIND_ORDER: KIND_ORDER, STEP_KINDS: STEP_KINDS, ASKS: ASKS, START: START,
    FLIP: FLIP, SWAP: SWAP, solve: solve, working: working, ineqText: ineqText, sideText: sideText, rayText: rayText,
    ray: ray, join: join, AND: AND, OR: OR, rangeText: rangeText, rangeKey: rangeKey, inRange: inRange, ints: ints,
    askAnswer: askAnswer, ansText: ansText, ansKey: ansKey, rayKey: rayKey,
    real: real, twin: twin, oneStep: oneStep, formKeys: REAL_ORDER.slice(), numberLine: numberLine, joinLine: joinLine, rayOp: rayOp, plain: plain
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.IneqCore = api;
})(this);
