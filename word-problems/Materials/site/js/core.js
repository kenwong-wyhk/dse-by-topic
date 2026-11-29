/* Word problems trainer: the 10 question forms, their twins, and the "Spot the equation" drill.
   Every number is an exact fraction built from integers, so answers are checked without rounding.
   Each form has build(params) and random(). The real DSE questions are build() fed the paper's own numbers.
   Works in the browser (window.WpCore) and in Node (require) for tools/check_core.js. */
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
  function div(a, b) { a = q(a); b = q(b); if (b.n === 0) throw new Error("divide by zero"); return Q(a.n * b.d, a.d * b.n); }
  function eq(a, b) { a = q(a); b = q(b); return a.n === b.n && a.d === b.d; }
  function isInt(a) { return q(a).d === 1; }
  function val(a) { a = q(a); return a.n / a.d; }
  function pos(a) { return q(a).n > 0; }
  // exact decimal (only for terminating values); minus sign is U+2212
  function dec(a) {
    a = q(a);
    var neg = a.n < 0, n = Math.abs(a.n), d = a.d, s = String(Math.floor(n / d)), r = n % d, k = 0;
    if (r) { s += "."; while (r && k < 8) { r *= 10; s += Math.floor(r / d); r %= d; k++; } }
    return (neg ? "−" : "") + s;
  }
  function terminates(a) { var d = q(a).d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; }
  function money(a) { return "$" + dec(a); }

  /* ---------- Random helpers ---------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function art(w) { return /^[aeiou]/i.test(w) ? "an" : "a"; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---------- The wrong first moves ---------- */
  var TRAPS = {
    rev:     { name: "Writing the sentence the wrong way round", tip: "Write the equation in the order of the words. “A is 4 times B” gives A = 4B. “F is 24 more than M” gives F = M + 24." },
    op:      { name: "Using the wrong operation", tip: "“Times” and “product” multiply. “More than”, “sum” and “total” add. “Difference” subtracts." },
    each:    { name: "Forgetting “each”", tip: "An amount for each part is multiplied by the number of parts. So 4 more in each of 6 zones is 6 × 4 = 24 more in all." },
    which:   { name: "Matching a number to the wrong quantity", tip: "Put each number next to the letter it belongs to. 7 pears and 3 oranges cost 7P + 3R. When 9 adults enter, A becomes A + 9." },
    rate:    { name: "Leaving out the price or the speed", tip: "Money = price × number, and distance = speed × time. Multiply each number by its own price or speed, then add." },
    unit:    { name: "Mixing minutes and hours", tip: "A speed in km/h needs the time in hours. T minutes is T/60 hours, so the distance is speed × T/60." },
    ratio:   { name: "Writing the ratio the wrong way round", tip: "“The ratio of A to C is 13 : 6” gives A : C = 13 : 6, in the order of the words." },
    cross:   { name: "Cross-multiplying the wrong way", tip: "A : B = p : q means A/B = p/q, so qA = pB. For example m : n = 8 : 7 gives 7m = 8n." },
    one:     { name: "Changing only one person", tip: "When A gives d to B, A loses d and B gains d. Write A − d and B + d." },
    dir:     { name: "Using the wrong sign for the change", tip: "Gives away, leave or taken out: subtract (− d). Receives, join or enter: add (+ d)." },
    after:   { name: "Leaving out the change", tip: "The letters are the original numbers. After the change, write each changed number with its change, such as B − 6 and G + 4." },
    early:   { name: "Using the change too early", tip: "A sentence before the change is about the original numbers, so it has no change in it. “There are 50 members” gives B + G = 50." },
    bracket: { name: "Leaving out the bracket", tip: "“2 times the boy’s number after he gives 20” is 2(B − 20), not 2B − 20." },
    asked:   { name: "Answering the unknown, not the question", tip: "Reread what is asked: the total, the original number, or the other letter. Work it out in the last line." }
  };

  var KINDS = {
    multiple: "Times or more than",
    rates: "Price or speed totals",
    ratio: "A ratio",
    gives: "One gives to the other",
    join: "Some leave or join"
  };

  // shown after "Universal start:" once a question is done; one line on a MacBook or iPad
  var START = {
    total: "one letter per unknown, one equation per sentence.",
    change: "letters for the original numbers, then A ± d."
  };

  // the question names each quantity with one capital letter (owner, 2026-11-29); shown in grey under the question
  function qdef(text) { return "<span class=\"qpart qdef\">" + text + "</span>"; }

  /* ---------- Equations ---------- */
  // An equation is a small spec, so it can be shown as text, checked against the true values, turned into
  // wrong choices, and turned into a fill-in form with letter boxes and +/− boxes.
  //   sum:   a + b = k                       (kt: the k as written, e.g. "132 ÷ 6")
  //   lin:   p·a + q·b = k                   (u: both times are in minutes, a speed in km/h: p × a/u + q × b/u = k)
  //   times: a ± ao = k(b ± bo)              (lhs: k·a = b, "the product of 7 and x is y"; k = 1: "the same number")
  //   more:  a = b + z × d                   (z: the number of parts, "in each zone")
  //   ratio: (a ± ao) : (b ± bo) = p : q
  // and some that are only ever wrong choices: diff a − b = k, prod ab = k, plus k + a = b, cross pa = qb, ratsum a + b = p + q
  function E(t, x) { var e = { t: t }; for (var k in x) e[k] = x[k]; return e; }
  function sg(o) { return o > 0 ? 1 : -1; }
  function off(v, o) { return o ? v + " " + (o > 0 ? "+" : "−") + " " + Math.abs(o) : v; }
  function par(v, o) { return o ? "(" + off(v, o) + ")" : v; }
  function kv(k, v) { return (k === 1 ? "" : String(k)) + v; }
  function kmul(k, v, o, nb) { return k === 1 ? off(v, o) : o ? (nb ? off(k + v, o) : k + "(" + off(v, o) + ")") : k + v; }
  function term(p, v, u) { return u ? p + " × " + v + "/" + u : kv(p, v); }
  function eqText(e) {
    switch (e.t) {
      case "sum": return e.a + " + " + e.b + " = " + (e.kt || dec(e.k));
      case "diff": return e.a + " − " + e.b + " = " + dec(e.k);
      case "prod": return e.a + e.b + " = " + dec(e.k);
      case "lin":
        if (e.grp) return "(" + e.p + " + " + e.q + ")(" + e.a + " + " + e.b + ") = " + e.k;
        if (e.dv) return e.a + "/" + e.p + " + " + e.b + "/" + e.q + " = " + e.k;
        return term(e.p, e.a, e.u) + " " + (e.op || "+") + " " + term(e.q, e.b, e.u) + " = " + e.k;
      case "times": return e.lhs ? kv(e.k, e.a) + " = " + e.b : off(e.a, e.ao) + " = " + kmul(e.k, e.b, e.bo, e.nb);
      case "more": return e.a + " = " + e.b + " + " + (e.z ? e.z + " × " + e.d : e.d);
      case "plus": return e.k + " + " + e.a + " = " + e.b;
      case "ratio": return par(e.a, e.ao) + " : " + par(e.b, e.bo) + " = " + e.p + " : " + e.q;
      case "cross": return kv(e.p, e.a) + " = " + kv(e.q, e.b);
      case "ratsum": return e.a + " + " + e.b + " = " + e.p + " + " + e.q;
    }
    throw new Error("unknown equation " + e.t);
  }
  // does the equation hold for the question's true values?
  function holds(e, vals) {
    function V(k) { if (!(k in vals)) throw new Error("no value for " + k); return vals[k]; }
    var A = e.a !== undefined ? V(e.a) : null, B = e.b !== undefined ? V(e.b) : null;
    switch (e.t) {
      case "sum": return eq(add(A, B), e.k);
      case "diff": return eq(sub(A, B), e.k);
      case "prod": return eq(mul(A, B), e.k);
      case "lin": {
        if (e.grp) return eq(mul(e.p + e.q, add(A, B)), e.k);
        if (e.dv) return eq(add(div(A, e.p), div(B, e.q)), e.k);
        var L = mul(e.p, div(A, e.u || 1)), R = mul(e.q, div(B, e.u || 1));
        return eq(e.op === "−" ? sub(L, R) : e.op === "×" ? mul(L, R) : add(L, R), e.k);
      }
      case "times":
        if (e.lhs) return eq(mul(e.k, A), B);
        return eq(add(A, e.ao || 0), e.nb ? add(mul(e.k, B), e.bo || 0) : mul(e.k, add(B, e.bo || 0)));
      case "more": return eq(A, add(B, (e.z || 1) * e.d));
      case "plus": return eq(add(e.k, A), B);
      case "ratio": return eq(mul(add(A, e.ao || 0), e.q), mul(add(B, e.bo || 0), e.p));
      case "cross": return eq(mul(e.p, A), mul(e.q, B));
      case "ratsum": return eq(add(A, B), e.p + e.q);
    }
    return false;
  }
  // the usual wrong equations for a sentence, each with the mistake it shows
  function wrongEqs(e) {
    var w = [];
    function W(x, trap) { var n = E(e.t, e); for (var k in x) n[k] = x[k]; w.push([n, trap]); }
    var offs = !!(e.ao || e.bo);
    switch (e.t) {
      case "sum": W({ t: "diff" }, "op"); W({ t: "prod" }, "op"); break;
      case "lin":
        W({ p: e.q, q: e.p }, "which");
        if (e.u) { W({ u: 0 }, "unit"); W({ dv: 1 }, "rate"); }
        else if (e.kind === "money") { W({ p: 1, q: 1 }, "rate"); W({ grp: 1 }, "op"); }
        else { W({ op: "−" }, "op"); W({ op: "×" }, "op"); }
        break;
      case "times":
        if (e.lhs) { W({ lhs: 0 }, "rev"); W({ t: "plus" }, "op"); W({ a: e.b, b: e.a }, "rev"); }
        else if (!offs) { W({ lhs: 1 }, "rev"); W({ a: e.b, b: e.a }, "rev"); W({ t: "more", d: e.k }, "op"); }
        else if (e.k === 1) { W({ bo: 0 }, "one"); W({ ao: -e.ao, bo: -e.bo }, "dir"); W({ ao: 0, bo: 0 }, "after"); }
        else { W({ nb: 1 }, "bracket"); W({ a: e.b, ao: e.bo, b: e.a, bo: e.ao }, "rev"); W({ ao: -e.ao, bo: -e.bo }, "dir"); W({ ao: 0, bo: 0 }, "after"); }
        break;
      case "more":
        if (e.z) W({ z: 0 }, "each");
        W({ a: e.b, b: e.a }, "rev");
        W({ t: "times", k: (e.z || 1) * e.d }, "op");
        break;
      case "ratio":
        if (offs) { W({ ao: e.bo, bo: e.ao }, "which"); W({ ao: 0, bo: 0 }, "after"); W({ ao: -e.ao, bo: -e.bo }, "dir"); W({ p: e.q, q: e.p }, "ratio"); }
        else { W({ p: e.q, q: e.p }, "ratio"); W({ t: "cross" }, "cross"); W({ t: "ratsum" }, "op"); }
        break;
    }
    return w;
  }
  // the fill-in form: text pieces, letter boxes ("a", "b") and +/− boxes ("s" for a's change, "t" for b's)
  function tplOf(e) {
    var out = [];
    function T(s) { if (s) out.push(["txt", s]); }
    switch (e.t) {
      case "sum": out.push(["box", "a"]); T(" +"); out.push(["box", "b"]); T(" = " + (e.kt || dec(e.k))); return out;
      case "lin":
        if (e.u) { T(e.p + " ×"); out.push(["box", "a"]); T("/" + e.u + " + " + e.q + " ×"); out.push(["box", "b"]); T("/" + e.u + " = " + e.k); return out; }
        T(e.p === 1 ? "" : String(e.p)); out.push(["box", "a"]); T(" + " + (e.q === 1 ? "" : e.q)); out.push(["box", "b"]); T(" = " + e.k); return out;
      case "times":
        if (e.lhs) { T(e.k === 1 ? "" : String(e.k)); out.push(["box", "a"]); T(" ="); out.push(["box", "b"]); return out; }
        out.push(["box", "a"]);
        if (e.ao) { out.push(["sign", "s"]); T(String(Math.abs(e.ao))); }
        T(" = " + (e.k === 1 ? "" : e.k + (e.bo ? "(" : "")));
        out.push(["box", "b"]);
        if (e.bo) { out.push(["sign", "t"]); T(Math.abs(e.bo) + (e.k === 1 ? "" : ")")); }
        return out;
      case "more": out.push(["box", "a"]); T(" ="); out.push(["box", "b"]); T(" + " + (e.z ? e.z + " × " + e.d : e.d)); return out;
      case "ratio":
        if (e.ao) T("(");
        out.push(["box", "a"]);
        if (e.ao) { out.push(["sign", "s"]); T(Math.abs(e.ao) + ")"); }
        T(" :" + (e.bo ? " (" : ""));
        out.push(["box", "b"]);
        if (e.bo) { out.push(["sign", "t"]); T(Math.abs(e.bo) + ")"); }
        T(" = " + e.p + " : " + e.q);
        return out;
    }
    throw new Error("no form for " + e.t);
  }
  // "the same number" after a gift can be written either way round: A − 12 = B + 12 or B + 12 = A − 12
  function swappable(e) { return e.t === "times" && !e.lhs && e.k === 1 && e.ao && e.bo && Math.abs(e.ao) === Math.abs(e.bo); }
  // a filled-in form is right when it is this sentence's equation (a sum, or "the same number", may be written either way round).
  // It is not enough for it to be true: another true equation could fit the same boxes.
  function fillCheck(step, f) {
    var e = step.e;
    if (e.t === "sum") return (f.a === e.a && f.b === e.b) || (f.a === e.b && f.b === e.a);
    var signsOk = (!e.ao || f.s === sg(e.ao)) && (!e.bo || f.t === sg(e.bo));
    if (f.a === e.a && f.b === e.b && signsOk) return true;
    return swappable(e) && f.a === e.b && f.b === e.a && f.s === sg(e.bo) && f.t === sg(e.ao);
  }
  function rightFill(step) { var e = step.e; return { a: e.a, b: e.b, s: e.ao ? sg(e.ao) : 0, t: e.bo ? sg(e.bo) : 0 }; }
  // the formula from the universal start that a sentence's equation comes from, shown after a wrong pick (owner: "just mention the formula")
  function formulaOf(e) {
    var chg = "Change first (A − d or A + d), then ";
    switch (e.t) {
      case "sum": return "The sum of A and B is T: A + B = T";
      case "lin": return e.u ? "distance = speed × time, with the time in hours" : e.kind === "money" ? "money = price × number, for each kind, added" : "The sum of pA and qB is T: pA + qB = T";
      case "times":
        if (e.lhs) return "The product of k and A is B: kA = B";
        if (e.ao || e.bo) return chg + (e.k === 1 ? "the same number: A = B" : "A is k times B: A = kB");
        return "A is k times B: A = kB";
      case "more": return e.z ? "A is d more than B in each of z parts: A = B + z × d" : "A is d more than B: A = B + d";
      case "ratio": return (e.ao || e.bo ? chg : "The ratio of A to B is p : q: ") + "A : B = p : q";
    }
    return null;
  }

  /* ---------- Contexts ---------- */
  // names with different first letters (never I, O or Q) and the word for "her" / "his"
  var NAMES = [["Ada", "her"], ["Billy", "his"], ["Carmen", "her"], ["David", "his"], ["Emma", "her"], ["Felix", "his"], ["Grace", "her"], ["Henry", "his"],
    ["Jason", "his"], ["Karen", "her"], ["Leo", "his"], ["Mandy", "her"], ["Nathan", "his"], ["Peter", "his"], ["Ruby", "her"], ["Simon", "his"], ["Tina", "her"]];
  var OBJECTS = ["apples", "stamps", "marbles", "stickers", "coins", "cards", "books", "badges"];
  function twoNames() { var n = shuffle(NAMES); return [n[0], n[1]]; }

  /* ---------- Totals: nothing changes ---------- */
  var FORMS = {};

  var ZONES = [
    { people: "guards", where: "an exhibition centre", the: "the exhibition centre", parts: "zones", part: "zone", hi: "female guards", lo: "male guards", lh: "F", ll: "M" },
    { people: "students", where: "a school", the: "the school", parts: "classes", part: "class", hi: "girls", lo: "boys", lh: "G", ll: "B" },
    { people: "workers", where: "a factory", the: "the factory", parts: "teams", part: "team", hi: "women", lo: "men", lh: "W", ll: "M" },
    { people: "players", where: "a sports club", the: "the sports club", parts: "teams", part: "team", hi: "girls", lo: "boys", lh: "G", ll: "B" }
  ];

  // 2012 Q5: a total, and "d more ... than ..." in each of z equal parts
  FORMS.MORE_EACH = {
    family: "total", kind: "multiple", paper: "2012 Q5",
    build: function (p) {
      var g = p.g, per = p.T / p.z, zd = p.z * p.d, lo = Q(p.T - zd, 2), hi = sub(p.T, lo), loPer = Q(per - p.d, 2), hiPer = Q(per + p.d, 2);
      var ans = p.askHi ? hi : lo, asked = p.askHi ? g.hi : g.lo, vals = {};
      vals[g.ll] = lo; vals[g.lh] = hi;
      var solution = [g.ll + " + " + g.lh + " = " + p.T, g.lh + " = " + g.ll + " + " + p.z + " × " + p.d + " = " + g.ll + " + " + zd,
        g.ll + " + " + g.ll + " + " + zd + " = " + p.T, "2" + g.ll + " = " + (p.T - zd), g.ll + " = " + dec(lo)];
      if (p.askHi) solution.push(g.lh + " = " + dec(lo) + " + " + zd + " = " + dec(hi));
      solution.push("There are " + dec(ans) + " " + asked + " in " + g.the + ".");
      return {
        valid: isInt(per) && isInt(lo) && isInt(loPer) && pos(loPer),
        stem: "There are " + p.T + " " + g.people + " in " + g.where + " consisting of " + p.z + " " + g.parts + ". Each " + g.part + " has the same number of " + g.people +
          ". In each " + g.part + ", there are " + p.d + " more " + g.hi + " than " + g.lo + ". Find the number of " + asked + " in " + g.the + "." +
          qdef("Let " + g.ll + " and " + g.lh + " be the numbers of " + g.lo + " and " + g.hi + " in " + g.the + "."),
        ask: "the number of " + asked + " in " + g.the, unit: "", answer: ans, answers: [dec(ans)],
        vars: [g.ll, g.lh], vals: vals,
        steps: [
          { c: "There are " + p.T + " " + g.people + " in " + g.where, e: E("sum", { a: g.ll, b: g.lh, k: p.T }),
            w: [[E("sum", { a: g.ll, b: g.lh, k: Q(p.T, p.z), kt: p.T + " ÷ " + p.z }), "each"]] },
          { c: "In each " + g.part + ", there are " + p.d + " more " + g.hi + " than " + g.lo, e: E("more", { a: g.lh, b: g.ll, d: p.d, z: p.z }) }],
        solution: solution,
        faster: "Work in one " + g.part + ": " + p.T + " ÷ " + p.z + " = " + per + " " + g.people + ". In one " + g.part + ", the number of " + asked + " is (" + per + (p.askHi ? " + " : " − ") + p.d + ") ÷ 2 = " +
          dec(p.askHi ? hiPer : loPer) + ". In " + g.the + ": " + p.z + " × " + dec(p.askHi ? hiPer : loPer) + " = " + dec(ans) + ".",
        traps: [{ v: p.askHi ? lo : hi, t: "which" }, { v: Q(p.T + (p.askHi ? p.d : -p.d), 2), t: "each" }, { v: p.askHi ? hiPer : loPer, t: "each" }]
      };
    },
    random: function () {
      var z = ri(3, 9), lo0 = ri(4, 30), d = ri(1, 9);
      return { g: pick(ZONES), T: z * (2 * lo0 + d), z: z, d: d, askHi: Math.random() < 0.3 };
    }
  };

  var SHOP = [
    { a: "pear", as: "pears", la: "P", b: "orange", bs: "oranges", lb: "R" },
    { a: "pen", as: "pens", la: "P", b: "notebook", bs: "notebooks", lb: "N" },
    { a: "cake", as: "cakes", la: "C", b: "sandwich", bs: "sandwiches", lb: "S" },
    { a: "apple", as: "apples", la: "A", b: "banana", bs: "bananas", lb: "B" },
    { a: "cup of tea", as: "cups of tea", la: "T", b: "bun", bs: "buns", lb: "B" }
  ];
  function linText(a, X, b, Y, c) {   // aX + bY = c with any signs
    var t = (a === 1 ? "" : a === -1 ? "−" : (a < 0 ? "−" + -a : String(a))) + X;
    if (b) t += (b < 0 ? " − " : " + ") + (Math.abs(b) === 1 ? "" : Math.abs(b)) + Y;
    return t + " = " + (c < 0 ? "−" + -c : c);
  }
  // elimination for two price totals: find X (the letter asked), getting rid of Y
  function elim(e1, e2, X, Y) {   // e: [coefficient of X, coefficient of Y, total]
    var L = lcm(e1[1], e2[1]), m1 = L / e1[1], m2 = L / e2[1], lines = [];
    var A1 = m1 * e1[0], C1 = m1 * e1[2], A2 = m2 * e2[0], C2 = m2 * e2[2];
    if (m1 !== 1) lines.push("Multiply the first equation by " + m1 + ": " + linText(A1, X, L, Y, C1) + ".");
    if (m2 !== 1) lines.push("Multiply the second equation by " + m2 + ": " + linText(A2, X, L, Y, C2) + ".");
    var d = A1 - A2, c = C1 - C2, which = "Subtract the second from the first";
    if (d < 0) { d = -d; c = -c; which = "Subtract the first from the second"; }
    if (m1 === 1 && m2 !== 1) which = d === A1 - A2 ? "Subtract the new second equation from the first" : "Subtract the first from the new second equation";
    if (m2 === 1 && m1 !== 1) which = d === A1 - A2 ? "Subtract the second from the new first equation" : "Subtract the new first equation from the second";
    lines.push(which + ": " + linText(d, X, 0, Y, c) + ".");
    if (d !== 1) lines.push(X + " = " + dec(Q(c, d)));
    return { lines: lines, d: d, c: c };
  }

  // 2013 Q4: two price totals
  FORMS.TWO_PRICE = {
    family: "total", kind: "rates", paper: "2013 Q4",
    build: function (p) {
      var g = p.g, det = p.p1 * p.q2 - p.p2 * p.q1, vals = {};
      var A = det ? Q(p.k1 * p.q2 - p.k2 * p.q1, det) : Q(0), B = det ? Q(p.p1 * p.k2 - p.p2 * p.k1, det) : Q(0);
      vals[g.la] = A; vals[g.lb] = B;
      var X = p.askA ? g.la : g.lb, Y = p.askA ? g.lb : g.la, item = p.askA ? g.a : g.b, ans = p.askA ? A : B;
      var ok = det !== 0 && isInt(A) && isInt(B) && pos(A) && pos(B) && !eq(A, B);
      var el = ok ? elim(p.askA ? [p.p1, p.q1, p.k1] : [p.q1, p.p1, p.k1], p.askA ? [p.p2, p.q2, p.k2] : [p.q2, p.p2, p.k2], X, Y) : { lines: [] };
      var c1 = "The price of " + p.p1 + " " + g.as + " and " + p.q1 + " " + g.bs + " is $" + p.k1, c2 = "the price of " + p.p2 + " " + g.as + " and " + p.q2 + " " + g.bs + " is $" + p.k2;
      return {
        valid: ok,
        stem: c1 + " while " + c2 + ". Find the price of " + art(item) + " " + item + "." +
          qdef("Let $" + g.la + " and $" + g.lb + " be the prices of " + art(g.a) + " " + g.a + " and " + art(g.b) + " " + g.b + "."),
        ask: "the price of " + art(item) + " " + item, unit: "$", answer: ans, answers: [money(ans)],
        vars: [g.la, g.lb], vals: vals,
        steps: [
          { c: c1, e: E("lin", { p: p.p1, a: g.la, q: p.q1, b: g.lb, k: p.k1, kind: "money" }) },
          { c: c2, e: E("lin", { p: p.p2, a: g.la, q: p.q2, b: g.lb, k: p.k2, kind: "money" }) }],
        solution: [linText(p.p1, g.la, p.q1, g.lb, p.k1), linText(p.p2, g.la, p.q2, g.lb, p.k2)].concat(el.lines,
          ["The price of " + art(item) + " " + item + " is " + money(ans) + "."]),
        faster: null,
        traps: [{ v: p.askA ? B : A, t: "which" }]
      };
    },
    random: function () {
      var A = ri(2, 30), B = ri(2, 30), p1 = ri(2, 9), q1 = ri(2, 9), p2 = ri(2, 9), q2 = ri(2, 9);
      if (A === B || p1 * q2 === p2 * q1 || (p1 === p2 && q1 === q2)) return null;
      var k1 = p1 * A + q1 * B, k2 = p2 * A + q2 * B;
      if (k1 > 400 || k2 > 400) return null;
      return { g: pick(SHOP), p1: p1, q1: q1, k1: k1, p2: p2, q2: q2, k2: k2, askA: Math.random() < 0.6 };
    }
  };

  var TICKETS = [
    { kinds: "admission tickets for a theatre", X: "regular tickets", x1: "a regular ticket", Y: "concessionary tickets", y1: "a concessionary ticket", lx: "R", ly: "C", all: "admission tickets" },
    { kinds: "tickets for a museum", X: "adult tickets", x1: "an adult ticket", Y: "child tickets", y1: "a child ticket", lx: "A", ly: "C", all: "tickets" },
    { kinds: "lunch boxes in a shop", X: "chicken lunch boxes", x1: "a chicken lunch box", Y: "fish lunch boxes", y1: "a fish lunch box", lx: "C", ly: "F", all: "lunch boxes" },
    { kinds: "drinks in a café", X: "hot drinks", x1: "a hot drink", Y: "cold drinks", y1: "a cold drink", lx: "H", ly: "C", all: "drinks" }
  ];

  // 2017 Q4: "k times as many", and the money taken
  FORMS.TIMES_MONEY = {
    family: "total", kind: "rates", paper: "2017 Q4",
    build: function (p) {
      var g = p.g, per = p.k * p.px + p.py, y = Q(p.T, per), x = mul(p.k, y), tot = add(x, y), vals = {};
      vals[g.lx] = x; vals[g.ly] = y;
      return {
        valid: isInt(y) && pos(y),
        stem: "There are only two kinds of " + g.kinds + ": " + g.X + " and " + g.Y + ". The prices of " + g.x1 + " and " + g.y1 + " are $" + p.px + " and $" + p.py + " respectively. " +
          "On a certain day, the number of " + g.X + " sold is " + p.k + " times the number of " + g.Y + " sold and the sum of money for the " + g.all + " sold is $" + p.T +
          ". Find the total number of " + g.all + " sold that day." +
          qdef("Let " + g.lx + " and " + g.ly + " be the numbers of " + g.X + " and " + g.Y + " sold."),
        ask: "the total number of " + g.all + " sold that day", unit: "", answer: tot, answers: [dec(tot)],
        vars: [g.lx, g.ly], vals: vals,
        steps: [
          { c: "the number of " + g.X + " sold is " + p.k + " times the number of " + g.Y + " sold", e: E("times", { a: g.lx, k: p.k, b: g.ly }) },
          { c: "the sum of money for the " + g.all + " sold is $" + p.T, e: E("lin", { p: p.px, a: g.lx, q: p.py, b: g.ly, k: p.T, kind: "money" }) }],
        solution: [g.lx + " = " + p.k + g.ly, p.px + g.lx + " + " + p.py + g.ly + " = " + p.T, p.px + "(" + p.k + g.ly + ") + " + p.py + g.ly + " = " + p.T,
          per + g.ly + " = " + p.T, g.ly + " = " + dec(y) + ", so " + g.lx + " = " + p.k + " × " + dec(y) + " = " + dec(x) + ".",
          "The total is " + dec(x) + " + " + dec(y) + " = " + dec(tot) + "."],
        faster: "Think in groups of " + p.k + " " + g.X + " and 1 of the " + g.Y + ". One group costs " + p.k + " × " + p.px + " + " + p.py + " = $" + per + ". " +
          p.T + " ÷ " + per + " = " + dec(y) + " groups. Each group has " + (p.k + 1) + " " + g.all + ": " + dec(y) + " × " + (p.k + 1) + " = " + dec(tot) + ".",
        traps: [{ v: y, t: "asked" }, { v: x, t: "asked" }]
      };
    },
    random: function () {
      var px = ri(8, 40) * 5, py = ri(4, 30) * 3, k = ri(2, 6), y = ri(12, 150);
      if (py >= px) return null;
      var T = (k * px + py) * y;
      if (T > 99999) return null;
      return { g: pick(TICKETS), px: px, py: py, k: k, T: T };
    }
  };

  var VEHICLES = ["car", "bus", "coach", "van"];

  // 2018 Q9: two speeds, the whole distance and the whole time in minutes
  FORMS.TWO_SPEED = {
    family: "total", kind: "rates", paper: "2018 Q9",
    build: function (p) {
      var v = p.v, num = p.s2 * p.Tm - 60 * p.D, den = p.s2 - p.s1, A = den ? Q(num, den) : Q(0), B = sub(p.Tm, A), ans = p.askA ? A : B;
      var leg = p.askA ? "P to city Q" : "Q to city R";
      var six = 60 * p.D, s2T = p.s2 * p.Tm, sol = [p.s1 + " × A/60 + " + p.s2 + " × B/60 = " + p.D, "A + B = " + p.Tm + ", so B = " + p.Tm + " − A",
        "Multiply the first equation by 60: " + p.s1 + "A + " + p.s2 + "B = " + six, p.s1 + "A + " + p.s2 + "(" + p.Tm + " − A) = " + six,
        p.s1 + "A + " + s2T + " − " + p.s2 + "A = " + six,
        den > 0 ? s2T + " − " + six + " = " + (den === 1 ? "" : den) + "A" : (-den === 1 ? "" : -den) + "A = " + six + " − " + s2T, "A = " + dec(A)];
      if (!p.askA) sol.push("B = " + p.Tm + " − " + dec(A) + " = " + dec(B));
      var hrs = div(ans, 60);
      sol.push("The " + v + " takes " + dec(ans) + " minutes" + (terminates(hrs) ? " (" + dec(hrs) + " hours)" : "") + " from city " + leg + ".");
      return {
        valid: den !== 0 && isInt(A) && pos(A) && pos(B),
        stem: "A " + v + " travels from city P to city Q at an average speed of " + p.s1 + " km/h and then the " + v + " travels from city Q to city R at an average speed of " + p.s2 + " km/h. " +
          "It is given that the " + v + " travels " + p.D + " km in " + p.Tm + " minutes for the whole journey. How long does the " + v + " take to travel from city " + leg + "?" +
          qdef("Let A and B be the times in minutes from city P to Q and from city Q to R."),
        ask: "the time from city " + leg + ", in minutes", unit: "min", answer: ans, answers: [dec(ans) + " minutes"],
        vars: ["A", "B"], vals: { A: A, B: B },
        steps: [
          { c: "the " + v + " travels " + p.D + " km", e: E("lin", { p: p.s1, a: "A", q: p.s2, b: "B", u: 60, k: p.D, kind: "dist" }) },
          { c: "in " + p.Tm + " minutes for the whole journey", e: E("sum", { a: "A", b: "B", k: p.Tm }), w: [[E("sum", { a: "A", b: "B", k: Q(p.Tm, 60), kt: p.Tm + " ÷ 60" }), "unit"]] }],
        solution: sol,
        faster: null,
        traps: [{ v: p.askA ? B : A, t: "which" }, { v: hrs, t: "unit" }]
      };
    },
    random: function () {
      var S = [36, 48, 60, 72, 84, 96, 108, 120], s1 = pick(S), s2 = pick(S), A = ri(4, 40) * 5, B = ri(4, 40) * 5;
      if (s1 === s2) return null;
      var D = (s1 * A + s2 * B) / 60;
      if (D !== Math.floor(D) || D > 600) return null;
      return { v: pick(VEHICLES), s1: s1, s2: s2, D: D, Tm: A + B, askA: Math.random() < 0.6 };
    }
  };

  // 2022 Q2: a sum, and "the product of k and x is y"
  FORMS.SUM_PRODUCT = {
    family: "total", kind: "multiple", paper: "2022 Q2",
    build: function (p) {
      var x = Q(p.S, p.k + 1), y = mul(p.k, x), ans = p.askX ? x : y, sol = ["x + y = " + p.S, p.k + "x = y", "x + " + p.k + "x = " + p.S, (p.k + 1) + "x = " + p.S, "x = " + dec(x)];
      if (!p.askX) sol.push("y = " + p.k + " × " + dec(x) + " = " + dec(y));
      return {
        valid: isInt(x) && pos(x),
        stem: "Let x and y be two numbers. The sum of x and y is " + p.S + " while the product of " + p.k + " and x is y. Find " + (p.askX ? "x" : "y") + ".",
        ask: p.askX ? "x" : "y", unit: "", answer: ans, answers: [dec(ans)],
        vars: ["x", "y"], vals: { x: x, y: y },
        steps: [
          { c: "The sum of x and y is " + p.S, e: E("sum", { a: "x", b: "y", k: p.S }) },
          { c: "the product of " + p.k + " and x is y", e: E("times", { lhs: 1, k: p.k, a: "x", b: "y" }) }],
        solution: sol,
        faster: null,
        traps: [{ v: p.askX ? y : x, t: "which" }]
      };
    },
    random: function () {
      var k = ri(2, 9), x = ri(11, 120);
      if ((k + 1) * x > 999) return null;
      return { S: (k + 1) * x, k: k, askX: Math.random() < 0.6 };
    }
  };

  // 2025 Q3: "the sum of 2m and 3n", and a ratio
  FORMS.SUM_RATIO = {
    family: "total", kind: "ratio", paper: "2025 Q3",
    build: function (p) {
      var per = p.a * p.p + p.b * p.q, k = Q(p.S, per), m = mul(p.p, k), n = mul(p.q, k), ans = p.askN ? n : m, X = p.askN ? "n" : "m";
      return {
        valid: isInt(k) && pos(k) && gcd(p.p, p.q) === 1 && p.p !== p.q,
        stem: "Let m and n be two numbers. The sum of " + p.a + "m and " + p.b + "n is " + p.S + " while the ratio of m to n is " + p.p + " : " + p.q + ". Find " + X + ".",
        ask: X, unit: "", answer: ans, answers: [dec(ans)],
        vars: ["m", "n"], vals: { m: m, n: n },
        steps: [
          { c: "The sum of " + p.a + "m and " + p.b + "n is " + p.S, e: E("lin", { p: p.a, a: "m", q: p.b, b: "n", k: p.S, kind: "sum" }) },
          { c: "the ratio of m to n is " + p.p + " : " + p.q, e: E("ratio", { a: "m", b: "n", p: p.p, q: p.q }) }],
        solution: [p.a + "m + " + p.b + "n = " + p.S, "m : n = " + p.p + " : " + p.q + ", so let m = " + p.p + "k and n = " + p.q + "k.",
          p.a + "(" + p.p + "k) + " + p.b + "(" + p.q + "k) = " + p.S, per + "k = " + p.S, "k = " + dec(k), X + " = " + (p.askN ? p.q : p.p) + " × " + dec(k) + " = " + dec(ans)],
        faster: null,
        traps: [{ v: p.askN ? m : n, t: "which" }, { v: k, t: "asked" }]
      };
    },
    random: function () {
      var a = ri(2, 7), b = ri(2, 7), pp = ri(2, 12), qq = ri(2, 12), k = ri(3, 40);
      if (pp === qq || gcd(pp, qq) !== 1 || a === b) return null;
      var S = (a * pp + b * qq) * k;
      if (S > 9999) return null;
      return { a: a, b: b, S: S, p: pp, q: qq, askN: Math.random() < 0.6 };
    }
  };

  /* ---------- Before and after: something changes ---------- */

  // 2015 Q7: "k times", then one gives some to the other and they have the same number
  FORMS.GIVE_SAME = {
    family: "change", kind: "gives", paper: "2015 Q7",
    build: function (p) {
      var N1 = p.n1[0], N2 = p.n2[0], l1 = N1.charAt(0), l2 = N2.charAt(0), o = p.obj;
      var b = Q(2 * p.g, p.k - 1), a = mul(p.k, b), tot = add(a, b), vals = {};
      vals[l1] = a; vals[l2] = b;
      return {
        valid: p.k > 1 && isInt(b) && pos(b) && l1 !== l2,
        stem: "The number of " + o + " owned by " + N1 + " is " + p.k + " times that owned by " + N2 + ". If " + N1 + " gives " + p.g + " of " + p.n1[1] + " " + o + " to " + N2 +
          ", they will have the same number of " + o + ". Find the total number of " + o + " owned by " + N1 + " and " + N2 + "." +
          qdef("Let " + l1 + " and " + l2 + " be the numbers of " + o + " owned by " + N1 + " and " + N2 + "."),
        ask: "the total number of " + o + " owned by " + N1 + " and " + N2, unit: "", answer: tot, answers: [dec(tot)],
        vars: [l1, l2], vals: vals,
        steps: [
          { c: "The number of " + o + " owned by " + N1 + " is " + p.k + " times that owned by " + N2, e: E("times", { a: l1, k: p.k, b: l2 }) },
          { c: "If " + N1 + " gives " + p.g + " of " + p.n1[1] + " " + o + " to " + N2 + ", they will have the same number of " + o, e: E("times", { a: l1, ao: -p.g, k: 1, b: l2, bo: p.g }) }],
        solution: [l1 + " = " + p.k + l2, l1 + " − " + p.g + " = " + l2 + " + " + p.g, p.k + l2 + " − " + p.g + " = " + l2 + " + " + p.g,
          (p.k - 1 === 1 ? "" : p.k - 1) + l2 + " = " + 2 * p.g, (p.k - 1 === 1 ? "" : l2 + " = " + dec(b) + ", so ") + l1 + " = " + p.k + " × " + dec(b) + " = " + dec(a) + ".",
          "The total is " + dec(a) + " + " + dec(b) + " = " + dec(tot) + "."],
        faster: "After the gift, they have the same number. So before it, " + N1 + " had " + p.g + " + " + p.g + " = " + 2 * p.g + " more than " + N2 + ". " +
          p.k + l2 + " − " + l2 + " = " + 2 * p.g + ", so " + l2 + " = " + dec(b) + ". The total is " + (p.k + 1) + " × " + dec(b) + " = " + dec(tot) + ".",
        traps: [{ v: b, t: "asked" }, { v: a, t: "asked" }]
      };
    },
    random: function () {
      var k = ri(2, 6), g = ri(3, 40);
      if ((2 * g) % (k - 1)) return null;
      var n = twoNames();
      return { n1: n[0], n2: n[1], obj: pick(OBJECTS), k: k, g: g };
    }
  };

  var PAIRS = [
    { p1: "a boy", P1: "the boy", p2: "a girl", P2: "the girl", l1: "B", l2: "G", pr: "his" },
    { p1: "a girl", P1: "the girl", p2: "a boy", P2: "the boy", l1: "G", l2: "B", pr: "her" },
    { p1: "a brother", P1: "the brother", p2: "his sister", P2: "his sister", l1: "B", l2: "S", pr: "his" },
    { p1: "a man", P1: "the man", p2: "a woman", P2: "the woman", l1: "M", l2: "W", pr: "his" }
  ];

  // 2021 Q5: "k1 times", then one gives some to the other and the other has k2 times as many
  FORMS.GIVE_TIMES = {
    family: "change", kind: "gives", paper: "2021 Q5",
    build: function (p) {
      var g = p.g, o = p.obj, kk = p.k1 * p.k2, G = Q(p.n * (1 + p.k2), kk - 1), B = mul(p.k1, G), tot = add(B, G), vals = {};
      vals[g.l1] = B; vals[g.l2] = G;
      var G0 = Q(2 * p.n, kk - 1), traps = [{ v: G, t: "asked" }, { v: B, t: "asked" }];
      if (isInt(G0) && pos(G0)) traps.push({ v: mul(p.k1 + 1, G0), t: "bracket" });
      return {
        valid: kk > 1 && isInt(G) && pos(G) && pos(sub(B, p.n)),
        stem: "The number of " + o + " owned by " + g.p1 + " is " + p.k1 + " times that owned by " + g.p2 + ". If " + g.P1 + " gives " + p.n + " of " + g.pr + " " + o + " to " + g.P2 +
          ", then the number of " + o + " owned by " + g.P2 + " is " + p.k2 + " times that owned by " + g.P1 + ". Find the total number of " + o + " owned by " + g.P1 + " and " + g.P2 + "." +
          qdef("Let " + g.l1 + " and " + g.l2 + " be the numbers of " + o + " owned by " + g.P1 + " and " + g.P2 + "."),
        ask: "the total number of " + o + " owned by " + g.P1 + " and " + g.P2, unit: "", answer: tot, answers: [dec(tot)],
        vars: [g.l1, g.l2], vals: vals,
        steps: [
          { c: "The number of " + o + " owned by " + g.p1 + " is " + p.k1 + " times that owned by " + g.p2, e: E("times", { a: g.l1, k: p.k1, b: g.l2 }) },
          { c: "If " + g.P1 + " gives " + p.n + " of " + g.pr + " " + o + " to " + g.P2 + ", then the number of " + o + " owned by " + g.P2 + " is " + p.k2 + " times that owned by " + g.P1,
            e: E("times", { a: g.l2, ao: p.n, k: p.k2, b: g.l1, bo: -p.n }) }],
        solution: [g.l1 + " = " + p.k1 + g.l2, g.l2 + " + " + p.n + " = " + p.k2 + "(" + g.l1 + " − " + p.n + ")", g.l2 + " + " + p.n + " = " + p.k2 + "(" + p.k1 + g.l2 + " − " + p.n + ")",
          g.l2 + " + " + p.n + " = " + kk + g.l2 + " − " + p.k2 * p.n, (kk - 1 === 1 ? "" : kk - 1) + g.l2 + " = " + (p.n + p.k2 * p.n),
          (kk - 1 === 1 ? "" : g.l2 + " = " + dec(G) + ", so ") + g.l1 + " = " + p.k1 + " × " + dec(G) + " = " + dec(B) + ".", "The total is " + dec(B) + " + " + dec(G) + " = " + dec(tot) + "."],
        faster: null,
        traps: traps
      };
    },
    random: function () {
      var k1 = ri(2, 5), k2 = ri(2, 4), n = ri(4, 40);
      return { g: pick(PAIRS), obj: pick(OBJECTS), k1: k1, k2: k2, n: n };
    }
  };

  var GROUPS = [
    { place: "choir", members: "members", X: "boys", Y: "girls", lx: "B", ly: "G" },
    { place: "chess club", members: "members", X: "boys", Y: "girls", lx: "B", ly: "G" },
    { place: "tour group", members: "people", X: "adults", Y: "children", lx: "A", ly: "C" },
    { place: "drama club", members: "members", X: "girls", Y: "boys", lx: "G", ly: "B" },
    { place: "band", members: "members", X: "boys", Y: "girls", lx: "B", ly: "G" }
  ];

  // Mock 1 Q5: a total, then some leave and some join, and one group is k times the other
  FORMS.LEAVE_JOIN = {
    family: "change", kind: "join", paper: "Mock 1 Q5",
    build: function (p) {
      var g = p.g, x = Q(p.T + p.j + p.k * p.l, p.k + 1), y = sub(p.T, x), ans = p.askX ? x : y, asked = p.askX ? g.X : g.Y, vals = {};
      vals[g.lx] = x; vals[g.ly] = y;
      var kw = p.k === 2 ? "twice" : p.k + " times";
      var sol = [g.lx + " + " + g.ly + " = " + p.T + ", so " + g.ly + " = " + p.T + " − " + g.lx, g.ly + " + " + p.j + " = " + p.k + "(" + g.lx + " − " + p.l + ")",
        p.T + " − " + g.lx + " + " + p.j + " = " + p.k + g.lx + " − " + p.k * p.l, (p.T + p.j + p.k * p.l) + " = " + (p.k + 1) + g.lx, g.lx + " = " + dec(x)];
      if (!p.askX) sol.push(g.ly + " = " + p.T + " − " + dec(x) + " = " + dec(y));
      sol.push("There were " + dec(ans) + " " + asked + " in the " + g.place + " at first.");
      return {
        valid: isInt(x) && pos(sub(x, p.l)) && pos(y),
        stem: "There are " + p.T + " " + g.members + " in a " + g.place + ". If " + p.l + " " + g.X + " leave the " + g.place + " and " + p.j + " " + g.Y + " join the " + g.place +
          ", then the number of " + g.Y + " in the " + g.place + " is " + kw + " the number of " + g.X + " in the " + g.place + ". Find the original number of " + asked + " in the " + g.place + "." +
          qdef("Let " + g.lx + " and " + g.ly + " be the original numbers of " + g.X + " and " + g.Y + " in the " + g.place + "."),
        ask: "the original number of " + asked + " in the " + g.place, unit: "", answer: ans, answers: [dec(ans)],
        vars: [g.lx, g.ly], vals: vals,
        steps: [
          { c: "There are " + p.T + " " + g.members + " in a " + g.place, e: E("sum", { a: g.lx, b: g.ly, k: p.T }),
            w: [[E("sum", { a: g.lx, b: g.ly, k: p.T - p.l + p.j, kt: p.T + " − " + p.l + " + " + p.j }), "early"]] },
          { c: "If " + p.l + " " + g.X + " leave the " + g.place + " and " + p.j + " " + g.Y + " join the " + g.place + ", then the number of " + g.Y + " in the " + g.place + " is " + kw + " the number of " + g.X + " in the " + g.place,
            e: E("times", { a: g.ly, ao: p.j, k: p.k, b: g.lx, bo: -p.l }) }],
        solution: sol,
        faster: null,
        traps: [{ v: p.askX ? y : x, t: "which" }, { v: p.askX ? sub(x, p.l) : add(y, p.j), t: "after" }]
      };
    },
    random: function () {
      var k = pick([2, 2, 3]), l = ri(2, 15), j = ri(2, 15), x = ri(l + 3, 60), y = k * (x - l) - j;
      if (y < 3 || x + y > 200) return null;
      return { g: pick(GROUPS), T: x + y, l: l, j: j, k: k, askX: Math.random() < 0.6 };
    }
  };

  var CROWDS = [
    { place: "playground", X: "adults", Y: "children", lx: "A", ly: "C" },
    { place: "hall", X: "boys", Y: "girls", lx: "B", ly: "G" },
    { place: "swimming pool", X: "adults", Y: "children", lx: "A", ly: "C" },
    { place: "car park", X: "private cars", Y: "vans", lx: "P", ly: "V" }
  ];

  // 2019 Q7: a ratio, then some enter (or leave), then a new ratio
  FORMS.ENTER_RATIO = {
    family: "change", kind: "join", paper: "2019 Q7",
    build: function (p) {
      var g = p.g, s = p.enter ? 1 : -1, xo = s * p.x, yo = s * p.y, verb = p.enter ? "enter" : "leave";
      var kc = p.q2 * p.p1 - p.p2 * p.q1, rc = p.p2 * yo - p.q2 * xo, k = kc ? Q(rc, kc) : Q(0);
      var X = mul(p.p1, k), Y = mul(p.q1, k), ans = p.askX ? X : Y, asked = p.askX ? g.X : g.Y, vals = {};
      vals[g.lx] = X; vals[g.ly] = Y;
      var A1 = p.q2 * p.p1, B1 = p.q2 * xo, A2 = p.p2 * p.q1, B2 = p.p2 * yo;
      function lin1(a, b) { return a + "k " + (b < 0 ? "−" : "+") + " " + Math.abs(b); }
      var kLine = kc > 0 ? kc + "k = " + rc : -kc + "k = " + -rc;
      var c2 = "If " + p.x + " " + g.X + " and " + p.y + " " + g.Y + " " + verb + " the " + g.place + ", then the ratio of the number of " + g.X + " to the number of " + g.Y + " is " + p.p2 + " : " + p.q2;
      return {
        valid: kc !== 0 && isInt(k) && pos(k) && pos(add(X, xo)) && pos(add(Y, yo)) && gcd(p.p1, p.q1) === 1 && gcd(p.p2, p.q2) === 1 && p.p1 !== p.q1 && p.p2 !== p.q2,
        stem: "In a " + g.place + ", the ratio of the number of " + g.X + " to the number of " + g.Y + " is " + p.p1 + " : " + p.q1 + ". " + c2 +
          ". Find the original number of " + asked + " in the " + g.place + "." +
          qdef("Let " + g.lx + " and " + g.ly + " be the original numbers of " + g.X + " and " + g.Y + " in the " + g.place + "."),
        ask: "the original number of " + asked + " in the " + g.place, unit: "", answer: ans, answers: [dec(ans)],
        vars: [g.lx, g.ly], vals: vals,
        steps: [
          { c: "the ratio of the number of " + g.X + " to the number of " + g.Y + " is " + p.p1 + " : " + p.q1, e: E("ratio", { a: g.lx, b: g.ly, p: p.p1, q: p.q1 }) },
          { c: c2, e: E("ratio", { a: g.lx, ao: xo, b: g.ly, bo: yo, p: p.p2, q: p.q2 }) }],
        solution: [g.lx + " : " + g.ly + " = " + p.p1 + " : " + p.q1 + ", so let " + g.lx + " = " + p.p1 + "k and " + g.ly + " = " + p.q1 + "k.",
          "(" + off(g.lx, xo) + ") : (" + off(g.ly, yo) + ") = " + p.p2 + " : " + p.q2,
          "(" + lin1(p.p1, xo) + ") : (" + lin1(p.q1, yo) + ") = " + p.p2 + " : " + p.q2,
          p.q2 + "(" + lin1(p.p1, xo) + ") = " + p.p2 + "(" + lin1(p.q1, yo) + ")",
          lin1(A1, B1) + " = " + lin1(A2, B2), kLine, "k = " + dec(k),
          g[p.askX ? "lx" : "ly"] + " = " + (p.askX ? p.p1 : p.q1) + " × " + dec(k) + " = " + dec(ans),
          "There were " + dec(ans) + " " + asked + " in the " + g.place + " at first."],
        faster: null,
        traps: [{ v: p.askX ? Y : X, t: "which" }, { v: p.askX ? add(X, xo) : add(Y, yo), t: "after" }, { v: k, t: "asked" }]
      };
    },
    random: function () {
      var R = [[2, 1], [3, 1], [3, 2], [4, 3], [5, 2], [5, 3], [5, 4], [7, 3], [7, 4], [7, 5], [8, 7], [9, 4], [13, 6], [1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [5, 7], [6, 7]];
      var r1 = pick(R), r2 = pick(R), k = ri(2, 15), enter = Math.random() < 0.7;
      if (r1[0] * r2[1] === r1[1] * r2[0]) return null;
      // pick the change from the new ratio: (p1 k ± x) : (q1 k ± y) = p2 : q2
      var t = ri(2, 30), X1 = r2[0] * t, Y1 = r2[1] * t, x = X1 - r1[0] * k, y = Y1 - r1[1] * k;
      if (enter ? (x < 2 || y < 2) : (x > -2 || y > -2)) return null;
      if (Math.abs(x) > 60 || Math.abs(y) > 60) return null;
      return { g: pick(CROWDS), p1: r1[0], q1: r1[1], x: Math.abs(x), y: Math.abs(y), enter: enter, p2: r2[0], q2: r2[1], askX: Math.random() < 0.6 };
    }
  };

  /* ---------- The real DSE questions (the paper's own numbers and objects) ---------- */
  var REAL = [
    { label: "2025 Q3", form: "SUM_RATIO", p: { a: 2, b: 3, S: 999, p: 8, q: 7, askN: true }, key: "189" },
    { label: "2022 Q2", form: "SUM_PRODUCT", p: { S: 456, k: 7, askX: true }, key: "57" },
    { label: "2021 Q5", form: "GIVE_TIMES", p: { g: PAIRS[0], obj: "stickers", k1: 3, k2: 2, n: 20 }, key: "48" },
    { label: "2019 Q7", form: "ENTER_RATIO", p: { g: CROWDS[0], p1: 13, q1: 6, x: 9, y: 24, enter: true, p2: 8, q2: 7, askX: true }, key: "39" },
    { label: "2018 Q9", form: "TWO_SPEED", p: { v: "car", s1: 72, s2: 90, D: 210, Tm: 161, askA: true }, key: "105" },
    { label: "2017 Q4", form: "TIMES_MONEY", p: { g: TICKETS[0], px: 126, py: 78, k: 5, T: 50976 }, key: "432" },
    { label: "2015 Q7", form: "GIVE_SAME", p: { n1: ["Ada", "her"], n2: ["Billy", "his"], obj: "apples", k: 4, g: 12 }, key: "40" },
    { label: "2013 Q4", form: "TWO_PRICE", p: { g: SHOP[0], p1: 7, q1: 3, k1: 47, p2: 5, q2: 6, k2: 49, askA: true }, key: "5" },
    { label: "2012 Q5", form: "MORE_EACH", p: { g: ZONES[0], T: 132, z: 6, d: 4, askHi: false }, key: "54" },
    { label: "Mock 1 Q5", form: "LEAVE_JOIN", p: { g: GROUPS[0], T: 50, l: 6, j: 4, k: 2, askX: true }, key: "22" }
  ];

  /* ---------- Sentences: right equation, wrong choices and the fill-in form ---------- */
  function addSteps(item) {
    item.steps = item.steps.map(function (s) {
      var e = s.e, opts = [{ text: eqText(e), ok: true, e: e }], seen = {};
      seen[opts[0].text] = 1;
      (s.w || []).concat(shuffle(wrongEqs(e))).forEach(function (w) {
        if (opts.length >= 4) return;
        var t = eqText(w[0]);
        if (seen[t] || holds(w[0], item.vals)) return;   // never offer a wrong choice that is also true
        seen[t] = 1; opts.push({ text: t, ok: false, trap: w[1], e: w[0] });
      });
      return { c: s.c, e: e, text: opts[0].text, opts: opts, tpl: tplOf(e), at: item.stem.indexOf(s.c) };
    }).sort(function (a, b) { return a.at - b.at; });
    return item;
  }

  function finish(formKey, item, label, real) {
    var f = FORMS[formKey];
    item.form = formKey; item.family = f.family; item.kind = f.kind; item.kindName = KINDS[f.kind];
    item.start = START[f.family]; item.label = label; item.real = !!real;
    addSteps(item);
    // wrong answers that happen to equal the right one (or each other) are dropped
    var seen = [item.answer];
    item.traps = item.traps.filter(function (t) {
      if (!t.v || !isFinite(val(t.v)) || !pos(t.v)) return false;
      for (var i = 0; i < seen.length; i++) if (eq(seen[i], t.v)) return false;
      seen.push(t.v); return true;
    });
    return item;
  }

  function twin(formKey) {
    var f = FORMS[formKey];
    for (var tries = 0; tries < 20000; tries++) {
      var p = f.random();
      if (!p) continue;
      var item = f.build(p);
      if (!item.valid) continue;
      item = finish(formKey, item, "Twin of " + f.paper, false);
      if (!item.steps.every(function (s) { return s.at >= 0 && s.opts.length >= 3; })) continue;
      return item;
    }
    throw new Error("no twin found for " + formKey);
  }

  function real(i) {
    var r = REAL[i];
    return finish(r.form, FORMS[r.form].build(r.p), r.label, true);
  }

  /* ---------- Spot the equation: one sentence, pick the equation ---------- */
  // Each template gives the sentence, its letters, true values, the right equation and three wrong ones (as specs,
  // so each is checked: the right one holds and no wrong one does), and the working shown after a wrong pick.
  function V2(a, av, b, bv) { var o = {}; o[a] = Q(av); o[b] = Q(bv); return o; }
  var SPOT = [
    function () {   // A is k times B
      var n = twoNames(), A = n[0][0].charAt(0), B = n[1][0].charAt(0), o = pick(OBJECTS), k = ri(2, 9), b = ri(3, 30);
      return { s: "The number of " + o + " owned by " + n[0][0] + " is " + k + " times that owned by " + n[1][0] + ".",
        def: "Let " + A + " and " + B + " be the numbers of " + o + " owned by " + n[0][0] + " and " + n[1][0] + ".", vals: V2(A, k * b, B, b),
        e: E("times", { a: A, k: k, b: B }), w: [[E("times", { lhs: 1, a: A, k: k, b: B }), "rev"], [E("times", { a: B, k: k, b: A }), "rev"], [E("more", { a: A, b: B, d: k }), "op"]],
        f: "A is k times B: A = kB", t: A + " is " + k + " times " + B };
    },
    function () {   // A is d more than B
      var c = pick([["girls", "G", "boys", "B", "in a club"], ["adults", "A", "children", "C", "in a park"], ["red cars", "R", "white cars", "W", "in a car park"]]), d = ri(3, 40), b = ri(5, 60);
      return { s: "There are " + d + " more " + c[0] + " than " + c[2] + " " + c[4] + ".",
        def: "Let " + c[1] + " and " + c[3] + " be the numbers of " + c[0] + " and " + c[2] + ".", vals: V2(c[1], b + d, c[3], b),
        e: E("more", { a: c[1], b: c[3], d: d }), w: [[E("more", { a: c[3], b: c[1], d: d }), "rev"], [E("times", { a: c[1], k: d, b: c[3] }), "op"], [E("sum", { a: c[1], b: c[3], k: d }), "op"]],
        f: "A is d more than B: A = B + d", t: c[1] + " is " + d + " more than " + c[3] };
    },
    function () {   // d more in each of z parts
      var g = pick(ZONES), z = ri(3, 9), d = ri(2, 6), b0 = ri(4, 20);
      return { s: "There are " + z + " " + g.parts + ". In each " + g.part + ", there are " + d + " more " + g.hi + " than " + g.lo + ".",
        def: "Let " + g.lh + " and " + g.ll + " be the numbers of " + g.hi + " and " + g.lo + " in all " + z + " " + g.parts + ".", vals: V2(g.lh, z * (b0 + d), g.ll, z * b0),
        e: E("more", { a: g.lh, b: g.ll, d: d, z: z }),
        w: [[E("more", { a: g.lh, b: g.ll, d: d }), "each"], [E("more", { a: g.ll, b: g.lh, d: d, z: z }), "rev"], [E("sum", { a: g.lh, b: g.ll, k: z * d, kt: z + " × " + d }), "op"]],
        f: "A is d more than B in each of z parts: A = B + z × d", t: g.lh + " is " + d + " more than " + g.ll + " in each of " + z + " " + g.parts };
    },
    function () {   // the sum of x and y
      var x = ri(10, 99), y = ri(10, 99);
      return { s: "The sum of x and y is " + (x + y) + ".", def: "Let x and y be two numbers.", vals: V2("x", x, "y", y),
        e: E("sum", { a: "x", b: "y", k: x + y }), w: [[E("diff", { a: "x", b: "y", k: x + y }), "op"], [E("prod", { a: "x", b: "y", k: x + y }), "op"], [E("more", { a: "x", b: "y", d: x + y }), "op"]],
        f: "The sum of A and B is T: A + B = T", t: "x + y is " + (x + y) };
    },
    function () {   // a total of two groups
      var g = pick(ZONES), lo = ri(20, 90), hi = ri(20, 90);
      return { s: "There are " + (lo + hi) + " " + g.people + " in " + g.where + ".", def: "Let " + g.ll + " and " + g.lh + " be the numbers of " + g.lo + " and " + g.hi + " in " + g.the + ".",
        vals: V2(g.ll, lo, g.lh, hi), e: E("sum", { a: g.ll, b: g.lh, k: lo + hi }),
        w: [[E("diff", { a: g.ll, b: g.lh, k: lo + hi }), "op"], [E("more", { a: g.lh, b: g.ll, d: lo + hi }), "op"], [E("prod", { a: g.ll, b: g.lh, k: lo + hi }), "op"]],
        f: "The total of A and B is T: A + B = T", t: g.ll + " and " + g.lh + " make " + (lo + hi) };
    },
    function () {   // the product of k and x is y
      var k = ri(2, 9), x = ri(3, 60);
      return { s: "The product of " + k + " and x is y.", def: "Let x and y be two numbers.", vals: V2("x", x, "y", k * x),
        e: E("times", { lhs: 1, k: k, a: "x", b: "y" }), w: [[E("times", { k: k, a: "x", b: "y" }), "rev"], [E("plus", { k: k, a: "x", b: "y" }), "op"], [E("times", { lhs: 1, k: k, a: "y", b: "x" }), "rev"]],
        f: "The product of k and A is B: kA = B", t: k + " × x is y" };
    },
    function () {   // a price total
      var g = pick(SHOP), p1 = ri(2, 9), q1 = ri(2, 9), A = ri(2, 20), B = ri(2, 20);
      if (p1 === q1) return null;
      var T = p1 * A + q1 * B;
      return { s: "The price of " + p1 + " " + g.as + " and " + q1 + " " + g.bs + " is $" + T + ".",
        def: "Let $" + g.la + " and $" + g.lb + " be the prices of " + art(g.a) + " " + g.a + " and " + art(g.b) + " " + g.b + ".", vals: V2(g.la, A, g.lb, B),
        e: E("lin", { p: p1, a: g.la, q: q1, b: g.lb, k: T, kind: "money" }),
        w: [[E("lin", { p: q1, a: g.la, q: p1, b: g.lb, k: T }), "which"], [E("lin", { p: 1, a: g.la, q: 1, b: g.lb, k: T }), "rate"], [E("lin", { grp: 1, p: p1, a: g.la, q: q1, b: g.lb, k: T }), "op"]],
        f: "money = price × number, for each kind, added", t: p1 + " × $" + g.la + " and " + q1 + " × $" + g.lb + " make $" + T };
    },
    function () {   // money from tickets sold
      var g = pick(TICKETS), px = ri(8, 40) * 5, py = ri(4, 30) * 3, X = ri(10, 90), Y = ri(10, 90);
      if (py >= px) return null;
      var T = px * X + py * Y;
      return { s: "Each of the " + g.X + " costs $" + px + " and each of the " + g.Y + " costs $" + py + ". The sum of money for the " + g.all + " sold is $" + T + ".",
        def: "Let " + g.lx + " and " + g.ly + " be the numbers of " + g.X + " and " + g.Y + " sold.", vals: V2(g.lx, X, g.ly, Y),
        e: E("lin", { p: px, a: g.lx, q: py, b: g.ly, k: T, kind: "money" }),
        w: [[E("lin", { p: py, a: g.lx, q: px, b: g.ly, k: T }), "which"], [E("lin", { p: 1, a: g.lx, q: 1, b: g.ly, k: T }), "rate"], [E("lin", { dv: 1, p: px, a: g.lx, q: py, b: g.ly, k: T }), "rate"]],
        f: "money = price × number, for each kind, added", t: "$" + px + " × " + g.lx + " and $" + py + " × " + g.ly + " make $" + T };
    },
    function () {   // distance from two speeds, times in minutes
      var S = [36, 48, 60, 72, 84, 96, 108, 120], s1 = pick(S), s2 = pick(S), A = ri(4, 40) * 5, B = ri(4, 40) * 5, D = (s1 * A + s2 * B) / 60, v = pick(VEHICLES);
      if (s1 === s2 || D !== Math.floor(D)) return null;
      return { s: "A " + v + " travels from city P to city Q at " + s1 + " km/h and then from city Q to city R at " + s2 + " km/h, " + D + " km in all.",
        def: "Let A and B be the times in minutes from city P to Q and from city Q to R.", vals: V2("A", A, "B", B),
        e: E("lin", { p: s1, a: "A", q: s2, b: "B", u: 60, k: D, kind: "dist" }),
        w: [[E("lin", { p: s1, a: "A", q: s2, b: "B", k: D }), "unit"], [E("lin", { p: s2, a: "A", q: s1, b: "B", u: 60, k: D }), "which"], [E("lin", { dv: 1, p: s1, a: "A", q: s2, b: "B", k: D }), "rate"]],
        f: "distance = speed × time (in hours)", t: "P to Q takes A/60 hours, and Q to R takes B/60 hours" };
    },
    function () {   // a ratio
      var R = pick([[8, 7], [13, 6], [3, 5], [5, 2], [4, 9], [7, 3]]), t = ri(2, 12), c = pick([["m", "n", "Let m and n be two numbers.", "m", "n"], ["A", "C", "Let A be the number of adults and C the number of children.", "the number of adults", "the number of children"]]);
      return { s: "The ratio of " + c[3] + " to " + c[4] + " is " + R[0] + " : " + R[1] + ".", def: c[2], vals: V2(c[0], R[0] * t, c[1], R[1] * t),
        e: E("ratio", { a: c[0], b: c[1], p: R[0], q: R[1] }),
        w: [[E("ratio", { a: c[0], b: c[1], p: R[1], q: R[0] }), "ratio"], [E("cross", { a: c[0], b: c[1], p: R[0], q: R[1] }), "cross"], [E("ratsum", { a: c[0], b: c[1], p: R[0], q: R[1] }), "op"]],
        f: "The ratio of A to B is p : q: A : B = p : q", t: "the ratio of " + c[0] + " to " + c[1] + " is " + R[0] + " : " + R[1] };
    },
    function () {   // gives, then the same number
      var n = twoNames(), A = n[0][0].charAt(0), B = n[1][0].charAt(0), o = pick(OBJECTS), g = ri(3, 30), b = ri(3, 40);
      return { s: "If " + n[0][0] + " gives " + g + " of " + n[0][1] + " " + o + " to " + n[1][0] + ", they will have the same number.",
        def: "Let " + A + " and " + B + " be the numbers of " + o + " owned by " + n[0][0] + " and " + n[1][0] + " at first.", vals: V2(A, b + 2 * g, B, b),
        e: E("times", { a: A, ao: -g, k: 1, b: B, bo: g }),
        w: [[E("times", { a: A, ao: -g, k: 1, b: B }), "one"], [E("times", { a: A, ao: g, k: 1, b: B, bo: -g }), "dir"], [E("times", { a: A, k: 1, b: B }), "after"]],
        f: "A gives d to B: A − d and B + d", t: "after the gift, " + off(A, -g) + " and " + off(B, g) + " are the same" };
    },
    function () {   // gives, then k times
      var g = pick(PAIRS), n = ri(4, 30), k = ri(2, 4), b = ri(n + 2, n + 40), a = k * (b - n) - n;
      if (a < 2) return null;
      return { s: "If " + g.P1 + " gives " + n + " of " + g.pr + " stickers to " + g.P2 + ", then the number of stickers owned by " + g.P2 + " is " + k + " times that owned by " + g.P1 + ".",
        def: "Let " + g.l1 + " and " + g.l2 + " be the numbers of stickers owned by " + g.P1 + " and " + g.P2 + " at first.", vals: V2(g.l1, b, g.l2, a),
        e: E("times", { a: g.l2, ao: n, k: k, b: g.l1, bo: -n }),
        w: [[E("times", { a: g.l2, ao: n, k: k, b: g.l1, bo: -n, nb: 1 }), "bracket"], [E("times", { a: g.l1, ao: -n, k: k, b: g.l2, bo: n }), "rev"], [E("times", { a: g.l2, k: k, b: g.l1 }), "after"]],
        f: "A gives d to B: A − d and B + d", t: "after the gift: " + off(g.l1, -n) + " and " + off(g.l2, n) };
    },
    function () {   // leave and join, then k times
      var c = pick(GROUPS), l = ri(2, 12), j = ri(2, 12), k = pick([2, 3]), x = ri(l + 3, 40), y = k * (x - l) - j, kw = k === 2 ? "twice" : k + " times";
      if (y < 2) return null;
      return { s: "If " + l + " " + c.X + " leave the " + c.place + " and " + j + " " + c.Y + " join the " + c.place + ", then the number of " + c.Y + " is " + kw + " the number of " + c.X + ".",
        def: "Let " + c.lx + " and " + c.ly + " be the numbers of " + c.X + " and " + c.Y + " in the " + c.place + " at first.", vals: V2(c.lx, x, c.ly, y),
        e: E("times", { a: c.ly, ao: j, k: k, b: c.lx, bo: -l }),
        w: [[E("times", { a: c.ly, ao: -j, k: k, b: c.lx, bo: l }), "dir"], [E("times", { a: c.ly, ao: j, k: k, b: c.lx, bo: -l, nb: 1 }), "bracket"], [E("times", { a: c.ly, ao: -l, k: k, b: c.lx, bo: j }), "which"]],
        f: "d leave: A − d. d join: A + d.", t: "after the change: " + off(c.lx, -l) + " and " + off(c.ly, j) };
    },
    function () {   // some enter, then a ratio
      var c = pick(CROWDS), R = pick([[8, 7], [5, 4], [3, 2], [7, 5], [4, 3]]), x = ri(3, 30), y = ri(3, 30), t = ri(6, 20), X = R[0] * t - x, Y = R[1] * t - y;
      if (X < 2 || Y < 2 || x === y) return null;
      return { s: "If " + x + " " + c.X + " and " + y + " " + c.Y + " enter the " + c.place + ", then the ratio of the number of " + c.X + " to the number of " + c.Y + " is " + R[0] + " : " + R[1] + ".",
        def: "Let " + c.lx + " and " + c.ly + " be the numbers of " + c.X + " and " + c.Y + " in the " + c.place + " at first.", vals: V2(c.lx, X, c.ly, Y),
        e: E("ratio", { a: c.lx, ao: x, b: c.ly, bo: y, p: R[0], q: R[1] }),
        w: [[E("ratio", { a: c.lx, ao: y, b: c.ly, bo: x, p: R[0], q: R[1] }), "which"], [E("ratio", { a: c.lx, b: c.ly, p: R[0], q: R[1] }), "after"], [E("ratio", { a: c.lx, ao: -x, b: c.ly, bo: -y, p: R[0], q: R[1] }), "dir"]],
        f: "d enter: A + d", t: "after they enter: " + off(c.lx, x) + " and " + off(c.ly, y) };
    }
  ];

  function ofWhat() {
    for (var tries = 0; tries < 1000; tries++) {
      var t = pick(SPOT)();
      if (!t || !holds(t.e, t.vals)) continue;
      var opts = [{ text: eqText(t.e), ok: true }], seen = {};
      seen[opts[0].text] = 1;
      t.w.forEach(function (w) {
        var x = eqText(w[0]);
        if (seen[x] || holds(w[0], t.vals)) return;
        seen[x] = 1; opts.push({ text: x, ok: false, trap: w[1] });
      });
      if (opts.length !== 4) continue;
      // work: the formula from the universal start, this sentence in short, then the right equation
      return { sentence: t.s, def: t.def, opts: opts, work: [t.f, t.t, opts[0].text], vars: Object.keys(t.vals) };
    }
    throw new Error("no Spot the equation question");
  }

  var api = {
    Q: Q, add: add, sub: sub, mul: mul, div: div, eq: eq, val: val, dec: dec, terminates: terminates, isInt: isInt,
    shuffle: shuffle, pick: pick, FORMS: FORMS, REAL: REAL, TRAPS: TRAPS, KINDS: KINDS, START: START,
    twin: twin, real: real, ofWhat: ofWhat, SPOT_COUNT: SPOT.length,
    eqText: eqText, formulaOf: formulaOf, holds: holds, fillCheck: fillCheck, rightFill: rightFill,
    formKeys: Object.keys(FORMS)
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.WpCore = api;
})(this);
