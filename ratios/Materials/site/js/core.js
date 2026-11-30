/* Ratios trainer: the 10 HKDSE forms, their twins, the universal-start steps and their wrong moves.
   Every question is solved by exact integer/rational arithmetic:
   1. Pairwise ratios first (clear fractions; pa = qb gives a : b = q : p).
   2. Match the shared letter using the LCM to join a : b : c.
   3. Put in k and simplify (substitute pk, qk, rk and cancel k).
   Maths strings use "−" for minus and [[top/bottom]] for a stacked fraction; ‹ › « » ⟪ ⟫ shade parts.
   In prose, `...` marks maths (mt()). Works in the browser (window.RatCore) and in Node (tools/check_core.js). */
(function (root) {
  "use strict";

  /* ---------- Exact rationals ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }
  function gcd3(a, b, c) { return gcd(gcd(a, b), c); }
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
  function eq(a, b) { a = q(a); b = q(b); return a.n === b.n && a.d === b.d; }
  function isInt(a) { return q(a).d === 1; }
  function ns(n) { return n < 0 ? "−" + Math.abs(n) : String(n); }
  function fracShow(a) {
    a = q(a);
    if (isInt(a)) return ns(a.n);
    return (a.n < 0 ? "−" : "") + "[[" + Math.abs(a.n) + "/" + a.d + "]]";
  }
  function plainFrac(a) {
    a = q(a);
    if (isInt(a)) return ns(a.n);
    return (a.n < 0 ? "−" : "") + Math.abs(a.n) + "/" + a.d;
  }
  function terminatingDec(a) {
    a = q(a);
    if (isInt(a) || a.n <= 0) return null;
    var d = a.d, k2 = 0, k5 = 0;
    while (d % 2 === 0) { d /= 2; k2++; }
    while (d % 5 === 0) { d /= 5; k5++; }
    if (d !== 1) return null;
    var m = Math.max(k2, k5);
    if (m > 4) return null;
    var num = a.n;
    for (var i = k2; i < m; i++) num *= 2;
    for (var j = k5; j < m; j++) num *= 5;
    var s = String(num);
    while (s.length <= m) s = "0" + s;
    return s.slice(0, s.length - m) + "." + s.slice(s.length - m);
  }

  /* ---------- Random helpers ---------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  /* ---------- Maths to HTML ---------- */
  var HO = "‹", H1 = "«", H2 = "⟪", H3 = "⟬", HC = "›";
  var HL_CLS = { "‹": "sv", "«": "sv c1", "⟪": "sv c2", "⟬": "sv c3" };
  function stripHl(s) { return String(s).replace(/[‹«⟪⟬›]/g, ""); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function plainM(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (/[A-Za-zαβγ]/.test(c)) out += "<i>" + c + "</i>";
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
  function prose(s) { return String(s).split("<br>").map(mt).join("<br>"); }

  /* ---------- Algebraic formatting helpers ---------- */
  function term(c, v, first) {
    var abs = Math.abs(c), sgn = c < 0 ? (first ? "−" : " − ") : (first ? "" : " + ");
    return sgn + (abs === 1 && v ? "" : String(abs)) + v;
  }
  function lin2(c1, v1, c2, v2) { return term(c1, v1, true) + term(c2, v2, false); }
  function kTerm(c, kVar) { return c === 1 ? kVar : c + kVar; }
  function eqPV(p, u, qv, v) { return (p === 1 ? "" : p) + u + " = " + (qv === 1 ? "" : qv) + v; }
  function rat2Eq(u, v, a, b) { return u + " : " + v + " = " + a + " : " + b; }
  function rat3Eq(u, v, w, a, b, c) { return u + " : " + v + " : " + w + " = " + a + " : " + b + " : " + c; }
  function rat2Val(a, b) { return a + " : " + b; }
  function hlRowsFromStr(str) {
    return String(str).split(", ").map(function (part) {
      var i = part.indexOf(" = ");
      if (i < 0) return ["", "", part];
      return [part.slice(0, i), "=", part.slice(i + 3)];
    });
  }

  /* ---------- Exact input parser for Stage 3 ---------- */
  function parseIntPos(s) {
    s = String(s || "").trim();
    if (!/^[0-9]+$/.test(s)) return null;
    var n = parseInt(s, 10);
    return n > 0 ? n : null;
  }
  function parseValInput(s) {
    s = String(s || "").replace(/−/g, "-").trim();
    if (!s) return null;
    if (/^[0-9]+$/.test(s)) {
      var n = parseInt(s, 10);
      return n > 0 ? { q: Q(n, 1), kind: "int", reduced: true } : null;
    }
    var fm = s.match(/^([0-9]+)\/([0-9]+)$/);
    if (fm) {
      var a = parseInt(fm[1], 10), b = parseInt(fm[2], 10);
      if (b === 0 || a <= 0) return null;
      return { q: Q(a, b), kind: "frac", reduced: b > 1 && gcd(a, b) === 1 };
    }
    var dm = s.match(/^([0-9]+)\.([0-9]+)$/);
    if (dm) {
      var whole = dm[1], frac = dm[2], den = 1;
      for (var i = 0; i < frac.length; i++) den *= 10;
      var num = parseInt(whole + frac, 10);
      return num > 0 ? { q: Q(num, den), kind: "dec", reduced: true } : null;
    }
    return null;
  }

  /* ---------- Option builder ---------- */
  function optsFor(right, wrongs) {
    var seen = {}, opts = [{ ok: true, key: right.key, canon: right.canon, trap: null, html: mh(right.key) }];
    seen[right.key] = 1;
    var good = wrongs.filter(function (w) {
      if (!w || !w.key || !w.canon || seen[w.key]) return false;
      if (w.trap !== "unsimp" && w.canon === right.canon) return false;
      seen[w.key] = 1;
      return true;
    });
    var byTrap = {}, traps = [];
    good.forEach(function (w) { if (!byTrap[w.trap]) { byTrap[w.trap] = []; traps.push(w.trap); } byTrap[w.trap].push(w); });
    var picked = [];
    shuffle(traps).forEach(function (t) { if (picked.length < 3) picked.push(byTrap[t].shift()); });
    var rest = shuffle(good.filter(function (w) { return picked.indexOf(w) < 0; }));
    while (picked.length < 3 && rest.length) picked.push(rest.shift());
    picked.forEach(function (w) {
      opts.push({ ok: false, key: w.key, canon: w.canon, trap: w.trap, html: mh(w.key) });
    });
    return opts;
  }

  function eqCanon(p, qv) { var r = Q(p, qv); return "EQ:" + r.n + "/" + r.d; }
  function r2Canon(a, b) { var r = Q(a, b); return "R2:" + r.n + "/" + r.d; }
  function r3Canon(a, b, c) { var g = gcd3(a, b, c); return "R3:" + (a / g) + ":" + (b / g) + ":" + (c / g); }
  function valCanon(qv) { return "V:" + qv.n + "/" + qv.d; }

  /* ---------- Common step constructors ---------- */
  function makePairRatioStep(u, v, p, qv, extraFrom, extraTo, extraHlFrom, extraHlTo, extraWrongs) {
    // From pu = qv -> u : v = q' : p'
    var g = gcd(p, qv), ur = qv / g, vr = p / g;
    var baseFrom = eqPV(p, u, qv, v);
    var baseTo = rat2Eq(u, v, ur, vr);
    var fromStr = extraFrom ? extraFrom + ", " + baseFrom : baseFrom;
    var toStr = extraTo ? extraTo + ", " + baseTo : baseTo;
    var hlFrom = (extraHlFrom ? extraHlFrom + ", " : "") + H1 + (p === 1 ? "" : p) + HC + u + " = " + H2 + (qv === 1 ? "" : qv) + HC + v;
    var hlTo = (extraHlTo ? extraHlTo + ", " : "") + u + " : " + v + " = " + H2 + ur + HC + " : " + H1 + vr + HC;
    var move = g === 1
      ? "From `" + H1 + (p === 1 ? "" : p) + HC + u + " = " + H2 + (qv === 1 ? "" : qv) + HC + v + "`, swap the numbers:<br>`" + u + " : " + v + " = " + H2 + ur + HC + " : " + H1 + vr + HC + "`."
      : "From `" + H1 + p + HC + u + " = " + H2 + qv + HC + v + "`, swap: `" + u + " : " + v + " = " + H2 + qv + HC + " : " + H1 + p + HC + "`.<br>Divide by `" + g + "`: `" + u + " : " + v + " = " + H2 + ur + HC + " : " + H1 + vr + HC + "`.";
    var wrongs = [];
    if (g > 1) {
      wrongs.push({
        key: extraTo ? extraTo + ", " + rat2Eq(u, v, qv, p) : rat2Eq(u, v, qv, p),
        canon: r2Canon(qv, p),
        trap: "unsimp"
      });
    }
    wrongs.push({
      key: extraTo ? extraTo + ", " + rat2Eq(u, v, vr, ur) : rat2Eq(u, v, vr, ur),
      canon: r2Canon(vr, ur),
      trap: "noswap"
    });
    if (extraWrongs) wrongs = wrongs.concat(extraWrongs);
    // Fallback distinct ratio distractors
    [[ur + 1, vr], [ur, vr + 1], [ur + 2, vr], [qv + p, p]].forEach(function (pr, idx) {
      var k = extraTo ? extraTo + ", " + rat2Eq(u, v, pr[0], pr[1]) : rat2Eq(u, v, pr[0], pr[1]);
      wrongs.push({ key: k, canon: r2Canon(pr[0], pr[1]), trap: idx % 2 ? "sign" : "cross" });
    });
    return {
      kind: "pair",
      from: fromStr,
      to: toStr,
      hlFrom: hlFrom,
      hlTo: hlTo,
      hlRows: hlRowsFromStr(hlFrom).concat(hlRowsFromStr(hlTo)),
      show: "From the relation" + "<span class=\"qdisp\">" + mh(baseFrom) + (extraFrom ? "<br>" + mh(extraFrom) : "") + "</span>",
      prompt: extraTo ? "Write both pairwise ratios:" : "Write the pairwise ratio:",
      move: move,
      how: "Write the pairwise ratio:",
      rightVal: [ur, vr],
      opts: optsFor({ key: toStr, canon: (extraTo ? extraTo + "|" : "") + r2Canon(ur, vr) }, wrongs)
    };
  }

  function makeLcmStep(L1, L2, L3, r1a, r1b, r2a, r2b, sharedPos, vals3) {
    // r1 is L1 : shared = r1a : r1b (or shared : L2), r2 is L2 : shared = r2a : r2b (or shared : L3)
    // Standardize: pass exact strings & numbers for clarity!
    // sharedPos: "first" (shared = L1), "mid" (shared = L2), "last" (shared = L3)
    var A = vals3[0], B = vals3[1], C = vals3[2];
    var f1, f2, hf1, hf2, sNum1, sNum2, sLcm, ht, other1, other2;
    if (sharedPos === "first") {
      // L1:L2 = r1a:r1b, L1:L3 = r2a:r2b; L1=A, L2=B, L3=C
      f1 = rat2Eq(L1, L2, r1a, r1b); f2 = rat2Eq(L1, L3, r2a, r2b);
      hf1 = L1 + " : " + L2 + " = " + HO + r1a + HC + " : " + H1 + r1b + HC;
      hf2 = L1 + " : " + L3 + " = " + HO + r2a + HC + " : " + H2 + r2b + HC;
      sNum1 = r1a; sNum2 = r2a; sLcm = A;
      ht = L1 + " : " + L2 + " : " + L3 + " = " + HO + A + HC + " : " + H1 + B + HC + " : " + H2 + C + HC;
      other1 = L2; other2 = L3;
    } else {
      // sharedPos === "last": L1:L3 = r1a:r1b, L2:L3 = r2a:r2b; L1=A, L2=B, L3=C
      f1 = rat2Eq(L1, L3, r1a, r1b); f2 = rat2Eq(L2, L3, r2a, r2b);
      hf1 = L1 + " : " + L3 + " = " + H1 + r1a + HC + " : " + HO + r1b + HC;
      hf2 = L2 + " : " + L3 + " = " + H2 + r2a + HC + " : " + HO + r2b + HC;
      sNum1 = r1b; sNum2 = r2b; sLcm = C;
      ht = L1 + " : " + L2 + " : " + L3 + " = " + H1 + A + HC + " : " + H2 + B + HC + " : " + HO + C + HC;
      other1 = L1; other2 = L2;
    }
    var sharedL = sharedPos === "first" ? L1 : L3;
    var toStr = rat3Eq(L1, L2, L3, A, B, C);
    var wrongs = [];
    if (sharedPos === "first") {
      wrongs.push({ key: rat3Eq(L1, L2, L3, sLcm, r1b, r2b), canon: r3Canon(sLcm, r1b, r2b), trap: "nolcm" });
      wrongs.push({ key: rat3Eq(L1, L2, L3, A, C, B), canon: r3Canon(A, C, B), trap: "wrongcol" });
      wrongs.push({ key: rat3Eq(L1, L2, L3, r1a, r1b, r2b), canon: r3Canon(r1a, r1b, r2b), trap: "nolcm" });
      if (A !== r1a) wrongs.push({ key: rat3Eq(L1, L2, L3, A, r1b, C), canon: r3Canon(A, r1b, C), trap: "nolcm" });
      if (A !== r2a) wrongs.push({ key: rat3Eq(L1, L2, L3, A, B, r2b), canon: r3Canon(A, B, r2b), trap: "nolcm" });
      wrongs.push({ key: rat3Eq(L1, L2, L3, B, A, C), canon: r3Canon(B, A, C), trap: "wrongcol" });
    } else {
      wrongs.push({ key: rat3Eq(L1, L2, L3, r1a, r2a, sLcm), canon: r3Canon(r1a, r2a, sLcm), trap: "nolcm" });
      wrongs.push({ key: rat3Eq(L1, L2, L3, B, A, C), canon: r3Canon(B, A, C), trap: "wrongcol" });
      wrongs.push({ key: rat3Eq(L1, L2, L3, r1a, r2a, r1b), canon: r3Canon(r1a, r2a, r1b), trap: "nolcm" });
      wrongs.push({ key: rat3Eq(L1, L2, L3, A, r2a, C), canon: r3Canon(A, r2a, C), trap: "nolcm" });
      wrongs.push({ key: rat3Eq(L1, L2, L3, A, C, B), canon: r3Canon(A, C, B), trap: "wrongcol" });
    }
    var hlFrom = hf1 + ", " + hf2;
    var hlRows = [
      [sharedPos === "first" ? L1 + " : " + L2 : L1 + " : " + L3, "=", sharedPos === "first" ? H1 + (A === r1a ? r1a : A) : H1 + A]
    ];
    // Show clean aligned rows in hlRows: original ratios -> scaled ratios -> joined
    var scaled1 = sharedPos === "first"
      ? [L1 + " : " + L2, "=", HO + A + HC + " : " + H1 + B + HC]
      : [L1 + " : " + L3, "=", H1 + A + HC + " : " + HO + C + HC];
    var scaled2 = sharedPos === "first"
      ? [L1 + " : " + L3, "=", HO + A + HC + " : " + H2 + C + HC]
      : [L2 + " : " + L3, "=", H2 + B + HC + " : " + HO + C + HC];
    var hlRowsFull = [
      [sharedPos === "first" ? L1 + " : " + L2 : L1 + " : " + L3, "=", sharedPos === "first" ? HO + r1a + HC + " : " + H1 + r1b + HC : H1 + r1a + HC + " : " + HO + r1b + HC],
      [sharedPos === "first" ? L1 + " : " + L3 : L2 + " : " + L3, "=", sharedPos === "first" ? HO + r2a + HC + " : " + H2 + r2b + HC : H2 + r2a + HC + " : " + HO + r2b + HC]
    ];
    if (A !== r1a || (sharedPos === "first" ? B !== r1b : C !== r1b)) hlRowsFull.push(scaled1);
    if (sharedPos === "first" ? (A !== r2a || C !== r2b) : (B !== r2a || C !== r2b)) hlRowsFull.push(scaled2);
    hlRowsFull.push([L1 + " : " + L2 + " : " + L3, "=", sharedPos === "first" ? HO + A + HC + " : " + H1 + B + HC + " : " + H2 + C + HC : H1 + A + HC + " : " + H2 + B + HC + " : " + HO + C + HC]);

    var move = "Shared `" + sharedL + "`: LCM of `" + HO + sNum1 + HC + "` and `" + HO + sNum2 + HC + "` is `" + HO + sLcm + HC + "`.<br>" +
      "Scale `" + other1 + "` and `" + other2 + "` to join: `" + ht + "`.";
    return {
      kind: "lcm",
      from: f1 + ", " + f2,
      to: toStr,
      hlFrom: hlFrom,
      hlTo: ht,
      hlRows: hlRowsFull,
      show: "Match the shared letter `" + sharedL + "`:" + "<span class=\"qdisp\">" + mh(f1) + "<br>" + mh(f2) + "</span>",
      prompt: "What is `" + L1 + " : " + L2 + " : " + L3 + "`?",
      move: move,
      how: "Match `" + sharedL + "` (LCM is " + sLcm + "):",
      rightVal: vals3,
      opts: optsFor({ key: toStr, canon: r3Canon(A, B, C) }, wrongs)
    };
  }

  function subExprStr(coeffs, vars, hlCols) {
    // coeffs: [c0, c1], vars: [v0, v1], hlCols: [H1, H2]
    function one(c, v, col, first) {
      var sgn = first ? "" : " + ";
      var abs = Math.abs(c);
      var k = col ? col + v + HC : v;
      return sgn + (abs === 1 ? "" : abs) + k;
    }
    return one(coeffs[0], vars[0], hlCols[0], true) + one(coeffs[1], vars[1], hlCols[1], false);
  }

  function makeSubFracStep(letters, vals, hlCols, numSpec, denSpec) {
    // letters: [a,b] or [a,b,c], vals: [A,B] or [A,B,C], hlCols: [H1,H2] or [H1,H2,H3]
    // numSpec: { idx: [i0, i1], c: [c0, c1] }, denSpec: { idx: [j0, j1], c: [d0, d1] }
    var topStr = subExprStr(numSpec.c, [letters[numSpec.idx[0]], letters[numSpec.idx[1]]], ["", ""]);
    var botStr = subExprStr(denSpec.c, [letters[denSpec.idx[0]], letters[denSpec.idx[1]]], ["", ""]);
    var targetStr = "[[" + topStr + "/" + botStr + "]]";

    var hlTop = subExprStr(numSpec.c, [letters[numSpec.idx[0]], letters[numSpec.idx[1]]], [hlCols[numSpec.idx[0]], hlCols[numSpec.idx[1]]]);
    var hlBot = subExprStr(denSpec.c, [letters[denSpec.idx[0]], letters[denSpec.idx[1]]], [hlCols[denSpec.idx[0]], hlCols[denSpec.idx[1]]]);
    var hlFrom = "[[" + hlTop + "/" + hlBot + "]]";

    function kSubPart(c, vVal, col, first) {
      var sgn = first ? "" : " + ";
      var kt = col + kTerm(vVal, "k") + HC;
      return sgn + (c === 1 ? kt : c + "(" + kt + ")");
    }
    var subTop = kSubPart(numSpec.c[0], vals[numSpec.idx[0]], hlCols[numSpec.idx[0]], true) +
      kSubPart(numSpec.c[1], vals[numSpec.idx[1]], hlCols[numSpec.idx[1]], false);
    var subBot = kSubPart(denSpec.c[0], vals[denSpec.idx[0]], hlCols[denSpec.idx[0]], true) +
      kSubPart(denSpec.c[1], vals[denSpec.idx[1]], hlCols[denSpec.idx[1]], false);
    var subFrac = "[[" + subTop + "/" + subBot + "]]";

    var nVal = numSpec.c[0] * vals[numSpec.idx[0]] + numSpec.c[1] * vals[numSpec.idx[1]];
    var dVal = denSpec.c[0] * vals[denSpec.idx[0]] + denSpec.c[1] * vals[denSpec.idx[1]];
    var ansQ = Q(nVal, dVal);
    var toStr = fracShow(ansQ);
    var hlTo = HO + toStr + HC;
    var midK = "[[" + nVal + "k/" + dVal + "k]]";
    var ratioDisp = letters.join(" : ") + " = " + vals.join(" : ");
    var kList = letters.map(function (L, idx) { return "`" + hlCols[idx] + L + " = " + kTerm(vals[idx], "k") + HC + "`"; }).join(", ");
    var move = "Put " + kList + ":<br>" +
      "`" + subFrac + " = " + midK + " = " + hlTo + "`.";

    var wrongs = [];
    if (gcd(nVal, dVal) > 1) {
      wrongs.push({ key: "[[" + nVal + "/" + dVal + "]]", canon: valCanon(ansQ), trap: "unsimp" });
    }
    // Swapping variables in substitution
    var perms = letters.length === 2
      ? [[vals[1], vals[0]]]
      : [[vals[1], vals[0], vals[2]], [vals[0], vals[2], vals[1]], [vals[2], vals[1], vals[0]], [vals[1], vals[2], vals[0]]];
    perms.forEach(function (pv) {
      var wn = numSpec.c[0] * pv[numSpec.idx[0]] + numSpec.c[1] * pv[numSpec.idx[1]];
      var wd = denSpec.c[0] * pv[denSpec.idx[0]] + denSpec.c[1] * pv[denSpec.idx[1]];
      var wq = Q(wn, wd);
      wrongs.push({ key: fracShow(wq), canon: valCanon(wq), trap: "subswap" });
    });
    // Flipped fraction or off-by-1 arithmetic slips
    wrongs.push({ key: fracShow(Q(dVal, nVal)), canon: valCanon(Q(dVal, nVal)), trap: "noswap" });
    [[nVal + 2, dVal], [nVal, dVal + 2], [nVal + 1, dVal + 1]].forEach(function (pr) {
      var wq = Q(pr[0], pr[1]);
      wrongs.push({ key: fracShow(wq), canon: valCanon(wq), trap: "subswap" });
    });

    var hlRows = [
      [hlFrom, "=", subFrac],
      ["", "=", midK],
      ["", "=", hlTo]
    ];
    return {
      kind: "sub",
      from: targetStr,
      to: toStr,
      hlFrom: hlFrom,
      hlTo: hlTo,
      hlRows: hlRows,
      targetStr: targetStr,
      subFracPlain: stripHl(subFrac),
      midK: midK,
      ansQ: ansQ,
      show: "Given `" + ratioDisp + "`, find" + "<span class=\"qdisp\">" + mh(targetStr) + "</span>",
      prompt: "Substitute `k` and simplify:",
      move: move,
      how: "Put " + letters.map(function (L, i) { return L + " = " + kTerm(vals[i], "k"); }).join(", ") + ":",
      opts: optsFor({ key: toStr, canon: valCanon(ansQ) }, wrongs)
    };
  }

  /* ---------- Build each of the 10 forms ---------- */
  function runForm(key, sp) {
    var steps = [], stem, answerText, solution = [], calc = [], other = [], rows = [], qCheck, ansCheck, letterList;

    if (key === "2026") {
      // Mixture: c1*u + c2*v = cm*(u + v)
      var U = sp.U, V = sp.V, u = sp.u, v = sp.v, c1 = sp.c1, c2 = sp.c2, cm = sp.cm;
      letterList = [u, v];
      var p = cm - c1, qv = c2 - cm, g = gcd(p, qv), rU = qv / g, rV = p / g;
      stem = prose("The costs of rice of brand `" + U + "` and rice of brand `" + V + "`<br>" +
        "are $" + c1 + "/kg and $" + c2 + "/kg respectively.<br>" +
        "If `" + u + "` kg of rice of brand `" + U + "` and `" + v + "` kg of rice of brand `" + V + "` are mixed<br>" +
        "so that the cost of the mixture is $" + cm + "/kg, find `" + u + " : " + v + "`.");

      var eq0 = lin2(c1, u, c2, v) + " = " + cm + "(" + u + " + " + v + ")";
      var eq1 = eqPV(p, u, qv, v);
      var hlF1 = H1 + c1 + u + HC + " + " + H2 + c2 + v + HC + " = " + cm + "(" + H1 + u + HC + " + " + H2 + v + HC + ")";
      var hlT1 = H1 + (p === 1 ? "" : p) + u + HC + " = " + H2 + (qv === 1 ? "" : qv) + v + HC;
      var w1 = [
        { key: eqPV(p, u, c2 + cm, v), canon: eqCanon(p, c2 + cm), trap: "mixdiff" },
        { key: eqPV(c1 + cm, u, qv, v), canon: eqCanon(c1 + cm, qv), trap: "sign" },
        { key: eqPV(qv, u, p, v), canon: eqCanon(qv, p), trap: "noswap" },
        { key: eqPV(p, u, c2 - 1, v), canon: eqCanon(p, c2 - 1), trap: "cross" }
      ];
      steps.push({
        kind: "pair",
        from: eq0,
        to: eq1,
        hlFrom: hlF1,
        hlTo: hlT1,
        hlRows: hlRowsFromStr(hlF1).concat([[H1 + c1 + u + HC + " + " + H2 + c2 + v + HC, "=", H1 + cm + u + HC + " + " + H2 + cm + v + HC]], hlRowsFromStr(hlT1)),
        show: "From the mixture equation<span class=\"qdisp\">" + mh(eq0) + "</span>",
        prompt: "Expand and collect like terms:",
        move: "Expand: `" + H1 + c1 + u + HC + " + " + H2 + c2 + v + HC + " = " + H1 + cm + u + HC + " + " + H2 + cm + v + HC + "`.<br>" +
          "Collect: `" + hlT1 + "`.",
        how: "Total cost = mixture cost:",
        opts: optsFor({ key: eq1, canon: eqCanon(p, qv) }, w1)
      });

      var gPrice = gcd(c1, c2);
      var st2 = makePairRatioStep(u, v, p, qv, null, null, null, null, [
        { key: rat2Eq(u, v, c1 / gPrice, c2 / gPrice), canon: r2Canon(c1 / gPrice, c2 / gPrice), trap: "mixdiff" },
        { key: rat2Eq(u, v, c2 / gPrice, c1 / gPrice), canon: r2Canon(c2 / gPrice, c1 / gPrice), trap: "mixdiff" }
      ]);
      steps.push(st2);

      answerText = "`" + rat2Eq(u, v, rU, rV) + "`";
      solution = [{
        eqs: [
          { how: "1. Total cost = mixture cost:" },
          [H1 + c1 + u + HC + " + " + H2 + c2 + v + HC, "=", cm + "(" + H1 + u + HC + " + " + H2 + v + HC + ")"],
          ["", "=", H1 + cm + u + HC + " + " + H2 + cm + v + HC],
          [H1 + (p === 1 ? "" : p) + u + HC, "=", H2 + (qv === 1 ? "" : qv) + v + HC],
          { how: "2. Pairwise ratio (lowest terms):" },
          [u + " : " + v, "=", H2 + rU + HC + " : " + H1 + rV + HC]
        ]
      }];
      rows = [
        { t: "eq", label: "Expand and collect like terms", vars: [u, v], ans: [p, qv] },
        { t: "rat2", label: "Pairwise ratio (lowest terms)", lhs: u + " : " + v, ans: [rU, rV] }
      ];
      var mulC = (rU === 1 || rV === 1) ? 2 : 1;
      var xV = rU * mulC, yV = rV * mulC;
      var lhsC = c1 * xV + c2 * yV;
      calc = [
        "Put `A = " + xV + "`, `B = " + yV + "` for `" + u + "`, `" + v + "`.",
        "`" + c1 + "A + " + c2 + "B = " + lhsC + "` and `" + cm + "(A + B) = " + lhsC + "`.",
        "And `A ÷ B = " + plainFrac(Q(xV, yV)) + "`, matching `" + rU + " ÷ " + rV + "`."
      ];
      ansCheck = { kind: "rat2", vals: [rU, rV] };
      qCheck = function (vals) { return c1 * vals[0] + c2 * vals[1] === cm * (vals[0] + vals[1]); };
    }

    else if (key === "2016") {
      // (a*y - b*x) : (c*x + d*y) = p : q -> x : y
      var u = sp.u, v = sp.v, a = sp.a, b = sp.b, c = sp.c, d = sp.d, p = sp.p, qv = sp.q;
      letterList = [u, v];
      var Xc = qv * b + p * c, Yc = qv * a - p * d;
      var g = gcd(Xc, Yc), rU = Yc / g, rV = Xc / g;
      stem = prose("If `" + u + "` and `" + v + "` are non-zero numbers such that<br>" +
        "`(" + lin2(a, v, -b, u) + ") : (" + lin2(c, u, d, v) + ") = " + p + " : " + qv + "`, find `" + u + " : " + v + "`.");

      var eq0 = "(" + lin2(a, v, -b, u) + ") : (" + lin2(c, u, d, v) + ") = " + p + " : " + qv;
      var eq1 = eqPV(Xc, u, Yc, v);
      var hlF1 = "(" + H2 + term(a, v, true) + HC + H1 + term(-b, u, false) + HC + ") : (" + H1 + term(c, u, true) + HC + H2 + term(d, v, false) + HC + ") = " + p + " : " + qv;
      var hlT1 = H1 + (Xc === 1 ? "" : Xc) + u + HC + " = " + H2 + (Yc === 1 ? "" : Yc) + v + HC;
      var crX = p * b + qv * c, crY = Math.abs(p * a - qv * d) || (p * a + qv * d);
      var w1 = [
        { key: eqPV(crX, u, crY, v), canon: eqCanon(crX, crY), trap: "cross" },
        { key: eqPV(Math.abs(qv * b - p * c) || Xc + 2, u, Yc, v), canon: eqCanon(Math.abs(qv * b - p * c) || Xc + 2, Yc), trap: "sign" },
        { key: eqPV(Xc, u, qv * a + p * d, v), canon: eqCanon(Xc, qv * a + p * d), trap: "sign" },
        { key: eqPV(Yc, u, Xc, v), canon: eqCanon(Yc, Xc), trap: "noswap" }
      ];
      steps.push({
        kind: "pair",
        from: eq0,
        to: eq1,
        hlFrom: hlF1,
        hlTo: hlT1,
        hlRows: [
          [H2 + term(a * qv, v, true) + HC + H1 + term(-b * qv, u, false) + HC, "=", H1 + term(c * p, u, true) + HC + H2 + term(d * p, v, false) + HC],
          [H1 + (Xc === 1 ? "" : Xc) + u + HC, "=", H2 + (Yc === 1 ? "" : Yc) + v + HC]
        ],
        show: "Cross-multiply the ratio<span class=\"qdisp\">" + mh(eq0) + "</span>",
        prompt: "Expand and collect like terms:",
        move: "Cross-multiply: `" + qv + "(" + lin2(a, v, -b, u) + ") = " + p + "(" + lin2(c, u, d, v) + ")`.<br>" +
          "Collect: `" + hlT1 + "`.",
        how: "Cross-multiply and collect:",
        opts: optsFor({ key: eq1, canon: eqCanon(Xc, Yc) }, w1)
      });

      var crStep = [{ key: rat2Eq(u, v, crY, crX), canon: r2Canon(crY, crX), trap: "cross" }];
      steps.push(makePairRatioStep(u, v, Xc, Yc, null, null, null, null, crStep));

      answerText = "`" + rat2Eq(u, v, rU, rV) + "`";
      solution = [{
        eqs: [
          { how: "1. Cross-multiply and collect:" },
          [qv + "(" + lin2(a, v, -b, u) + ")", "=", p + "(" + lin2(c, u, d, v) + ")"],
          [lin2(a * qv, v, -b * qv, u), "=", lin2(c * p, u, d * p, v)],
          [H1 + (Xc === 1 ? "" : Xc) + u + HC, "=", H2 + (Yc === 1 ? "" : Yc) + v + HC],
          { how: "2. Pairwise ratio:" },
          [u + " : " + v, "=", H2 + rU + HC + " : " + H1 + rV + HC]
        ]
      }];
      rows = [
        { t: "eq", label: "Cross-multiply and collect", vars: [u, v], ans: [Xc, Yc] },
        { t: "rat2", label: "Pairwise ratio", lhs: u + " : " + v, ans: [rU, rV] }
      ];
      var mulC = (rU === 1 || rV === 1) ? 2 : 1;
      var xV = rU * mulC, yV = rV * mulC;
      var numV = a * yV - b * xV, denV = c * xV + d * yV;
      calc = [
        "Put `A = " + xV + "`, `B = " + yV + "` for `" + u + "`, `" + v + "`.",
        "`(" + lin2(a, "B", -b, "A") + ") ÷ (" + lin2(c, "A", d, "B") + ") = " + plainFrac(Q(numV, denV)) + "`,",
        "matching `" + p + " ÷ " + qv + "`."
      ];
      ansCheck = { kind: "rat2", vals: [rU, rV] };
      qCheck = function (vals) {
        var n0 = a * vals[1] - b * vals[0], d0 = c * vals[0] + d * vals[1];
        return d0 !== 0 && n0 * qv === p * d0;
      };
    }

    else if (key === "2012") {
      // (a*u + b*v)/(c*v - d*u) = m -> u : v
      var u = sp.u, v = sp.v, a = sp.a, b = sp.b, c = sp.c, d = sp.d, m = sp.m;
      letterList = [u, v];
      var Xc = a + m * d, Yc = m * c - b;
      var g = gcd(Xc, Yc), rU = Yc / g, rV = Xc / g;
      stem = prose("If `" + u + "` and `" + v + "` are non-zero numbers such that<br>" +
        "`[[" + lin2(a, u, b, v) + "/" + lin2(c, v, -d, u) + "]] = " + m + "`, find `" + u + " : " + v + "`.");

      var eq0 = "[[" + lin2(a, u, b, v) + "/" + lin2(c, v, -d, u) + "]] = " + m;
      var eq1 = eqPV(Xc, u, Yc, v);
      var hlF1 = "[[" + H1 + term(a, u, true) + HC + H2 + term(b, v, false) + HC + "/" + H2 + term(c, v, true) + HC + H1 + term(-d, u, false) + HC + "]] = " + m;
      var hlT1 = H1 + Xc + u + HC + " = " + H2 + Yc + v + HC;
      var w1 = [
        { key: eqPV(Math.abs(m * d - a) || Xc + 3, u, Yc, v), canon: eqCanon(Math.abs(m * d - a) || Xc + 3, Yc), trap: "sign" },
        { key: eqPV(Xc, u, m * c + b, v), canon: eqCanon(Xc, m * c + b), trap: "sign" },
        { key: eqPV(a + d, u, Yc, v), canon: eqCanon(a + d, Yc), trap: "cross" },
        { key: eqPV(Yc, u, Xc, v), canon: eqCanon(Yc, Xc), trap: "noswap" }
      ];
      steps.push({
        kind: "pair",
        from: eq0,
        to: eq1,
        hlFrom: hlF1,
        hlTo: hlT1,
        hlRows: [
          [H1 + term(a, u, true) + HC + H2 + term(b, v, false) + HC, "=", H2 + term(m * c, v, true) + HC + H1 + term(-m * d, u, false) + HC],
          [H1 + Xc + u + HC, "=", H2 + Yc + v + HC]
        ],
        show: "Clear the fraction<span class=\"qdisp\">" + mh(eq0) + "</span>",
        prompt: "Expand and collect like terms:",
        move: "Multiply by `(" + lin2(c, v, -d, u) + ")`: `" + lin2(a, u, b, v) + " = " + lin2(m * c, v, -m * d, u) + "`.<br>" +
          "Collect: `" + hlT1 + "`.",
        how: "Clear fraction and collect:",
        opts: optsFor({ key: eq1, canon: eqCanon(Xc, Yc) }, w1)
      });

      var sSign = Math.abs(m * d - a) || Xc + 3;
      var gs = gcd(sSign, Yc);
      var sg2 = [{ key: rat2Eq(u, v, Yc / gs, sSign / gs), canon: r2Canon(Yc / gs, sSign / gs), trap: "sign" }];
      steps.push(makePairRatioStep(u, v, Xc, Yc, null, null, null, null, sg2));

      answerText = "`" + rat2Eq(u, v, rU, rV) + "`";
      solution = [{
        eqs: [
          { how: "1. Clear fraction and collect:" },
          ["[[" + lin2(a, u, b, v) + "/" + lin2(c, v, -d, u) + "]]", "=", String(m)],
          [lin2(a, u, b, v), "=", lin2(m * c, v, -m * d, u)],
          [H1 + Xc + u + HC, "=", H2 + Yc + v + HC],
          { how: "2. Pairwise ratio (lowest terms):" },
          [u + " : " + v, "=", H2 + rU + HC + " : " + H1 + rV + HC]
        ]
      }];
      rows = [
        { t: "eq", label: "Clear fraction and collect", vars: [u, v], ans: [Xc, Yc] },
        { t: "rat2", label: "Pairwise ratio (lowest terms)", lhs: u + " : " + v, ans: [rU, rV] }
      ];
      var mulC = (rU === 1 || rV === 1) ? 2 : 1;
      var xV = rU * mulC, yV = rV * mulC;
      var numV = a * xV + b * yV, denV = c * yV - d * xV;
      calc = [
        "Put `A = " + xV + "`, `B = " + yV + "` for `" + u + "`, `" + v + "`.",
        "`(" + a + "A + " + b + "B) ÷ (" + c + "B − " + d + "A) = " + numV + " ÷ " + denV + " = " + m + "`.",
        "And `A ÷ B = " + plainFrac(Q(xV, yV)) + "`, matching `" + rU + " ÷ " + rV + "`."
      ];
      ansCheck = { kind: "rat2", vals: [rU, rV] };
      qCheck = function (vals) {
        var n0 = a * vals[0] + b * vals[1], d0 = c * vals[1] - d * vals[0];
        return d0 !== 0 && n0 === m * d0;
      };
    }

    else if (key === "2021") {
      // (a*u + b*v)/(c*u + d*v) = p/q -> (e*u + f*v)/(g*u + h*v)
      var u = sp.u, v = sp.v, a = sp.a, b = sp.b, c = sp.c, d = sp.d, p = sp.p, qv = sp.q;
      var e = sp.e, f = sp.f, gC = sp.g, h = sp.h;
      letterList = [u, v];
      var Uc = p * c - qv * a, Vc = qv * b - p * d, gg = gcd(Uc, Vc), rU = Vc / gg, rV = Uc / gg;
      var topTarget = lin2(e, u, f, v), botTarget = lin2(gC, u, h, v);
      stem = prose("If `" + u + "` and `" + v + "` are non-zero numbers such that<br>" +
        "`[[" + lin2(a, u, b, v) + "/" + lin2(c, u, d, v) + "]] = [[" + p + "/" + qv + "]]`,<br>" +
        "find `[[" + topTarget + "/" + botTarget + "]]`.");

      var eq0 = "[[" + lin2(a, u, b, v) + "/" + lin2(c, u, d, v) + "]] = [[" + p + "/" + qv + "]]";
      var eq1 = eqPV(Uc, u, Vc, v);
      var hlF1 = "[[" + H1 + term(a, u, true) + HC + H2 + term(b, v, false) + HC + "/" + H1 + term(c, u, true) + HC + H2 + term(d, v, false) + HC + "]] = [[" + p + "/" + qv + "]]";
      var hlT1 = H1 + (Uc === 1 ? "" : Uc) + u + HC + " = " + H2 + (Vc === 1 ? "" : Vc) + v + HC;
      var crU = Math.abs(qv * c - p * a) || Uc + 2, crV = Math.abs(p * b - qv * d) || Vc + 2;
      var w1 = [
        { key: eqPV(crU, u, crV, v), canon: eqCanon(crU, crV), trap: "cross" },
        { key: eqPV(p * c + qv * a, u, Vc, v), canon: eqCanon(p * c + qv * a, Vc), trap: "sign" },
        { key: eqPV(Uc, u, qv * b + p * d, v), canon: eqCanon(Uc, qv * b + p * d), trap: "sign" },
        { key: eqPV(Vc, u, Uc, v), canon: eqCanon(Vc, Uc), trap: "noswap" }
      ];
      steps.push({
        kind: "pair",
        from: eq0,
        to: eq1,
        hlFrom: hlF1,
        hlTo: hlT1,
        hlRows: [
          [qv + "(" + lin2(a, u, b, v) + ")", "=", p + "(" + lin2(c, u, d, v) + ")"],
          [H1 + (Uc === 1 ? "" : Uc) + u + HC, "=", H2 + (Vc === 1 ? "" : Vc) + v + HC]
        ],
        show: "Cross-multiply the equation<span class=\"qdisp\">" + mh(eq0) + "</span>",
        prompt: "Expand and collect like terms:",
        move: "Cross-multiply: `" + qv + "(" + lin2(a, u, b, v) + ") = " + p + "(" + lin2(c, u, d, v) + ")`.<br>" +
          "Collect: `" + hlT1 + "`.",
        how: "Cross-multiply and collect:",
        opts: optsFor({ key: eq1, canon: eqCanon(Uc, Vc) }, w1)
      });

      var st2 = makePairRatioStep(u, v, Uc, Vc, null, null, null, null, null);
      steps.push(st2);

      var st3 = makeSubFracStep([u, v], [rU, rV], [H1, H2], { idx: [0, 1], c: [e, f] }, { idx: [0, 1], c: [gC, h] });
      steps.push(st3);

      answerText = "`" + st3.to + "`";
      solution = [{
        eqs: [
          { how: "1. Pairwise ratio:" },
          [qv + "(" + lin2(a, u, b, v) + ")", "=", p + "(" + lin2(c, u, d, v) + ")"],
          [H1 + (Uc === 1 ? "" : Uc) + u + HC, "=", H2 + (Vc === 1 ? "" : Vc) + v + HC],
          [u + " : " + v, "=", H2 + rU + HC + " : " + H1 + rV + HC],
          { how: "2. Put " + u + " = " + kTerm(rU, "k") + ", " + v + " = " + kTerm(rV, "k") + ":" },
          [st3.hlFrom, "=", st3.subFracPlain],
          ["", "=", st3.midK],
          ["", "=", st3.hlTo]
        ]
      }];
      rows = [
        { t: "eq", label: "Cross-multiply and collect", vars: [u, v], ans: [Uc, Vc] },
        { t: "rat2", label: "Pairwise ratio", lhs: u + " : " + v, ans: [rU, rV] },
        { t: "val", label: "Substitute `k` and simplify", lhs: "[[" + topTarget + "/" + botTarget + "]]", ans: st3.ansQ }
      ];
      var mulC = (rU === 1 || rV === 1) ? 2 : 1;
      var xV = rU * mulC, yV = rV * mulC;
      var gNum = a * xV + b * yV, gDen = c * xV + d * yV;
      var tNum = e * xV + f * yV, tDen = gC * xV + h * yV;
      calc = [
        "Put `A = " + xV + "`, `B = " + yV + "` for `" + u + "`, `" + v + "`.",
        "`(" + lin2(a, "A", b, "B") + ") ÷ (" + lin2(c, "A", d, "B") + ") = " + plainFrac(Q(gNum, gDen)) + "`, matching `" + p + " ÷ " + qv + "`.",
        "`(" + lin2(e, "A", f, "B") + ") ÷ (" + lin2(gC, "A", h, "B") + ") = " + plainFrac(Q(tNum, tDen)) + "`."
      ];
      var dec = terminatingDec(st3.ansQ);
      if (dec) other.push("`" + st3.to + "` terminates, so you can also write `" + dec + "`.");
      ansCheck = { kind: "val", q: st3.ansQ };
      qCheck = function (vals) {
        var gd = c * vals[0] + d * vals[1], td = gC * vals[0] + h * vals[1];
        return gd !== 0 && td !== 0 && (a * vals[0] + b * vals[1]) * qv === p * gd;
      };
    }

    else if (key === "2020") {
      // a/b = p/q and m*a = n*c -> (t1*b + t2*c)/(u1*a + u2*b)
      var L1 = sp.v1, L2 = sp.v2, L3 = sp.v3, p = sp.p, qv = sp.q, m = sp.m, n = sp.n;
      letterList = [L1, L2, L3];
      var r2a = n, r2b = m;
      var A = lcm(p, r2a), B = qv * (A / p), C = r2b * (A / r2a);
      var gg = gcd3(A, B, C); A /= gg; B /= gg; C /= gg;
      var topTarget = lin2(sp.t1, L2, sp.t2, L3), botTarget = lin2(sp.u1, L1, sp.u2, L2);
      stem = prose("Let `" + L1 + "`, `" + L2 + "` and `" + L3 + "` be non-zero numbers such that<br>" +
        "`[[" + L1 + "/" + L2 + "]] = [[" + p + "/" + qv + "]]` and `" + m + L1 + " = " + n + L3 + "`.<br>" +
        "Find `[[" + topTarget + "/" + botTarget + "]]`.");

      var st1 = makePairRatioStep(L1, L3, m, n, rat2Eq(L1, L2, p, qv), rat2Eq(L1, L2, p, qv),
        "[[" + L1 + "/" + L2 + "]] = [[" + p + "/" + qv + "]]", rat2Eq(L1, L2, p, qv),
        [{ key: rat2Eq(L1, L2, qv, p) + ", " + rat2Eq(L1, L3, r2a, r2b), canon: r2Canon(qv, p) + "|" + r2Canon(r2a, r2b), trap: "noswap" }]);
      st1.from = "[[" + L1 + "/" + L2 + "]] = [[" + p + "/" + qv + "]], " + eqPV(m, L1, n, L3);
      st1.hlFrom = "[[" + L1 + "/" + L2 + "]] = [[" + p + "/" + qv + "]], " + H1 + m + HC + L1 + " = " + H2 + n + HC + L3;
      st1.hlRows = [
        ["[[" + L1 + "/" + L2 + "]]", "=", "[[" + p + "/" + qv + "]]"],
        [L1 + " : " + L2, "=", p + " : " + qv],
        [H1 + m + HC + L1, "=", H2 + n + HC + L3],
        [L1 + " : " + L3, "=", H2 + r2a + HC + " : " + H1 + r2b + HC]
      ];
      st1.show = "Write both pairwise ratios:" + "<span class=\"qdisp\">" + mh("[[" + L1 + "/" + L2 + "]] = [[" + p + "/" + qv + "]]") + "<br>" + mh(eqPV(m, L1, n, L3)) + "</span>";
      steps.push(st1);

      var st2 = makeLcmStep(L1, L2, L3, p, qv, r2a, r2b, "first", [A, B, C]);
      steps.push(st2);

      var st3 = makeSubFracStep([L1, L2, L3], [A, B, C], [HO, H1, H2], { idx: [1, 2], c: [sp.t1, sp.t2] }, { idx: [0, 1], c: [sp.u1, sp.u2] });
      steps.push(st3);

      answerText = "`" + st3.to + "`";
      solution = [{
        eqs: [
          { how: "1. Pairwise ratios first:" },
          [L1 + " : " + L2, "=", HO + p + HC + " : " + H1 + qv + HC],
          [H1 + m + HC + L1, "=", H2 + n + HC + L3],
          [L1 + " : " + L3, "=", HO + r2a + HC + " : " + H2 + r2b + HC],
          { how: "2. Match " + L1 + " (LCM of " + p + " and " + r2a + " is " + A + "):" },
          [L1 + " : " + L2, "=", HO + A + HC + " : " + H1 + B + HC],
          [L1 + " : " + L3, "=", HO + A + HC + " : " + H2 + C + HC],
          [L1 + " : " + L2 + " : " + L3, "=", HO + A + HC + " : " + H1 + B + HC + " : " + H2 + C + HC],
          { how: "3. Put " + L1 + " = " + A + "k, " + L2 + " = " + B + "k, " + L3 + " = " + C + "k:" },
          [st3.hlFrom, "=", st3.subFracPlain],
          ["", "=", st3.midK],
          ["", "=", st3.hlTo]
        ]
      }];
      rows = [
        { t: "rat2", label: "From `" + eqPV(m, L1, n, L3) + "`, write `" + L1 + " : " + L3 + "`", lhs: L1 + " : " + L3, ans: [r2a, r2b] },
        { t: "rat3", label: "Match the shared letter", lhs: L1 + " : " + L2 + " : " + L3, ans: [A, B, C] },
        { t: "val", label: "Substitute `k` and simplify", lhs: "[[" + topTarget + "/" + botTarget + "]]", ans: st3.ansQ }
      ];
      var mulC = (A === 1 || B === 1 || C === 1) ? 2 : 1;
      var Av = A * mulC, Bv = B * mulC, Cv = C * mulC;
      var tNum = sp.t1 * Bv + sp.t2 * Cv, tDen = sp.u1 * Av + sp.u2 * Bv;
      calc = [
        "Put `A = " + Av + "`, `B = " + Bv + "`, `C = " + Cv + "` for `" + L1 + "`, `" + L2 + "`, `" + L3 + "`.",
        "`A ÷ B = " + plainFrac(Q(Av, Bv)) + "` and `" + m + "A = " + (m * Av) + " = " + n + "C`.",
        "`(" + lin2(sp.t1, "B", sp.t2, "C") + ") ÷ (" + lin2(sp.u1, "A", sp.u2, "B") + ") = " + plainFrac(Q(tNum, tDen)) + "`."
      ];
      var dec = terminatingDec(st3.ansQ);
      if (dec) other.push("`" + st3.to + "` terminates, so you can also write `" + dec + "`.");
      ansCheck = { kind: "val", q: st3.ansQ };
      qCheck = function (vals) {
        var td = sp.u1 * vals[0] + sp.u2 * vals[1];
        return vals[1] !== 0 && td !== 0 && vals[0] * qv === p * vals[1] && m * vals[0] === n * vals[2];
      };
    }

    else if (key === "2018") {
      // m*a = n*b and a : c = p : q -> (t1*a + t2*b)/(u1*b + u2*c)
      var L1 = sp.v1, L2 = sp.v2, L3 = sp.v3, m = sp.m, n = sp.n, p = sp.p, qv = sp.q;
      letterList = [L1, L2, L3];
      var r1a = n, r1b = m;
      var A = lcm(r1a, p), B = r1b * (A / r1a), C = qv * (A / p);
      var gg = gcd3(A, B, C); A /= gg; B /= gg; C /= gg;
      var topTarget = lin2(sp.t1, L1, sp.t2, L2), botTarget = lin2(sp.u1, L2, sp.u2, L3);
      stem = prose("Let `" + L1 + "`, `" + L2 + "` and `" + L3 + "` be non-zero numbers.<br>" +
        "If `" + m + L1 + " = " + n + L2 + "` and `" + rat2Eq(L1, L3, p, qv) + "`,<br>" +
        "find `[[" + topTarget + "/" + botTarget + "]]`.");

      var st1 = makePairRatioStep(L1, L2, m, n, rat2Eq(L1, L3, p, qv), rat2Eq(L1, L3, p, qv),
        rat2Eq(L1, L3, p, qv), rat2Eq(L1, L3, p, qv),
        [{ key: rat2Eq(L1, L2, r1a, r1b) + ", " + rat2Eq(L1, L3, qv, p), canon: r2Canon(r1a, r1b) + "|" + r2Canon(qv, p), trap: "noswap" }]);
      st1.from = eqPV(m, L1, n, L2) + ", " + rat2Eq(L1, L3, p, qv);
      st1.hlFrom = H1 + m + HC + L1 + " = " + H2 + n + HC + L2 + ", " + rat2Eq(L1, L3, p, qv);
      st1.hlRows = [
        [H1 + m + HC + L1, "=", H2 + n + HC + L2],
        [L1 + " : " + L2, "=", H2 + r1a + HC + " : " + H1 + r1b + HC],
        [L1 + " : " + L3, "=", p + " : " + qv]
      ];
      st1.show = "Write both pairwise ratios:" + "<span class=\"qdisp\">" + mh(eqPV(m, L1, n, L2)) + "<br>" + mh(rat2Eq(L1, L3, p, qv)) + "</span>";
      steps.push(st1);

      var st2 = makeLcmStep(L1, L2, L3, r1a, r1b, p, qv, "first", [A, B, C]);
      steps.push(st2);

      var st3 = makeSubFracStep([L1, L2, L3], [A, B, C], [HO, H1, H2], { idx: [0, 1], c: [sp.t1, sp.t2] }, { idx: [1, 2], c: [sp.u1, sp.u2] });
      steps.push(st3);

      answerText = "`" + st3.to + "`";
      solution = [{
        eqs: [
          { how: "1. Pairwise ratio first:" },
          [H1 + m + HC + L1, "=", H2 + n + HC + L2],
          [L1 + " : " + L2, "=", HO + r1a + HC + " : " + H1 + r1b + HC],
          { how: "2. Match " + L1 + " (LCM of " + r1a + " and " + p + " is " + A + "):" },
          [L1 + " : " + L2, "=", HO + A + HC + " : " + H1 + B + HC],
          [L1 + " : " + L3, "=", HO + A + HC + " : " + H2 + C + HC],
          [L1 + " : " + L2 + " : " + L3, "=", HO + A + HC + " : " + H1 + B + HC + " : " + H2 + C + HC],
          { how: "3. Put " + L1 + " = " + A + "k, " + L2 + " = " + B + "k, " + L3 + " = " + C + "k:" },
          [st3.hlFrom, "=", st3.subFracPlain],
          ["", "=", st3.midK],
          ["", "=", st3.hlTo]
        ]
      }];
      rows = [
        { t: "rat2", label: "From `" + eqPV(m, L1, n, L2) + "`, write `" + L1 + " : " + L2 + "`", lhs: L1 + " : " + L2, ans: [r1a, r1b] },
        { t: "rat3", label: "Match the shared letter", lhs: L1 + " : " + L2 + " : " + L3, ans: [A, B, C] },
        { t: "val", label: "Substitute `k` and simplify", lhs: "[[" + topTarget + "/" + botTarget + "]]", ans: st3.ansQ }
      ];
      var mulC = (A === 1 || B === 1 || C === 1) ? 2 : 1;
      var Av = A * mulC, Bv = B * mulC, Cv = C * mulC;
      var tNum = sp.t1 * Av + sp.t2 * Bv, tDen = sp.u1 * Bv + sp.u2 * Cv;
      calc = [
        "Put `A = " + Av + "`, `B = " + Bv + "`, `C = " + Cv + "` for `" + L1 + "`, `" + L2 + "`, `" + L3 + "`.",
        "`" + m + "A = " + (m * Av) + " = " + n + "B` and `A ÷ C = " + plainFrac(Q(Av, Cv)) + "`.",
        "`(" + lin2(sp.t1, "A", sp.t2, "B") + ") ÷ (" + lin2(sp.u1, "B", sp.u2, "C") + ") = " + plainFrac(Q(tNum, tDen)) + "`."
      ];
      var dec = terminatingDec(st3.ansQ);
      if (dec) other.push("`" + st3.to + "` terminates, so you can also write `" + dec + "`.");
      ansCheck = { kind: "val", q: st3.ansQ };
      qCheck = function (vals) {
        var td = sp.u1 * vals[1] + sp.u2 * vals[2];
        return vals[2] !== 0 && td !== 0 && m * vals[0] === n * vals[1] && vals[0] * qv === p * vals[2];
      };
    }

    else if (key === "2015") {
      // a : c = p1 : q1, b : c = p2 : q2 -> (a + c) : (b + c)
      var L1 = sp.v1, L2 = sp.v2, L3 = sp.v3, p1 = sp.p1, q1 = sp.q1, p2 = sp.p2, q2 = sp.q2;
      letterList = [L1, L2, L3];
      var C = lcm(q1, q2), A = p1 * (C / q1), B = p2 * (C / q2);
      var gg = gcd3(A, B, C); A /= gg; B /= gg; C /= gg;
      stem = prose("Let `" + L1 + "`, `" + L2 + "` and `" + L3 + "` be non-zero numbers.<br>" +
        "If `" + rat2Eq(L1, L3, p1, q1) + "` and `" + rat2Eq(L2, L3, p2, q2) + "`,<br>" +
        "find `(" + L1 + " + " + L3 + ") : (" + L2 + " + " + L3 + ")`.");

      var st1 = makeLcmStep(L1, L2, L3, p1, q1, p2, q2, "last", [A, B, C]);
      steps.push(st1);

      var S1 = A + C, S2 = B + C, gs = gcd(S1, S2), r1 = S1 / gs, r2 = S2 / gs;
      var target = "(" + L1 + " + " + L3 + ") : (" + L2 + " + " + L3 + ")";
      var hlF2 = "(" + H1 + L1 + HC + " + " + HO + L3 + HC + ") : (" + H2 + L2 + HC + " + " + HO + L3 + HC + ")";
      var subExpr = "(" + H1 + A + "k" + HC + " + " + HO + C + "k" + HC + ") : (" + H2 + B + "k" + HC + " + " + HO + C + "k" + HC + ")";
      var hlT2 = H1 + r1 + HC + " : " + H2 + r2 + HC;
      var toStr2 = rat2Val(r1, r2);
      var wrongs2 = [];
      if (gs > 1) wrongs2.push({ key: rat2Val(S1, S2), canon: r2Canon(S1, S2), trap: "unsimp" });
      wrongs2.push({ key: rat2Val(r2, r1), canon: r2Canon(r2, r1), trap: "noswap" });
      var nl1 = p1 + q1, nl2 = p2 + q2, gnl = gcd(nl1, nl2);
      wrongs2.push({ key: rat2Val(nl1 / gnl, nl2 / gnl), canon: r2Canon(nl1 / gnl, nl2 / gnl), trap: "nolcm" });
      var sw1 = B + C, sw2 = A + C, gsw = gcd(sw1, sw2);
      wrongs2.push({ key: rat2Val(sw1 / gsw, sw2 / gsw), canon: r2Canon(sw1 / gsw, sw2 / gsw), trap: "subswap" });
      var ab1 = A + B, gAb = gcd(ab1, S2);
      wrongs2.push({ key: rat2Val(ab1 / gAb, S2 / gAb), canon: r2Canon(ab1 / gAb, S2 / gAb), trap: "subswap" });
      steps.push({
        kind: "sub",
        from: target,
        to: toStr2,
        hlFrom: hlF2,
        hlTo: hlT2,
        hlRows: [
          [hlF2, "=", subExpr],
          ["", "=", S1 + "k : " + S2 + "k"],
          ["", "=", hlT2]
        ],
        targetStr: target,
        show: "Given `" + rat3Eq(L1, L2, L3, A, B, C) + "`, find<span class=\"qdisp\">" + mh(target) + "</span>",
        prompt: "Substitute `k` and simplify:",
        move: "Put `" + H1 + L1 + " = " + A + "k" + HC + "`, `" + H2 + L2 + " = " + B + "k" + HC + "`, `" + HO + L3 + " = " + C + "k" + HC + "`:<br>" +
          "`" + subExpr + " = " + hlT2 + "`.",
        how: "Put " + L1 + " = " + A + "k, " + L2 + " = " + B + "k, " + L3 + " = " + C + "k:",
        opts: optsFor({ key: toStr2, canon: r2Canon(r1, r2) }, wrongs2)
      });

      answerText = "`" + toStr2 + "`";
      solution = [{
        eqs: [
          { how: "1. Match " + L3 + " (LCM of " + q1 + " and " + q2 + " is " + C + "):" },
          [L1 + " : " + L3, "=", H1 + A + HC + " : " + HO + C + HC],
          [L2 + " : " + L3, "=", H2 + B + HC + " : " + HO + C + HC],
          [L1 + " : " + L2 + " : " + L3, "=", H1 + A + HC + " : " + H2 + B + HC + " : " + HO + C + HC],
          { how: "2. Put " + L1 + " = " + A + "k, " + L2 + " = " + B + "k, " + L3 + " = " + C + "k:" },
          [hlF2, "=", stripHl(subExpr)],
          ["", "=", S1 + "k : " + S2 + "k"],
          ["", "=", hlT2]
        ]
      }];
      rows = [
        { t: "rat3", label: "Match the shared letter", lhs: L1 + " : " + L2 + " : " + L3, ans: [A, B, C] },
        { t: "rat2", label: "Substitute `k` and simplify", lhs: target, ans: [r1, r2] }
      ];
      var mulC = (A === 1 || B === 1 || C === 1) ? 2 : 1;
      var Av = A * mulC, Bv = B * mulC, Cv = C * mulC;
      calc = [
        "Put `A = " + Av + "`, `B = " + Bv + "`, `C = " + Cv + "` for `" + L1 + "`, `" + L2 + "`, `" + L3 + "`.",
        "`A ÷ C = " + plainFrac(Q(Av, Cv)) + "` and `B ÷ C = " + plainFrac(Q(Bv, Cv)) + "`.",
        "`(A + C) ÷ (B + C) = " + plainFrac(Q(Av + Cv, Bv + Cv)) + "`, matching `" + r1 + " ÷ " + r2 + "`."
      ];
      ansCheck = { kind: "rat2", vals: [r1, r2] };
      qCheck = function (vals) {
        return vals[2] !== 0 && vals[0] * q1 === p1 * vals[2] && vals[1] * q2 === p2 * vals[2];
      };
    }

    else if (key === "2024") {
      // p*a = q*c and (e1*b + e2*c)/(b + c) = rhs -> (t1*a + t2*b)/(u1*b + u2*c)
      var L1 = sp.v1, L2 = sp.v2, L3 = sp.v3;
      var p = sp.p, qv = sp.q, e1 = sp.e1, e2 = sp.e2, rhs = sp.rhs;
      letterList = [L1, L2, L3];
      var bC = rhs - e1, cC = e2 - rhs, gb = gcd(bC, cC), bR = cC / gb, cR = bC / gb;
      var ga = gcd(p, qv), aR = qv / ga, cR1 = p / ga;
      var C = lcm(cR1, cR), A = aR * (C / cR1), B = bR * (C / cR);
      var gg = gcd3(A, B, C); A /= gg; B /= gg; C /= gg;
      var topTarget = lin2(sp.t1, L1, sp.t2, L2), botTarget = lin2(sp.u1, L2, sp.u2, L3);

      stem = prose("Let `" + L1 + "`, `" + L2 + "` and `" + L3 + "` be non-zero numbers such that<br>" +
        "`" + eqPV(p, L1, qv, L3) + "` and `[[" + lin2(e1, L2, e2, L3) + "/" + L2 + " + " + L3 + "]] = " + rhs + "`.<br>" +
        "Find `[[" + topTarget + "/" + botTarget + "]]`.");

      // Step 1: clear fraction (e1*b + e2*c)/(b + c) = rhs -> bC*b = cC*c
      var eqF = "[[" + lin2(e1, L2, e2, L3) + "/" + L2 + " + " + L3 + "]] = " + rhs;
      var eqB = eqPV(bC, L2, cC, L3);
      var hlF1 = "[[" + H1 + term(e1, L2, true) + HC + H2 + term(e2, L3, false) + HC + "/" + H1 + L2 + HC + " + " + H2 + L3 + HC + "]] = " + rhs;
      var hlT1 = H1 + (bC === 1 ? "" : bC) + L2 + HC + " = " + H2 + (cC === 1 ? "" : cC) + L3 + HC;
      var w1 = [
        { key: eqPV(bC, L2, e2 + rhs, L3), canon: eqCanon(bC, e2 + rhs), trap: "sign" },
        { key: eqPV(rhs + e1, L2, cC, L3), canon: eqCanon(rhs + e1, cC), trap: "sign" },
        { key: eqPV(bC, L2, e2 - 1, L3), canon: eqCanon(bC, e2 - 1), trap: "cross" },
        { key: eqPV(cC, L2, bC, L3), canon: eqCanon(cC, bC), trap: "noswap" }
      ];
      steps.push({
        kind: "pair",
        from: eqF,
        to: eqB,
        hlFrom: hlF1,
        hlTo: hlT1,
        hlRows: [
          [H1 + term(e1, L2, true) + HC + H2 + term(e2, L3, false) + HC, "=", H1 + rhs + L2 + HC + " + " + H2 + rhs + L3 + HC],
          [H1 + (bC === 1 ? "" : bC) + L2 + HC, "=", H2 + (cC === 1 ? "" : cC) + L3 + HC]
        ],
        show: "Clear the fraction in<span class=\"qdisp\">" + mh(eqF) + "</span>",
        prompt: "Expand and collect like terms:",
        move: "Multiply by `(" + L2 + " + " + L3 + ")`: `" + lin2(e1, L2, e2, L3) + " = " + lin2(rhs, L2, rhs, L3) + "`.<br>" +
          "Collect: `" + hlT1 + "`.",
        how: "Clear fraction and collect:",
        opts: optsFor({ key: eqB, canon: eqCanon(bC, cC) }, w1)
      });

      // Step 2: both pairwise ratios
      var pr1 = rat2Eq(L1, L3, aR, cR1), pr2 = rat2Eq(L2, L3, bR, cR);
      var to2 = pr1 + ", " + pr2;
      var hlF2 = H1 + p + HC + L1 + " = " + H2 + qv + HC + L3 + ", " + H1 + (bC === 1 ? "" : bC) + HC + L2 + " = " + H2 + (cC === 1 ? "" : cC) + HC + L3;
      var hlT2 = L1 + " : " + L3 + " = " + H2 + aR + HC + " : " + H1 + cR1 + HC + ", " + L2 + " : " + L3 + " = " + H2 + bR + HC + " : " + H1 + cR + HC;
      var w2 = [
        { key: rat2Eq(L1, L3, cR1, aR) + ", " + pr2, canon: r2Canon(cR1, aR) + "|" + r2Canon(bR, cR), trap: "noswap" },
        { key: pr1 + ", " + rat2Eq(L2, L3, cR, bR), canon: r2Canon(aR, cR1) + "|" + r2Canon(cR, bR), trap: "noswap" },
        { key: rat2Eq(L1, L3, cR1, aR) + ", " + rat2Eq(L2, L3, cR, bR), canon: r2Canon(cR1, aR) + "|" + r2Canon(cR, bR), trap: "noswap" }
      ];
      if (gb > 1) w2.push({ key: pr1 + ", " + rat2Eq(L2, L3, cC, bC), canon: r2Canon(aR, cR1) + "|" + r2Canon(cC, bC), trap: "unsimp" });
      steps.push({
        kind: "pair",
        from: eqPV(p, L1, qv, L3) + ", " + eqB,
        to: to2,
        hlFrom: hlF2,
        hlTo: hlT2,
        hlRows: [
          [H1 + p + HC + L1, "=", H2 + qv + HC + L3],
          [L1 + " : " + L3, "=", H2 + aR + HC + " : " + H1 + cR1 + HC],
          [H1 + (bC === 1 ? "" : bC) + HC + L2, "=", H2 + (cC === 1 ? "" : cC) + HC + L3],
          [L2 + " : " + L3, "=", H2 + bR + HC + " : " + H1 + cR + HC]
        ],
        show: "From both equations<span class=\"qdisp\">" + mh(eqPV(p, L1, qv, L3)) + "<br>" + mh(eqB) + "</span>",
        prompt: "Write both pairwise ratios:",
        move: "Swap each pair: `" + L1 + " : " + L3 + " = " + H2 + aR + HC + " : " + H1 + cR1 + HC + "`<br>" +
          "and `" + L2 + " : " + L3 + " = " + H2 + bR + HC + " : " + H1 + cR + HC + "`.",
        how: "Write both pairwise ratios:",
        opts: optsFor({ key: to2, canon: r2Canon(aR, cR1) + "|" + r2Canon(bR, cR) }, w2)
      });

      // Step 3: Match L3 by LCM
      var st3 = makeLcmStep(L1, L2, L3, aR, cR1, bR, cR, "last", [A, B, C]);
      steps.push(st3);

      // Step 4: Sub k
      var st4 = makeSubFracStep([L1, L2, L3], [A, B, C], [H1, H2, HO], { idx: [0, 1], c: [sp.t1, sp.t2] }, { idx: [1, 2], c: [sp.u1, sp.u2] });
      steps.push(st4);

      answerText = "`" + st4.to + "`";
      solution = [{
        eqs: [
          { how: "1. Pairwise ratios first:" },
          [H1 + p + HC + L1, "=", H2 + qv + HC + L3],
          [L1 + " : " + L3, "=", H1 + aR + HC + " : " + HO + cR1 + HC],
          ["[[" + lin2(e1, L2, e2, L3) + "/" + L2 + " + " + L3 + "]]", "=", String(rhs)],
          [lin2(e1, L2, e2, L3), "=", lin2(rhs, L2, rhs, L3)],
          [(bC === 1 ? "" : bC) + L2, "=", (cC === 1 ? "" : cC) + L3],
          [L2 + " : " + L3, "=", H2 + bR + HC + " : " + HO + cR + HC],
          { how: "2. Match " + L3 + " (LCM of " + cR1 + " and " + cR + " is " + C + "):" },
          [L1 + " : " + L3, "=", H1 + A + HC + " : " + HO + C + HC],
          [L2 + " : " + L3, "=", H2 + B + HC + " : " + HO + C + HC],
          [L1 + " : " + L2 + " : " + L3, "=", H1 + A + HC + " : " + H2 + B + HC + " : " + HO + C + HC],
          { how: "3. Put " + L1 + " = " + A + "k, " + L2 + " = " + B + "k, " + L3 + " = " + C + "k:" },
          [st4.hlFrom, "=", st4.subFracPlain],
          ["", "=", st4.midK],
          ["", "=", st4.hlTo]
        ]
      }];
      rows = [
        { t: "rat2", label: "From `" + eqPV(p, L1, qv, L3) + "`, write `" + L1 + " : " + L3 + "`", lhs: L1 + " : " + L3, ans: [aR, cR1] },
        { t: "rat2", label: "Solve the equation for `" + L2 + " : " + L3 + "`", lhs: L2 + " : " + L3, ans: [bR, cR] },
        { t: "rat3", label: "Match the shared letter", lhs: L1 + " : " + L2 + " : " + L3, ans: [A, B, C] },
        { t: "val", label: "Substitute `k` and simplify", lhs: "[[" + topTarget + "/" + botTarget + "]]", ans: st4.ansQ }
      ];
      var mulC = (A === 1 || B === 1 || C === 1) ? 2 : 1;
      var Av = A * mulC, Bv = B * mulC, Cv = C * mulC;
      var tNum = sp.t1 * Av + sp.t2 * Bv, tDen = sp.u1 * Bv + sp.u2 * Cv;
      calc = [
        "Put `A = " + Av + "`, `B = " + Bv + "`, `C = " + Cv + "` for `" + L1 + "`, `" + L2 + "`, `" + L3 + "`.",
        "`" + p + "A = " + (p * Av) + " = " + qv + "C` and `(" + lin2(e1, "B", e2, "C") + ") ÷ (B + C) = " + rhs + "`.",
        "`(" + lin2(sp.t1, "A", sp.t2, "B") + ") ÷ (" + lin2(sp.u1, "B", sp.u2, "C") + ") = " + plainFrac(Q(tNum, tDen)) + "`."
      ];
      var dec = terminatingDec(st4.ansQ);
      if (dec) other.push("`" + st4.to + "` terminates, so you can also write `" + dec + "`.");
      ansCheck = { kind: "val", q: st4.ansQ };
      qCheck = function (vals) {
        var d0 = vals[1] + vals[2], td = sp.u1 * vals[1] + sp.u2 * vals[2];
        return d0 !== 0 && td !== 0 && p * vals[0] === qv * vals[2] && (e1 * vals[1] + e2 * vals[2]) === rhs * d0;
      };
    }

    else if (key === "2023") {
      // p*a = q*b and (e1*a - e2*c)/(f1*b - c) = rhs -> (a) a:b:c, (b) (t1*a + t2*b)/(u1*b + u2*c)
      var L1 = sp.v1, L2 = sp.v2, L3 = sp.v3;
      var p = sp.p, qv = sp.q, e1 = sp.e1, e2 = sp.e2, f1 = sp.f1, rhs = sp.rhs;
      var ga = gcd(p, qv), A = qv / ga, B = p / ga;
      var C = sp.r; // exact integer verified by builder
      letterList = [L1, L2, L3];
      var topTarget = lin2(sp.t1, L1, sp.t2, L2), botTarget = lin2(sp.u1, L2, sp.u2, L3);
      stem = prose("Let `" + L1 + "`, `" + L2 + "` and `" + L3 + "` be non-zero numbers such that<br>" +
        "`" + eqPV(p, L1, qv, L2) + "` and `[[" + lin2(e1, L1, -e2, L3) + "/" + lin2(f1, L2, -1, L3) + "]] = " + rhs + "`. Find") +
        "<span class=\"qpart\">" + mt("(a) `" + L1 + " : " + L2 + " : " + L3 + "`,") + "</span>" +
        "<span class=\"qpart\">" + mt("(b) `[[" + topTarget + "/" + botTarget + "]]`.") + "</span>";

      var st1 = makePairRatioStep(L1, L2, p, qv, null, null, null, null, null);
      steps.push(st1);

      var lhsK = e1 * A, rhsK = rhs * f1 * B, cCoef = rhs - e2, rhsNet = rhsK - lhsK;
      var hlF2 = rat2Eq(L1, L2, H1 + A + HC, HO + B + HC) + ", [[" + lin2(e1, L1, -e2, L3) + "/" + lin2(f1, L2, -1, L3) + "]] = " + rhs;
      var hlT2 = L1 + " : " + L2 + " : " + L3 + " = " + H1 + A + HC + " : " + HO + B + HC + " : " + H2 + C + HC;
      var to2 = rat3Eq(L1, L2, L3, A, B, C);
      var wC1 = Math.max(1, Math.round(Math.abs(rhsK + lhsK) / cCoef)) || C + 2;
      var wC2 = Math.max(1, Math.round(rhsNet / (rhs + e2))) || C + 3;
      var w2 = [
        { key: rat3Eq(L1, L2, L3, A, B, wC1), canon: r3Canon(A, B, wC1), trap: "sign" },
        { key: rat3Eq(L1, L2, L3, A, B, wC2), canon: r3Canon(A, B, wC2), trap: "sign" },
        { key: rat3Eq(L1, L2, L3, B, A, C), canon: r3Canon(B, A, C), trap: "noswap" },
        { key: rat3Eq(L1, L2, L3, A, B, C + 4), canon: r3Canon(A, B, C + 4), trap: "cross" }
      ];
      steps.push({
        kind: "pair",
        from: rat2Eq(L1, L2, A, B) + ", [[" + lin2(e1, L1, -e2, L3) + "/" + lin2(f1, L2, -1, L3) + "]] = " + rhs,
        to: to2,
        hlFrom: hlF2,
        hlTo: hlT2,
        hlRows: [
          [H1 + lhsK + "k" + HC + " − " + e2 + L3, "=", rhs + "(" + HO + (f1 * B) + "k" + HC + " − " + L3 + ")"],
          [cCoef + L3, "=", H2 + rhsNet + "k" + HC],
          [L1 + " : " + L2 + " : " + L3, "=", H1 + A + HC + " : " + HO + B + HC + " : " + H2 + C + HC]
        ],
        show: "Put `" + L1 + " = " + A + "k`, `" + L2 + " = " + B + "k` into" + "<span class=\"qdisp\">" + mh("[[" + lin2(e1, L1, -e2, L3) + "/" + lin2(f1, L2, -1, L3) + "]] = " + rhs) + "</span>",
        prompt: "Solve for `" + L3 + "` to find `" + L1 + " : " + L2 + " : " + L3 + "`:",
        move: "Put `" + H1 + L1 + " = " + A + "k" + HC + "`, `" + HO + L2 + " = " + B + "k" + HC + "`: `" + lhsK + "k − " + e2 + L3 + " = " + rhsK + "k − " + rhs + L3 + "`.<br>" +
          "Solve: `" + cCoef + L3 + " = " + rhsNet + "k`, so `" + H2 + L3 + " = " + C + "k" + HC + "` and `" + hlT2 + "`.",
        how: "Put " + L1 + " = " + A + "k, " + L2 + " = " + B + "k:",
        opts: optsFor({ key: to2, canon: r3Canon(A, B, C) }, w2)
      });

      var st3 = makeSubFracStep([L1, L2, L3], [A, B, C], [H1, HO, H2], { idx: [0, 1], c: [sp.t1, sp.t2] }, { idx: [1, 2], c: [sp.u1, sp.u2] });
      steps.push(st3);

      answerText = "(a) `" + to2 + "`<br>(b) `" + st3.to + "`";
      solution = [{
        eqs: [
          { how: "1. Pairwise ratio from " + eqPV(p, L1, qv, L2) + ":" },
          [L1 + " : " + L2, "=", H1 + A + HC + " : " + HO + B + HC],
          { how: "2. Put " + L1 + " = " + A + "k, " + L2 + " = " + B + "k:" },
          ["[[" + lin2(e1, L1, -e2, L3) + "/" + lin2(f1, L2, -1, L3) + "]]", "=", String(rhs)],
          [lhsK + "k − " + e2 + L3, "=", rhsK + "k − " + rhs + L3],
          [cCoef + L3, "=", rhsNet + "k"],
          [L3, "=", H2 + C + "k" + HC],
          [L1 + " : " + L2 + " : " + L3, "=", H1 + A + HC + " : " + HO + B + HC + " : " + H2 + C + HC],
          { how: "3. Put " + L1 + " = " + A + "k, " + L2 + " = " + B + "k, " + L3 + " = " + C + "k:" },
          [st3.hlFrom, "=", st3.subFracPlain],
          ["", "=", st3.midK],
          ["", "=", st3.hlTo]
        ]
      }];
      rows = [
        { t: "rat2", label: "From `" + eqPV(p, L1, qv, L2) + "`, write `" + L1 + " : " + L2 + "`", lhs: L1 + " : " + L2, ans: [A, B] },
        { t: "rat3", label: "(a) Solve for `" + L3 + "` and join", lhs: L1 + " : " + L2 + " : " + L3, ans: [A, B, C] },
        { t: "val", label: "(b) Substitute `k` and simplify", lhs: "[[" + topTarget + "/" + botTarget + "]]", ans: st3.ansQ }
      ];
      var mulC = (A === 1 || B === 1 || C === 1) ? 2 : 1;
      var Av = A * mulC, Bv = B * mulC, Cv = C * mulC;
      var tNum = sp.t1 * Av + sp.t2 * Bv, tDen = sp.u1 * Bv + sp.u2 * Cv;
      calc = [
        "Put `A = " + Av + "`, `B = " + Bv + "`, `C = " + Cv + "` for `" + L1 + "`, `" + L2 + "`, `" + L3 + "`.",
        "`" + p + "A = " + (p * Av) + " = " + qv + "B` and `(" + lin2(e1, "A", -e2, "C") + ") ÷ (" + lin2(f1, "B", -1, "C") + ") = " + rhs + "`.",
        "`(" + lin2(sp.t1, "A", sp.t2, "B") + ") ÷ (" + lin2(sp.u1, "B", sp.u2, "C") + ") = " + plainFrac(Q(tNum, tDen)) + "`."
      ];
      var dec = terminatingDec(st3.ansQ);
      if (dec) other.push("`" + st3.to + "` terminates, so you can also write `" + dec + "`.");
      ansCheck = { kind: "val", q: st3.ansQ, partA: [A, B, C] };
      qCheck = function (vals) {
        var d0 = f1 * vals[1] - vals[2], td = sp.u1 * vals[1] + sp.u2 * vals[2];
        return d0 !== 0 && td !== 0 && p * vals[0] === qv * vals[1] && (e1 * vals[0] - e2 * vals[2]) === rhs * d0;
      };
    }

    else if (key === "2022") {
      // x : y = p : q and c1*x = c2*z - c3*y -> y : z
      var L1 = sp.v1, L2 = sp.v2, L3 = sp.v3, p = sp.p, qv = sp.q, c1 = sp.c1, c2 = sp.c2, c3 = sp.c3;
      letterList = [L1, L2, L3];
      var M = c1 * p + c3 * qv;
      var A = p * c2, B = qv * c2, C = M;
      var gg = gcd3(A, B, C); A /= gg; B /= gg; C /= gg;
      var gYZ = gcd(B, C), rY = B / gYZ, rZ = C / gYZ;

      stem = prose("Let `" + L1 + "`, `" + L2 + "` and `" + L3 + "` be non-zero numbers.<br>" +
        "If `" + rat2Eq(L1, L2, p, qv) + "` and `" + eqPV(c1, L1, lin2(c2, L3, -c3, L2), "") + "`, find `" + L2 + " : " + L3 + "`.");

      // Step 1: Put x = pk, y = qk -> y = qk, c2*z = Mk
      var eqGiven = eqPV(c1, L1, lin2(c2, L3, -c3, L2), "");
      var from1 = rat2Eq(L1, L2, p, qv) + ", " + eqGiven;
      var to1 = L2 + " = " + qv + "k, " + c2 + L3 + " = " + M + "k";
      var hlF1 = rat2Eq(L1, L2, H1 + p + HC, HO + qv + HC) + ", " + (c1 === 1 ? "" : c1) + H1 + L1 + HC + " = " + H2 + c2 + L3 + HC + " − " + (c3 === 1 ? "" : c3) + HO + L2 + HC;
      var hlT1 = HO + L2 + " = " + qv + "k" + HC + ", " + H2 + c2 + L3 + HC + " = " + H2 + M + "k" + HC;
      var mSign = Math.abs(c1 * p - c3 * qv) || M + 2;
      var mSwap = c1 * qv + c3 * p;
      var w1 = [
        { key: L2 + " = " + qv + "k, " + c2 + L3 + " = " + mSign + "k", canon: eqCanon(c2, mSign), trap: "sign" },
        { key: L2 + " = " + qv + "k, " + c2 + L3 + " = " + mSwap + "k", canon: eqCanon(c2, mSwap), trap: "subswap" },
        { key: L2 + " = " + p + "k, " + c2 + L3 + " = " + M + "k", canon: "Y:" + p + "/" + eqCanon(c2, M), trap: "subswap" },
        { key: L2 + " = " + qv + "k, " + (c2 + 1) + L3 + " = " + M + "k", canon: eqCanon(c2 + 1, M), trap: "cross" }
      ];
      steps.push({
        kind: "pair",
        from: from1,
        to: to1,
        hlFrom: hlF1,
        hlTo: hlT1,
        hlRows: [
          [(c1 === 1 ? "" : c1 + "(") + H1 + p + "k" + HC + (c1 === 1 ? "" : ")"), "=", H2 + c2 + L3 + HC + " − " + (c3 === 1 ? "" : c3 + "(") + HO + qv + "k" + HC + (c3 === 1 ? "" : ")")],
          [HO + L2, "=", HO + qv + "k" + HC],
          [H2 + c2 + L3 + HC, "=", H2 + M + "k" + HC]
        ],
        show: "Put `" + L1 + " = " + p + "k`, `" + L2 + " = " + qv + "k` into" + "<span class=\"qdisp\">" + mh(eqGiven) + "</span>",
        prompt: "Express `" + c2 + L3 + "` in terms of `k`:",
        move: "Substitute `" + H1 + L1 + " = " + p + "k" + HC + "`, `" + HO + L2 + " = " + qv + "k" + HC + "`: `" + (c1 * p) + "k = " + H2 + c2 + L3 + HC + " − " + (c3 * qv) + "k`.<br>" +
          "Collect: `" + hlT1 + "`.",
        how: "Put " + L1 + " = " + p + "k, " + L2 + " = " + qv + "k:",
        opts: optsFor({ key: to1, canon: "Y:" + qv + "/" + eqCanon(c2, M) }, w1)
      });

      // Step 2: Match c2*y and c2*z by scaling by c2
      var to2 = rat2Eq(L2, L3, rY, rZ);
      var hlF2 = HO + L2 + " = " + qv + "k" + HC + ", " + H2 + c2 + L3 + HC + " = " + H2 + M + "k" + HC;
      var hlT2 = L2 + " : " + L3 + " = " + HO + rY + HC + " : " + H2 + rZ + HC;
      var w2 = [
        { key: rat2Eq(L2, L3, qv, M), canon: r2Canon(qv, M), trap: "nolcm" },
        { key: rat2Eq(L2, L3, rZ, rY), canon: r2Canon(rZ, rY), trap: "noswap" },
        { key: rat2Eq(L2, L3, A, C), canon: r2Canon(A, C), trap: "wrongcol" }
      ];
      var gSign = gcd(qv * c2, mSign);
      w2.push({ key: rat2Eq(L2, L3, (qv * c2) / gSign, mSign / gSign), canon: r2Canon(qv * c2, mSign), trap: "sign" });
      steps.push({
        kind: "lcm",
        from: to1,
        to: to2,
        hlFrom: hlF2,
        hlTo: hlT2,
        hlRows: [
          [HO + c2 + L2 + HC, "=", HO + (qv * c2) + "k" + HC],
          [H2 + c2 + L3 + HC, "=", H2 + M + "k" + HC],
          [L2 + " : " + L3, "=", HO + rY + HC + " : " + H2 + rZ + HC]
        ],
        show: "Match the `" + c2 + "` in `" + c2 + L3 + "`:" + "<span class=\"qdisp\">" + mh(L2 + " = " + qv + "k") + "<br>" + mh(c2 + L3 + " = " + M + "k") + "</span>",
        prompt: "What is `" + L2 + " : " + L3 + "`?",
        move: "Multiply `" + HO + L2 + " = " + qv + "k" + HC + "` by `" + c2 + "`: `" + c2 + L2 + " = " + HO + (qv * c2) + "k" + HC + "`.<br>" +
          "With `" + H2 + c2 + L3 + " = " + M + "k" + HC + "`, `" + hlT2 + "`.",
        how: "Multiply by " + c2 + " to match:",
        opts: optsFor({ key: to2, canon: r2Canon(rY, rZ) }, w2)
      });

      answerText = "`" + to2 + "`";
      solution = [{
        eqs: [
          { how: "1. Put " + L1 + " = " + p + "k, " + L2 + " = " + qv + "k:" },
          [(c1 === 1 ? "" : c1 + "(") + H1 + p + "k" + HC + (c1 === 1 ? "" : ")"), "=", H2 + c2 + L3 + HC + " − " + (c3 === 1 ? "" : c3 + "(") + HO + qv + "k" + HC + (c3 === 1 ? "" : ")")],
          [H2 + c2 + L3 + HC, "=", H2 + M + "k" + HC],
          { how: "2. Multiply by " + c2 + " to match:" },
          [HO + c2 + L2 + HC, "=", HO + (qv * c2) + "k" + HC],
          [L1 + " : " + L2 + " : " + L3, "=", H1 + A + HC + " : " + HO + B + HC + " : " + H2 + C + HC],
          [L2 + " : " + L3, "=", HO + rY + HC + " : " + H2 + rZ + HC]
        ]
      }];
      rows = [
        { t: "rat3", label: "Scale to clear fractions (`" + c2 + L3 + " = " + M + "k`)", lhs: L1 + " : " + L2 + " : " + L3, ans: [A, B, C] },
        { t: "rat2", label: "Read `" + L2 + " : " + L3 + "`", lhs: L2 + " : " + L3, ans: [rY, rZ] }
      ];
      var mulC = (A === 1 || B === 1 || C === 1) ? 2 : 1;
      var Av = A * mulC, Bv = B * mulC, Cv = C * mulC;
      calc = [
        "Put `A = " + Av + "`, `B = " + Bv + "`, `C = " + Cv + "` for `" + L1 + "`, `" + L2 + "`, `" + L3 + "`.",
        "`A ÷ B = " + plainFrac(Q(Av, Bv)) + "` and `" + c1 + "A = " + (c1 * Av) + " = " + c2 + "C − " + c3 + "B`.",
        "And `B ÷ C = " + plainFrac(Q(Bv, Cv)) + "`, matching `" + rY + " ÷ " + rZ + "`."
      ];
      ansCheck = { kind: "rat2", vals: [rY, rZ] };
      qCheck = function (vals) {
        return vals[1] !== 0 && vals[2] !== 0 && vals[0] * qv === p * vals[1] && c1 * vals[0] === c2 * vals[2] - c3 * vals[1];
      };
    }

    return {
      steps: steps,
      stem: stem,
      answerText: answerText,
      solution: solution,
      calc: calc,
      other: other,
      rows: rows,
      ansCheck: ansCheck,
      qCheck: qCheck,
      letters: letterList
    };
  }

  /* ---------- The 10 HKDSE questions & families ---------- */
  var KINDS = {
    two: "Two letters",
    join: "Join three letters",
    solve: "Equation first, then ratio"
  };
  var FAM_SHORT = {
    two: "Two letters",
    join: "Join three letters",
    solve: "Equation first, then ratio"
  };
  var KIND_ORDER = ["two", "join", "solve"];
  var STEP_KINDS = {
    pair: "Pairwise ratio",
    lcm: "Match by LCM",
    sub: "Substitute k"
  };
  var STEP_ORDER = ["pair", "lcm", "sub"];

  var FORMS = {
    "2026": { paper: "2026 P2 Q10", family: "two",   spec: { U: "S", V: "T", u: "s", v: "t", c1: 12, c2: 18, cm: 16 } },
    "2024": { paper: "2024 Q5",     family: "solve", spec: { v1: "a", v2: "b", v3: "c", p: 5, q: 6, e1: 2, e2: 7, rhs: 4, t1: 5, t2: 8, u1: 2, u2: 3 } },
    "2023": { paper: "2023 Q6",     family: "solve", spec: { v1: "a", v2: "b", v3: "c", p: 7, q: 6, e1: 4, e2: 3, f1: 2, rhs: 9, r: 17, t1: 5, t2: 8, u1: 7, u2: 3 } },
    "2022": { paper: "2022 P2 Q12", family: "solve", spec: { v1: "x", v2: "y", v3: "z", p: 8, q: 5, c1: 2, c2: 4, c3: 3 } },
    "2021": { paper: "2021 P2 Q11", family: "two",   spec: { u: "α", v: "β", a: 2, b: 3, c: 3, d: 2, p: 7, q: 10, e: 2, f: 1, g: 1, h: 2 } },
    "2020": { paper: "2020 Q4",     family: "join",  spec: { v1: "a", v2: "b", v3: "c", p: 6, q: 7, m: 3, n: 4, t1: 1, t2: 2, u1: 1, u2: 2 } },
    "2018": { paper: "2018 P2 Q10", family: "join",  spec: { v1: "a", v2: "b", v3: "c", m: 3, n: 4, p: 2, q: 5, t1: 1, t2: 3, u1: 1, u2: 3 } },
    "2016": { paper: "2016 P2 Q11", family: "two",   spec: { u: "x", v: "y", a: 3, b: 4, c: 2, d: 1, p: 5, q: 6 } },
    "2015": { paper: "2015 P2 Q11", family: "join",  spec: { v1: "a", v2: "b", v3: "c", p1: 5, q1: 3, p2: 3, q2: 2 } },
    "2012": { paper: "2012 P2 Q9",  family: "two",   spec: { u: "x", v: "y", a: 6, b: 5, c: 3, d: 2, m: 7 } }
  };

  var KEYS = {
    "2026": { kind: "rat2", vals: [1, 2] },
    "2024": { kind: "val", q: Q(3, 1) },
    "2023": { kind: "val", q: Q(43, 50), partA: [6, 7, 17] },
    "2022": { kind: "rat2", vals: [20, 31] },
    "2021": { kind: "val", q: Q(11, 6) },
    "2020": { kind: "val", q: Q(4, 5) },
    "2018": { kind: "val", q: Q(13, 33) },
    "2016": { kind: "rat2", vals: [13, 34] },
    "2015": { kind: "rat2", vals: [16, 15] },
    "2012": { kind: "rat2", vals: [4, 5] }
  };

  var REAL_ORDER = ["2026", "2024", "2023", "2022", "2021", "2020", "2018", "2016", "2015", "2012"];

  var TRAPS = {
    noswap:   { name: "Not swapping coefficients in pa = qb", tip: "`pa = qb` gives `a : b = q : p`, not `p : q`. Always swap the two numbers." },
    cross:    { name: "Wrong cross-multiplication", tip: "Multiply every term on the other side. Keep outer terms paired with outer terms." },
    sign:     { name: "Sign slip when collecting like terms", tip: "Flip the sign when moving a term across `=`. Watch minus signs in brackets." },
    nolcm:    { name: "Joining ratios without matching the LCM", tip: "Scale both ratios to the same shared number. Multiply both parts of each ratio." },
    wrongcol: { name: "Matching or placing the wrong column", tip: "Line up `a : b : c` by letter name. Keep each number under its own letter." },
    unsimp:   { name: "Not reducing to lowest terms", tip: "Divide ratios and fractions by their HCF. Stop only when the HCF is 1." },
    subswap:  { name: "Substituting the wrong letter", tip: "Match each letter to `a : b : c` first. Then substitute `pk`, `qk`, `rk` carefully." },
    mixdiff:  { name: "Setting up the mixture equation wrongly", tip: "Total cost equals price times total mass `m₁x + m₂y = m(x + y)`. Compare each price with the mixture price." }
  };

  function shortStart() {
    return "Pairwise ratios first (`pa = qb` gives `a : b = q : p`).<br>" +
      "Match the shared letter (LCM) to join `a : b : c`.<br>" +
      "Put in `k` and simplify; skip step 2 for two letters.";
  }

  function signature(key, sp, run) {
    var fam = FORMS[key].family;
    var stepSig = run.steps.map(function (s) { return s.kind; }).join(",");
    var rowSig = run.rows.map(function (r) { return r.t; }).join(",");
    return fam + "|" + stepSig + "|" + rowSig + "|" + (run.ansCheck.kind === "val" ? (isInt(run.ansCheck.q) ? "int" : "frac") : "rat");
  }

  function build(key, sp, real) {
    var run = runForm(key, sp);
    if (!run || !run.steps.length) return null;
    for (var i = 0; i < run.steps.length; i++) {
      if (run.steps[i].opts.length < 4) return null;
    }
    var it = {
      form: key,
      paper: FORMS[key].paper,
      label: real ? FORMS[key].paper : "Twin of " + FORMS[key].paper,
      real: !!real,
      spec: clone(sp),
      family: FORMS[key].family,
      kind: FORMS[key].family,
      kindName: KINDS[FORMS[key].family],
      letters: run.letters,
      steps: run.steps,
      stem: run.stem,
      start: shortStart(),
      answerText: run.answerText,
      solution: run.solution,
      check: run.calc,
      other: run.other,
      rows: run.rows,
      ansCheck: run.ansCheck,
      qCheck: run.qCheck
    };
    it.sig = signature(key, sp, run);
    return it;
  }

  /* ---------- Twins: preserve form structure, clean numbers, no I/O/Q/k ---------- */
  var BRAND_PAIRS = [
    ["S", "T", "s", "t"],
    ["A", "B", "a", "b"],
    ["X", "Y", "x", "y"],
    ["P", "R", "p", "r"],
    ["M", "N", "m", "n"],
    ["U", "V", "u", "v"]
  ];
  var PAIRS2 = [
    ["x", "y"], ["a", "b"], ["c", "d"], ["m", "n"], ["u", "v"], ["s", "t"]
  ];
  var GREEK_OR_PAIRS2 = [
    ["α", "β"], ["α", "β"], ["x", "y"], ["a", "b"], ["c", "d"], ["m", "n"], ["u", "v"]
  ];
  var TRIPLES3 = [
    ["a", "b", "c"], ["x", "y", "z"], ["m", "n", "r"], ["u", "v", "w"], ["d", "e", "f"]
  ];

  function pickTwo(lo, hi, not) {
    for (var i = 0; i < 40; i++) { var v = ri(lo, hi); if (v !== not) return v; }
    return lo;
  }

  function twinSpec(key) {
    if (key === "2026") {
      var bp = pick(BRAND_PAIRS);
      var c1 = ri(8, 22), c2 = ri(c1 + 4, 34), cm = ri(c1 + 1, c2 - 1);
      var p = cm - c1, qv = c2 - cm, g = gcd(p, qv);
      if (p === qv || g < 2 || p / g > 9 || qv / g > 9) return null;
      return { U: bp[0], V: bp[1], u: bp[2], v: bp[3], c1: c1, c2: c2, cm: cm };
    }
    if (key === "2024") {
      var tr = pick(TRIPLES3);
      var aR = ri(2, 9), c1 = ri(2, 9);
      if (aR === c1 || gcd(aR, c1) !== 1) return null;
      var rhs = ri(3, 7), e1 = ri(1, rhs - 1), e2 = ri(rhs + 1, 14);
      var bC = rhs - e1, cC = e2 - rhs, gb = gcd(bC, cC), bR = cC / gb, c2 = bC / gb;
      if (bR === c2 || c1 === c2 || bR > 9 || c2 > 9) return null;
      var C = lcm(c1, c2), A = aR * (C / c1), B = bR * (C / c2), gg = gcd3(A, B, C);
      A /= gg; B /= gg; C /= gg;
      if (A > 30 || B > 30 || C > 30) return null;
      var t1 = ri(2, 7), t2 = ri(2, 9), u1 = ri(1, 4), u2 = ri(1, 5);
      var num = t1 * A + t2 * B, den = u1 * B + u2 * C;
      if (num % den !== 0 || num / den < 2 || num / den > 6) return null;
      return { v1: tr[0], v2: tr[1], v3: tr[2], p: c1, q: aR, e1: e1, e2: e2, rhs: rhs, t1: t1, t2: t2, u1: u1, u2: u2 };
    }
    if (key === "2023") {
      var tr = pick(TRIPLES3);
      var A = ri(2, 9), B = pickTwo(2, 9, A);
      if (gcd(A, B) !== 1) return null;
      var e1 = ri(2, 6), e2 = ri(1, 5), f1 = ri(1, 4), rhs = ri(e2 + 2, 12);
      var numC = rhs * f1 * B - e1 * A, denC = rhs - e2;
      if (numC <= 0 || numC % denC !== 0) return null;
      var C = numC / denC;
      if (C <= B || C > 28 || f1 * B === C) return null;
      var t1 = ri(2, 8), t2 = ri(2, 9), u1 = ri(2, 9), u2 = ri(2, 6);
      var tn = t1 * A + t2 * B, td = u1 * B + u2 * C;
      if (tn >= td || gcd(tn, td) < 2) return null;
      return { v1: tr[0], v2: tr[1], v3: tr[2], p: B, q: A, e1: e1, e2: e2, f1: f1, rhs: rhs, r: C, t1: t1, t2: t2, u1: u1, u2: u2 };
    }
    if (key === "2022") {
      var tr = pick(TRIPLES3);
      var p = ri(3, 9), qv = pickTwo(3, 9, p);
      if (gcd(p, qv) !== 1) return null;
      var c1 = ri(1, 4), c2 = ri(2, 6), c3 = ri(1, 5), M = c1 * p + c3 * qv;
      if (gcd(c2, M) !== 1 || gcd(qv, c1) !== 1 || M > 45 || qv * c2 > 45) return null;
      return { v1: tr[0], v2: tr[1], v3: tr[2], p: p, q: qv, c1: c1, c2: c2, c3: c3 };
    }
    if (key === "2021") {
      var pr = pick(GREEK_OR_PAIRS2);
      var a = ri(1, 4), c = ri(a + 1, 6), d = ri(1, 4), b = ri(d + 1, 6);
      var p = ri(3, 11), qv = ri(p + 1, 14);
      if (gcd(p, qv) !== 1) return null;
      var Uc = p * c - qv * a, Vc = qv * b - p * d;
      if (Uc < 1 || Uc > 5 || Vc < 2 || Vc > 24 || Uc === Vc || gcd(Uc, Vc) !== 1) return null;
      for (var k = 0; k < 25; k++) {
        var e = ri(1, 5), f = ri(1, 5), g = ri(1, 5), h = ri(1, 5);
        if (e * h === f * g) continue;
        var tn = e * Vc + f * Uc, td = g * Vc + h * Uc;
        if (tn % td !== 0 && gcd(tn, td) >= 2 && td / gcd(tn, td) <= 25) {
          return { u: pr[0], v: pr[1], a: a, b: b, c: c, d: d, p: p, q: qv, e: e, f: f, g: g, h: h };
        }
      }
      return null;
    }
    if (key === "2020") {
      var tr = pick(TRIPLES3);
      var p = ri(2, 9), qv = pickTwo(2, 9, p);
      if (gcd(p, qv) !== 1) return null;
      var m = ri(2, 7), n = pickTwo(2, 7, m);
      if (gcd(m, n) !== 1 || p === n || lcm(p, n) > 28) return null;
      var A = lcm(p, n), B = qv * (A / p), C = m * (A / n);
      if (B > 25 || C > 25) return null;
      var t1 = ri(1, 3), t2 = ri(1, 4), u1 = ri(1, 3), u2 = ri(1, 4);
      var tn = t1 * B + t2 * C, td = u1 * A + u2 * B;
      if (tn % td === 0 || gcd(tn, td) < 2 || td / gcd(tn, td) > 25) return null;
      return { v1: tr[0], v2: tr[1], v3: tr[2], p: p, q: qv, m: m, n: n, t1: t1, t2: t2, u1: u1, u2: u2 };
    }
    if (key === "2018") {
      var tr = pick(TRIPLES3);
      var m = ri(2, 7), n = pickTwo(2, 7, m);
      if (gcd(m, n) !== 1) return null;
      var p = ri(2, 7), qv = pickTwo(2, 7, p);
      if (gcd(p, qv) !== 1 || p === n || lcm(n, p) > 24 || (n % p !== 0 && p % n !== 0)) return null;
      var A = lcm(n, p), B = m * (A / n), C = qv * (A / p);
      var t1 = ri(1, 3), t2 = ri(1, 4), u1 = ri(1, 3), u2 = ri(1, 4);
      var tn = t1 * A + t2 * B, td = u1 * B + u2 * C;
      if (tn % td === 0) return null;
      return { v1: tr[0], v2: tr[1], v3: tr[2], m: m, n: n, p: p, q: qv, t1: t1, t2: t2, u1: u1, u2: u2 };
    }
    if (key === "2016") {
      var pr = pick(PAIRS2);
      var a = ri(2, 6), b = ri(1, 6), c = ri(1, 5), d = ri(1, 4);
      var p = ri(2, 8), qv = pickTwo(2, 9, p);
      if (gcd(p, qv) !== 1) return null;
      var Xc = qv * b + p * c, Yc = qv * a - p * d;
      if (Yc <= 0 || Xc === Yc || Xc > 45 || Yc > 45 || gcd(Xc, Yc) !== 1) return null;
      return { u: pr[0], v: pr[1], a: a, b: b, c: c, d: d, p: p, q: qv };
    }
    if (key === "2015") {
      var tr = pick(TRIPLES3);
      var p1 = ri(2, 7), q1 = pickTwo(2, 7, p1), p2 = ri(2, 7), q2 = pickTwo(2, 7, p2);
      if (gcd(p1, q1) !== 1 || gcd(p2, q2) !== 1 || q1 === q2 || lcm(q1, q2) > 24) return null;
      var C = lcm(q1, q2), A = p1 * (C / q1), B = p2 * (C / q2);
      if (A === B || gcd(A + C, B + C) !== 1) return null;
      return { v1: tr[0], v2: tr[1], v3: tr[2], p1: p1, q1: q1, p2: p2, q2: q2 };
    }
    // 2012
    var pr = pick(PAIRS2);
    var a = ri(2, 8), b = ri(2, 7), c = ri(2, 6), d = ri(1, 5), m = ri(3, 9);
    var Xc = a + m * d, Yc = m * c - b;
    if (Yc <= 0 || Xc === Yc || Xc > 40 || Yc > 40 || gcd(Xc, Yc) < 2) return null;
    return { u: pr[0], v: pr[1], a: a, b: b, c: c, d: d, m: m };
  }

  var realCache = {};
  function real(key) {
    if (!realCache[key]) realCache[key] = build(key, FORMS[key].spec, true);
    return realCache[key];
  }
  function twin(key) {
    var ref = real(key), refStr = JSON.stringify(ref.spec);
    for (var i = 0; i < 4000; i++) {
      var sp = twinSpec(key);
      if (!sp || JSON.stringify(sp) === refStr) continue;
      var it = build(key, sp, false);
      if (it && it.sig === ref.sig) return it;
    }
    throw new Error("no twin found for " + key);
  }

  /* ---------- Stage 3: Fill and solve ---------- */
  function fieldsOfRow(r) {
    if (r.t === "eq") return ["a", "b"];
    if (r.t === "rat2") return ["a", "b"];
    if (r.t === "rat3") return ["a", "b", "c"];
    return ["v"];
  }

  function rowCanon(r, vals) {
    if (r.t === "eq") return eqCanon(vals[0], vals[1]);
    if (r.t === "rat2") return r2Canon(vals[0], vals[1]);
    if (r.t === "rat3") return r3Canon(vals[0], vals[1], vals[2]);
    return valCanon(vals);
  }

  function findRowTrap(it, k, canon) {
    // Match against step distractors if possible
    for (var s = 0; s < it.steps.length; s++) {
      var opts = it.steps[s].opts;
      for (var i = 0; i < opts.length; i++) {
        if (!opts[i].ok && opts[i].trap && opts[i].canon && opts[i].canon.indexOf(canon) >= 0) return opts[i].trap;
      }
    }
    return null;
  }

  function checkRow(it, k, vals) {
    var r = it.rows[k], flds = fieldsOfRow(r);
    for (var i = 0; i < flds.length; i++) {
      if (!String(vals[flds[i]] || "").trim()) return { st: "empty" };
    }
    if (r.t === "eq") {
      var p = parseIntPos(vals.a), qv = parseIntPos(vals.b);
      if (!p || !qv) return { st: "wrong", trap: null };
      if (p * r.ans[1] === qv * r.ans[0]) return { st: "right" };
      if (p * r.ans[0] === qv * r.ans[1]) return { st: "wrong", trap: "noswap" };
      return { st: "wrong", trap: findRowTrap(it, k, eqCanon(p, qv)) || "sign" };
    }
    if (r.t === "rat2") {
      var a = parseIntPos(vals.a), b = parseIntPos(vals.b);
      if (!a || !b) return { st: "wrong", trap: null };
      if (a === r.ans[0] && b === r.ans[1]) return { st: "right" };
      if (a * r.ans[1] === b * r.ans[0]) return { st: "wrong", trap: "unsimp" };
      if (a * r.ans[0] === b * r.ans[1]) return { st: "wrong", trap: "noswap" };
      return { st: "wrong", trap: findRowTrap(it, k, r2Canon(a, b)) || (it.family === "two" ? "sign" : "nolcm") };
    }
    if (r.t === "rat3") {
      var x = parseIntPos(vals.a), y = parseIntPos(vals.b), z = parseIntPos(vals.c);
      if (!x || !y || !z) return { st: "wrong", trap: null };
      if (x === r.ans[0] && y === r.ans[1] && z === r.ans[2]) return { st: "right" };
      if (x * r.ans[1] === y * r.ans[0] && y * r.ans[2] === z * r.ans[1]) return { st: "wrong", trap: "unsimp" };
      var sortedIn = [x, y, z].slice().sort().join(","), sortedAns = r.ans.slice().sort().join(",");
      if (sortedIn === sortedAns) return { st: "wrong", trap: "wrongcol" };
      return { st: "wrong", trap: findRowTrap(it, k, r3Canon(x, y, z)) || "nolcm" };
    }
    // r.t === "val"
    var parsed = parseValInput(vals.v);
    if (!parsed) return { st: "wrong", trap: null };
    if (eq(parsed.q, r.ans)) {
      if (!parsed.reduced) return { st: "wrong", trap: "unsimp" };
      return { st: "right" };
    }
    return { st: "wrong", trap: findRowTrap(it, k, valCanon(parsed.q)) || "subswap" };
  }

  function rowAnswer(it, k) {
    var r = it.rows[k];
    if (r.t === "eq" || r.t === "rat2") return { a: String(r.ans[0]), b: String(r.ans[1]) };
    if (r.t === "rat3") return { a: String(r.ans[0]), b: String(r.ans[1]), c: String(r.ans[2]) };
    return { v: plainFrac(r.ans) };
  }

  /* ---------- Stage 1, One step ---------- */
  function oneStep(kind, key) {
    for (var n = 0; n < 80; n++) {
      var k = key && n < 30 ? key : pick(REAL_ORDER), it = Math.random() < 0.35 ? real(k) : twin(k);
      var cands = it.steps.filter(function (st) { return !kind || st.kind === kind; });
      if (!cands.length) continue;
      var st = pick(cands);
      return {
        kind: st.kind,
        src: it,
        step: st,
        opts: st.opts,
        show: st.show,
        prompt: st.prompt
      };
    }
    throw new Error("no step of kind " + kind);
  }

  /* ---------- The demo: universal start, one move at a time ---------- */
  function demoFrames(it) {
    var s0 = it.steps[0];
    var frames = [
      {
        rows: hlRowsFromStr(s0.hlFrom),
        cap: s0.kind === "pair"
          ? "Step 1: write pairwise ratios first.<br>Spot coefficients to swap or clear fractions."
          : "Step 2: match the shared letter using the LCM."
      }
    ];
    var acc = [];
    it.steps.forEach(function (st, idx) {
      var rws = st.hlRows ? st.hlRows.slice() : hlRowsFromStr(st.hlFrom).concat(hlRowsFromStr(st.hlTo));
      frames.push({
        rows: acc.concat(rws),
        cap: st.move
      });
      var sumRows = st.kind === "sub" && st.targetStr
        ? [[st.targetStr, "=", st.to]]
        : hlRowsFromStr(st.to);
      if (it.steps.length >= 4 && idx === 0) acc = sumRows;
      else if (it.steps.length >= 4 && idx === 1) acc = sumRows;
      else acc = acc.concat(sumRows);
    });
    frames.push({
      rows: acc,
      cap: "So the answer is " + it.answerText.replace(/<br>/g, ", ") + ".<br>Type: " + KINDS[it.family].toLowerCase() + "."
    });
    return frames;
  }

  var api = {
    Q: Q, add: add, sub: sub, mul: mul, div: div, eq: eq, isInt: isInt, gcd: gcd, gcd3: gcd3, lcm: lcm,
    terminatingDec: terminatingDec, plainFrac: plainFrac, fracShow: fracShow,
    shuffle: shuffle, pick: pick, esc: esc, mh: mh, mt: mt, ns: ns,
    FORMS: FORMS, KEYS: KEYS, REAL_ORDER: REAL_ORDER, formKeys: REAL_ORDER.slice(),
    TRAPS: TRAPS, KINDS: KINDS, FAM_SHORT: FAM_SHORT, KIND_ORDER: KIND_ORDER, STEP_KINDS: STEP_KINDS, STEP_ORDER: STEP_ORDER,
    hlRowsFromStr: hlRowsFromStr, parseValInput: parseValInput,
    real: real, twin: twin, oneStep: oneStep,
    fieldsOfRow: fieldsOfRow, checkRow: checkRow, rowAnswer: rowAnswer,
    demoFrames: demoFrames, HO: HO, H1: H1, H2: H2, H3: H3, HC: HC, stripHl: stripHl
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.RatCore = api;
})(this);
