/* Polynomials trainer, HKDSE Paper 1 Section A(2): the 16 question forms (2012–2026, Mock 1, and 2014 Q7 from A(1)),
   their twins, the steps of the universal start and their wrong moves. Paper 1 only.
   Two families, named by what part (a) gives:
     lin    divided by a linear expression x − a (a remainder, a factor, "divisible by"): put x = a, f(a) = R;
     quad   an identity, or divided by a quadratic: write dividend = divisor × quotient + remainder, then put x = a
            for a known root, or compare the coefficients.
   Every question then asks about the roots: factorize with the factor you know, then Δ of the quadratic factor.
   Every number is an exact fraction; every polynomial has integer coefficients.
   The real DSE questions are the forms fed the paper's own numbers; twins are the same forms fed new ones.
   In prose, `...` marks maths (mt()); inside maths, {top|bottom} is a fraction and x^3 a power.
   Works in the browser (window.PolyCore) and in Node (tools/check_core.js). */
(function (root) {
  "use strict";

  /* ---------- Random helpers ---------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function nz(a, b) { var v; do { v = ri(a, b); } while (v === 0); return v; }

  /* ---------- Maths to HTML ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  var FN = "fghpqF";   // function names, upright as on the paper: f(x), g(x), h(x), p(x), q(x), F(x)
  // numbers and signs in the maths font; a single letter is a variable (maths italic); x^3 is a power
  function letters(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === "^") { var p = s.slice(i + 1).match(/^\d+/)[0]; out += "<sup>" + p + "</sup>"; i += p.length; continue; }
      if (/[A-Za-z]/.test(c)) {
        var w = s.slice(i).match(/^[A-Za-z]+/)[0];
        if (w.length > 1 && !/^[a-z]x$/.test(w)) { out += "<span class=\"t\">" + esc(w) + "</span>"; i += w.length - 1; continue; }   // a word inside maths
        if (FN.indexOf(c) >= 0 && s[i + 1] === "(" && (i === 0 || !/[A-Za-z0-9)]/.test(s[i - 1]))) out += "<span class=\"fn0\">" + c + "</span>";
        else out += "<i>" + c + "</i>";
      } else out += esc(c);
    }
    return out;
  }
  function plainM(s) {
    var out = "", i = 0;
    while (i < s.length) {
      var o = s.indexOf("{", i);
      if (o < 0) { out += letters(s.slice(i)); break; }
      var c = s.indexOf("}", o), bar = s.indexOf("|", o);
      out += letters(s.slice(i, o));
      out += "<span class=\"fr\"><span class=\"fn\">" + letters(s.slice(o + 1, bar)) + "</span><span class=\"fd\">" + letters(s.slice(bar + 1, c)) + "</span></span>";
      i = c + 1;
    }
    return out;
  }
  function mh(s) { return "<span class=\"m\">" + plainM(String(s)) + "</span>"; }
  function mt(s) { return String(s).split("`").map(function (p, i) { return i % 2 ? mh(p) : esc(p); }).join(""); }
  function plain(html) { return String(html).replace(/<sup>/g, "^").replace(/<span class="fn">/g, "(").replace(/<\/span><span class="fd">/g, ")/(").replace(/<[^>]*>/g, "").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&"); }

  /* ---------- Exact fractions ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function F(n, d) { if (typeof n === "object") return n; d = d === undefined ? 1 : d; if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g || 0, d: d / g }; }
  function fadd(a, b) { a = F(a); b = F(b); return F(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fsub(a, b) { a = F(a); b = F(b); return F(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fmul(a, b) { a = F(a); b = F(b); return F(a.n * b.n, a.d * b.d); }
  function fdiv(a, b) { a = F(a); b = F(b); return F(a.n * b.d, a.d * b.n); }
  function fneg(a) { a = F(a); return F(-a.n, a.d); }
  function feq(a, b) { a = F(a); b = F(b); return a.n === b.n && a.d === b.d; }
  function fnum(a) { a = F(a); return a.n / a.d; }
  function fpow(a, k) { var r = F(1); for (var i = 0; i < k; i++) r = fmul(r, a); return r; }
  function isInt(a) { return F(a).d === 1; }
  function toF(x) {
    if (typeof x === "object") return x;
    var s = String(x), m = s.match(/^(-?)(\d+)(?:\.(\d+))?$/);
    if (!m) throw new Error("not a decimal: " + s);
    var fr = m[3] || "", d = Math.pow(10, fr.length);
    return F((m[1] ? -1 : 1) * (+m[2] * d + (fr ? +fr : 0)), d);
  }
  function sn(n) { return n < 0 ? "−" + (-n) : String(n); }
  // a value in maths: a whole number, or a fraction −{3|4}
  function fm(a) { a = F(a); return a.d === 1 ? sn(a.n) : (a.n < 0 ? "−" : "") + "{" + Math.abs(a.n) + "|" + a.d + "}"; }
  function fs(a) { a = F(a); return a.d === 1 ? sn(a.n) : (a.n < 0 ? "−" : "") + Math.abs(a.n) + "/" + a.d; }
  function br(a) { return "(" + fm(a) + ")"; }
  // parse what a student types: a whole number, a decimal or a fraction a/b, with a minus sign in front
  function parseNum(s) {
    s = String(s || "").replace(/[−–]/g, "-").replace(/\s+/g, "");
    var m = s.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
    if (m) { var b = toF(m[2]); return b.n === 0 ? null : fdiv(toF(m[1]), b); }
    if (/^-?\d+(\.\d+)?$/.test(s)) return toF(s);
    if (/^-?\.\d+$/.test(s)) return toF(s.replace(".", "0."));
    return null;
  }

  /* ---------- Polynomials: arrays of coefficients, highest power first ---------- */
  // a coefficient may be a letter (a constant still to find), written as it is
  function P(c, v) {
    v = v || "x";
    var out = "", deg = c.length - 1;
    c.forEach(function (a, i) {
      var d = deg - i, pw = d === 0 ? "" : d === 1 ? v : v + "^" + d;
      if (typeof a === "string") { out += (out ? " + " : "") + a + pw; return; }
      if (!a) return;
      var abs = Math.abs(a), body = d === 0 ? String(abs) : (abs === 1 ? "" : abs) + pw;
      out += out ? (a < 0 ? " − " : " + ") + body : (a < 0 ? "−" : "") + body;
    });
    return out || "0";
  }
  function sq(n) { return (n < 0 ? "(" + sn(n) + ")" : String(n)) + "^2"; }
  function plusP(c, v) { var t = trim(c); return fnum(t[0]) < 0 ? " − " + P(psc(t, -1), v) : " + " + P(t, v); }
  function trim(c) { var i = 0; while (i < c.length - 1 && !fnum(c[i])) i++; return c.slice(i); }
  function pmul(a, b) { var o = []; for (var i = 0; i < a.length + b.length - 1; i++) o.push(0); a.forEach(function (x, i) { b.forEach(function (y, j) { o[i + j] += x * y; }); }); return o; }
  function padd(a, b) { var n = Math.max(a.length, b.length), o = []; for (var i = 0; i < n; i++) { var x = a[a.length - n + i] || 0, y = b[b.length - n + i] || 0; o.push(x + y); } return trim(o); }
  function psc(a, k) { return a.map(function (x) { return x * k; }); }
  function pev(c, r) { r = F(r); var v = F(0); c.forEach(function (a) { v = fadd(fmul(v, r), F(a)); }); return v; }
  // long division with exact fractions; null if the quotient or remainder are not whole
  function pdiv(a, b) {
    var r = a.map(function (x) { return F(x); }), q = [];
    while (r.length >= b.length) {
      var k = fdiv(r[0], F(b[0])); q.push(k);
      b.forEach(function (x, i) { r[i] = fsub(r[i], fmul(k, F(x))); });
      r.shift();
    }
    if (!q.every(isInt) || !r.every(isInt)) return null;
    return { q: q.map(function (x) { return x.n; }), r: trim(r.length ? r.map(function (x) { return x.n; }) : [0]) };
  }
  function lin(p, q) { return P([p, -q]); }   // px − q
  function disc(c) { return c[1] * c[1] - 4 * c[0] * c[2]; }
  function isSq(n) { if (n < 0) return false; var s = Math.round(Math.sqrt(n)); return s * s === n; }
  // the roots of a quadratic with a perfect square Δ, smaller first
  function qroots(c) { var s = Math.round(Math.sqrt(disc(c))); var a = F(-c[1] - s, 2 * c[0]), b = F(-c[1] + s, 2 * c[0]); return fnum(a) <= fnum(b) ? [a, b] : [b, a]; }
  // the value of each term at x = r, as the paper writes it: "8 − 18 + 14"
  function vals(c, r) {
    var deg = c.length - 1, out = "";
    c.forEach(function (a, i) { var v = fmul(F(a), fpow(F(r), deg - i)); if (!v.n) return; var s = fm(v); out += out ? (v.n < 0 ? " − " + s.slice(1) : " + " + s) : s; });
    return out || "0";
  }

  /* ---------- Linear expressions in the unknown constants: { u: {h: F, k: F}, c: F } ---------- */
  function Lin(u, c) { var o = {}; for (var k in u || {}) o[k] = F(u[k]); return { u: o, c: F(c || 0) }; }
  function ladd(a, b) { var o = Lin(a.u, fadd(a.c, b.c)); for (var k in b.u) o.u[k] = fadd(o.u[k] || F(0), b.u[k]); return o; }
  function lsc(a, s) { var o = Lin({}, fmul(a.c, s)); for (var k in a.u) o.u[k] = fmul(a.u[k], s); return o; }
  function lconst(L) { return typeof L === "object" && L.u ? L : Lin({}, L); }
  // a polynomial whose coefficients may be letters, at x = r
  function evalMixed(c, r) {
    var deg = c.length - 1, L = Lin({}, 0);
    c.forEach(function (a, i) { var pw = fpow(F(r), deg - i); if (typeof a === "string") { var u = {}; u[a] = pw; L = ladd(L, Lin(u, 0)); } else L = ladd(L, Lin({}, fmul(F(a), pw))); });
    return L;
  }
  // the substitution as the paper writes it: 2(−2)^3 + h(−2)^2 + k(−2) + 15
  function SUB(c, r) {
    var deg = c.length - 1, out = "", rb = br(r);
    c.forEach(function (a, i) {
      var d = deg - i, pw = d === 0 ? "" : rb + (d > 1 ? "^" + d : "");
      if (typeof a === "string") { out += (out ? " + " : "") + a + (pw ? "\u2062" : "") + pw; return; }   // a constant times a bracket: invisible times keeps h(−2) from reading as a function
      if (!a) return;
      var abs = Math.abs(a), body = d === 0 ? String(abs) : (abs === 1 ? "" : abs) + pw;
      out += out ? (a < 0 ? " − " : " + ") + body : (a < 0 ? "−" : "") + body;
    });
    return out;
  }
  // an equation: { u, rhs }, unknowns on the left
  function eqOf(L, R) { R = lconst(R); var e = { u: {}, rhs: fsub(R.c, L.c) }; var ks = {}; for (var k in L.u) ks[k] = 1; for (k in R.u) ks[k] = 1; for (k in ks) e.u[k] = fsub(L.u[k] || F(0), R.u[k] || F(0)); return e; }
  function lcm(a, b) { return a / gcd(a, b) * b; }
  // whole numbers, no common factor, the first unknown positive
  function norm(e, order) {
    var all = order.map(function (k) { return e.u[k] || F(0); }).concat([e.rhs]), m = all.reduce(function (s, v) { return lcm(s, v.d); }, 1);
    var ints = all.map(function (v) { return v.n * (m / v.d); }), g = ints.reduce(function (s, v) { return gcd(s, v); }, 0) || 1;
    var first = ints.filter(function (v, i) { return i < order.length && v; })[0], sg = first < 0 ? -1 : 1;
    var o = { u: {}, rhs: F(ints[ints.length - 1] * sg / g) };
    order.forEach(function (k, i) { o.u[k] = F(ints[i] * sg / g); });
    return o;
  }
  function hasVar(e, order) { return order.some(function (k) { return e.u[k] && e.u[k].n; }); }
  function linStr(u, order, c) {
    var out = "";
    order.forEach(function (k) {
      var v = u[k]; if (!v || !v.n) return;
      var a = fnum(v), abs = Math.abs(a), body = (abs === 1 ? "" : fm(F(Math.abs(v.n), v.d))) + k;
      out += out ? (a < 0 ? " − " : " + ") + body : (a < 0 ? "−" : "") + body;
    });
    if (c && c.n) out += out ? (c.n < 0 ? " − " : " + ") + fm(F(Math.abs(c.n), c.d)) : fm(c);
    return out || "0";
  }
  function eqStr(e, order) { return linStr(e.u, order) + " = " + fm(e.rhs); }
  function eqKey(e, order) { return eqStr(norm(e, order), order); }
  function solve2(e1, e2, x, y) {
    var a = e1.u[x] || F(0), b = e1.u[y] || F(0), c = e2.u[x] || F(0), d = e2.u[y] || F(0), det = fsub(fmul(a, d), fmul(b, c));
    if (!det.n) return null;
    var o = {}; o[x] = fdiv(fsub(fmul(e1.rhs, d), fmul(b, e2.rhs)), det); o[y] = fdiv(fsub(fmul(a, e2.rhs), fmul(e1.rhs, c)), det);
    return o;
  }
  function solve1(e, x) { var a = e.u[x]; if (!a || !a.n) return null; for (var k in e.u) if (k !== x && e.u[k].n) return null; return fdiv(e.rhs, a); }

  /* ---------- Wrong moves (each a name, and a tip shown on My progress only) ---------- */
  var TRAPS = {
    sign:      { name: "Putting in the wrong sign", tip: "Divided by x − 3: put x = 3. Divided by x + 2: put x = −2. The value of x makes the divisor zero." },
    coef:      { name: "Forgetting the coefficient of x", tip: "For 2x − 5, put x = 5/2. That is the value of x that makes 2x − 5 = 0." },
    remzero:   { name: "Mixing up a remainder and a factor", tip: "A remainder R gives f(a) = R. Only a factor, or “divisible by”, gives f(a) = 0." },
    swap:      { name: "Swapping x and the remainder", tip: "f(a) = R: the root of the divisor goes inside the bracket, the remainder on the right." },
    inbracket: { name: "Putting the divisor inside the bracket", tip: "x − 3 is a factor means f(3) = 0, not f(x − 3) = 0." },
    movesign:  { name: "Moving a term without changing its sign", tip: "A term changes its sign when it moves to the other side of the equation." },
    power:     { name: "Losing the sign of a power", tip: "(−2)² = 4 and (−2)³ = −8. An even power of a negative number is positive." },
    swapqr:    { name: "Swapping the quotient and the remainder", tip: "Dividend = divisor × quotient + remainder. The quotient multiplies the divisor." },
    norem:     { name: "Leaving out the remainder", tip: "Dividend = divisor × quotient + remainder. Keep the remainder when you compare or substitute." },
    multrem:   { name: "Multiplying by the remainder", tip: "The remainder is added at the end, not multiplied." },
    degree:    { name: "The wrong degree", tip: "Degree of the quotient = degree of the dividend − degree of the divisor." },
    add:       { name: "Adding instead of multiplying", tip: "Two brackets side by side are multiplied." },
    cross:     { name: "Missing a cross term", tip: "Every term of one bracket multiplies every term of the other.", },
    nomult:    { name: "Forgetting to multiply", tip: "The constant term of (x − 2)(ax² + bx + c) is (−2) × c." },
    constsign: { name: "The wrong sign in a constant term", tip: "Constant of the product = constant × constant, signs included." },
    inspect:   { name: "The wrong middle term", tip: "Expand your factors again: they must give every coefficient of the polynomial." },
    subsign:   { name: "Subtracting without changing every sign", tip: "A minus sign in front of a bracket changes the sign of every term inside." },
    commonfac: { name: "Taking a factor out of one term only", tip: "(x − 3)A + b(x − 3) = (x − 3)(A + b). Take x − 3 out of every term." },
    distrib:   { name: "Multiplying one term only", tip: "A number in front of a bracket multiplies every term inside it." },
    discsign:  { name: "Using b² + 4ac", tip: "Δ = b² − 4ac." },
    bsq:       { name: "Making a square negative", tip: "A square is never negative: (−9)² = 81." },
    four:      { name: "Forgetting the 4 in Δ", tip: "Δ = b² − 4ac." },
    discb:     { name: "Not squaring b", tip: "Δ = b² − 4ac. Square b first." },
    decide:    { name: "Right working, wrong conclusion", tip: "Read the claim again. Then answer from what you found." },
    realrat:   { name: "Taking real roots as rational", tip: "Δ > 0 gives two distinct real roots. They are rational only when Δ is a perfect square." },
    ratint:    { name: "Taking rational roots as integers", tip: "A perfect square Δ gives rational roots, such as 1/2. Integers need the roots themselves." },
    squareonly:{ name: "Calling no real roots irrational", tip: "Δ < 0 gives no real roots. Δ > 0 and not a perfect square gives two irrational roots." },
    onlyone:   { name: "Checking one root only", tip: "“All the roots” means every factor. Check the quadratic factor too." },
    degroots:  { name: "Counting roots by the degree", tip: "Count the real roots of each factor. Δ < 0 gives none." },
    repeat:    { name: "Counting a repeated root twice", tip: "(m − 2)² = 0 gives one value, m = 2." },
    unknownroot: { name: "Stopping before every factor is known", tip: "Use every fact to find all the factors first. Then each root can be found." },
    rootsign:  { name: "The wrong sign of a root", tip: "x + 2 = 0 gives x = −2." },
    recip:     { name: "Turning a root upside down", tip: "2x − 1 = 0 gives x = 1/2." },
    onecase:   { name: "Missing a case", tip: "Two equal roots: Δ of the quadratic factor is 0, or its root is the root of the linear factor." },
    strict:    { name: "Using ≥ for distinct roots", tip: "Two distinct real roots need Δ > 0." },
    remat:     { name: "Forgetting the remainder is zero there", tip: "At x = 3, the remainder b(x − 3) is b(0) = 0." },
    olddiv:    { name: "Testing the wrong divisor", tip: "To test a new factor x − a, work out f(a)." },
    quot:      { name: "Looking at the quotient only", tip: "Test a factor with the whole polynomial: x − a is a factor when p(a) = 0." },
    samequot:  { name: "Giving g(x) the same quotient", tip: "g(x) has its own quotient. A quadratic ÷ a quadratic gives a constant quotient." },
    cancel:    { name: "Losing a factor 2", tip: "In p(−2) = p(2), the even powers cancel and each odd power counts twice." },
    lostx:     { name: "Losing the factor x", tip: "x³ + 5x² − 12x = x(x² + 5x − 12). So x = 0 is a root." },
    compare:   { name: "Comparing with an unknown quotient", tip: "When the quotient is unknown, put the root of a known factor into the identity." },
    area:      { name: "The wrong area", tip: "Area of a rectangle = length × width = m × y." },
    equation:  { name: "The wrong equation", tip: "Write area = 12, then take 12 to the left. Divide by a common factor." },
    ineqdir:   { name: "The inequality the wrong way", tip: "Two distinct real roots: Δ > 0. Solve it, and keep the sign the right way." }
  };

  var KINDS = { lin: "Divided by a linear divisor", quad: "An identity, or divided by a quadratic" };
  var KIND_ORDER = ["lin", "quad"];
  var STEP_KINDS = { rem: "Remainder and factor", ident: "Division algorithm", coef: "Compare or substitute", solve: "Solve for the constants", factor: "Factorize", disc: "The discriminant", claim: "Roots: agree?" };
  var STEP_ORDER = ["rem", "ident", "coef", "solve", "factor", "disc", "claim"];
  var ROOTS = "Roots: factorize, then use `Δ` of the quadratic.";
  var START = {
    lin: ["Divided by `x − a`: the remainder is `f(a)`.", "A factor, or divisible: `f(a) = 0`.", "Write one equation per sentence, then solve.", ROOTS],
    quad: ["Division algorithm: `f(x) =` divisor × quotient + remainder.", "A known root `a`: put `x = a` into it.", "Otherwise compare the coefficients.", ROOTS]
  };

  /* ---------- Words ---------- */
  function qpart(i, html) { return "<span class=\"qpart\" data-part=\"" + i + "\">" + html + "</span>"; }
  function hp(h, html) { return "<span class=\"hp\" data-h=\"" + h + "\">" + html + "</span>"; }
  function ql(html) { return "<span class=\"qline\">" + html + "</span>"; }
  function bt(s) { return "`" + s + "`"; }
  function m(s) { return mh(s); }

  /* ---------- Building a question: steps (stages 1 and 2), the worked solution, rows (stage 3) ---------- */
  function Ctx(L) { return { steps: [], sol: [], rows: [], answers: [], check: [], faster: [], facts: [], L: L || [""] }; }
  function PL(Q, part) { return Q.L[part] || ""; }
  function addStep(Q, o) { o.pre = Q.facts.slice(); o.prompt = PL(Q, o.part) + o.prompt; Q.steps.push(o); }
  function addRow(Q, r) {
    r.label = PL(Q, r.part) + r.label;
    // a wrong move that happens to give the right value is not wrong
    if (r.wrong) r.wrong = r.wrong.filter(function (w) { return w && w.v !== null && w.v !== undefined && !feq(w.v, r.ans); });
    Q.rows.push(r);
  }
  function ansLine(Q, part, html) { Q.answers.push(PL(Q, part) + html); }
  // text choices: the right one first, then up to three different wrong ones
  function topts(right, cands) {
    var out = [{ html: right, ok: true }], seen = [plain(right)];
    cands.forEach(function (c) { if (out.length < 4 && c && c.html && seen.indexOf(plain(c.html)) < 0) { seen.push(plain(c.html)); out.push({ html: c.html, ok: false, trap: c.trap }); } });
    return out;
  }
  // a step whose answer is a value: o.right; o.cands [{v, trap}]
  function ask(Q, o) {
    var rightH = mh(fm(o.right));
    var cands = o.cands.filter(function (c) { return c && c.v !== null && c.v !== undefined && isFinite(fnum(c.v)); }).map(function (c) { return { html: mh(fm(c.v)), trap: c.trap }; });
    addStep(Q, { kind: o.kind, part: o.part, hl: o.hl || [], prompt: o.prompt, opts: topts(rightH, cands), move: o.move, right: rightH, so: { l: o.so, r: rightH } });
    if (o.row) addRow(Q, { t: "num", part: o.part, label: o.row, ans: F(o.right), wrong: o.cands.concat(o.wrong || []) });
    return rightH;
  }
  // a step whose answer is a line (an equation, a factorization, a conclusion): o.right as maths-in-text, o.cands [{t, trap}]
  function choose(Q, o) {
    var right = mt(o.right);
    addStep(Q, { kind: o.kind, part: o.part, hl: o.hl || [], prompt: o.prompt, opts: topts(right, o.cands.map(function (c) { return c && { html: mt(c.t), trap: c.trap }; })), move: o.move, right: right, so: o.so ? { l: o.so, r: mt(o.soR || o.right) } : null });
  }
  function verdictRow(Q, part, label, yes, no, ans) { addRow(Q, { t: "verdict", part: part, label: label, yes: yes, no: no, ans: ans }); }
  function numRow(Q, part, label, ans, wrong) { addRow(Q, { t: "num", part: part, label: label, ans: F(ans), wrong: wrong || [] }); }
  function sol(Q, b) { Q.sol.push(b); }
  function how(Q, t) { Q.sol.push({ how: t }); }
  function eqs(Q, rows) { Q.sol.push({ eqs: rows.map(function (r) { return [r[0] ? m(r[0]) : "", r[1] || "=", m(r[2])]; }) }); }
  function para(Q, lines) { Q.sol.push({ p: lines }); }

  /* ---------- Shared moves ---------- */
  // One sentence about x − a: "divided by px − q, the remainder is R" (R = 0: a factor, or divisible).
  // o: fn, at(r) -> {L, sub}, p, q, R (a number or a Lin), vars, part, hl, what ("x + 2" as written), noSwap
  // Gives the step "which equation?", the solution lines, and the wrong equations for the solve step.
  function atMixed(c) { return function (r) { return { L: evalMixed(c, r), sub: SUB(c, r) }; }; }
  function remStep(Q, o) {
    var r = F(o.q, o.p), R = lconst(o.R === undefined ? 0 : o.R), vars = o.vars, zero = !R.c.n && !Object.keys(R.u).length;
    var Rs = o.Rs || fm(R.c);
    function mk(x, RR) { var a = o.at(x); var e = eqOf(a.L, RR); return hasVar(e, vars) ? norm(e, vars) : null; }
    var right = mk(r, R), at = o.at(r), fx = o.fn + br(r).replace(/^\((.*)\)$/, "($1)");
    var line = function (x, rs, e) { return "`" + o.fn + br(x) + " = " + rs + "`, so `" + eqStr(e, vars) + "`"; };
    var wrong = [];
    function add(x, RR, rs, trap) { var e = mk(x, RR); if (e) wrong.push({ t: line(x, rs, e), trap: trap, e: e }); }
    if (r.n) add(fneg(r), R, Rs, "sign");
    if (o.p !== 1 && !feq(F(o.q), r)) add(F(o.q), R, Rs, "coef");
    if (!zero) add(r, Lin({}, 0), "0", "remzero");
    // the constant moved across without changing its sign
    var slipE = eqOf(at.L, R); slipE.rhs = fadd(R.c, at.L.c); if (at.L.c.n && hasVar(slipE, vars)) { slipE = norm(slipE, vars); wrong.push({ t: line(r, Rs, slipE), trap: "movesign", e: slipE }); }
    if (r.n) { var sa = o.at(fneg(r)), sm = eqOf(sa.L, R); sm.rhs = fadd(R.c, sa.L.c); if (sa.L.c.n && hasVar(sm, vars)) wrong.push({ t: line(fneg(r), Rs, norm(sm, vars)), trap: "sign", e: norm(sm, vars), late: true }); }
    if (fnum(r) < 0) { var pw = o.at(r, true); if (pw.L) { var pe = eqOf(pw.L, R); if (hasVar(pe, vars)) { pe = norm(pe, vars); wrong.push({ t: line(r, Rs, pe), trap: "power", e: pe }); } } }
    if (zero && !o.noSwap && r.n) wrong.push({ t: "`" + o.fn + "(0) = " + fm(r) + "`", trap: "swap" });
    if (zero) wrong.push({ t: "`" + o.fn + "(" + o.what + ") = 0`", trap: "inbracket" });
    if (!zero && !o.noSwap && !Object.keys(R.u).length && Math.abs(fnum(R.c)) <= 60) add(R.c, Lin({}, r), fm(r), "swap");
    if (o.extra) o.extra.forEach(function (x) { var e = hasVar(x.e, vars) ? norm(x.e, vars) : null; if (e) wrong.splice(1, 0, { t: line(r, Rs, e), trap: x.trap, e: e }); });
    var cands = wrong.filter(function (w) { return !w.late && (eqKey(w.e || right, vars) !== eqKey(right, vars) || !w.e); });
    choose(Q, { kind: "rem", part: o.part, hl: o.hl, prompt: o.prompt, right: line(r, Rs, right), cands: o.order ? o.order(cands) : cands,
      move: (zero ? "`" + o.what + "` is a factor: put `x = " + fm(r) + "`." : "Divided by `" + o.what + "`: put `x = " + fm(r) + "`.") + "<br>`" + o.fn + br(r) + " = " + at.sub + " = " + Rs + "`",
      so: "`" + o.fn + br(r) + " = " + Rs + "`", soR: "`" + eqStr(right, vars) + "`" });
    how(Q, (zero ? "Since `" + o.what + "` is a factor of `" + o.fn + "(x)`, " : "By the remainder theorem, ") + "`" + o.fn + br(r) + " = " + Rs + "`.");
    eqs(Q, [[at.sub, "=", Rs], [eqStr(right, vars).split(" = ")[0], "=", fm(right.rhs)]]);
    return { e: right, wrong: wrong };
  }
  // solving the equations: o.e (one or two right equations), o.alts [{es, trap}] the wrong ones from earlier slips
  function solveStep(Q, o) {
    var vars = o.vars, two = vars.length === 2;
    function solve(es) { return two ? solve2(es[0], es[1], vars[0], vars[1]) : (function () { var v = solve1(es[0], vars[0]); if (!v) return null; var r = {}; r[vars[0]] = v; return r; })(); }
    function txt(s) { return vars.map(function (k) { return "`" + k + " = " + fm(s[k]) + "`"; }).join(", "); }
    var right = solve(o.e), cands = [];
    if (o.noStep) { vars.forEach(function (k) { var wr = []; o.alts.forEach(function (a) { var s = solve(a.es); if (s && s[k]) wr.push({ v: s[k], trap: a.trap }); }); numRow(Q, o.part, "`" + k + "`", right[k], wr); }); return right; }
    o.alts.forEach(function (a) { var s = a.s || solve(a.es); if (s && vars.every(function (k) { return isFinite(fnum(s[k])); })) cands.push({ t: txt(s), trap: a.trap }); });
    choose(Q, { kind: "solve", part: o.part, hl: o.hl || [], prompt: o.prompt || "What do the equations give?", right: txt(right), cands: cands,
      move: o.move || (two ? "Solve the two equations together." : "Solve the equation.") + "<br>" + txt(right), so: two ? "Solving" : "So", soR: txt(right) });
    if (o.rows !== false) vars.forEach(function (k) {
      var wr = []; cands.forEach(function () { }); o.alts.forEach(function (a) { var s = a.s || solve(a.es); if (s && s[k]) wr.push({ v: s[k], trap: a.trap }); });
      numRow(Q, o.part, "`" + k + "`", right[k], wr);
    });
    if (o.solLine !== false) para(Q, ["Solving, we have " + txt(right).replace(/, (?=[^,]*$)/, " and ") + "."]);
    return right;
  }
  // f(x) = (px − q)(quadratic): the factor known from the question
  function factorStep(Q, o) {
    var d = pdiv(o.poly, [o.p, -o.q]); if (!d || d.r.some(function (x) { return x; }) || d.q.length !== 3) throw new Error("not a factor");
    var qd = d.q, v = o.v || "x", L = "(" + lin(o.p, o.q).replace(/x/g, v) + ")";
    function f2(c) { return L + "(" + P(c, v) + ")"; }
    var cands = [
      { t: bt("(" + lin(o.p, -o.q).replace(/x/g, v) + ")(" + P(qd, v) + ")"), trap: "sign" },
      { t: bt(f2([qd[0], -qd[1], qd[2]])), trap: "inspect" },
      { t: bt(f2([qd[0], qd[1], -qd[2]])), trap: "constsign" }
    ];
    if (o.extra) cands = o.extra.concat(cands);
    choose(Q, { kind: "factor", part: o.part, hl: o.hl || [], prompt: o.prompt, right: bt(f2(qd)), cands: cands,
      move: (o.why || "`" + lin(o.p, o.q).replace(/x/g, v) + "` is a factor.") + "<br>Divide, or compare:<br>" + bt(o.name + " = " + f2(qd)),
      so: o.so || "Factorized", soR: bt(f2(qd)) });
    return qd;
  }
  // Δ of a quadratic factor
  function discStep(Q, o) {
    var c = o.c, D = disc(c), b = c[1], ac = 4 * c[0] * c[2], v = o.v || "x";
    var cands = [{ v: F(b * b + ac), trap: "discsign" }];
    if (b < 0) cands.push({ v: F(-b * b - ac), trap: "bsq" });
    cands.push({ v: F(b * b - c[0] * c[2]), trap: "four" }, { v: F(b - ac), trap: "discb" }, { v: F(-b * b + ac), trap: "bsq" });
    var work = "`Δ = " + (b < 0 ? "(" + sn(b) + ")" : b) + "^2 − 4(" + sn(c[0]) + ")(" + sn(c[2]) + ") = " + sn(D) + "`";
    ask(Q, { kind: "disc", part: o.part, hl: o.hl || [], prompt: o.prompt || "What is `Δ` of `" + P(c, v) + "`?", right: F(D), cands: cands,
      move: "For `" + P(c, v) + "`:<br>" + work, so: "`Δ`", row: o.row === false ? null : o.rowLabel || "`Δ` of `" + P(c, v) + "`" });
    return { D: D, work: work };
  }
  // the identity step for "divided by D(x): quotient and remainder" (or a factor with an unknown quotient)
  function identStep(Q, o) {
    choose(Q, { kind: "ident", part: o.part, hl: o.hl || [], prompt: o.prompt || "Which do you write first?", right: bt(o.right), cands: o.cands.map(function (c) { return { t: bt(c.t), trap: c.trap }; }),
      move: (o.why || "Dividend = divisor × quotient + remainder.") + "<br>" + bt(o.right), so: "Identity", soR: bt(o.right) });
  }

  function finish(key, real, nm, Q, stem, extra) {
    var f = FORMS[key];
    var it = { form: key, paper: f.paper, label: real ? f.paper : "Like DSE " + f.paper, real: !!real, family: f.fam, nums: nm,
      stem: stem, steps: Q.steps, solution: Q.sol, rows: Q.rows, answers: Q.answers, check: Q.check, faster: Q.faster, start: START[f.fam] };
    for (var k in extra || {}) it[k] = extra[k];
    it.stem = it.stem.split("`").map(function (x, i) { return i % 2 ? mh(x) : x; }).join("");   // the stem is HTML with maths between backticks
    ["stem", "steps", "solution", "rows", "answers", "check", "faster"].forEach(function (k) { it[k] = tidyAll(it[k]); });
    return it;
  }
  // Signs and unit coefficients after numbers are put in: "+ −3" → "− 3", "1x" → "x", "-3" → "−3". Figures are left alone.
  function tidy(s) {
    return String(s).split(/(<svg[\s\S]*?<\/svg>)/).map(function (part, i) {
      if (i % 2) return part;
      return part.replace(/\+ [-−](?=[0-9a-z(])/g, "− ").replace(/− [-−](?=[0-9a-z(])/g, "+ ")
        .replace(/(^|[\s(=`>{|:,])-(?=[0-9a-z(])/g, "$1−").replace(/(^|[^0-9.|{}a-zA-Z])1(?=[a-z]|<i>)/g, "$1");
    }).join("");
  }
  function tidyAll(v) {
    if (typeof v === "string") return tidy(v);
    if (Array.isArray(v)) return v.map(tidyAll);
    if (v && typeof v === "object" && !("n" in v && "d" in v)) { var o = {}; for (var k in v) o[k] = k === "trap" || k === "kind" || k === "t" || k === "ans" ? v[k] : tidyAll(v[k]); return o; }
    return v;
  }
  function fx(fn, v) { return fn + "(" + (v || "x") + ")"; }
  function roots3(list) { return list.map(function (r) { return "`" + fm(r) + "`"; }).join(", ").replace(/, (?=[^,]*$)/, " and "); }

  /* ---------- The 16 question forms ---------- */

  // 2012 Q13: (a) x − r is a factor of a cubic with an unknown leading coefficient; (b) the area of a rectangle under
  // a parabola is the same cubic: how many positions give the area? (a double root)
  function b2012(nm, real) {
    var Q = Ctx(["(a) ", "(b)(i) ", "(b)(ii) "]), r = nm.r, s = nm.s, cub = nm.cub, k = cub[0], K = cub.slice(1), A = nm.area;
    var gr = [s * k, s * K[0], s * K[1]];   // the graph y = s(kx² + bx + c)
    var mixed = ["k"].concat(K);
    var stem = qpart(0, "(a) Find the value of `k` such that " + hp("g1", "`" + lin(1, r) + "` is a factor of `" + P(mixed) + "`") + ".") +
      qpart(1, "(b) Figure 4 shows the graph of " + hp("g2", "`y = " + P(gr) + "`") + ". `Q` is a variable point on the graph in the first quadrant. `P` and `R` are the feet of the perpendiculars from `Q` to the `x`-axis and the `y`-axis respectively." +
        figure2012(gr) + "(i) Let `(m, 0)` be the coordinates of `P`. Express the area of the rectangle `OPQR` in terms of `m`.") +
      qpart(2, "(ii) Are there three different positions of `Q` such that " + hp("g3", "the area of the rectangle `OPQR` is `" + A + "`") + "? Explain your answer.");
    var legend = "Let `f(x) = " + P(mixed) + "`.<br>";
    sol(Q, { part: "(a)" });
    var e = remStep(Q, { fn: "f", at: atMixed(mixed), p: 1, q: r, R: 0, vars: ["k"], part: 0, hl: ["g1"], what: lin(1, r), prompt: legend + "`" + lin(1, r) + "` is a factor. Which equation?" });
    var kv = solveStep(Q, { part: 0, vars: ["k"], e: [e.e], alts: e.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [w.e], trap: w.trap }; }), noStep: true });
    para(Q, ["So `k = " + k + "`."]);
    Q.facts.push("`k = " + k + "`");
    ansLine(Q, 0, "`k = " + k + "`");
    sol(Q, { part: "(b)(i)" });
    var area = P(psc(cub, s).slice(0, 3).concat([0]), "m");
    choose(Q, { kind: "ident", part: 1, hl: ["g2"], prompt: "What is the area of `OPQR`?", right: "`m(" + P(gr, "m") + ") = " + area + "`",
      cands: [{ t: "`{1|2}m(" + P(gr, "m") + ")`", trap: "area" }, { t: "`m + " + P(gr, "m") + "`", trap: "area" }, { t: "`2m + 2(" + P(gr, "m") + ")`", trap: "area" }],
      move: "`OP = m` and `PQ = y = " + P(gr, "m") + "`.<br>Area `= m(" + P(gr, "m") + ")`", so: "Area", soR: "`" + area + "`" });
    para(Q, ["The area of `OPQR` is `m(" + P(gr, "m") + ") = " + area + "`."]);
    ansLine(Q, 1, "Area `= " + area + "`");
    sol(Q, { part: "(b)(ii)" });
    var eqL = P(cub, "m");
    choose(Q, { kind: "coef", part: 2, hl: ["g3"], prompt: "The area is `" + A + "`. Which equation?", right: "`" + eqL + " = 0`",
      cands: [{ t: "`" + P(psc(cub, s).slice(0, 3).concat([0]), "m") + " = 0`", trap: "equation" }, { t: "`" + P(cub.slice(0, 3).concat([-A]), "m") + " = 0`", trap: "equation" },
        { t: "`" + P(gr, "m") + " = " + A + "`", trap: "area" }],
      move: "`" + area + " = " + A + "`<br>Take `" + A + "` to the left, then divide by `" + s + "`: `" + eqL + " = 0`", so: "Equation", soR: "`" + eqL + " = 0`" });
    var qd = factorStep(Q, { part: 2, hl: ["g1", "g3"], poly: cub, p: 1, q: r, v: "m", name: P(cub, "m"), prompt: "This is the polynomial of (a), with `k = " + k + "`. Factorize it.",
      why: "By (a), `" + lin(1, r).replace("x", "m") + "` is a factor.", so: "Factorized" });
    var rr = qroots(qd), other = feq(rr[0], F(r)) ? rr[1] : rr[0];
    var ws = [F(-r), fneg(other)];
    choose(Q, { kind: "disc", part: 2, hl: [], prompt: "What are the roots of `" + eqL + " = 0`?", right: "`m = " + r + "` (twice) and `m = " + fm(other) + "`",
      cands: [{ t: "`m = " + fm(ws[0]) + "` (twice) and `m = " + fm(ws[1]) + "`", trap: "rootsign" }, { t: "`m = " + r + "` (twice) and `m = " + fm(fdiv(F(1), other)) + "`", trap: "recip" },
        { t: "`m = " + r + "` only", trap: "onlyone" }],
      move: "`" + P(qd, "m") + " = (" + lin(1, r).replace("x", "m") + ")(" + lin(other.d, other.n).replace("x", "m") + ")`<br>So the roots are `" + r + "`, `" + r + "` and `" + fm(other) + "`.", so: "Roots", soR: "`" + r + "`, `" + r + "`, `" + fm(other) + "`" });
    choose(Q, { kind: "claim", part: 2, hl: ["g3"], prompt: "Are there three different positions of `Q`?",
      right: "`m = " + r + "` or `" + fm(other) + "`: only two positions. No.",
      cands: [{ t: "Three roots `" + r + "`, `" + r + "`, `" + fm(other) + "`: three positions. Yes.", trap: "repeat" }, { t: "`m = " + r + "` or `" + fm(other) + "`: only two positions. Yes.", trap: "decide" },
        { t: "A cubic has three roots: three positions. Yes.", trap: "degroots" }],
      move: "`m = " + r + "` is a double root.<br>Only two different values of `m`, so two positions." });
    numRow(Q, 2, "The root of the cubic that is not `" + r + "`", other, [{ v: fneg(other), trap: "rootsign" }, { v: fdiv(F(1), other), trap: "recip" }]);
    numRow(Q, 2, "Number of different positions of `Q`", 2, [{ v: F(3), trap: "repeat" }]);
    verdictRow(Q, 2, "Three different positions?", "Yes", "No", "no");
    how(Q, "Note that the area of `OPQR` is `" + A + "`.");
    eqs(Q, [[area, "=", String(A)], [eqL, "=", "0"], ["(" + lin(1, r).replace("x", "m") + ")(" + P(qd, "m") + ")", "=", "0"],
      ["(" + lin(1, r).replace("x", "m") + ")^2(" + lin(other.d, other.n).replace("x", "m") + ")", "=", "0"]]);
    para(Q, ["`m = " + r + "` or `m = " + fm(other) + "`", "So there are only two different positions of `Q` such that the area is `" + A + "`.", "Thus, there are no three different positions of `Q`."]);
    ansLine(Q, 2, "`m = " + r + "` or `" + fm(other) + "`: only two positions. No.");
    return finish("2012", real, nm, Q, stem);
  }
  // a small sketch of the parabola and the rectangle (Figure 4)
  function figure2012(gr) {
    var a = gr[0], b = gr[1], c = gr[2], xv = -b / (2 * a), yv = c - b * b / (4 * a);
    var X = Math.max(2.4 * xv, 1), Y = a * X * X + b * X + c, sx = 150 / X, sy = 100 / Math.max(Y, c), pts = [];
    for (var i = 0; i <= 40; i++) { var x = -0.15 * X + i * 1.15 * X / 40, y = a * x * x + b * x + c; if (y * sy <= 112) pts.push((30 + x * sx).toFixed(1) + "," + (130 - y * sy).toFixed(1)); }
    var qx = xv * 0.55, qy = a * qx * qx + b * qx + c, QX = 30 + qx * sx, QY = 130 - qy * sy;
    return "<svg class=\"fig\" viewBox=\"0 0 220 160\" role=\"img\" aria-label=\"Figure 4: the graph with the rectangle OPQR\">" +
      "<path d=\"M10 130 H205 M30 150 V12\" class=\"ax\"/><path d=\"M201 127 L207 130 L201 133 M27 16 L30 10 L33 16\" class=\"ax\"/>" +
      "<polyline points=\"" + pts.join(" ") + "\" class=\"cv\"/>" +
      "<path d=\"M30 " + QY.toFixed(1) + " H" + QX.toFixed(1) + " V130\" class=\"dash\"/>" +
      "<text x=\"" + (QX + 3).toFixed(1) + "\" y=\"" + (QY - 4).toFixed(1) + "\">Q</text><text x=\"" + (QX - 4).toFixed(1) + "\" y=\"145\">P</text><text x=\"16\" y=\"" + (QY + 4).toFixed(1) + "\">R</text>" +
      "<text x=\"16\" y=\"146\">O</text><text x=\"208\" y=\"145\" class=\"vi\">x</text><text x=\"36\" y=\"16\" class=\"vi\">y</text><text x=\"95\" y=\"158\" class=\"cap\">Figure 4</text></svg>";
  }

  // 2013 Q12: f(x) = (x − r)(ax² + bx + c): compare the coefficients; are all the roots real?
  function b2013(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), r = nm.r, qd = nm.qd, f = pmul([1, -r], qd), mixed = [f[0], f[1], "k", f[3]];
    var stem = ql("Let `f(x) = " + P(mixed) + "`, where `k` is a constant. It is given that " + hp("g1", "`f(x) ≡ (" + lin(1, r) + ")(ax^2 + bx + c)`") + ", where `a`, `b` and `c` are constants.") +
      qpart(0, "(a) Find `a`, `b` and `c`.") + qpart(1, "(b) Someone claims that all the roots of the equation `f(x) = 0` are real numbers. Do you agree? Explain your answer.");
    var A = qd[0], B = qd[1], C = qd[2];
    sol(Q, { part: "(a)" });
    choose(Q, { kind: "coef", part: 0, hl: ["g1"], prompt: "Compare the `x^3` terms and the constant terms. Which is right?",
      right: "`a = " + f[0] + "` and `" + sn(-r) + "c = " + sn(f[3]) + "`",
      cands: [{ t: "`a = " + f[0] + "` and `" + r + "c = " + sn(f[3]) + "`", trap: "constsign" }, { t: "`a = " + f[0] + "` and `c = " + sn(f[3]) + "`", trap: "nomult" },
        { t: "`" + sn(-r) + "a = " + f[0] + "` and `c = " + sn(f[3]) + "`", trap: "cross" }],
      move: "`x^3`: `(x)(ax^2) = ax^3`, so `a = " + f[0] + "`.<br>Constant: `(" + sn(-r) + ")(c)`, so `" + sn(-r) + "c = " + sn(f[3]) + "`", so: "`a`, `c`", soR: "`a = " + A + "`, `c = " + C + "`" });
    var bw = function (bb, t) { return { t: "`b " + (r > 0 ? "−" : "+") + " " + Math.abs(r) + "a = " + sn(f[1]) + "`, so `b = " + sn(bb) + "`", trap: t }; };
    choose(Q, { kind: "coef", part: 0, hl: ["g1"], prompt: "Now compare the `x^2` terms. What is `b`?", right: bw(B).t,
      cands: [{ t: "`b " + (r > 0 ? "+" : "−") + " " + Math.abs(r) + "a = " + sn(f[1]) + "`, so `b = " + sn(f[1] - r * A) + "`", trap: "inspect" }, { t: "`b = " + sn(f[1]) + "`", trap: "nomult" },
        bw(f[1] - r * A === B ? B + 1 : -f[1] - r * A, "movesign")],
      move: "`x^2`: `(x)(bx^2) + (" + sn(-r) + ")(ax^2)`<br>`b " + (r > 0 ? "−" : "+") + " " + Math.abs(r) + "a = " + sn(f[1]) + "`, so `b = " + sn(B) + "`", so: "`b`", soR: "`b = " + B + "`" });
    numRow(Q, 0, "`a`", A, [{ v: F(-A), trap: "constsign" }]); numRow(Q, 0, "`b`", B, [{ v: F(f[1]), trap: "nomult" }, { v: F(f[1] - r * A), trap: "inspect" }]); numRow(Q, 0, "`c`", C, [{ v: F(f[3]), trap: "nomult" }, { v: F(-C), trap: "constsign" }]);
    how(Q, "Compare the coefficients of `f(x)` and `(" + lin(1, r) + ")(ax^2 + bx + c)`.");
    eqs(Q, [["x^3: a", "=", String(f[0])], ["Constant: " + sn(-r) + "c", "=", sn(f[3])], ["x^2: b " + (r > 0 ? "−" : "+") + " " + Math.abs(r) + "a", "=", sn(f[1])]]);
    para(Q, ["So `a = " + A + "`, `b = " + sn(B) + "` and `c = " + sn(C) + "`."]);
    ansLine(Q, 0, "`a = " + A + "`, `b = " + sn(B) + "`, `c = " + sn(C) + "`");
    Q.facts.push("`a = " + A + "`, `b = " + sn(B) + "`, `c = " + sn(C) + "`");
    sol(Q, { part: "(b)" });
    var d = discStep(Q, { part: 1, c: qd, prompt: "`f(x) = (" + lin(1, r) + ")(" + P(qd) + ")`.<br>What is `Δ` of `" + P(qd) + "`?" });
    choose(Q, { kind: "claim", part: 1, prompt: "Do you agree that all the roots are real?", right: "`Δ = " + sn(d.D) + " < 0`: `" + P(qd) + " = 0` has no real roots. Disagree.",
      cands: [{ t: "`Δ = " + sn(d.D) + " < 0`: `" + P(qd) + " = 0` has no real roots. Agree.", trap: "decide" }, { t: "`f(" + r + ") = 0`, so `" + r + "` is a real root. Agree.", trap: "onlyone" },
        { t: "`Δ = " + sn(B * B + 4 * A * C) + " > 0`: two more real roots. Agree.", trap: "discsign" }],
      move: "`Δ < 0`, so the quadratic factor gives no real roots.<br>Not all the roots are real: disagree." });
    verdictRow(Q, 1, "Do you agree?", "Agree", "Disagree", "no");
    eqs(Q, [["f(x)", "=", "(" + lin(1, r) + ")(" + P(qd) + ")"]]);
    para(Q, ["For `" + P(qd) + " = 0`:", d.work.replace(/`$/, " < 0`") + ".", "So `" + P(qd) + " = 0` has no real roots.", "Thus, the claim is disagreed."]);
    ansLine(Q, 1, "`Δ = " + sn(d.D) + " < 0`: disagree.");
    return finish("2013", real, nm, Q, stem);
  }

  // 2014 Q7 (Section A(1)): a remainder gives c; is x − t a factor? are all the roots rational?
  function b2014(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), f = nm.f, r = nm.r, t = nm.t, mixed = f.slice(0, 3).concat(["c"]), R = pev(f, r).n;
    var stem = ql("Let `f(x) = " + P(mixed) + "`, where `c` is a constant. " + hp("g1", "When `f(x)` is divided by `" + lin(1, r) + "`, the remainder is `" + sn(R) + "`") + ".") +
      qpart(0, "(a) Is " + hp("g2", "`" + lin(1, t) + "`") + " a factor of `f(x)`? Explain your answer.") +
      qpart(1, "(b) Someone claims that all the roots of the equation `f(x) = 0` are rational numbers. Do you agree? Explain your answer.");
    sol(Q, { part: "(a)" });
    var e = remStep(Q, { fn: "f", at: atMixed(mixed), p: 1, q: r, R: R, vars: ["c"], part: 0, hl: ["g1"], what: lin(1, r), prompt: "Which equation does the remainder give?" });
    var cv = solveStep(Q, { part: 0, vars: ["c"], e: [e.e], alts: e.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [w.e], trap: w.trap }; }), noStep: true }).c;
    var ft = pev(f, t).n, f1 = pev(f, -t).n;
    choose(Q, { kind: "rem", part: 0, hl: ["g2"], prompt: "Is `" + lin(1, t) + "` a factor?", right: "`f(" + sn(t) + ") = 0`, so it is a factor.",
      cands: [{ t: "`f(" + sn(-t) + ") = " + sn(f1) + " ≠ 0`, so it is not a factor.", trap: "sign" }, { t: "`f(" + sn(t) + ") = 0`, so it is not a factor.", trap: "decide" },
        { t: "`f(" + r + ") = " + sn(R) + " ≠ 0`, so it is not a factor.", trap: "olddiv" }],
      move: "Put `x = " + sn(t) + "`:<br>`f(" + sn(t) + ") = " + SUB(f, t) + " = 0`" });
    verdictRow(Q, 0, "Is `" + lin(1, t) + "` a factor?", "Yes", "No", "yes");
    numRow(Q, 0, "`f(" + sn(t) + ")`", ft, [{ v: F(f1), trap: "sign" }]);
    para(Q, ["So `c = " + sn(cv.n) + "`."]);
    eqs(Q, [["f(" + sn(t) + ")", "=", SUB(f, t)], ["", "=", "0"]]);
    para(Q, ["Thus, `" + lin(1, t) + "` is a factor of `f(x)`."]);
    ansLine(Q, 0, "`c = " + sn(cv.n) + "`; `f(" + sn(t) + ") = 0`, so `" + lin(1, t) + "` is a factor.");
    Q.facts.push("`c = " + sn(cv.n) + "`", "`" + lin(1, t) + "` is a factor");
    sol(Q, { part: "(b)" });
    var qd = factorStep(Q, { part: 1, hl: ["g2"], poly: f, p: 1, q: t, name: "f(x)", prompt: "Factorize `f(x) = " + P(f) + "`.", why: "By (a), `" + lin(1, t) + "` is a factor." });
    var d = discStep(Q, { part: 1, c: qd }), rr = qroots(qd), all = [F(t)].concat(rr).sort(function (a, b) { return fnum(a) - fnum(b); });
    var nonInt = all.filter(function (x) { return !isInt(x); })[0];
    choose(Q, { kind: "claim", part: 1, prompt: "Do you agree that all the roots are rational?", right: "The roots " + roots3(all) + " are rational. Agree.",
      cands: [{ t: "The roots " + roots3(all) + " are rational. Disagree.", trap: "decide" }, nonInt ? { t: "`" + fm(nonInt) + "` is not an integer. Disagree.", trap: "ratint" } : null,
        { t: "`Δ = " + sn(d.D) + " > 0`: two distinct real roots, not rational. Disagree.", trap: "realrat" }],
      move: "`Δ = " + d.D + " = " + Math.round(Math.sqrt(d.D)) + "^2`, a perfect square.<br>The roots are " + roots3(all) + ": all rational." });
    verdictRow(Q, 1, "Do you agree?", "Agree", "Disagree", "yes");
    eqs(Q, [["f(x)", "=", "0"], [P(f), "=", "0"], ["(" + lin(1, t) + ")(" + P(qd) + ")", "=", "0"]]);
    para(Q, ["`x = " + all.map(fm).join("`, `x = ").replace(/, `x = (?=[^,]*$)/, " or `x = ") + "`", "All of them are rational numbers.", "Thus, the claim is agreed."]);
    ansLine(Q, 1, "Roots " + roots3(all) + ": agree.");
    return finish("2014", real, nm, Q, stem);
  }

  // 2015 Q11: f(x) = (x − a)²(x + h) + k; the remainder by x − a and a factor x − t; are all the roots integers?
  function b2015(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), a = nm.a, t = nm.t, h = nm.h, k = nm.k, R = k;
    var sq = pmul([1, -a], [1, -a]), f = padd(pmul(sq, [1, h]), [k]);
    function at(x, slip) {
      x = F(x); var base = fsub(x, F(a)), s2 = fmul(base, base);
      if (slip) { if (fnum(base) >= 0) return { L: null }; s2 = fneg(s2); }
      return { L: Lin({ h: s2, k: 1 }, fmul(s2, x)), sub: "(" + fm(x) + " − " + a + ")^2(" + fm(x) + " + h) + k" };
    }
    var stem = ql("Let `f(x) = (" + lin(1, a) + ")^2(x + h) + k`, where `h` and `k` are constants. " + hp("g1", "When `f(x)` is divided by `" + lin(1, a) + "`, the remainder is `" + sn(R) + "`") + ". It is given that " + hp("g2", "`f(x)` is divisible by `" + lin(1, t) + "`") + ".") +
      qpart(0, "(a) Find `h` and `k`.") + qpart(1, "(b) Someone claims that all the roots of the equation `f(x) = 0` are integers. Do you agree? Explain your answer.");
    sol(Q, { part: "(a)" });
    var e1 = remStep(Q, { fn: "f", at: at, p: 1, q: a, R: R, vars: ["h", "k"], part: 0, hl: ["g1"], what: lin(1, a), prompt: "Which equation does the remainder give?" });
    var e2 = remStep(Q, { fn: "f", at: at, p: 1, q: t, R: 0, vars: ["h", "k"], part: 0, hl: ["g2"], what: lin(1, t), prompt: "Which equation does “divisible by `" + lin(1, t) + "`” give?" });
    var alts = e2.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [e1.e, w.e], trap: w.trap }; }).concat(e1.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [w.e, e2.e], trap: w.trap }; }));
    solveStep(Q, { part: 0, vars: ["h", "k"], e: [e1.e, e2.e], alts: alts, prompt: "What are `h` and `k`?" });
    ansLine(Q, 0, "`h = " + sn(h) + "`, `k = " + sn(k) + "`");
    Q.facts.push("`h = " + sn(h) + "`, `k = " + sn(k) + "`");
    sol(Q, { part: "(b)" });
    var qd = factorStep(Q, { part: 1, hl: ["g2"], poly: f, p: 1, q: t, name: "f(x)", prompt: "`f(x) = " + P(f) + "`. Factorize it.", why: "`f(x)` is divisible by `" + lin(1, t) + "`." });
    var d = discStep(Q, { part: 1, c: qd });
    choose(Q, { kind: "claim", part: 1, prompt: "Do you agree that all the roots are integers?", right: "`Δ = " + d.D + "` is not a perfect square: two irrational roots. Disagree.",
      cands: [{ t: "`Δ = " + d.D + " > 0`: real roots, so integers. Agree.", trap: "realrat" }, { t: "`f(" + t + ") = 0`: `" + t + "` is an integer root. Agree.", trap: "onlyone" },
        { t: "`Δ = " + d.D + "` is not a perfect square: two irrational roots. Agree.", trap: "decide" }],
      move: "`" + d.work.slice(1, -1).replace(/^Δ/, "Δ") + "`, not a perfect square.<br>So `" + P(qd) + " = 0` has two irrational roots." });
    verdictRow(Q, 1, "Do you agree?", "Agree", "Disagree", "no");
    eqs(Q, [["f(x)", "=", "(" + lin(1, a) + ")^2(" + lin(1, -h) + ") " + (k < 0 ? "− " + (-k) : "+ " + k)], ["", "=", P(f)], ["", "=", "(" + lin(1, t) + ")(" + P(qd) + ")"]]);
    para(Q, ["For `" + P(qd) + " = 0`:", d.work + ", which is not a perfect square.", "So the roots of `" + P(qd) + " = 0` are irrational.", "Thus, the claim is disagreed."]);
    ansLine(Q, 1, "`Δ = " + d.D + "`, not a perfect square: disagree.");
    return finish("2015", real, nm, Q, stem);
  }

  // 2016 Q14: equal remainders by x + 2 and x − 2; p(x) = (lx² + Bx + C)(2x² + mx + n); how many real roots?
  function b2016(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), l = nm.l, B = nm.B, C = nm.C, mm = nm.m, n = nm.n, q1 = [l, B, C], q2 = [2, mm, n], p = pmul(q1, q2);
    var A4 = p[0], A3 = p[1], b = p[3];
    var stem = ql("Let `p(x) = " + P([A4, A3, "a", "b", "c"]) + "`, where `a`, `b` and `c` are constants. " + hp("g1", "When `p(x)` is divided by `x + 2` and when `p(x)` is divided by `x − 2`, the two remainders are equal") + ". It is given that " +
      hp("g2", "`p(x) ≡ (" + P(["l", B, C]) + ")(" + P([2, "m", "n"]) + ")`") + ", where `l`, `m` and `n` are constants.") +
      qpart(0, "(a) Find `l`, `m` and `n`.") + qpart(1, "(b) How many real roots does the equation `p(x) = 0` have? Explain your answer.");
    sol(Q, { part: "(a)" });
    // p(−2) = p(2): 16A4 − 8A3 + 4a − 2b + c = 16A4 + 8A3 + 4a + 2b + c, so −4b = 16A3
    choose(Q, { kind: "rem", part: 0, hl: ["g1"], prompt: "Which equation do the equal remainders give?", right: "`p(−2) = p(2)`, so `b = " + sn(b) + "`",
      cands: [{ t: "`p(−2) = p(2)`, so `b = " + sn(-b) + "`", trap: "movesign" }, { t: "`p(−2) = p(2)`, so `b = " + fm(F(b, 2)) + "`", trap: "cancel" }, { t: "`p(−2) = 0` and `p(2) = 0`", trap: "remzero" }],
      move: "`p(−2) = p(2)`:<br>`" + (16 * A4) + " − " + (8 * A3) + " + 4a − 2b + c = " + (16 * A4) + " + " + (8 * A3) + " + 4a + 2b + c`<br>`−4b = " + (16 * A3) + "`, so `b = " + sn(b) + "`", so: "`b`", soR: "`b = " + sn(b) + "`" });
    how(Q, "Since the two remainders are equal, `p(−2) = p(2)`.");
    eqs(Q, [[SUB([A4, A3, "a", "b", "c"], -2), "=", SUB([A4, A3, "a", "b", "c"], 2)], ["−4b", "=", String(16 * A3)], ["b", "=", sn(b)]]);
    var mWrong = (A3 - B * 2) / l === mm ? mm + 1 : (A3 - B * 2) / l;
    choose(Q, { kind: "coef", part: 0, hl: ["g2"], prompt: "Compare the `x^4` and `x^3` terms. What are `l` and `m`?", right: "`2l = " + A4 + "` and `" + (l === 1 ? "" : l) + "m + " + 2 * B + " = " + A3 + "`, so `l = " + l + "`, `m = " + sn(mm) + "`",
      cands: [{ t: "`2l = " + A4 + "` and `" + (l === 1 ? "" : l) + "m + " + B + " = " + A3 + "`, so `l = " + l + "`, `m = " + fm(F(A3 - B, l)) + "`", trap: "cross" },
        { t: "`l + 2 = " + A4 + "` and `" + "m + " + B + " = " + A3 + "`, so `l = " + (A4 - 2) + "`, `m = " + sn(A3 - B) + "`", trap: "add" },
        { t: "`2l = " + A4 + "` and `" + (l === 1 ? "" : l) + "m + " + 2 * B + " = " + A3 + "`, so `l = " + l + "`, `m = " + fm(F(A3 + 2 * B, l)) + "`", trap: "movesign" }],
      move: "`x^4`: `(lx^2)(2x^2)`, so `2l = " + A4 + "`.<br>`x^3`: `(lx^2)(mx) + (" + B + "x)(2x^2)`, so `" + l + "m + " + 2 * B + " = " + A3 + "`.", so: "`l`, `m`", soR: "`l = " + l + "`, `m = " + sn(mm) + "`" });
    var xr = function (nn) { return "`" + B + "n " + (C * mm < 0 ? "− " + Math.abs(C * mm) : "+ " + C * mm) + " = " + sn(b) + "`"; };
    choose(Q, { kind: "coef", part: 0, hl: ["g2"], prompt: "Compare the `x` terms, with `b = " + sn(b) + "`. What is `n`?", right: xr() + ", so `n = " + fm(F(n)) + "`",
      cands: [{ t: "`" + B + "n = " + sn(b) + "`, so `n = " + fm(F(b, B)) + "`", trap: "cross" }, { t: xr() + ", so `n = " + fm(F(b + C * mm, B)) + "`", trap: "movesign" },
        { t: "`" + C + "n = " + sn(b) + "`, so `n = " + fm(F(b, C)) + "`", trap: "inspect" }],
      move: "`x`: `(" + B + "x)(n) + (" + C + ")(mx)`<br>`" + B + "n + " + C + "m = " + sn(b) + "`, so `n = " + sn(n) + "`", so: "`n`", soR: "`n = " + sn(n) + "`" });
    numRow(Q, 0, "`l`", l, [{ v: F(A4 - 2), trap: "add" }]); numRow(Q, 0, "`m`", mm, [{ v: F(A3 - B, l), trap: "cross" }, { v: F(A3 + 2 * B, l), trap: "movesign" }]); numRow(Q, 0, "`n`", n, [{ v: F(b, B), trap: "cross" }, { v: F(b + C * mm, B), trap: "movesign" }]);
    how(Q, "Compare the coefficients of the two sides of the identity.");
    eqs(Q, [["x^4: 2l", "=", String(A4)], ["x^3: " + (l === 1 ? "" : "l") + "m + " + 2 * B, "=", String(A3)], ["x: " + B + "n + " + C + "m", "=", sn(b)]]);
    para(Q, ["Solving, we have `l = " + l + "`, `m = " + sn(mm) + "` and `n = " + sn(n) + "`."]);
    ansLine(Q, 0, "`l = " + l + "`, `m = " + sn(mm) + "`, `n = " + sn(n) + "`");
    Q.facts.push("`l = " + l + "`, `m = " + sn(mm) + "`, `n = " + sn(n) + "`");
    sol(Q, { part: "(b)" });
    var D1 = disc(q1), D2 = disc(q2);
    choose(Q, { kind: "disc", part: 1, prompt: "`p(x) = (" + P(q1) + ")(" + P(q2) + ")`.<br>What is `Δ` of each factor?", right: "`" + sn(D1) + "` and `" + sn(D2) + "`",
      cands: [{ t: "`" + sn(B * B + 4 * l * C) + "` and `" + sn(mm * mm + 8 * n) + "`", trap: "discsign" }, { t: "`" + sn(B * B - l * C) + "` and `" + sn(mm * mm - 2 * n) + "`", trap: "four" },
        { t: "`" + sn(B - 4 * l * C) + "` and `" + sn(mm - 8 * n) + "`", trap: "discb" }],
      move: "`Δ = " + sq(B) + " − 4(" + l + ")(" + C + ") = " + sn(D1) + "`<br>`Δ = " + (mm < 0 ? "(" + sn(mm) + ")" : mm) + "^2 − 4(2)(" + sn(n) + ") = " + sn(D2) + "`", so: "`Δ`", soR: "`" + sn(D1) + "` and `" + sn(D2) + "`" });
    numRow(Q, 1, "`Δ` of `" + P(q1) + "`", D1, [{ v: F(B * B + 4 * l * C), trap: "discsign" }]); numRow(Q, 1, "`Δ` of `" + P(q2) + "`", D2, [{ v: F(mm * mm + 8 * n), trap: "discsign" }]);
    var cnt = (D1 > 0 ? 2 : D1 === 0 ? 1 : 0) + (D2 > 0 ? 2 : D2 === 0 ? 1 : 0);
    choose(Q, { kind: "claim", part: 1, prompt: "How many real roots does `p(x) = 0` have?", right: cnt + ": `" + sn(D1) + " < 0` gives none, `" + D2 + " > 0` gives two.",
      cands: [{ t: "4: a polynomial of degree `4` has `4` roots.", trap: "degroots" }, { t: "0: one `Δ` is negative, so none.", trap: "onlyone" }, { t: "4: each factor gives two roots.", trap: "degroots" }],
      move: "`" + P(q1) + " = 0`: `Δ < 0`, no real roots.<br>`" + P(q2) + " = 0`: `Δ > 0`, two distinct real roots." });
    numRow(Q, 1, "Number of real roots", cnt, [{ v: F(4), trap: "degroots" }, { v: F(0), trap: "onlyone" }]);
    eqs(Q, [["p(x)", "=", "(" + P(q1) + ")(" + P(q2) + ")"]]);
    para(Q, ["For `" + P(q1) + " = 0`: `Δ = " + sn(D1) + " < 0`, so no real roots.", "For `" + P(q2) + " = 0`: `Δ = " + D2 + " > 0`, so two distinct real roots.", "Thus, `p(x) = 0` has " + cnt + " real roots."]);
    ansLine(Q, 1, cnt + " real roots.");
    return finish("2016", real, nm, Q, stem);
  }

  // 2017 Q14: f(x) divided by a quadratic with an unknown coefficient: quotient and remainder given; f − g divisible; integer roots?
  function b2017(nm, real) {
    var Q = Ctx(["(a) ", "(b)(i) ", "(b)(ii) "]), D = nm.D, qt = nm.qt, rm = nm.rm, f = padd(pmul(D, qt), rm), a = D[1];
    var Ds = P([D[0], "a", D[2]]), Dk = P(D);
    var stem = ql("Let `f(x) = " + P(f) + "`. " + hp("g1", "When `f(x)` is divided by `" + Ds + "`, the quotient and the remainder are `" + P(qt) + "` and `bx + c`") + " respectively, where `a`, `b` and `c` are constants.") +
      qpart(0, "(a) Find `a`.") +
      qpart(1, "(b) Let `g(x)` be a quadratic polynomial such that " + hp("g2", "when `g(x)` is divided by `" + Ds + "`, the remainder is `bx + c`") + ".<br>(i) Prove that `f(x) − g(x)` is divisible by `" + Ds + "`.") +
      qpart(2, "(ii) Someone claims that all the roots of the equation `f(x) − g(x) = 0` are integers. Do you agree? Explain your answer.");
    sol(Q, { part: "(a)" });
    identStep(Q, { part: 0, hl: ["g1"], right: "f(x) = (" + Ds + ")(" + P(qt) + ") + bx + c", cands: [{ t: "f(x) = (" + Ds + ")(bx + c) + " + P(qt), trap: "swapqr" }, { t: "f(x) = (" + Ds + ")(" + P(qt) + ")", trap: "norem" }, { t: "f(x) = (" + Ds + ")(" + P(qt) + ")(bx + c)", trap: "multrem" }] });
    var x2 = D[0] * qt[1], A = f[1];
    choose(Q, { kind: "coef", part: 0, hl: ["g1"], prompt: "Compare the `x^2` terms. What is `a`?", right: "`" + qt[0] + "a + " + x2 + " = " + sn(A) + "`, so `a = " + fm(F(A - x2, qt[0])) + "`",
      cands: [{ t: "`" + qt[0] + "a = " + sn(A) + "`, so `a = " + fm(F(A, qt[0])) + "`", trap: "cross" }, { t: "`" + qt[0] + "a + " + x2 + " = " + sn(A) + "`, so `a = " + fm(F(A + x2, qt[0])) + "`", trap: "movesign" },
        { t: "`" + qt[1] + "a + " + D[2] * qt[0] + " = " + sn(f[2]) + "`, so `a = " + fm(F(f[2] - D[2] * qt[0], qt[1])) + "`", trap: "norem" }],
      move: "`x^2`: `(" + D[0] + "x^2)(" + qt[1] + ") + (ax)(" + qt[0] + "x)`<br>`" + qt[0] + "a + " + x2 + " = " + sn(A) + "`, so `a = " + sn(a) + "`", so: "`a`", soR: "`a = " + sn(a) + "`" });
    numRow(Q, 0, "`a`", a, [{ v: F(A, qt[0]), trap: "cross" }, { v: F(A + x2, qt[0]), trap: "movesign" }]);
    how(Q, "`f(x) = (" + Ds + ")(" + P(qt) + ") + bx + c`. Compare the coefficients of `x^2`:");
    eqs(Q, [[qt[0] + "a + " + x2, "=", sn(A)], ["a", "=", sn(a)]]);
    ansLine(Q, 0, "`a = " + sn(a) + "`");
    Q.facts.push("`a = " + sn(a) + "`");
    sol(Q, { part: "(b)(i)" });
    choose(Q, { kind: "ident", part: 1, hl: ["g1", "g2"], prompt: "Let `g(x) = r(" + Dk + ") + bx + c`. What is `f(x) − g(x)`?", right: "`(" + Dk + ")(" + P(qt) + " − r)`",
      cands: [{ t: "`(" + Dk + ")(" + P(qt) + " + r)`", trap: "subsign" }, { t: "`(" + Dk + ")(" + P(qt) + ")`", trap: "samequot" }, { t: "`(" + Dk + ")(" + P(qt) + " − r) + 2(bx + c)`", trap: "subsign" }],
      move: "`g(x)` is quadratic, so its quotient is a constant `r`.<br>`f(x) − g(x) = (" + Dk + ")(" + P(qt) + ") − r(" + Dk + ")`", so: "`f(x) − g(x)`", soR: "`(" + Dk + ")(" + P(qt) + " − r)`" });
    how(Q, "Since `g(x)` is quadratic, let `g(x) = r(" + Dk + ") + bx + c`, where `r` is a constant.");
    eqs(Q, [["f(x) − g(x)", "=", "(" + Dk + ")(" + P(qt) + ") + bx + c − r(" + Dk + ") − bx − c"], ["", "=", "(" + Dk + ")(" + P(qt) + " − r)"]]);
    para(Q, ["Thus, `f(x) − g(x)` is divisible by `" + Dk + "`."]);
    sol(Q, { part: "(b)(ii)" });
    var rr = qroots(D), ni = rr.filter(function (x) { return !isInt(x); })[0], it2 = rr.filter(isInt)[0];
    choose(Q, { kind: "factor", part: 2, prompt: "What are the roots of `" + Dk + " = 0`?", right: roots3(rr),
      cands: [{ t: roots3(rr.map(fneg)), trap: "rootsign" }, { t: roots3(rr.map(function (x) { return isInt(x) ? x : F(x.d, x.n); })), trap: "recip" }, { t: roots3(rr.map(function (x) { return isInt(x) ? x : F(x.n); })), trap: "coef" }],
      move: "`" + Dk + " = (" + lin(ni.d, ni.n) + ")(" + lin(1, it2.n) + ")`<br>So `x = " + fm(ni) + "` or `x = " + sn(it2.n) + "`.", so: "Roots", soR: roots3(rr) });
    numRow(Q, 2, "The root of `" + Dk + " = 0` that is not an integer", ni, [{ v: fneg(ni), trap: "rootsign" }, { v: F(ni.d, ni.n), trap: "recip" }, { v: F(ni.n), trap: "coef" }]);
    choose(Q, { kind: "claim", part: 2, prompt: "Do you agree that all the roots are integers?", right: "`" + fm(ni) + "` is a root, and it is not an integer. Disagree.",
      cands: [{ t: "`" + sn(it2.n) + "` is an integer root. Agree.", trap: "onlyone" }, { t: "`Δ = " + disc(D) + "` is a perfect square, so integers. Agree.", trap: "ratint" },
        { t: "The root from `" + P(qt) + " − r` is unknown, so we cannot tell.", trap: "unknownroot" }],
      move: "`" + fm(ni) + "` is a root of `f(x) − g(x) = 0`.<br>One root that is not an integer is enough: disagree." });
    verdictRow(Q, 2, "Do you agree?", "Agree", "Disagree", "no");
    eqs(Q, [["f(x) − g(x)", "=", "0"], ["(" + lin(ni.d, ni.n) + ")(" + lin(1, it2.n) + ")(" + P(qt) + " − r)", "=", "0"]]);
    para(Q, ["So `" + fm(ni) + "` is a root of `f(x) − g(x) = 0`, and it is not an integer.", "Thus, the claim is disagreed."]);
    ansLine(Q, 2, "`" + fm(ni) + "` is a root: disagree.");
    return finish("2017", real, nm, Q, stem);
  }

  // 2018 Q12: f(x) = Ax(x + 1)² + ax + b; a factor and a remainder in terms of b; at least one irrational root?
  function b2018(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), A = nm.A, t = nm.t, s = nm.s, a = nm.a, b = nm.b, K = nm.K;
    var base = pmul([A, 0], pmul([1, 1], [1, 1])), f = padd(base, [a, b]);
    function at(x, slip) {
      x = F(x); var s2 = fmul(fadd(x, F(1)), fadd(x, F(1)));
      if (slip) { if (fnum(fadd(x, F(1))) >= 0) return { L: null }; s2 = fneg(s2); }
      return { L: Lin({ a: x, b: 1 }, fmul(fmul(F(A), x), s2)), sub: A + br(x) + "(" + fm(x) + " + 1)^2 + a" + br(x) + " + b" };
    }
    var stem = ql("Let `f(x) = " + A + "x(x + 1)^2 + ax + b`, where `a` and `b` are constants. It is given that " + hp("g1", "`" + lin(1, t) + "` is a factor of `f(x)`") + ". " +
      hp("g2", "When `f(x)` is divided by `" + lin(1, s) + "`, the remainder is `2b + " + K + "`") + ".") +
      qpart(0, "(a) Find `a` and `b`.") + qpart(1, "(b) Someone claims that the equation `f(x) = 0` has at least one irrational root. Do you agree? Explain your answer.");
    sol(Q, { part: "(a)" });
    var e1 = remStep(Q, { fn: "f", at: at, p: 1, q: t, R: 0, vars: ["a", "b"], part: 0, hl: ["g1"], what: lin(1, t), prompt: "Which equation does the factor give?" });
    var e2 = remStep(Q, { fn: "f", at: at, p: 1, q: s, R: Lin({ b: 2 }, K), Rs: "2b + " + K, vars: ["a", "b"], part: 0, hl: ["g2"], what: lin(1, s), noSwap: true, prompt: "Which equation does the remainder give?" });
    var alts = e2.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [e1.e, w.e], trap: w.trap }; }).concat(e1.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [w.e, e2.e], trap: w.trap }; }));
    solveStep(Q, { part: 0, vars: ["a", "b"], e: [e1.e, e2.e], alts: alts, prompt: "What are `a` and `b`?" });
    ansLine(Q, 0, "`a = " + sn(a) + "`, `b = " + sn(b) + "`");
    Q.facts.push("`a = " + sn(a) + "`, `b = " + sn(b) + "`");
    sol(Q, { part: "(b)" });
    var qd = factorStep(Q, { part: 1, hl: ["g1"], poly: f, p: 1, q: t, name: "f(x)", prompt: "`f(x) = " + P(f) + "`. Factorize it.", why: "`" + lin(1, t) + "` is a factor." });
    var d = discStep(Q, { part: 1, c: qd });
    choose(Q, { kind: "claim", part: 1, prompt: "Do you agree that `f(x) = 0` has an irrational root?", right: "`Δ = " + sn(d.D) + " < 0`: the only real root is `" + t + "`. Disagree.",
      cands: [{ t: "`Δ = " + sn(d.D) + "` is not a perfect square: irrational roots. Agree.", trap: "squareonly" }, { t: "`Δ = " + sn(d.D) + " < 0`: the only real root is `" + t + "`. Agree.", trap: "decide" },
        { t: "`Δ = " + (qd[1] * qd[1] + 4 * qd[0] * qd[2]) + " > 0`: two irrational roots. Agree.", trap: "discsign" }],
      move: "`Δ < 0`, so `" + P(qd) + " = 0` has no real roots.<br>The only root is `" + t + "`, which is rational." });
    verdictRow(Q, 1, "Do you agree?", "Agree", "Disagree", "no");
    eqs(Q, [["f(x)", "=", P(f)], ["", "=", "(" + lin(1, t) + ")(" + P(qd) + ")"]]);
    para(Q, ["For `" + P(qd) + " = 0`:", d.work.replace(/`$/, " < 0`") + ".", "So the only real root of `f(x) = 0` is `" + t + "`, which is rational.", "Thus, the claim is disagreed."]);
    ansLine(Q, 1, "`Δ = " + sn(d.D) + " < 0`, only root `" + t + "`: disagree.");
    return finish("2018", real, nm, Q, stem);
  }

  // 2019 Q11: a cubic divisible by a quadratic: p(x) = D(x)(ax + b); two remainders; how many rational roots?
  function b2019(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), D = nm.D, u = nm.u, v = nm.v, r1 = nm.r1, r2 = nm.r2, p = pmul(D, [u, v]), R1 = pev(p, r1).n, R2 = pev(p, r2).n;
    function at(x, slip) {
      x = F(x); var dv = pev(D, x);
      if (slip) { if (fnum(x) >= 0) return { L: null }; dv = pev([-D[0], D[1], D[2]], x); }
      return { L: lsc(Lin({ a: x, b: 1 }, 0), dv), sub: "(" + vals(D, x) + ")(" + linStr({ a: x, b: F(1) }, ["a", "b"]) + ")" };
    }
    var stem = ql("Let `p(x)` be a cubic polynomial. " + hp("g1", "When `p(x)` is divided by `" + lin(1, r1) + "`, the remainder is `" + sn(R1) + "`") + ". " +
      hp("g2", "When `p(x)` is divided by `" + lin(1, r2) + "`, the remainder is `" + sn(R2) + "`") + ". It is given that " + hp("g3", "`p(x)` is divisible by `" + P(D) + "`") + ".") +
      qpart(0, "(a) Find the quotient when `p(x)` is divided by `" + P(D) + "`.") + qpart(1, "(b) How many rational roots does the equation `p(x) = 0` have? Explain your answer.");
    sol(Q, { part: "(a)" });
    identStep(Q, { part: 0, hl: ["g3"], prompt: "Let the quotient be `ax + b`. Which is right?", why: "Divisible: the remainder is `0`.<br>A cubic ÷ a quadratic: the quotient is linear.", right: "p(x) = (" + P(D) + ")(ax + b)",
      cands: [{ t: "p(x) = (" + P(D) + ")(ax^2 + bx + c)", trap: "degree" }, { t: "p(x) = (" + P(D) + ") + ax + b", trap: "add" }, { t: "p(x) = (" + P(D) + ")(ax + b) + " + sn(R1), trap: "remzero" }] });
    how(Q, "Let `p(x) = (" + P(D) + ")(ax + b)`.");
    function dist(x, RR) { var dv = pev(D, x); return { e: eqOf(Lin({ a: fmul(dv, F(x)), b: 1 }, 0), RR), trap: "distrib" }; }
    var e1 = remStep(Q, { fn: "p", at: at, p: 1, q: r1, R: R1, vars: ["a", "b"], part: 0, hl: ["g1"], what: lin(1, r1), prompt: "Which equation does the first remainder give?", noSwap: true, extra: [dist(r1, R1)] });
    var e2 = remStep(Q, { fn: "p", at: at, p: 1, q: r2, R: R2, vars: ["a", "b"], part: 0, hl: ["g2"], what: lin(1, r2), prompt: "Which equation does the second remainder give?", noSwap: true, extra: [dist(r2, R2)] });
    var alts = e2.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [e1.e, w.e], trap: w.trap }; }).concat(e1.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [w.e, e2.e], trap: w.trap }; }));
    solveStep(Q, { part: 0, vars: ["a", "b"], e: [e1.e, e2.e], alts: alts, prompt: "What are `a` and `b`?", rows: false });
    numRow(Q, 0, "The quotient `ax + b`: `a`", u, []); numRow(Q, 0, "The quotient `ax + b`: `b`", v, []);
    para(Q, ["Thus, the quotient is `" + P([u, v]) + "`."]);
    ansLine(Q, 0, "The quotient is `" + P([u, v]) + "`.");
    Q.facts.push("the quotient is `" + P([u, v]) + "`");
    sol(Q, { part: "(b)" });
    var d = discStep(Q, { part: 1, c: D, prompt: "`p(x) = (" + P(D) + ")(" + P([u, v]) + ")`.<br>What is `Δ` of `" + P(D) + "`?" });
    var rt = F(-v, u);
    choose(Q, { kind: "claim", part: 1, prompt: "How many rational roots does `p(x) = 0` have?", right: "1: only `" + fm(rt) + "`, since `Δ = " + sn(d.D) + " < 0`.",
      cands: [{ t: "3: a cubic has `3` roots.", trap: "degroots" }, isInt(rt) ? { t: "0: no root is a fraction.", trap: "ratint" } : { t: "0: `" + fm(rt) + "` is not an integer.", trap: "ratint" },
        { t: "We cannot tell: `p(x)` is not fully known.", trap: "unknownroot" }],
      move: "`" + P([u, v]) + " = 0` gives `x = " + fm(rt) + "`, rational.<br>`Δ < 0`: `" + P(D) + " = 0` has no real roots." });
    numRow(Q, 1, "Number of rational roots", 1, [{ v: F(3), trap: "degroots" }, { v: F(0), trap: "ratint" }]);
    eqs(Q, [["p(x)", "=", "(" + P(D) + ")(" + P([u, v]) + ")"]]);
    para(Q, ["For `" + P(D) + " = 0`:", d.work.replace(/`$/, " < 0`") + ", so no real roots.", "`" + P([u, v]) + " = 0` gives `x = " + fm(rt) + "`, which is rational.", "Thus, `p(x) = 0` has only 1 rational root."]);
    ansLine(Q, 1, "1 rational root, `" + fm(rt) + "`.");
    return finish("2019", real, nm, Q, stem);
  }

  // 2020 Q13: a cubic divisible by x − 1; the remainder by x² − 1; then two more facts: are all the roots integers?
  function b2020(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), c0 = nm.c0, t2 = nm.t2, u = nm.u, v = nm.v, f = pmul(pmul([1, -1], [1, -t2]), [u, v]), k = -c0, R0 = pev(f, 0).n, fm1 = pev(f, -1).n;
    var stem = ql("The cubic polynomial " + hp("g1", "`f(x)` is divisible by `x − 1`") + ". " + hp("g2", "When `f(x)` is divided by `x^2 − 1`, the remainder is `kx + " + c0 + "`") + ", where `k` is a constant.") +
      qpart(0, "(a) Find `k`.") +
      qpart(1, "(b) It is given that " + hp("g3", "`" + lin(1, t2) + "` is a factor of `f(x)`") + ". " + hp("g4", "When `f(x)` is divided by `x`, the remainder is `" + R0 + "`") + ". Someone claims that all the roots of the equation `f(x) = 0` are integers. Is the claim correct? Explain your answer.");
    sol(Q, { part: "(a)" });
    identStep(Q, { part: 0, hl: ["g2"], prompt: "Let `q(x)` be the quotient. Which is right?", right: "f(x) = (x^2 − 1)q(x) + kx + " + c0,
      cands: [{ t: "f(x) = (x^2 − 1)(kx + " + c0 + ")", trap: "norem" }, { t: "f(x) = (x^2 − 1) + kx + " + c0, trap: "add" }, { t: "f(x) = (x^2 − 1)(kx + " + c0 + ") + q(x)", trap: "swapqr" }] });
    choose(Q, { kind: "coef", part: 0, hl: ["g1", "g2"], prompt: "The quotient is unknown. What gives `k`?", right: "`f(1) = 0`, so `k + " + c0 + " = 0`, `k = " + sn(k) + "`",
      cands: [{ t: "`f(−1) = 0`, so `−k + " + c0 + " = 0`, `k = " + c0 + "`", trap: "sign" }, { t: "Compare the constants: `" + c0 + " = 0`", trap: "compare" }, { t: "`f(1) = 0`, so `k + " + c0 + " = 0`, `k = " + c0 + "`", trap: "movesign" }],
      move: "Put `x = 1` in the identity: `x^2 − 1 = 0`.<br>`f(1) = 0 + k + " + c0 + "`, and `f(1) = 0`.", so: "`k`", soR: "`k = " + sn(k) + "`" });
    numRow(Q, 0, "`k`", k, [{ v: F(c0), trap: "sign" }]);
    how(Q, "Let `f(x) = (x^2 − 1)q(x) + kx + " + c0 + "`. Since `f(x)` is divisible by `x − 1`, `f(1) = 0`.");
    eqs(Q, [["(1 − 1)q(1) + k + " + c0, "=", "0"], ["k", "=", sn(k)]]);
    ansLine(Q, 0, "`k = " + sn(k) + "`");
    Q.facts.push("`k = " + sn(k) + "`");
    sol(Q, { part: "(b)" });
    identStep(Q, { part: 1, hl: ["g1", "g3"], prompt: "Which form of `f(x)` do you write?", why: "Two linear factors are known.<br>A cubic: the third factor is linear.", right: "f(x) = (x − 1)(" + lin(1, t2) + ")(ax + b)",
      cands: [{ t: "f(x) = (x + 1)(" + lin(1, -t2) + ")(ax + b)", trap: "sign" }, { t: "f(x) = (x − 1)(" + lin(1, t2) + ")(ax^2 + bx + c)", trap: "degree" }, { t: "f(x) = (x − 1)(" + lin(1, t2) + ") + ax + b", trap: "add" }] });
    var pr0 = -1 * -t2;   // (0 − 1)(0 − t2)
    choose(Q, { kind: "rem", part: 1, hl: ["g4"], prompt: "Divided by `x`, the remainder is `" + R0 + "`. What is `b`?", right: "`f(0) = " + R0 + "`: `" + sn(pr0) + "b = " + R0 + "`, so `b = " + fm(F(R0, pr0)) + "`",
      cands: [{ t: "`f(0) = " + R0 + "`: `" + sn(-pr0) + "b = " + R0 + "`, so `b = " + fm(F(-R0, pr0)) + "`", trap: "constsign" }, { t: "`f(0) = 0`, so `b = 0`", trap: "remzero" }, { t: "`f(" + R0 + ") = 0`", trap: "swap" }],
      move: "Put `x = 0`: `f(0) = (−1)(" + sn(-t2) + ")b = " + sn(pr0) + "b`<br>`" + sn(pr0) + "b = " + R0 + "`, so `b = " + sn(v) + "`", so: "`b`", soR: "`b = " + sn(v) + "`" });
    var g1 = (-2) * (-1 - t2);   // (−1 − 1)(−1 − t2)
    choose(Q, { kind: "coef", part: 1, hl: ["g2"], prompt: "Which fact gives `a`?", right: "`f(−1) = −k + " + c0 + " = " + fm1 + "`, from the remainder `kx + " + c0 + "`",
      cands: [{ t: "`f(1) = 0`", trap: "compare" }, { t: "`f(−1) = 0`", trap: "remzero" }, { t: "`f(−1) = " + c0 + "`", trap: "norem" }],
      move: "Put `x = −1` in the identity of (a):<br>`f(−1) = 0 − k + " + c0 + " = " + fm1 + "`", so: "`f(−1)`", soR: "`f(−1) = " + fm1 + "`" });
    choose(Q, { kind: "solve", part: 1, hl: ["g2"], prompt: "`f(−1) = " + fm1 + "`. What is `a`?", right: "`" + sn(g1) + "(−a " + (v < 0 ? "− " + (-v) : "+ " + v) + ") = " + fm1 + "`, so `a = " + sn(u) + "`",
      cands: [{ t: "`" + sn(g1) + "(a " + (v < 0 ? "− " + (-v) : "+ " + v) + ") = " + fm1 + "`, so `a = " + fm(fsub(F(fm1, g1), F(v))) + "`", trap: "sign" }, { t: "`" + sn(g1) + "(−a " + (v < 0 ? "− " + (-v) : "+ " + v) + ") = " + fm1 + "`, so `a = " + fm(fadd(F(fm1, g1), F(-v))) + "`", trap: "movesign" },
        { t: "`−a " + (v < 0 ? "− " + (-v) : "+ " + v) + " = " + fm1 + "`, so `a = " + sn(v - fm1) + "`", trap: "nomult" }],
      move: "`f(−1) = (−2)(" + sn(-1 - t2) + ")(−a " + (v < 0 ? "− " + (-v) : "+ " + v) + ")`<br>So `a = " + sn(u) + "`.", so: "`a`", soR: "`a = " + sn(u) + "`" });
    numRow(Q, 1, "`b`", v, [{ v: F(-R0, pr0), trap: "constsign" }]); numRow(Q, 1, "`a`", u, []);
    var r3 = F(-v, u);
    choose(Q, { kind: "claim", part: 1, prompt: "Is the claim correct?", right: "The roots are `1`, `" + sn(t2) + "` and `" + fm(r3) + "`: all integers. Correct.",
      cands: [{ t: "The roots are `1`, `" + sn(t2) + "` and `" + fm(r3) + "`: all integers. Incorrect.", trap: "decide" }, { t: "The roots are `1`, `" + sn(t2) + "` and `" + fm(F(-u, v)) + "`. Incorrect.", trap: "recip" },
        { t: "Only `1` and `" + sn(t2) + "` are known, so we cannot tell.", trap: "unknownroot" }],
      move: "`f(x) = (x − 1)(" + lin(1, t2) + ")(" + P([u, v]) + ")`<br>The roots `1`, `" + sn(t2) + "`, `" + fm(r3) + "` are all integers." });
    numRow(Q, 1, "The third root", r3, [{ v: F(-u, v), trap: "recip" }, { v: fneg(r3), trap: "rootsign" }]);
    verdictRow(Q, 1, "Is the claim correct?", "Correct", "Incorrect", "yes");
    how(Q, "Let `f(x) = (x − 1)(" + lin(1, t2) + ")(ax + b)`.");
    eqs(Q, [["f(0)", "=", String(R0)], ["(−1)(" + sn(-t2) + ")b", "=", String(R0)], ["b", "=", sn(v)]]);
    how(Q, "By (a), `f(−1) = −k + " + c0 + " = " + fm1 + "`.");
    eqs(Q, [["(−2)(" + sn(-1 - t2) + ")(−a " + (v < 0 ? "− " + (-v) : "+ " + v) + ")", "=", String(fm1)], ["a", "=", sn(u)]]);
    eqs(Q, [["f(x)", "=", "(x − 1)(" + lin(1, t2) + ")(" + P([u, v]) + ")"]]);
    para(Q, ["The roots of `f(x) = 0` are `1`, `" + sn(t2) + "` and `" + fm(r3) + "`.", "All of them are integers.", "Thus, the claim is correct."]);
    ansLine(Q, 1, "Roots `1`, `" + sn(t2) + "`, `" + fm(r3) + "`: correct.");
    return finish("2020", real, nm, Q, stem);
  }

  // 2021 Q12: p(x) = D(x)Q(x) + cx + c + d, divisible by x − s; prove x − w is a factor; are all the roots real?
  function b2021(nm, real) {
    var Q = Ctx(["(a) ", "(b) ", "(c) "]), D = nm.D, qt = nm.qt, dd = nm.d, s = nm.s, w = nm.w, c = nm.c;
    var p = padd(pmul(D, qt), [c, c + dd]), remS = "cx + c " + (dd < 0 ? "− " + (-dd) : "+ " + dd);
    var stem = ql("The polynomial " + hp("g1", "`p(x)` is divisible by `" + lin(1, s) + "`") + ". " + hp("g2", "When `p(x)` is divided by `" + P(D) + "`, the quotient and the remainder are `" + P(qt) + "` and `" + remS + "`") + " respectively, where `c` is a constant.") +
      qpart(0, "(a) Find `c`.") + qpart(1, "(b) Prove that `" + lin(1, w) + "` is a factor of `p(x)`.") +
      qpart(2, "(c) Someone claims that all the roots of the equation `p(x) = 0` are real numbers. Is the claim correct? Explain your answer.");
    sol(Q, { part: "(a)" });
    identStep(Q, { part: 0, hl: ["g2"], right: "p(x) = (" + P(D) + ")(" + P(qt) + ") + " + remS, cands: [{ t: "p(x) = (" + P(D) + ")(" + remS + ") + " + P(qt), trap: "swapqr" }, { t: "p(x) = (" + P(D) + ")(" + P(qt) + ")", trap: "norem" }, { t: "p(x) = (" + P(D) + ")(" + P(qt) + ")(" + remS + ")", trap: "multrem" }] });
    function eqAt(x) { var k = pev(D, x).n * pev(qt, x).n + dd; return { co: x + 1, k: k, c: F(-k, x + 1), txt: "`" + pev(D, x).n + "(" + sn(pev(qt, x).n) + ") + " + (x + 1 === 1 ? "" : x + 1) + "c " + (dd < 0 ? "− " + (-dd) : "+ " + dd) + " = 0`" }; }
    var E = eqAt(s), Es = eqAt(-s);
    choose(Q, { kind: "coef", part: 0, hl: ["g1", "g2"], prompt: "What gives `c`?", right: "`p(" + s + ") = 0`: " + E.txt.replace("`", "`") + ", so `c = " + fm(E.c) + "`",
      cands: [{ t: "`p(" + sn(-s) + ") = 0`, so `c = " + fm(Es.c) + "`", trap: "sign" }, { t: "`p(" + s + ") = 0`, so `c = " + fm(fneg(E.c)) + "`", trap: "movesign" },
        { t: "Compare the constants: `" + sn(D[2] * qt[2]) + " + c " + (dd < 0 ? "− " + (-dd) : "+ " + dd) + " = 0`, so `c = " + sn(-(D[2] * qt[2]) - dd) + "`", trap: "compare" }],
      move: "Put `x = " + s + "`: `p(" + s + ") = 0`.<br>" + E.txt + ", so `c = " + sn(c) + "`", so: "`c`", soR: "`c = " + sn(c) + "`" });
    numRow(Q, 0, "`c`", c, [{ v: Es.c, trap: "sign" }, { v: fneg(E.c), trap: "movesign" }]);
    how(Q, "`p(x) = (" + P(D) + ")(" + P(qt) + ") + " + remS + "`. Since `p(x)` is divisible by `" + lin(1, s) + "`, `p(" + s + ") = 0`.");
    eqs(Q, [[SUB(D, s).replace(/^/, "(") + ")(" + SUB(qt, s) + ") + " + (s === 1 ? "" : s) + "c + c " + (dd < 0 ? "− " + (-dd) : "+ " + dd), "=", "0"], ["c", "=", sn(c)]]);
    ansLine(Q, 0, "`c = " + sn(c) + "`");
    Q.facts.push("`c = " + sn(c) + "`");
    sol(Q, { part: "(b)" });
    var pw = pev(p, w).n, pmw = pev(p, -w).n;
    choose(Q, { kind: "rem", part: 1, prompt: "How do you show `" + lin(1, w) + "` is a factor?", right: "`p(" + sn(w) + ") = 0`, so `" + lin(1, w) + "` is a factor.",
      cands: [{ t: "`p(" + sn(-w) + ") = " + sn(pmw) + " ≠ 0`, so it is not a factor.", trap: "sign" }, { t: "`" + P(qt) + "` has no factor `" + lin(1, w) + "`, so it is not one.", trap: "quot" }, { t: "`p(" + sn(w) + ") = 0`, so it is not a factor.", trap: "decide" }],
      move: "Put `x = " + sn(w) + "` in the identity:<br>`p(" + sn(w) + ") = " + pev(D, w).n + "(" + sn(pev(qt, w).n) + ") + " + sn(c * w + c + dd) + " = 0`" });
    numRow(Q, 1, "`p(" + sn(w) + ")`", pw, [{ v: F(pmw), trap: "sign" }]);
    eqs(Q, [["p(" + sn(w) + ")", "=", "(" + SUB(D, w) + ")(" + SUB(qt, w) + ") + (" + sn(c) + ")" + br(w) + " + (" + sn(c) + ") " + (dd < 0 ? "− " + (-dd) : "+ " + dd)], ["", "=", "0"]]);
    para(Q, ["Thus, `" + lin(1, w) + "` is a factor of `p(x)`."]);
    ansLine(Q, 1, "`p(" + sn(w) + ") = 0`, so `" + lin(1, w) + "` is a factor.");
    sol(Q, { part: "(c)" });
    var both = pmul([1, -s], [1, -w]), qd = pdiv(p, both).q;
    choose(Q, { kind: "factor", part: 2, prompt: "`p(x) = " + P(p) + "`. Divide by `(" + lin(1, s) + ")(" + lin(1, w) + ") = " + P(both) + "`.", right: "`p(x) = (" + lin(1, s) + ")(" + lin(1, w) + ")(" + P(qd) + ")`",
      cands: [{ t: "`p(x) = (" + lin(1, -s) + ")(" + lin(1, -w) + ")(" + P(qd) + ")`", trap: "sign" }, { t: "`p(x) = (" + lin(1, s) + ")(" + lin(1, w) + ")(" + P([qd[0], -qd[1], qd[2]]) + ")`", trap: "inspect" },
        { t: "`p(x) = (" + lin(1, s) + ")(" + lin(1, w) + ")(" + P([qd[0], qd[1], -qd[2]]) + ")`", trap: "constsign" }],
      move: "Both `" + lin(1, s) + "` and `" + lin(1, w) + "` are factors.<br>`p(x) ÷ (" + P(both) + ") = " + P(qd) + "`", so: "Factorized", soR: "`(" + lin(1, s) + ")(" + lin(1, w) + ")(" + P(qd) + ")`" });
    var d = discStep(Q, { part: 2, c: qd });
    choose(Q, { kind: "claim", part: 2, prompt: "Is the claim correct?", right: "`Δ = " + sn(d.D) + " < 0`: `" + P(qd) + " = 0` has no real roots. Incorrect.",
      cands: [{ t: "`Δ = " + sn(d.D) + " < 0`: `" + P(qd) + " = 0` has no real roots. Correct.", trap: "decide" }, { t: "`" + s + "` and `" + sn(w) + "` are real roots. Correct.", trap: "onlyone" },
        { t: "`Δ = " + (qd[1] * qd[1] + 4 * qd[0] * qd[2]) + " > 0`: two more real roots. Correct.", trap: "discsign" }],
      move: "`Δ < 0`: the quadratic factor gives no real roots.<br>So not all the roots are real." });
    verdictRow(Q, 2, "Is the claim correct?", "Correct", "Incorrect", "no");
    eqs(Q, [["p(x)", "=", "(" + P(D) + ")(" + P(qt) + ") " + (c < 0 ? "− " + (-c) : "+ " + c) + "x " + (c + dd < 0 ? "− " + (-(c + dd)) : "+ " + (c + dd))], ["", "=", P(p)], ["", "=", "(" + lin(1, s) + ")(" + lin(1, w) + ")(" + P(qd) + ")"]]);
    para(Q, ["For `" + P(qd) + " = 0`:", d.work.replace(/`$/, " < 0`") + ".", "So `" + P(qd) + " = 0` has no real roots.", "Thus, the claim is incorrect."]);
    ansLine(Q, 2, "`Δ = " + sn(d.D) + " < 0`: incorrect.");
    return finish("2021", real, nm, Q, stem);
  }

  // 2022 Q14: p(x) = 2x³ + ax² + bx + K divided by a quadratic, the remainder given; is x − s a factor? two irrational roots?
  function b2022(nm, real) {
    var Q = Ctx(["(a) ", "(b) ", "(c) "]), D = nm.D, dq = nm.d, rem = nm.rem, s = nm.s, p = padd(pmul(D, [2, dq]), rem), K = p[3], a = p[1], b = p[2];
    var stem = ql("Let `p(x) = " + P([2, "a", "b", K]) + "`, where `a` and `b` are constants. " + hp("g1", "When `p(x)` is divided by `" + P(D) + "`, the remainder is `" + P(rem) + "`") + ".") +
      qpart(0, "(a) Find `a` and `b`.") + qpart(1, "(b) Is `" + lin(1, s) + "` a factor of `p(x)`? Explain your answer.") +
      qpart(2, "(c) Someone claims that the equation `p(x) = 0` has two irrational roots. Do you agree? Explain your answer.");
    sol(Q, { part: "(a)" });
    identStep(Q, { part: 0, hl: ["g1"], prompt: "Let the quotient be `2x + d`. Which is right?", right: "p(x) = (" + P(D) + ")(2x + d)" + plusP(rem),
      cands: [{ t: "p(x) = (" + P(D) + ")(2x^2 + dx + e)" + plusP(rem), trap: "degree" }, { t: "p(x) = (" + P(D) + ")(2x + d)", trap: "norem" }, { t: "p(x) = (" + P(D) + ")(" + P(rem) + ") + 2x + d", trap: "swapqr" }] });
    var c0 = D[2], r0 = rem[1];
    choose(Q, { kind: "coef", part: 0, hl: ["g1"], prompt: "Compare the constant terms. What is `d`?", right: "`" + c0 + "d " + (r0 < 0 ? "− " + (-r0) : "+ " + r0) + " = " + sn(K) + "`, so `d = " + sn(dq) + "`",
      cands: [{ t: "`" + c0 + "d = " + sn(K) + "`, so `d = " + fm(F(K, c0)) + "`", trap: "norem" }, { t: "`" + c0 + "d " + (r0 < 0 ? "− " + (-r0) : "+ " + r0) + " = " + sn(K) + "`, so `d = " + fm(F(K + r0, c0)) + "`", trap: "movesign" },
        { t: "`d " + (r0 < 0 ? "− " + (-r0) : "+ " + r0) + " = " + sn(K) + "`, so `d = " + sn(K - r0) + "`", trap: "nomult" }],
      move: "Constant: `(" + c0 + ")(d) + " + (r0 < 0 ? "(" + sn(r0) + ")" : r0) + " = " + sn(K) + "`<br>So `d = " + sn(dq) + "`", so: "`d`", soR: "`d = " + sn(dq) + "`" });
    var aW = dq - 2 * D[1], bW = -2 * D[1] * 0;
    var full = pmul(D, [2, dq]);
    choose(Q, { kind: "coef", part: 0, hl: ["g1"], prompt: "Compare the `x^2` and the `x` terms. What are `a` and `b`?", right: "`a = " + sn(a) + "`, `b = " + sn(b) + "`",
      cands: [{ t: "`a = " + sn(a) + "`, `b = " + sn(full[2]) + "`", trap: "norem" }, { t: "`a = " + sn(dq - 2 * D[1] === a ? -a : dq - 2 * D[1]) + "`, `b = " + sn(2 * D[2] - dq * D[1] + rem[0]) + "`", trap: "inspect" },
        { t: "`a = " + sn(dq + D[1]) + "`, `b = " + sn(D[2] + dq * D[1] + rem[0]) + "`", trap: "cross" }],
      move: "`(" + P(D) + ")(" + P([2, dq]) + ") = " + P(full) + "`<br>Add `" + P(rem) + "`: `a = " + sn(a) + "`, `b = " + sn(b) + "`", so: "`a`, `b`", soR: "`a = " + sn(a) + "`, `b = " + sn(b) + "`" });
    numRow(Q, 0, "`a`", a, [{ v: F(dq + D[1]), trap: "cross" }]); numRow(Q, 0, "`b`", b, [{ v: F(full[2]), trap: "norem" }]);
    how(Q, "Let `p(x) = (" + P(D) + ")(2x + d)" + plusP(rem) + "`, where `d` is a constant. Compare the constant terms:");
    eqs(Q, [[c0 + "d " + (r0 < 0 ? "− " + (-r0) : "+ " + r0), "=", sn(K)], ["d", "=", sn(dq)]]);
    eqs(Q, [["p(x)", "=", "(" + P(D) + ")(" + P([2, dq]) + ")" + plusP(rem)], ["", "=", P(p)]]);
    para(Q, ["So `a = " + sn(a) + "` and `b = " + sn(b) + "`."]);
    ansLine(Q, 0, "`a = " + sn(a) + "`, `b = " + sn(b) + "`");
    Q.facts.push("`a = " + sn(a) + "`, `b = " + sn(b) + "`");
    sol(Q, { part: "(b)" });
    var pms = pev(p, -s).n;
    choose(Q, { kind: "rem", part: 1, prompt: "Is `" + lin(1, s) + "` a factor of `p(x)`?", right: "`p(" + s + ") = 0`, so it is a factor.",
      cands: [{ t: "`p(" + sn(-s) + ") = " + sn(pms) + " ≠ 0`, so it is not a factor.", trap: "sign" }, { t: "The remainder `" + P(rem) + " ≠ 0`, so it is not a factor.", trap: "olddiv" }, { t: "`p(" + s + ") = 0`, so it is not a factor.", trap: "decide" }],
      move: "Put `x = " + s + "`:<br>`p(" + s + ") = " + SUB(p, s) + " = 0`" });
    numRow(Q, 1, "`p(" + s + ")`", 0, [{ v: F(pms), trap: "sign" }]);
    verdictRow(Q, 1, "Is `" + lin(1, s) + "` a factor?", "Yes", "No", "yes");
    eqs(Q, [["p(" + s + ")", "=", SUB(p, s)], ["", "=", "0"]]);
    para(Q, ["Thus, `" + lin(1, s) + "` is a factor of `p(x)`."]);
    ansLine(Q, 1, "`p(" + s + ") = 0`: yes, a factor.");
    sol(Q, { part: "(c)" });
    var qd = factorStep(Q, { part: 2, poly: p, p: 1, q: s, name: "p(x)", prompt: "Factorize `p(x) = " + P(p) + "`.", why: "By (b), `" + lin(1, s) + "` is a factor." });
    var d = discStep(Q, { part: 2, c: qd });
    choose(Q, { kind: "claim", part: 2, prompt: "Do you agree that `p(x) = 0` has two irrational roots?", right: "`Δ = " + sn(d.D) + " < 0`: the only real root is `" + s + "`. Disagree.",
      cands: [{ t: "`Δ = " + sn(d.D) + "` is not a perfect square: two irrational roots. Agree.", trap: "squareonly" }, { t: "`Δ = " + sn(d.D) + " < 0`: the only real root is `" + s + "`. Agree.", trap: "decide" },
        { t: "`Δ = " + (qd[1] * qd[1] + 4 * qd[0] * qd[2]) + " > 0`: two irrational roots. Agree.", trap: "discsign" }],
      move: "`Δ < 0`, so `" + P(qd) + " = 0` has no real roots.<br>`p(x) = 0` has only one real root, `" + s + "`." });
    verdictRow(Q, 2, "Do you agree?", "Agree", "Disagree", "no");
    eqs(Q, [["p(x)", "=", "(" + lin(1, s) + ")(" + P(qd) + ")"]]);
    para(Q, ["For `" + P(qd) + " = 0`:", d.work.replace(/`$/, " < 0`") + ".", "So `p(x) = 0` has only one real root, `" + s + "`.", "Thus, the claim is disagreed."]);
    ansLine(Q, 2, "`Δ = " + sn(d.D) + " < 0`: disagree.");
    return finish("2022", real, nm, Q, stem);
  }

  // 2023 Q13: h(x) ÷ g(x): the quotient and the remainder are equal, so h(x) = (g(x) + 1)(Ax + d); how many rational roots?
  function b2023(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), B = nm.B, C = nm.C, A = nm.A, dq = nm.d;
    var g = [1, B, C, -1], g1 = [1, B, C, 0], h = pmul(g1, [A, dq]), x2 = h[2];
    var stem = ql("Define `g(x) = " + P(g) + "`. Let `h(x) = " + P([A, "a", x2, "b", "c"]) + "`, where `a`, `b` and `c` are constants. " + hp("g1", "When `h(x)` is divided by `g(x)`, the quotient and the remainder are equal") + ".") +
      qpart(0, "(a) Find the quotient when `h(x)` is divided by `g(x)`.") + qpart(1, "(b) How many rational roots does the equation `h(x) = 0` have? Explain your answer.");
    sol(Q, { part: "(a)" });
    identStep(Q, { part: 0, hl: ["g1"], prompt: "Let the quotient be `" + A + "x + d`. Which is right?", right: "h(x) = g(x)(" + A + "x + d) + (" + A + "x + d)",
      cands: [{ t: "h(x) = g(x)(" + A + "x + d)", trap: "norem" }, { t: "h(x) = g(x)(" + A + "x^2 + dx + e) + (" + A + "x^2 + dx + e)", trap: "degree" }, { t: "h(x) = g(x) + (" + A + "x + d)", trap: "add" }] });
    choose(Q, { kind: "coef", part: 0, hl: ["g1"], prompt: "`h(x) = (g(x) + 1)(" + A + "x + d) = (" + P(g1) + ")(" + A + "x + d)`. Compare the `x^2` terms.", right: "`" + P([B, A * C], "d") + " = " + sn(x2) + "`, so `d = " + sn(dq) + "`",
      cands: [{ t: "`" + P([B, 0], "d") + " = " + sn(x2) + "`, so `d = " + fm(F(x2, B)) + "`", trap: "cross" }, { t: "`" + P([B, A * C], "d") + " = " + sn(x2) + "`, so `d = " + fm(F(x2 + A * C, B)) + "`", trap: "movesign" },
        { t: "`" + P([B, -A * C], "d") + " = " + sn(x2) + "`, so `d = " + fm(F(x2 + A * C, B)) + "`", trap: "inspect" }],
      move: "`x^2`: `(" + P([B, 0, 0]) + ")(d) + (" + P([C, 0]) + ")(" + A + "x)`<br>`" + P([B, A * C], "d") + " = " + sn(x2) + "`, so `d = " + sn(dq) + "`", so: "Quotient", soR: "`" + P([A, dq]) + "`" });
    numRow(Q, 0, "The quotient `" + A + "x + d`: `d`", dq, [{ v: F(x2, B), trap: "cross" }, { v: F(x2 + A * C, B), trap: "movesign" }]);
    how(Q, "Let the quotient be `" + A + "x + d`. Then the remainder is also `" + A + "x + d`.");
    eqs(Q, [["h(x)", "=", "g(x)(" + A + "x + d) + (" + A + "x + d)"], ["", "=", "(g(x) + 1)(" + A + "x + d)"], ["", "=", "(" + P(g1) + ")(" + A + "x + d)"]]);
    how(Q, "Compare the coefficients of `x^2`:");
    eqs(Q, [[P([B, A * C], "d"), "=", sn(x2)], ["d", "=", sn(dq)]]);
    para(Q, ["Thus, the quotient is `" + P([A, dq]) + "`."]);
    ansLine(Q, 0, "The quotient is `" + P([A, dq]) + "`.");
    Q.facts.push("the quotient is `" + P([A, dq]) + "`");
    sol(Q, { part: "(b)" });
    var qd = [1, B, C];
    choose(Q, { kind: "factor", part: 1, prompt: "Factorize `h(x)` fully.", right: "`h(x) = x(" + P([A, dq]) + ")(" + P(qd) + ")`",
      cands: [{ t: "`h(x) = (" + P([A, dq]) + ")(" + P(g) + ")`", trap: "norem" }, { t: "`h(x) = (" + P([A, dq]) + ")(" + P(qd) + ")`", trap: "lostx" }, { t: "`h(x) = x(" + P([A, dq]) + ")(" + P([1, B, -C]) + ")`", trap: "constsign" }],
      move: "`g(x) + 1 = " + P(g1) + " = x(" + P(qd) + ")`<br>So `h(x) = x(" + P([A, dq]) + ")(" + P(qd) + ")`", so: "Factorized", soR: "`x(" + P([A, dq]) + ")(" + P(qd) + ")`" });
    var d = discStep(Q, { part: 1, c: qd }), rt = F(-dq, A);
    choose(Q, { kind: "claim", part: 1, prompt: "How many rational roots does `h(x) = 0` have?", right: "2: `0` and `" + fm(rt) + "`; `Δ = " + d.D + "` is not a perfect square.",
      cands: [{ t: "4: a polynomial of degree `4` has `4` roots.", trap: "degroots" }, { t: "1: only `" + fm(rt) + "`.", trap: "lostx" }, { t: "4: `Δ = " + d.D + " > 0` gives two more.", trap: "realrat" }],
      move: "`x = 0` and `x = " + fm(rt) + "` are rational.<br>`Δ = " + d.D + "`, not a perfect square: two irrational roots." });
    numRow(Q, 1, "Number of rational roots", 2, [{ v: F(4), trap: "degroots" }, { v: F(1), trap: "lostx" }]);
    eqs(Q, [["h(x)", "=", "x(" + P([A, dq]) + ")(" + P(qd) + ")"]]);
    para(Q, ["`x = 0` and `x = " + fm(rt) + "` are rational roots.", "For `" + P(qd) + " = 0`:", d.work + ", which is not a perfect square.", "So its two roots are irrational.", "Thus, `h(x) = 0` has 2 rational roots."]);
    ansLine(Q, 1, "2 rational roots, `0` and `" + fm(rt) + "`.");
    return finish("2023", real, nm, Q, stem);
  }

  // 2024 Q14: F(x) = (Ax² + x + p)(qx² + rx + E): the constant term; a remainder and a factor; how many irrational roots?
  function b2024(nm, real) {
    var Q = Ctx(["(a) ", "(b)(i) ", "(b)(ii) "]), A = nm.A, E = nm.E, p = nm.p, q = nm.q, r = nm.r, s = nm.s, t = nm.t;
    var q1 = [A, 1, p], q2 = [q, r, E], Fp = pmul(q1, q2), R = pev(Fp, s).n, cst = p * E;
    function at(x, slip) {
      x = F(x); var k = pev(q1, x);
      if (slip) { if (fnum(x) >= 0) return { L: null }; k = pev([-A, 1, p], x); }
      return { L: lsc(Lin({ q: fmul(x, x), r: x }, E), k), sub: "(" + vals(q1, x) + ")(" + linStr({ q: fmul(x, x), r: x }, ["q", "r"], F(E)) + ")" };
    }
    var stem = ql("Let `F(x) = (" + P([A, 1, "p"]) + ")(" + P(["q", "r", E]) + ")`, where `p`, `q` and `r` are constants. " + hp("g1", "The constant term of `F(x)` is `" + cst + "`") + ".") +
      qpart(0, "(a) Write down the value of `p`.") +
      qpart(1, "(b) " + hp("g2", "When `F(x)` is divided by `" + lin(1, s) + "`, the remainder is `" + sn(R) + "`") + ". It is given that " + hp("g3", "`" + lin(1, t) + "` is a factor of `F(x)`") + ".<br>(i) Find `q` and `r`.") +
      qpart(2, "(ii) How many irrational roots does the equation `F(x) = 0` have? Explain your answer.");
    sol(Q, { part: "(a)" });
    ask(Q, { kind: "coef", part: 0, hl: ["g1"], prompt: "The constant term is `" + cst + "`. What is `p`?", right: F(p),
      cands: [{ v: F(-p), trap: "constsign" }, { v: F(cst - E), trap: "add" }, { v: F(cst), trap: "nomult" }],
      move: "Constant term `= (p)(" + sn(E) + ") = " + sn(E) + "p`<br>`" + sn(E) + "p = " + cst + "`, so `p = " + sn(p) + "`", so: "`p`", row: "`p`" });
    eqs(Q, [[sn(E) + "p", "=", String(cst)], ["p", "=", sn(p)]]);
    ansLine(Q, 0, "`p = " + sn(p) + "`");
    Q.facts.push("`p = " + sn(p) + "`");
    sol(Q, { part: "(b)(i)" });
    var e1 = remStep(Q, { fn: "F", at: at, p: 1, q: s, R: R, vars: ["q", "r"], part: 1, hl: ["g2"], what: lin(1, s), prompt: "With `p = " + sn(p) + "`, which equation does the remainder give?", noSwap: true });
    var e2 = remStep(Q, { fn: "F", at: at, p: 1, q: t, R: 0, vars: ["q", "r"], part: 1, hl: ["g3"], what: lin(1, t), prompt: "Which equation does the factor give?", noSwap: true });
    var alts = e2.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [e1.e, w.e], trap: w.trap }; }).concat(e1.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [w.e, e2.e], trap: w.trap }; }));
    solveStep(Q, { part: 1, vars: ["q", "r"], e: [e1.e, e2.e], alts: alts, prompt: "What are `q` and `r`?" });
    ansLine(Q, 1, "`q = " + sn(q) + "`, `r = " + sn(r) + "`");
    Q.facts.push("`q = " + sn(q) + "`, `r = " + sn(r) + "`");
    sol(Q, { part: "(b)(ii)" });
    var o = pdiv(q2, [1, -t]).q, other = F(-o[1], o[0]);
    choose(Q, { kind: "factor", part: 2, hl: ["g3"], prompt: "Factorize `F(x) = (" + P(q1) + ")(" + P(q2) + ")`.", right: "`(" + P(q1) + ")(" + lin(1, t) + ")(" + P(o) + ")`",
      cands: [{ t: "`(" + P(q1) + ")(" + lin(1, -t) + ")(" + P([o[0], -o[1]]) + ")`", trap: "rootsign" }, { t: "`(" + P([A, 1, -p]) + ")(" + lin(1, t) + ")(" + P(o) + ")`", trap: "constsign" }, { t: "`(" + P(q1) + ")(" + lin(1, t) + ")(" + P([o[0], -o[1]]) + ")`", trap: "inspect" }],
      move: "`" + lin(1, t) + "` is a factor of `" + P(q2) + "`.<br>`" + P(q2) + " = (" + lin(1, t) + ")(" + P(o) + ")`", so: "Factorized", soR: "`(" + P(q1) + ")(" + lin(1, t) + ")(" + P(o) + ")`" });
    var d = discStep(Q, { part: 2, c: q1 });
    choose(Q, { kind: "claim", part: 2, prompt: "How many irrational roots does `F(x) = 0` have?", right: "2: `" + t + "` and `" + fm(other) + "` are rational; `Δ = " + d.D + "` is not a perfect square.",
      cands: [{ t: "0: `Δ = " + d.D + " > 0`, so the roots are real.", trap: "realrat" }, { t: "4: a polynomial of degree `4` has `4` roots.", trap: "degroots" }, { t: "0: `Δ = " + sn(1 + 4 * A * p) + " < 0`, so no real roots.", trap: "discsign" }],
      move: "`" + lin(1, t) + "` and `" + P(o) + "` give rational roots.<br>`Δ = " + d.D + "`, not a perfect square: two irrational roots." });
    numRow(Q, 2, "Number of irrational roots", 2, [{ v: F(0), trap: "realrat" }, { v: F(4), trap: "degroots" }]);
    eqs(Q, [["F(x)", "=", "(" + P(q1) + ")(" + P(q2) + ")"], ["", "=", "(" + P(q1) + ")(" + lin(1, t) + ")(" + P(o) + ")"]]);
    para(Q, ["`x = " + t + "` and `x = " + fm(other) + "` are rational.", "For `" + P(q1) + " = 0`:", d.work + ", which is not a perfect square.", "So `" + P(q1) + " = 0` has two irrational roots.", "Thus, `F(x) = 0` has 2 irrational roots."]);
    ansLine(Q, 2, "2 irrational roots.");
    return finish("2024", real, nm, Q, stem);
  }

  // 2025 Q10: f(x) = 2x³ + hx² + kx + K: a remainder and a factor 2x − q; are all the roots rational?
  function b2025(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), pq = nm.pq, qd = nm.qd, s = nm.s, f = pmul([pq[0], -pq[1]], qd), h = f[1], k = f[2], K = f[3], mixed = [f[0], "h", "k", K], R = pev(f, s).n;
    var stem = ql("Let `f(x) = " + P(mixed) + "`, where `h` and `k` are constants. " + hp("g1", "When `f(x)` is divided by `" + lin(1, s) + "`, the remainder is `" + sn(R) + "`") + ". It is given that " + hp("g2", "`f(x)` is divisible by `" + lin(pq[0], pq[1]) + "`") + ".") +
      qpart(0, "(a) Find `h` and `k`.") + qpart(1, "(b) Someone claims that all the roots of the equation `f(x) = 0` are rational numbers. Do you agree? Explain your answer.");
    sol(Q, { part: "(a)" });
    var e1 = remStep(Q, { fn: "f", at: atMixed(mixed), p: 1, q: s, R: R, vars: ["h", "k"], part: 0, hl: ["g1"], what: lin(1, s), prompt: "Which equation does the remainder give?" });
    var e2 = remStep(Q, { fn: "f", at: atMixed(mixed), p: pq[0], q: pq[1], R: 0, vars: ["h", "k"], part: 0, hl: ["g2"], what: lin(pq[0], pq[1]), prompt: "Which equation does “divisible by `" + lin(pq[0], pq[1]) + "`” give?" });
    var alts = e2.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [e1.e, w.e], trap: w.trap }; }).concat(e1.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [w.e, e2.e], trap: w.trap }; }));
    solveStep(Q, { part: 0, vars: ["h", "k"], e: [e1.e, e2.e], alts: alts, prompt: "What are `h` and `k`?" });
    ansLine(Q, 0, "`h = " + sn(h) + "`, `k = " + sn(k) + "`");
    Q.facts.push("`h = " + sn(h) + "`, `k = " + sn(k) + "`");
    sol(Q, { part: "(b)" });
    factorStep(Q, { part: 1, hl: ["g2"], poly: f, p: pq[0], q: pq[1], name: "f(x)", prompt: "Factorize `f(x) = " + P(f) + "`.", why: "`f(x)` is divisible by `" + lin(pq[0], pq[1]) + "`." });
    var d = discStep(Q, { part: 1, c: qd }), rr = qroots(qd), all = [F(pq[1], pq[0])].concat(rr).sort(function (a, b) { return fnum(a) - fnum(b); });
    var ni = all.filter(function (x) { return !isInt(x); })[0];
    choose(Q, { kind: "claim", part: 1, prompt: "Do you agree that all the roots are rational?", right: "The roots " + roots3(all) + " are all rational. Agree.",
      cands: [{ t: "`" + fm(ni) + "` is not an integer. Disagree.", trap: "ratint" }, { t: "The roots " + roots3(all) + " are all rational. Disagree.", trap: "decide" },
        { t: "`Δ = " + sn(qd[1] * qd[1] + 4 * qd[0] * qd[2]) + "` is not a perfect square. Disagree.", trap: "discsign" }],
      move: "`Δ = " + d.D + " = " + Math.round(Math.sqrt(d.D)) + "^2`, a perfect square.<br>The roots are " + roots3(all) + ": all rational." });
    verdictRow(Q, 1, "Do you agree?", "Agree", "Disagree", "yes");
    eqs(Q, [["f(x)", "=", "0"], [P(f), "=", "0"], ["(" + lin(pq[0], pq[1]) + ")(" + P(qd) + ")", "=", "0"]]);
    para(Q, ["`x = " + all.map(fm).join("`, `x = ").replace(/, `x = (?=[^,]*$)/, " or `x = ") + "`", "All of them are rational numbers.", "Thus, the claim is agreed."]);
    ansLine(Q, 1, "Roots " + roots3(all) + ": agree.");
    return finish("2025", real, nm, Q, stem);
  }

  // 2026 Q14: g(x) = (x² + Bx + a)(x + E) + b(x − s), divisible by x − s; is there only one b giving two equal roots?
  function b2026(nm, real) {
    var Q = Ctx(["(a) ", "(b) "]), B = nm.B, E = nm.E, s = nm.s, a = -s * s - B * s, Dd = [1, B, "a"], o = [1, s + B];   // x² + Bx + a = (x − s)(x + s + B)
    var S = s + B + E, C0 = (s + B) * E, bD = S * S / 4 - C0, bS = -(s * s + S * s + C0);
    var Dv = s * s + B * s, Ev = s + E;
    var stem = ql(hp("g1", "When the polynomial `g(x)` is divided by `" + P(Dd) + "`, the quotient and the remainder are `" + P([1, E]) + "` and `b(" + lin(1, s) + ")`") + " respectively, where `a` and `b` are constants. It is given that " +
      hp("g2", "`g(x)` is divisible by `" + lin(1, s) + "`") + ".") +
      qpart(0, "(a) Find `a`.") + qpart(1, "(b) Is there only one possible value of `b` such that " + hp("g3", "at least two roots of the equation `g(x) = 0` are equal") + "? Explain your answer.");
    sol(Q, { part: "(a)" });
    identStep(Q, { part: 0, hl: ["g1"], right: "g(x) = (" + P(Dd) + ")(" + P([1, E]) + ") + b(" + lin(1, s) + ")", cands: [{ t: "g(x) = (" + P(Dd) + ")(b(" + lin(1, s) + ")) + " + P([1, E]), trap: "swapqr" }, { t: "g(x) = (" + P(Dd) + ")(" + P([1, E]) + ")", trap: "norem" }, { t: "g(x) = (" + P(Dd) + ")(" + P([1, E]) + ")b(" + lin(1, s) + ")", trap: "multrem" }] });
    var sgnA = function (v) { return v < 0 ? "− " + (-v) : "+ " + v; };
    choose(Q, { kind: "coef", part: 0, hl: ["g1", "g2"], prompt: "What gives `a`?", right: "`g(" + s + ") = 0`: `" + Ev + "(" + Dv + " + a) = 0`, so `a = " + sn(a) + "`",
      cands: [{ t: "`g(" + s + ") = 0`: `" + Ev + "(" + Dv + " + a) = 0`, so `a = " + sn(-a) + "`", trap: "movesign" }, { t: "`g(" + sn(-s) + ") = 0`: `" + (E - s) + "(" + (s * s - B * s) + " + a) " + sgnA(-2 * s) + "b = 0`", trap: "sign" },
        { t: "`g(" + s + ") = 0`: `" + Ev + "(" + Dv + " + a) + " + s + "b = 0`", trap: "remat" }],
      move: "Put `x = " + s + "`: the remainder `b(" + lin(1, s) + ")` is `0`.<br>`" + Ev + "(" + Dv + " + a) = 0`, so `a = " + sn(a) + "`", so: "`a`", soR: "`a = " + sn(a) + "`" });
    numRow(Q, 0, "`a`", a, [{ v: F(-a), trap: "movesign" }]);
    how(Q, "`g(x) = (" + P(Dd) + ")(" + P([1, E]) + ") + b(" + lin(1, s) + ")`. Since `g(x)` is divisible by `" + lin(1, s) + "`, `g(" + s + ") = 0`.");
    eqs(Q, [["(" + SUB([1, B, "a"], s) + ")(" + s + " + " + E + ") + b(" + s + " − " + s + ")", "=", "0"], [Ev + "(" + Dv + " + a)", "=", "0"], ["a", "=", sn(a)]]);
    ansLine(Q, 0, "`a = " + sn(a) + "`");
    Q.facts.push("`a = " + sn(a) + "`");
    sol(Q, { part: "(b)" });
    var inner = P([1, S, C0]), quadS = P([1, S, "b"]).replace("b", C0 + " + b");
    choose(Q, { kind: "factor", part: 1, prompt: "Factorize `g(x) = (" + P([1, B, a]) + ")(" + P([1, E]) + ") + b(" + lin(1, s) + ")`.", right: "`(" + lin(1, s) + ")(" + quadS + ")`",
      cands: [{ t: "`(" + lin(1, s) + ")(" + inner + ") + b`", trap: "commonfac" }, { t: "`(" + lin(1, s) + ")(" + P([1, S, 0]) + " " + (C0 < 0 ? "− " + (-C0) : "+ " + C0) + "b)`", trap: "distrib" },
        { t: "`(" + lin(1, -s) + ")(" + quadS + ")`", trap: "sign" }],
      move: "`" + P([1, B, a]) + " = (" + lin(1, s) + ")(" + P(o) + ")`.<br>Take `" + lin(1, s) + "` out of both terms.", so: "`g(x)`", soR: "`(" + lin(1, s) + ")(" + quadS + ")`" });
    choose(Q, { kind: "claim", part: 1, hl: ["g3"], prompt: "When are at least two roots of `g(x) = 0` equal?", right: "`Δ = 0` for the quadratic, or `" + s + "` is a root of it.",
      cands: [{ t: "Only when `Δ = 0` for the quadratic.", trap: "onecase" }, { t: "Only when `" + s + "` is a root of the quadratic.", trap: "onecase" }, { t: "When `Δ > 0` for the quadratic.", trap: "strict" }],
      move: "Two of the roots are equal when:<br>the quadratic equation has two equal roots (`Δ = 0`), or `" + s + "` is a root of it." });
    var ql2 = "x^2 + " + S + "x + " + C0 + " + b";
    ask(Q, { kind: "disc", part: 1, hl: ["g3"], prompt: "`Δ = 0` for `" + quadS + "`. What is `b`?", right: F(bD),
      cands: [{ v: F(-S * S / 4 - C0), trap: "discsign" }, { v: F(-bD), trap: "movesign" }, { v: F(S * S - C0), trap: "four" }],
      move: "`Δ = " + sq(S) + " − 4(" + C0 + " + b) = 0`<br>So `b = " + sn(bD) + "`", so: "`b` (`Δ = 0`)", row: "`b` when `Δ = 0`" });
    ask(Q, { kind: "coef", part: 1, hl: ["g3"], prompt: "`" + s + "` is a root of `" + quadS + " = 0`. What is `b`?", right: F(bS),
      cands: [{ v: F(-(s * s - S * s + C0)), trap: "sign" }, { v: F(-bS), trap: "movesign" }, { v: F(-C0), trap: "nomult" }],
      move: "Put `x = " + sn(s) + "`: `" + sq(s) + " + " + S + br(s) + " + " + C0 + " + b = 0`<br>So `b = " + sn(bS) + "`", so: "`b` (root `" + s + "`)", row: "`b` when `" + s + "` is a root of the quadratic" });
    choose(Q, { kind: "claim", part: 1, prompt: "Is there only one possible value of `b`?", right: "Two values, `" + sn(bD) + "` and `" + sn(bS) + "`. No.",
      cands: [{ t: "Only `b = " + sn(bD) + "`, from `Δ = 0`. Yes.", trap: "onecase" }, { t: "Two values, `" + sn(bD) + "` and `" + sn(bS) + "`. Yes.", trap: "decide" }, { t: "Only `b = " + sn(bS) + "`. Yes.", trap: "onecase" }],
      move: "`b = " + sn(bD) + "` and `b = " + sn(bS) + "` both give two equal roots." });
    verdictRow(Q, 1, "Only one possible value?", "Yes", "No", "no");
    eqs(Q, [["g(x)", "=", "(" + P([1, B, a]) + ")(" + P([1, E]) + ") + b(" + lin(1, s) + ")"], ["", "=", "(" + lin(1, s) + ")(" + P(o) + ")(" + P([1, E]) + ") + b(" + lin(1, s) + ")"], ["", "=", "(" + lin(1, s) + ")(" + quadS + ")"]]);
    how(Q, "Case 1: `x^2 + " + S + "x + " + C0 + " + b = 0` has two equal roots.");
    eqs(Q, [[sq(S) + " − 4(" + C0 + " + b)", "=", "0"], ["b", "=", sn(bD)]]);
    how(Q, "Case 2: `" + s + "` is a root of `x^2 + " + S + "x + " + C0 + " + b = 0`.");
    eqs(Q, [[sq(s) + " + " + S + br(s) + " + " + C0 + " + b", "=", "0"], ["b", "=", sn(bS)]]);
    para(Q, ["So `b = " + sn(bD) + "` or `b = " + sn(bS) + "`.", "Thus, there is more than one possible value of `b`."]);
    ansLine(Q, 1, "`b = " + sn(bD) + "` or `" + sn(bS) + "`: no.");
    return finish("2026", real, nm, Q, stem);
  }

  // Mock 1 Q14: f(x) = 2x³ + ax² + bx + K: a remainder and a factor; g(x) = f(x) − k(x − t); three distinct real roots
  function bMock(nm, real) {
    var Q = Ctx(["(a) ", "(b)(i) ", "(b)(ii) "]), t = nm.t, qd = nm.qd, s = nm.s, f = pmul([1, -t], qd), a = f[1], b = f[2], K = f[3], mixed = [f[0], "a", "b", K], R = pev(f, s).n;
    var tl = lin(1, t), mm = qd[1], n = qd[2], qmt = pev(qd, t).n, kLow = fsub(F(n), F(mm * mm, 4 * qd[0]));
    var stem = ql("Let `f(x) = " + P(mixed) + "`, where `a` and `b` are constants. " + hp("g1", "When `f(x)` is divided by `" + lin(1, s) + "`, the remainder is `" + sn(R) + "`") + ". It is given that " + hp("g2", "`f(x)` is divisible by `" + tl + "`") + ".") +
      qpart(0, "(a) Find `a` and `b`.") +
      qpart(1, "(b) Let `k` be a real constant and " + hp("g3", "`g(x) = f(x) − k(" + tl + ")`") + ".<br>(i) Prove that `" + tl + "` is a factor of `g(x)`.") +
      qpart(2, "(ii) Find the range of values of `k` such that " + hp("g4", "the equation `g(x) = 0` has three distinct real roots") + ".");
    sol(Q, { part: "(a)" });
    var e1 = remStep(Q, { fn: "f", at: atMixed(mixed), p: 1, q: s, R: R, vars: ["a", "b"], part: 0, hl: ["g1"], what: lin(1, s), prompt: "Which equation does the remainder give?" });
    var e2 = remStep(Q, { fn: "f", at: atMixed(mixed), p: 1, q: t, R: 0, vars: ["a", "b"], part: 0, hl: ["g2"], what: tl, prompt: "Which equation does “divisible by `" + tl + "`” give?" });
    var alts = e2.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [e1.e, w.e], trap: w.trap }; }).concat(e1.wrong.filter(function (w) { return w.e; }).map(function (w) { return { es: [w.e, e2.e], trap: w.trap }; }));
    solveStep(Q, { part: 0, vars: ["a", "b"], e: [e1.e, e2.e], alts: alts, prompt: "What are `a` and `b`?" });
    ansLine(Q, 0, "`a = " + sn(a) + "`, `b = " + sn(b) + "`");
    Q.facts.push("`a = " + sn(a) + "`, `b = " + sn(b) + "`");
    sol(Q, { part: "(b)(i)" });
    choose(Q, { kind: "rem", part: 1, hl: ["g3"], prompt: "Why is `" + tl + "` a factor of `g(x)`?", right: "`g(" + sn(t) + ") = f(" + sn(t) + ") − k(0) = 0`",
      cands: [{ t: "`g(" + sn(-t) + ") = f(" + sn(-t) + ") − " + (-2 * t === 1 ? "" : sn(-2 * t)) + "k = 0`", trap: "sign" }, { t: "`g(" + sn(t) + ") = f(" + sn(t) + ") − k = −k`, so only if `k = 0`", trap: "distrib" },
        { t: "`g(" + s + ") = " + sn(R) + " − " + (s - t === 1 ? "" : s - t) + "k`", trap: "olddiv" }],
      move: "Put `x = " + sn(t) + "`: `" + tl + " = 0`, and `f(" + sn(t) + ") = 0` by (a).<br>So `g(" + sn(t) + ") = 0`." });
    eqs(Q, [["g(" + sn(t) + ")", "=", "f(" + sn(t) + ") − k(" + sn(t) + " " + (t < 0 ? "+ " + (-t) : "− " + t) + ")"], ["", "=", "0 − 0"], ["", "=", "0"]]);
    para(Q, ["Thus, `" + tl + "` is a factor of `g(x)`."]);
    sol(Q, { part: "(b)(ii)" });
    var gq = P([qd[0], mm, "c"]).replace(/c$/, (n < 0 ? "" : "") + "") ;
    var qk = P(qd) + " − k";
    choose(Q, { kind: "factor", part: 2, hl: ["g3"], prompt: "`f(x) = (" + tl + ")(" + P(qd) + ")`. Factorize `g(x)`.", right: "`g(x) = (" + tl + ")(" + qk + ")`",
      cands: [{ t: "`g(x) = (" + tl + ")(" + P(qd) + ") − k`", trap: "commonfac" }, { t: "`g(x) = (" + tl + ")(" + P(qd) + " + k)`", trap: "subsign" }, { t: "`g(x) = (" + tl + ")(" + P([qd[0], mm, 0]) + " " + (n < 0 ? "− " + (-n) : "+ " + n) + "k)`", trap: "distrib" }],
      move: "`g(x) = (" + tl + ")(" + P(qd) + ") − k(" + tl + ")`<br>Take out `" + tl + "`: `(" + tl + ")(" + qk + ")`", so: "`g(x)`", soR: "`(" + tl + ")(" + qk + ")`" });
    choose(Q, { kind: "claim", part: 2, hl: ["g4"], prompt: "Three distinct real roots: what must be true?", right: "`Δ > 0` for `" + qk + "`, and `" + sn(t) + "` is not a root of it.",
      cands: [{ t: "Only `Δ > 0` for `" + qk + "`.", trap: "onecase" }, { t: "`Δ ≥ 0` for `" + qk + "`.", trap: "strict" }, { t: "`Δ < 0` for `" + qk + "`.", trap: "ineqdir" }],
      move: "The quadratic must give two distinct real roots: `Δ > 0`.<br>Neither may be `" + sn(t) + "`, the root of `" + tl + "`." });
    var c4 = 4 * qd[0];
    choose(Q, { kind: "disc", part: 2, hl: ["g4"], prompt: "`Δ > 0` for `" + qk + "`. What does it give?", right: "`k > " + fm(kLow) + "`",
      cands: [{ t: "`k < " + fm(kLow) + "`", trap: "ineqdir" }, { t: "`k > " + fm(fneg(kLow)) + "`", trap: "movesign" }, { t: "`k < " + fm(fadd(F(n), F(mm * mm, c4))) + "`", trap: "discsign" }],
      move: "`Δ = " + (mm < 0 ? "(" + sn(mm) + ")" : mm) + "^2 − 4(" + qd[0] + ")(" + sn(n) + " − k) > 0`<br>So `k > " + fm(kLow) + "`", so: "`Δ > 0`", soR: "`k > " + fm(kLow) + "`" });
    ask(Q, { kind: "coef", part: 2, hl: ["g4"], prompt: "`" + sn(t) + "` must not be a root of `" + qk + " = 0`. Which `k` is left out?", right: F(qmt),
      cands: [{ v: F(pev(qd, -t).n), trap: "sign" }, { v: F(-qmt), trap: "movesign" }, t < 0 ? { v: F(-qd[0] * t * t + mm * t + n), trap: "power" } : null, { v: F(n), trap: "nomult" }, { v: F(qd[0] * t * t + n), trap: "cross" }].filter(Boolean),
      move: "Put `x = " + sn(t) + "`: `" + SUB(qd, t) + " − k = " + qmt + " − k`<br>So `k ≠ " + qmt + "`", so: "`k ≠`", row: null });
    numRow(Q, 2, "`k`", kLow, [{ v: fneg(kLow), trap: "movesign" }]); Q.rows[Q.rows.length - 1].op = ">";
    numRow(Q, 2, "`k`", qmt, [{ v: F(pev(qd, -t).n), trap: "sign" }, { v: F(-qmt), trap: "movesign" }]); Q.rows[Q.rows.length - 1].op = "≠";
    eqs(Q, [["g(x)", "=", "(" + tl + ")(" + P(qd) + ") − k(" + tl + ")"], ["", "=", "(" + tl + ")(" + qk + ")"]]);
    how(Q, "`" + qk + " = 0` must have two distinct real roots:");
    eqs(Q, [[(mm < 0 ? "(" + sn(mm) + ")" : mm) + "^2 − 4(" + qd[0] + ")(" + sn(n) + " − k)", ">", "0"], ["k", ">", fm(kLow)]]);
    how(Q, "And `" + sn(t) + "` must not be a root of it:");
    eqs(Q, [[SUB(qd, t) + " − k", "≠", "0"], ["k", "≠", sn(qmt)]]);
    para(Q, ["Thus, the range is `k > " + fm(kLow) + "` and `k ≠ " + sn(qmt) + "`."]);
    ansLine(Q, 2, "`k > " + fm(kLow) + "` and `k ≠ " + sn(qmt) + "`");
    return finish("Mock", real, nm, Q, stem);
  }

  var FORMS = {
    "2026": { paper: "2026 Q14", fam: "quad", nums: { B: 2, E: 13, s: 3 }, build: b2026 },
    "2025": { paper: "2025 Q10", fam: "lin", nums: { pq: [2, 5], qd: [1, -2, -3], s: -2 }, build: b2025 },
    "2024": { paper: "2024 Q14", fam: "lin", nums: { A: 6, E: -10, p: -4, q: 1, r: 3, s: -1, t: 2 }, build: b2024 },
    "2023": { paper: "2023 Q13", fam: "quad", nums: { B: 5, C: -12, A: 3, d: 4 }, build: b2023 },
    "2022": { paper: "2022 Q14", fam: "quad", nums: { D: [1, -2, 3], d: -11, rem: [1, 13], s: 5 }, build: b2022 },
    "2021": { paper: "2021 Q12", fam: "quad", nums: { D: [1, 1, 1], qt: [2, 0, -37], d: -1, s: 5, w: -3, c: -67 }, build: b2021 },
    "2020": { paper: "2020 Q13", fam: "quad", nums: { c0: 8, t2: -3, u: -4, v: -8 }, build: b2020 },
    "2019": { paper: "2019 Q11", fam: "quad", nums: { D: [2, 9, 14], u: 5, v: -3, r1: 1, r2: -2 }, build: b2019 },
    "2018": { paper: "2018 Q12", fam: "lin", nums: { A: 4, t: 3, s: -2, a: -19, b: -135, K: 165 }, build: b2018 },
    "2017": { paper: "2017 Q14", fam: "quad", nums: { D: [2, -9, 4], qt: [3, 7], rm: [5, 6] }, build: b2017 },
    "2016": { paper: "2016 Q14", fam: "quad", nums: { l: 3, B: 5, C: 8, m: -1, n: -4 }, build: b2016 },
    "2015": { paper: "2015 Q11", fam: "lin", nums: { a: 2, t: 3, h: 2, k: -5 }, build: b2015 },
    "2014": { paper: "2014 Q7", fam: "lin", nums: { f: [4, -5, -18, -9], r: 2, t: -1 }, build: b2014 },
    "2013": { paper: "2013 Q12", fam: "quad", nums: { r: 2, qd: [3, -1, 4] }, build: b2013 },
    "2012": { paper: "2012 Q13", fam: "lin", nums: { r: 2, s: 3, cub: [5, -21, 24, -4], area: 12 }, build: b2012 },
    "Mock": { paper: "Mock 1 Q14", fam: "lin", nums: { t: -2, qd: [2, -2, -6], s: 1 }, build: bMock }
  };
  var REAL_ORDER = ["2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017", "2016", "2015", "2014", "2013", "2012", "Mock"];
  // the paper's answers, one per stage 3 row (from the solutions in the DSE Full Papers folder)
  var KEYS = {
    "2026": ["-15", "16", "-128", "no"], "2025": ["-9", "4", "16", "yes"], "2024": ["-4", "1", "3", "97", "2"], "2023": ["4", "73", "2"],
    "2022": ["-15", "29", "0", "yes", "-7", "no"], "2021": ["-67", "0", "-20", "no"], "2020": ["-8", "-8", "-4", "-2", "yes"], "2019": ["5", "-3", "-31", "1"],
    "2018": ["-19", "-135", "-320", "no"], "2017": ["-9", "1/2", "no"], "2016": ["3", "-1", "-4", "-71", "33", "2"], "2015": ["2", "-5", "5", "no"],
    "2014": ["-9", "yes", "0", "225", "yes"], "2013": ["3", "-1", "4", "-47", "no"], "2012": ["5", "1/5", "2", "no"], "Mock": ["2", "-10", "-13/2", "6"]
  };

  /* ---------- Twins: new numbers, the same shape of question ---------- */
  function quadNoInt(c) { return !(isSq(disc(c))); }
  var TWINS = {
    "2012": function () {
      var r = pick([1, 2]), q = r === 1 ? pick([1, 2, 3, 4, 6]) : pick([1, 3]), p = ri(2, 7);
      if (q === p * r || gcd(p, q) !== 1) return null;
      var cub = pmul(pmul([1, -r], [1, -r]), [p, -q]), s = 12 / (r * r * q), gr = [s * cub[0], s * cub[1], s * cub[2]];
      if (s % 1 || disc(gr) >= 0 || Math.abs(gr[2]) > 99 || Math.abs(gr[1]) > 99) return null;
      return { r: r, s: s, cub: cub, area: 12 };
    },
    "2013": function () {
      var r = pick([-3, -2, 2, 3]), A = ri(2, 5), B = nz(-5, 5), C = ri(2, 9);
      if (B * B - 4 * A * C >= 0) return null;
      return { r: r, qd: [A, B, C] };
    },
    "2014": function () {
      var t = pick([-1, 1, -2, 2]), s = nz(-4, 4), A = pick([2, 3, 4, 6]), w = nz(-5, 5);
      if (gcd(A, w) !== 1 || s === t || F(w, A).d === 1) return null;
      var f = pmul(pmul([1, -t], [1, -s]), [A, -w]), r = pick([2, -2, 3, -3, 1]);
      if (r === t || r === -t || r === s || !pev(f, r).n || Math.abs(pev(f, r).n) > 99 || f[3] === 0 || Math.abs(f[1]) > 20 || Math.abs(f[2]) > 40) return null;
      return { f: f, r: r, t: t };
    },
    "2015": function () {
      var a = nz(-3, 3), t = nz(-4, 4), h = nz(-5, 5);
      if (t === a || t === -h) return null;
      var k = -(t - a) * (t - a) * (t + h); if (!k || Math.abs(k) > 60) return null;
      var f = padd(pmul(pmul([1, -a], [1, -a]), [1, h]), [k]), d = pdiv(f, [1, -t]);
      if (!d || !quadNoInt(d.q) || disc(d.q) <= 0) return null;
      return { a: a, t: t, h: h, k: k };
    },
    "2016": function () {
      var l = ri(1, 4), B = nz(-6, 6), C = ri(3, 9), mm = nz(-4, 4), A3 = l * mm + 2 * B, top = -4 * A3 - C * mm;
      if (top % B || l * 2 === 2 || B * B - 4 * l * C >= 0) return null;
      var n = top / B; if (!n || Math.abs(n) > 12 || mm * mm - 8 * n <= 0 || !A3) return null;
      return { l: l, B: B, C: C, m: mm, n: n };
    },
    "2017": function () {
      var p = pick([2, 3]), q = pick(p === 2 ? [1, 3, 5] : [1, 2, 4, 5]), sgn = pick([1, -1]), s = nz(-5, 5);
      var D = pmul([p, -sgn * q], [1, -s]), qt = [ri(2, 4), nz(-9, 9)], rm = [nz(-9, 9), nz(-9, 9)];
      if (!D[1] || D[2] <= 0 || !qt[1] || Math.abs(D[1]) > 15) return null;
      return { D: D, qt: qt, rm: rm };
    },
    "2018": function () {
      var A = pick([2, 3, 4]), t = pick([2, 3, -3]), s = pick([-2, 2, -1, 1]), a = nz(-25, 25);
      if (s === t) return null;
      var base = pmul([A, 0], pmul([1, 1], [1, 1])), b = -pev(base, t).n - a * t, f = padd(base, [a, b]), K = pev(f, s).n - 2 * b;
      var d = pdiv(f, [1, -t]); if (!d || disc(d.q) >= 0 || K <= 0 || K > 400 || Math.abs(b) > 200) return null;
      return { A: A, t: t, s: s, a: a, b: b, K: K };
    },
    "2019": function () {
      var D = [ri(1, 3), ri(2, 9), ri(5, 15)], u = ri(2, 6), v = nz(-6, 6);
      if (disc(D) >= 0 || gcd(u, v) !== 1 && Math.abs(v) !== 1 && false) return null;
      var r1 = 1, r2 = pick([-1, -2, 2]); if (pev(D, r2).n === 0 || u + v === 0 || u * r2 + v === 0) return null;
      return { D: D, u: u, v: v, r1: r1, r2: r2 };
    },
    "2020": function () {
      var t2 = pick([-2, -3, -4, 2, 3, 4]), u = nz(-4, 4), r3 = nz(-5, 5); if (r3 === 1 || r3 === t2 || Math.abs(u) === 1 && u > 0 && false) return null;
      var v = -u * r3, f = pmul(pmul([1, -1], [1, -t2]), [u, v]), fm1 = pev(f, -1).n; if (fm1 % 2 || !fm1 || !pev(f, 0).n) return null;
      var c0 = fm1 / 2; if (c0 <= 0 || c0 > 40) return null;
      return { c0: c0, t2: t2, u: u, v: v };
    },
    "2021": function () {
      var D = [1, nz(-2, 2), ri(1, 3)], qt = [ri(1, 3), 0, nz(-40, -5)], d = nz(-3, 3), s = ri(2, 6);
      if (disc(D) >= 0) return null;
      var top = -(pev(D, s).n * pev(qt, s).n + d); if (top % (s + 1)) return null;
      var c = top / (s + 1), p = padd(pmul(D, qt), [c, c + d]); if (Math.abs(c) > 99) return null;
      for (var w = -6; w <= -1; w++) { if (pev(p, w).n === 0) { var qd = pdiv(p, pmul([1, -s], [1, -w])); if (qd && qd.r.every(function (x) { return !x; }) && disc(qd.q) < 0) return { D: D, qt: qt, d: d, s: s, w: w, c: c }; } }
      return null;
    },
    "2022": function () {
      var s = ri(2, 6), qd = [2, nz(-7, 7), ri(2, 9)];
      if (disc(qd) >= 0) return null;
      var p = pmul([1, -s], qd), D = [1, nz(-4, 4), ri(2, 6)];
      if (disc(D) >= 0) return null;
      var dv = pdiv(p, D); if (!dv || dv.q[0] !== 2 || dv.r.length !== 2 || dv.r[0] === 0 || !dv.r[1]) return null;
      return { D: D, d: dv.q[1], rem: dv.r, s: s };
    },
    "2023": function () {
      var B = nz(-7, 7), C = nz(-15, 15), A = ri(2, 5), d = nz(-7, 7);
      if (disc([1, B, C]) <= 0 || isSq(disc([1, B, C])) || gcd(A, d) !== 1 || !(B * d + A * C)) return null;
      return { B: B, C: C, A: A, d: d };
    },
    "2024": function () {
      var A = pick([2, 3, 4, 5, 6]), E = pick([-6, -8, -10, -12, -15]), p = nz(-6, 6), t = pick([2, 3, -2, 3]), o2 = nz(-6, 6), q = 1;
      if (o2 === t || -o2 === t) return null;
      var q2 = pmul([1, -t], [1, -o2]); if (q2[2] !== E) return null;
      var q1 = [A, 1, p]; if (disc(q1) <= 0 || isSq(disc(q1))) return null;
      var s = pick([-1, 1]); if (pev(q1, s).n === 0 || pev(q2, s).n === 0) return null;
      return { A: A, E: E, p: p, q: q, r: q2[1], s: s, t: t };
    },
    "2025": function () {
      var pq = [2, pick([1, 3, 5, 7, -1, -3, -5])], r1 = nz(-4, 4), r2 = nz(-4, 4), qd = pmul([1, -r1], [1, -r2]);
      if (r1 === r2 || !qd[1] || !qd[2]) return null;
      var s = pick([-2, 2, -1, 1, 3]), f = pmul([pq[0], -pq[1]], qd), R = pev(f, s).n;
      if (!R || Math.abs(R) > 99 || F(s).n === pq[1] / 2 || r1 === s || r2 === s) return null;
      return { pq: pq, qd: qd, s: s };
    },
    "2026": function () {
      var B = nz(-4, 4), E = nz(-15, 15), s = nz(-5, 5), S = s + B + E;
      if (S % 2 || E === -s || E === s || B === s || -s * s - B * s === 0) return null;
      var C0 = (s + B) * E, bD = S * S / 4 - C0, bS = -(s * s + S * s + C0); if (bD === bS || !bD || !bS || Math.abs(bS) > 300) return null;
      return { B: B, E: E, s: s };
    },
    "Mock": function () {
      var t = pick([-2, -1, 1, 2, -3]), qd = [2, 2 * nz(-3, 3), nz(-9, 9)], s = pick([1, -1, 2]);
      if (s === t || pev(qd, t).n === 0 || disc(qd) <= 0 || 2 * qd[0] * t + qd[1] === 0) return null;
      var f = pmul([1, -t], qd), R = pev(f, s).n; if (!R || Math.abs(R) > 80 || !f[1] || !f[2]) return null;
      return { t: t, qd: qd, s: s };
    }
  };
  // what else a twin must keep: every step with four different choices
  function twinOk(key, it) { return it.steps.every(function (st) { return st.opts.length === 4; }); }
  function twin(key) {
    var f = FORMS[key];
    for (var t = 0; t < 40000; t++) {
      var nm = TWINS[key](); if (!nm) continue;
      if (JSON.stringify(nm) === JSON.stringify(f.nums)) continue;
      var it; try { it = f.build(nm, false); } catch (e) { continue; }
      if (twinOk(key, it)) return it;
    }
    throw new Error("no twin for " + key);
  }
  var realCache = {};
  function real(key) { if (!realCache[key]) realCache[key] = FORMS[key].build(FORMS[key].nums, true); return realCache[key]; }

  /* ---------- Stage 3: checking a row ---------- */
  function rowText(r) { return r.t === "verdict" ? r.ans : fs(r.ans).replace("−", "-"); }
  function checkRow(it, k, fsx) {
    var r = it.rows[k];
    if (r.t === "verdict") { if (!fsx.v) return { st: "empty" }; return fsx.v === r.ans ? { st: "right" } : { st: "wrong", trap: "decide" }; }
    var s = String(fsx.n || "").trim(); if (!s) return { st: "empty" };
    var v = parseNum(s); if (!v) return { st: "wrong", trap: null };
    if (feq(v, r.ans)) return { st: "right" };
    var hit = (r.wrong || []).filter(function (w) { return w.v !== null && feq(v, w.v); })[0];
    return { st: "wrong", trap: hit ? hit.trap : null };
  }
  function rowAnswer(it, k) { var r = it.rows[k]; return r.t === "verdict" ? { v: r.ans } : { n: rowText(r) }; }

  /* ---------- Stage 1, One step ---------- */
  var kindForms = {};
  function formsOf(kind) {
    if (!kindForms[kind]) kindForms[kind] = REAL_ORDER.filter(function (k) { return real(k).steps.some(function (st) { return st.kind === kind; }); });
    return kindForms[kind];
  }
  function oneStep(kind, keys) {
    var pool = kind ? formsOf(kind) : REAL_ORDER;
    if (keys && keys.length) pool = pool.filter(function (k) { return keys.indexOf(k) >= 0; });
    if (!pool.length) pool = kind ? formsOf(kind) : REAL_ORDER;
    for (var t = 0; t < 60; t++) {
      var k = pick(pool), it = Math.random() < 0.3 ? real(k) : twin(k);
      var cands = it.steps.filter(function (st) { return !kind || st.kind === kind; });
      if (!cands.length) continue;
      var st = pick(cands);
      return { kind: st.kind, src: it, step: st, opts: st.opts, prompt: st.prompt };
    }
    throw new Error("no step of kind " + kind);
  }

  var api = {
    F: F, fs: fs, fm: fm, feq: feq, fnum: fnum, parseNum: parseNum, P: P, pmul: pmul, padd: padd, pev: pev, pdiv: pdiv, disc: disc, isSq: isSq,
    shuffle: shuffle, pick: pick, esc: esc, mh: mh, mt: mt, plain: plain,
    FORMS: FORMS, KEYS: KEYS, REAL_ORDER: REAL_ORDER, TRAPS: TRAPS, KINDS: KINDS, KIND_ORDER: KIND_ORDER, STEP_KINDS: STEP_KINDS, STEP_ORDER: STEP_ORDER, START: START,
    real: real, twin: twin, oneStep: oneStep, formKeys: REAL_ORDER.slice(), checkRow: checkRow, rowAnswer: rowAnswer, rowText: rowText
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PolyCore = api;
})(this);
