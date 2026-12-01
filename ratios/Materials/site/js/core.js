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
      if (w.canon === right.canon) return false;   // never offer a wrong choice equal in value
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
  function makePairRatioStep(u, v, p, qv, extraFrom, extraTo, extraHlFrom, extraHlTo, extraWrongs, extraCanon) {
    // From pu = qv -> u : v = q' : p'. extraTo/extraCanon carry a ratio written in the same step.
    var g = gcd(p, qv), ur = qv / g, vr = p / g;
    var baseFrom = eqPV(p, u, qv, v);
    var baseTo = rat2Eq(u, v, ur, vr);
    var fromStr = extraFrom ? extraFrom + ", " + baseFrom : baseFrom;
    var toStr = extraTo ? extraTo + ", " + baseTo : baseTo;
    var pre = extraCanon ? extraCanon + "|" : "";
    var hlFrom = (extraHlFrom ? extraHlFrom + ", " : "") + H1 + (p === 1 ? "" : p) + HC + u + " = " + H2 + (qv === 1 ? "" : qv) + HC + v;
    var hlTo = (extraHlTo ? extraHlTo + ", " : "") + u + " : " + v + " = " + H2 + ur + HC + " : " + H1 + vr + HC;
    var move = g === 1
      ? "From `" + H1 + (p === 1 ? "" : p) + HC + u + " = " + H2 + (qv === 1 ? "" : qv) + HC + v + "`, swap the coefficients:<br>`" + u + " : " + v + " = " + H2 + ur + HC + " : " + H1 + vr + HC + "`."
      : "From `" + H1 + p + HC + u + " = " + H2 + qv + HC + v + "`, swap: `" + u + " : " + v + " = " + H2 + qv + HC + " : " + H1 + p + HC + "`.<br>Divide by `" + g + "`: `" + u + " : " + v + " = " + H2 + ur + HC + " : " + H1 + vr + HC + "`.";
    // Real wrong moves only: not swapping, plus any the caller knows for this question
    var wrongs = [{
      key: extraTo ? extraTo + ", " + rat2Eq(u, v, vr, ur) : rat2Eq(u, v, vr, ur),
      canon: pre + r2Canon(vr, ur),
      trap: "noswap"
    }];
    if (extraWrongs) wrongs = wrongs.concat(extraWrongs);
    return {
      kind: "pair",
      from: fromStr,
      to: toStr,
      hlFrom: hlFrom,
      hlTo: hlTo,
      hlRows: hlRowsFromStr(hlFrom).concat(hlRowsFromStr(hlTo)),
      show: "From the equation" + "<span class=\"qdisp\">" + mh(baseFrom) + (extraFrom ? "<br>" + mh(extraFrom) : "") + "</span>",
      prompt: extraTo ? "Write both two-letter ratios:" : "Write the two-letter ratio:",
      move: move,
      how: "Write the two-letter ratio:",
      rightVal: [ur, vr],
      opts: optsFor({ key: toStr, canon: pre + r2Canon(ur, vr) }, wrongs)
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

    var move = "Shared letter `" + sharedL + "`: LCM of `" + HO + sNum1 + HC + "` and `" + HO + sNum2 + HC + "` is `" + HO + sLcm + HC + "`.<br>" +
      "Scale both ratios to join: `" + ht + "`.";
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
    var move = "Let " + kList + ":<br>" +
      "`" + subFrac + " = " + midK + " = " + hlTo + "`.";

    // Real wrong moves: putting one letter's number in for another (swap two letters)
    var wrongs = [];
    var perms = letters.length === 2
      ? [[vals[1], vals[0]]]
      : [[vals[1], vals[0], vals[2]], [vals[0], vals[2], vals[1]], [vals[2], vals[1], vals[0]]];
    perms.forEach(function (pv) {
      var wn = numSpec.c[0] * pv[numSpec.idx[0]] + numSpec.c[1] * pv[numSpec.idx[1]];
      var wd = denSpec.c[0] * pv[denSpec.idx[0]] + denSpec.c[1] * pv[denSpec.idx[1]];
      if (wd === 0) return;
      var wq = Q(wn, wd);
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
      how: "Let " + letters.map(function (L, i) { return L + " = " + kTerm(vals[i], "k"); }).join(", ") + ":",
      opts: optsFor({ key: toStr, canon: valCanon(ansQ) }, wrongs)
    };
  }

  /* ---------- Calculator check: CALC asks for A, B, C (never SOLVE) ---------- */
  function calcCheck(letters, V, rels, tgt) {
    var hasFrac = String(tgt[1]).indexOf("/") >= 0 || rels.some(function (r) { return String(r[1]).indexOf("/") >= 0; });
    return [
      "Use `A`, `B`, `C` for `" + letters.join("`, `") + "`.<br>Press CALC, then enter `A = " + V[0] + "`, `B = " + V[1] + "`, `C = " + V[2] + "`.",
      rels.map(function (r) {
        return "Type `" + r[0] + "` and press CALC.<br>It gives `" + r[1] + "`" + (r[2] ? " (checking `" + r[2] + "`)." : ".");
      }).join("<br>"),
      "Type `" + tgt[0] + "` and press CALC.<br>It gives `" + tgt[1] + "`, the same as the answer." + (hasFrac ? "<br>Press a b/c if the calculator shows a decimal." : "")
    ];
  }

  /* ---------- Build each of the 3 forms ---------- */
  function runForm(key, sp) {
    var steps = [], stem, answerText, solution = [], calc = [], other = [], rows = [], qCheck, ansCheck, letterList;

    if (key === "2020") {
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
        [
          { key: rat2Eq(L1, L2, qv, p) + ", " + rat2Eq(L1, L3, r2a, r2b), canon: r2Canon(qv, p) + "|" + r2Canon(r2a, r2b), trap: "fracflip" },
          { key: rat2Eq(L1, L2, qv, p) + ", " + rat2Eq(L1, L3, r2b, r2a), canon: r2Canon(qv, p) + "|" + r2Canon(r2b, r2a), trap: "fracflip" }
        ], r2Canon(p, qv));
      st1.from = "[[" + L1 + "/" + L2 + "]] = [[" + p + "/" + qv + "]], " + eqPV(m, L1, n, L3);
      st1.hlFrom = "[[" + L1 + "/" + L2 + "]] = [[" + p + "/" + qv + "]], " + H1 + m + HC + L1 + " = " + H2 + n + HC + L3;
      st1.hlRows = [
        ["[[" + L1 + "/" + L2 + "]]", "=", "[[" + p + "/" + qv + "]]"],
        [L1 + " : " + L2, "=", p + " : " + qv],
        [H1 + m + HC + L1, "=", H2 + n + HC + L3],
        [L1 + " : " + L3, "=", H2 + r2a + HC + " : " + H1 + r2b + HC]
      ];
      st1.show = "Write both two-letter ratios:" + "<span class=\"qdisp\">" + mh("[[" + L1 + "/" + L2 + "]] = [[" + p + "/" + qv + "]]") + "<br>" + mh(eqPV(m, L1, n, L3)) + "</span>";
      steps.push(st1);

      var st2 = makeLcmStep(L1, L2, L3, p, qv, r2a, r2b, "first", [A, B, C]);
      steps.push(st2);

      var st3 = makeSubFracStep([L1, L2, L3], [A, B, C], [HO, H1, H2], { idx: [1, 2], c: [sp.t1, sp.t2] }, { idx: [0, 1], c: [sp.u1, sp.u2] });
      steps.push(st3);

      answerText = "`" + st3.to + "`";
      solution = [{
        eqs: [
          { how: "1. Two-letter ratios first:" },
          [L1 + " : " + L2, "=", HO + p + HC + " : " + H1 + qv + HC],
          [H1 + m + HC + L1, "=", H2 + n + HC + L3],
          [L1 + " : " + L3, "=", HO + r2a + HC + " : " + H2 + r2b + HC],
          { how: "2. Match " + L1 + " (LCM of " + p + " and " + r2a + " is " + A + "):" },
          [L1 + " : " + L2, "=", HO + A + HC + " : " + H1 + B + HC],
          [L1 + " : " + L3, "=", HO + A + HC + " : " + H2 + C + HC],
          [L1 + " : " + L2 + " : " + L3, "=", HO + A + HC + " : " + H1 + B + HC + " : " + H2 + C + HC],
          { how: "3. Let " + L1 + " = " + A + "k, " + L2 + " = " + B + "k, " + L3 + " = " + C + "k:" },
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
      calc = calcCheck(letterList, [Av, Bv, Cv],
        [["A ÷ B", plainFrac(Q(Av, Bv))], [lin2(m, "A", -n, "C"), m * Av - n * Cv, eqPV(m, L1, n, L3)]],
        ["(" + lin2(sp.t1, "B", sp.t2, "C") + ") ÷ (" + lin2(sp.u1, "A", sp.u2, "B") + ")", plainFrac(Q(tNum, tDen))]);
      var dec = terminatingDec(st3.ansQ);
      if (dec) other.push("`" + st3.to + "` is an exact decimal, so you can also write `" + dec + "`.");
      ansCheck = { kind: "val", q: st3.ansQ };
      qCheck = function (vals) {
        var td = sp.u1 * vals[0] + sp.u2 * vals[1];
        return vals[1] !== 0 && td !== 0 && vals[0] * qv === p * vals[1] && m * vals[0] === n * vals[2];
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
        { key: eqPV(bC, L2, e2 - 1, L3), canon: eqCanon(bC, e2 - 1), trap: "cross" }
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
        how: "Clear the fraction and collect like terms:",
        opts: optsFor({ key: eqB, canon: eqCanon(bC, cC) }, w1)
      });

      // Step 2: both two-letter ratios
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
        prompt: "Write both two-letter ratios:",
        move: "Swap each pair: `" + L1 + " : " + L3 + " = " + H2 + aR + HC + " : " + H1 + cR1 + HC + "`<br>" +
          "and `" + L2 + " : " + L3 + " = " + H2 + bR + HC + " : " + H1 + cR + HC + "`.",
        how: "Write both two-letter ratios:",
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
          { how: "1. Two-letter ratios first:" },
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
          { how: "3. Let " + L1 + " = " + A + "k, " + L2 + " = " + B + "k, " + L3 + " = " + C + "k:" },
          [st4.hlFrom, "=", st4.subFracPlain],
          ["", "=", st4.midK],
          ["", "=", st4.hlTo]
        ]
      }];
      rows = [
        { t: "rat2", label: "From `" + eqPV(p, L1, qv, L3) + "`, write `" + L1 + " : " + L3 + "`", lhs: L1 + " : " + L3, ans: [aR, cR1] },
        { t: "rat2", label: "Clear the fraction to find `" + L2 + " : " + L3 + "`", lhs: L2 + " : " + L3, ans: [bR, cR] },
        { t: "rat3", label: "Match the shared letter", lhs: L1 + " : " + L2 + " : " + L3, ans: [A, B, C] },
        { t: "val", label: "Substitute `k` and simplify", lhs: "[[" + topTarget + "/" + botTarget + "]]", ans: st4.ansQ }
      ];
      var mulC = (A === 1 || B === 1 || C === 1) ? 2 : 1;
      var Av = A * mulC, Bv = B * mulC, Cv = C * mulC;
      var tNum = sp.t1 * Av + sp.t2 * Bv, tDen = sp.u1 * Bv + sp.u2 * Cv;
      calc = calcCheck(letterList, [Av, Bv, Cv],
        [[lin2(p, "A", -qv, "C"), p * Av - qv * Cv, eqPV(p, L1, qv, L3)], ["(" + lin2(e1, "B", e2, "C") + ") ÷ (B + C)", plainFrac(Q(e1 * Bv + e2 * Cv, Bv + Cv))]],
        ["(" + lin2(sp.t1, "A", sp.t2, "B") + ") ÷ (" + lin2(sp.u1, "B", sp.u2, "C") + ")", plainFrac(Q(tNum, tDen))]);
      var dec = terminatingDec(st4.ansQ);
      if (dec) other.push("`" + st4.to + "` is an exact decimal, so you can also write `" + dec + "`.");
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

      var relQ = "[[" + lin2(e1, L1, -e2, L3) + "/" + lin2(f1, L2, -1, L3) + "]] = " + rhs;
      var gF = gcd(e1, e2);
      var st1 = makePairRatioStep(L1, L2, p, qv, null, null, null, null, [
        // reading "e1·a − e2·c" or "f1·b − c" as if it were pa = qb
        { key: rat2Eq(L1, L3, e2 / gF, e1 / gF), canon: "AC:" + r2Canon(e2, e1), trap: "fakeratio" },
        { key: rat2Eq(L2, L3, 1, f1), canon: "BC:" + r2Canon(1, f1), trap: "fakeratio" }
      ]);
      st1.show = "From the equations<span class=\"qdisp\">" + mh(eqPV(p, L1, qv, L2)) + "<br>" + mh(relQ) + "</span>";
      steps.push(st1);

      var lhsK = e1 * A, rhsK = rhs * f1 * B, cCoef = rhs - e2, rhsNet = rhsK - lhsK;
      var hlF2 = rat2Eq(L1, L2, H1 + A + HC, HO + B + HC) + ", [[" + lin2(e1, L1, -e2, L3) + "/" + lin2(f1, L2, -1, L3) + "]] = " + rhs;
      var hlT2 = L1 + " : " + L2 + " : " + L3 + " = " + H1 + A + HC + " : " + HO + B + HC + " : " + H2 + C + HC;
      var to2 = rat3Eq(L1, L2, L3, A, B, C);
      // Real slips while solving, each turned into a : b : c
      function joinC(cn, cd, a0, b0) {
        if (cd < 0) { cn = -cn; cd = -cd; }
        if (cn <= 0 || cd === 0) return null;
        var x = a0 * cd, y = b0 * cd, z = cn, g3 = gcd3(x, y, z);
        return [x / g3, y / g3, z / g3];
      }
      var w2 = [];
      [
        // moved the k term across without changing its sign
        { r: joinC(rhsK + lhsK, cCoef, A, B), trap: "sign" },
        // moved the c term across without changing its sign
        { r: joinC(rhsNet, rhs + e2, A, B), trap: "sign" },
        // multiplied only the k term of the bracket by the number on the right
        { r: joinC(rhsNet, 1 - e2, A, B), trap: "cross" },
        // put the k values in for the wrong letters
        { r: joinC(rhs * f1 * A - e1 * B, cCoef, B, A), trap: "subswap" }
      ].forEach(function (w) {
        if (w.r) w2.push({ key: rat3Eq(L1, L2, L3, w.r[0], w.r[1], w.r[2]), canon: r3Canon(w.r[0], w.r[1], w.r[2]), trap: w.trap });
      });
      steps.push({
        kind: "third",
        from: rat2Eq(L1, L2, A, B) + ", [[" + lin2(e1, L1, -e2, L3) + "/" + lin2(f1, L2, -1, L3) + "]] = " + rhs,
        to: to2,
        hlFrom: hlF2,
        hlTo: hlT2,
        hlRows: [
          [H1 + lhsK + "k" + HC + " − " + e2 + L3, "=", rhs + "(" + HO + (f1 * B) + "k" + HC + " − " + L3 + ")"],
          [cCoef + L3, "=", H2 + rhsNet + "k" + HC],
          [L1 + " : " + L2 + " : " + L3, "=", H1 + A + HC + " : " + HO + B + HC + " : " + H2 + C + HC]
        ],
        show: "Substitute `" + L1 + " = " + A + "k`, `" + L2 + " = " + B + "k` into" + "<span class=\"qdisp\">" + mh("[[" + lin2(e1, L1, -e2, L3) + "/" + lin2(f1, L2, -1, L3) + "]] = " + rhs) + "</span>",
        prompt: "Solve for `" + L3 + "` to find `" + L1 + " : " + L2 + " : " + L3 + "`:",
        move: "Let `" + H1 + L1 + " = " + A + "k" + HC + "`, `" + HO + L2 + " = " + B + "k" + HC + "`: `" + lhsK + "k − " + e2 + L3 + " = " + rhsK + "k − " + rhs + L3 + "`.<br>" +
          "Solve: `" + cCoef + L3 + " = " + rhsNet + "k`, so `" + H2 + L3 + " = " + C + "k" + HC + "` and `" + hlT2 + "`.",
        how: "Let " + L1 + " = " + A + "k, " + L2 + " = " + B + "k:",
        opts: optsFor({ key: to2, canon: r3Canon(A, B, C) }, w2)
      });

      var st3 = makeSubFracStep([L1, L2, L3], [A, B, C], [H1, HO, H2], { idx: [0, 1], c: [sp.t1, sp.t2] }, { idx: [1, 2], c: [sp.u1, sp.u2] });
      steps.push(st3);

      answerText = "(a) `" + to2 + "`<br>(b) `" + st3.to + "`";
      solution = [{
        eqs: [
          { how: "1. Two-letter ratio from " + eqPV(p, L1, qv, L2) + ":" },
          [L1 + " : " + L2, "=", H1 + A + HC + " : " + HO + B + HC],
          { how: "2. Let " + L1 + " = " + A + "k, " + L2 + " = " + B + "k:" },
          ["[[" + lin2(e1, L1, -e2, L3) + "/" + lin2(f1, L2, -1, L3) + "]]", "=", String(rhs)],
          [lhsK + "k − " + e2 + L3, "=", rhsK + "k − " + rhs + L3],
          [cCoef + L3, "=", rhsNet + "k"],
          [L3, "=", H2 + C + "k" + HC],
          [L1 + " : " + L2 + " : " + L3, "=", H1 + A + HC + " : " + HO + B + HC + " : " + H2 + C + HC],
          { how: "3. Let " + L1 + " = " + A + "k, " + L2 + " = " + B + "k, " + L3 + " = " + C + "k:" },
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
      calc = calcCheck(letterList, [Av, Bv, Cv],
        [[lin2(p, "A", -qv, "B"), p * Av - qv * Bv, eqPV(p, L1, qv, L2)], ["(" + lin2(e1, "A", -e2, "C") + ") ÷ (" + lin2(f1, "B", -1, "C") + ")", plainFrac(Q(e1 * Av - e2 * Cv, f1 * Bv - Cv))]],
        ["(" + lin2(sp.t1, "A", sp.t2, "B") + ") ÷ (" + lin2(sp.u1, "B", sp.u2, "C") + ")", plainFrac(Q(tNum, tDen))]);
      var dec = terminatingDec(st3.ansQ);
      if (dec) other.push("`" + st3.to + "` is an exact decimal, so you can also write `" + dec + "`.");
      ansCheck = { kind: "val", q: st3.ansQ, partA: [A, B, C] };
      qCheck = function (vals) {
        var d0 = f1 * vals[1] - vals[2], td = sp.u1 * vals[1] + sp.u2 * vals[2];
        return d0 !== 0 && td !== 0 && p * vals[0] === qv * vals[1] && (e1 * vals[0] - e2 * vals[2]) === rhs * d0;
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

  /* ---------- The 3 HKDSE Paper 1 questions & families ---------- */
  // Families follow the cue a student can see: does one relation hold all three letters?
  var KINDS = {
    join: "Two letters per equation",
    solve: "Three letters in one equation"
  };
  var FAM_SHORT = {
    join: "Two letters per equation",
    solve: "Three letters in one equation"
  };
  var KIND_ORDER = ["join", "solve"];
  var STEP_KINDS = {
    pair: "Two-letter ratio",
    lcm: "Match by LCM",
    third: "Solve for the third letter",
    sub: "Substitute k"
  };
  var STEP_ORDER = ["pair", "lcm", "third", "sub"];

  var FORMS = {
    "2024": { paper: "2024 Q5",     family: "join",  spec: { v1: "a", v2: "b", v3: "c", p: 5, q: 6, e1: 2, e2: 7, rhs: 4, t1: 5, t2: 8, u1: 2, u2: 3 } },
    "2023": { paper: "2023 Q6",     family: "solve", spec: { v1: "a", v2: "b", v3: "c", p: 7, q: 6, e1: 4, e2: 3, f1: 2, rhs: 9, r: 17, t1: 5, t2: 8, u1: 7, u2: 3 } },
    "2020": { paper: "2020 Q4",     family: "join",  spec: { v1: "a", v2: "b", v3: "c", p: 6, q: 7, m: 3, n: 4, t1: 1, t2: 2, u1: 1, u2: 2 } }
  };

  var KEYS = {
    "2024": { kind: "val", q: Q(3, 1) },
    "2023": { kind: "val", q: Q(43, 50), partA: [6, 7, 17] },
    "2020": { kind: "val", q: Q(4, 5) }
  };

  var REAL_ORDER = ["2024", "2023", "2020"];

  var TRAPS = {
    noswap:   { name: "Not swapping coefficients in `pa = qb`", tip: "`pa = qb` gives `a : b = q : p`, not `p : q`. Always swap the two coefficients." },
    fracflip: { name: "Turning `a/b = p/q` upside down", tip: "`a/b = p/q` already gives `a : b = p : q`. Swap only for `pa = qb`." },
    fakeratio: { name: "Reading a ratio from a sum or difference", tip: "Only `pa = qb` gives a ratio. An equation with all three letters needs the `k`-method." },
    cross:    { name: "Wrong cross-multiplication", tip: "Put brackets around the denominator when multiplying across. Multiply every term inside." },
    sign:     { name: "Sign slip when collecting like terms", tip: "Change the sign when moving a term across `=`. Watch minus signs in brackets." },
    nolcm:    { name: "Joining ratios without matching the LCM", tip: "Scale both ratios to match the shared letter's LCM. Multiply both parts of each ratio." },
    wrongcol: { name: "Placing numbers in the wrong order", tip: "Line up `a : b : c` by letter name. Keep each number in its own letter's place." },
    unsimp:   { name: "Not reducing to lowest terms", tip: "Divide ratios and fractions by their HCF. Stop only when the HCF is 1." },
    subswap:  { name: "Substituting the wrong letter", tip: "Match each letter to `a : b : c` first. Then substitute `a = pk`, `b = qk`, `c = rk` carefully." }
  };

  function shortStart() {
    return "Two-letter ratios first (`pa = qb` gives `a : b = q : p`).<br>" +
      "Join `a : b : c`: match the shared letter by the LCM,<br>" +
      "or use the `k`-method to solve for the third letter.<br>" +
      "Let `a = pk`, `b = qk`, `c = rk` and simplify.";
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
      label: real ? FORMS[key].paper : "Like DSE " + FORMS[key].paper,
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
  var TRIPLES3 = [
    ["a", "b", "c"], ["x", "y", "z"], ["m", "n", "r"], ["u", "v", "w"], ["d", "e", "f"]
  ];

  function pickTwo(lo, hi, not) {
    for (var i = 0; i < 40; i++) { var v = ri(lo, hi); if (v !== not) return v; }
    return lo;
  }

  function twinSpec(key) {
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
    return null;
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
      return { st: "wrong", trap: findRowTrap(it, k, r2Canon(a, b)) || "nolcm" };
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
          ? "Step 1: write two-letter ratios first.<br>Spot coefficients to swap or clear fractions."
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
