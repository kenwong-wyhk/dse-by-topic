/* Coordinates and transformations trainer: the 10 HKDSE forms, their twins, universal-start steps,
   colour-paired working, inline SVG coordinate sketches, and exact rational / linear-expression checking.
   Maths strings use "−" for minus, "_{...}" for subscripts and [[top/bottom]] for stacked fractions;
   «...» (blue) marks x / horizontal / Δx, and ‹...› (amber) marks y / vertical / Δy.
   In prose, `...` marks maths (mt()). Works in the browser (window.CoordCore) and in Node (tools/check_core.js). */
(function (root) {
  "use strict";

  /* ---------- Exact rationals ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }
  function Q(n, d) {
    if (d === undefined) d = 1;
    if (d === 0) throw new Error("zero denominator");
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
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
  function ns(n) { return n < 0 ? "−" + Math.abs(n) : String(n); }
  function fracShow(a) {
    a = q(a);
    if (isInt(a)) return ns(a.n);
    return (a.n < 0 ? "−" : "") + "[[" + Math.abs(a.n) + "/" + a.d + "]]";
  }
  function fracInline(a) {
    a = q(a);
    if (isInt(a)) return ns(a.n);
    return ns(a.n) + "/" + a.d;
  }
  function decShow(a) {
    a = q(a);
    if (isInt(a)) return null;
    var d = a.d;
    while (d % 2 === 0) d /= 2;
    while (d % 5 === 0) d /= 5;
    if (d !== 1) return null;
    var p = 0, tmp = a.d, f = 1;
    while (tmp > 1) { p++; f *= 10; tmp = a.d; var n2 = 0, n5 = 0, dd = a.d; while (dd % 2 === 0) { dd /= 2; n2++; } while (dd % 5 === 0) { dd /= 5; n5++; } p = Math.max(n2, n5); f = Math.pow(10, p); break; }
    var num = Math.abs(a.n) * (f / a.d);
    var s = String(num);
    while (s.length <= p) s = "0" + s;
    var intP = s.slice(0, s.length - p), fracP = s.slice(s.length - p).replace(/0+$/, "");
    return (a.n < 0 ? "−" : "") + intP + (fracP ? "." + fracP : "");
  }

  /* ---------- Exact linear expressions c + k*v ---------- */
  function L(c, k, v) {
    c = q(c); k = q(k || 0);
    return { c: c, k: k, v: isZero(k) ? null : v };
  }
  function linNum(n) { return L(n, 0, null); }
  function linAdd(a, b) {
    var v = a.v || b.v;
    return L(add(a.c, b.c), add(a.k, b.k), v);
  }
  function linSub(a, b) { return linAdd(a, linNeg(b)); }
  function linNeg(a) { return L(neg(a.c), neg(a.k), a.v); }
  function linEq(a, b) { return eq(a.c, b.c) && eq(a.k, b.k) && (isZero(a.k) || a.v === b.v); }
  function linEval(a, val) { return add(a.c, mul(a.k, q(val))); }
  function linStr(a) {
    if (isZero(a.k)) return fracShow(a.c);
    var kAbs = absQ(a.k), kTxt = eq(kAbs, 1) ? "" : fracShow(kAbs);
    if (isZero(a.c)) return (a.k.n < 0 ? "−" : "") + kTxt + a.v;
    return fracShow(a.c) + (a.k.n < 0 ? " − " : " + ") + kTxt + a.v;
  }
  function linTypeStr(a) { return linStr(a).replace(/ /g, ""); }
  function pt(x, y) {
    return { x: typeof x === "number" ? linNum(x) : x, y: typeof y === "number" ? linNum(y) : y };
  }
  function ptEq(a, b) { return linEq(a.x, b.x) && linEq(a.y, b.y); }
  function ptStr(p) { return "(" + linStr(p.x) + ", " + linStr(p.y) + ")"; }
  function ptHlStr(p, cx, cy) {
    var xs = cx ? cx + linStr(p.x) + HC : linStr(p.x);
    var ys = cy ? cy + linStr(p.y) + HC : linStr(p.y);
    return "(" + xs + ", " + ys + ")";
  }
  function ptEval(p, val) {
    return { x: linEval(p.x, val).n / linEval(p.x, val).d, y: linEval(p.y, val).n / linEval(p.y, val).d };
  }

  /* ---------- Random helpers ---------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  /* ---------- Maths to HTML ---------- */
  var HO = "‹", H1 = "«", H2 = "⟪", H3 = "⟬", HC = "›";
  var HL_CLS = { "‹": "sv", "«": "sv c1", "⟪": "sv c2", "⟬": "sv c3" };
  function stripHl(s) { return String(s).replace(/[‹«⟪⟬›]/g, ""); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c];
    });
  }
  function plainChars(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (/[A-Za-z]/.test(c)) out += "<i>" + c + "</i>";
      else if (c === "'" && i > 0 && /[A-Za-z]/.test(s[i - 1])) out += "<span class=\"pr\">'</span>";
      else if (HL_CLS[c]) out += "<span class=\"" + HL_CLS[c] + "\">";
      else if (c === HC) out += "</span>";
      else out += esc(c);
    }
    return out;
  }
  function plainM(s) {
    var out = "", i = 0;
    while (i < s.length) {
      var a = s.indexOf("_{", i);
      if (a < 0) { out += plainChars(s.slice(i)); break; }
      out += plainChars(s.slice(i, a));
      var b = s.indexOf("}", a);
      if (b < 0) { out += plainChars(s.slice(a)); break; }
      out += "<sub>" + plainChars(s.slice(a + 2, b)) + "</sub>";
      i = b + 1;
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
      out += "<span class=\"fr\"><span class=\"fn\">" + plainM(inner.slice(0, k)) +
        "</span><span class=\"fd\">" + plainM(inner.slice(k + 1)) + "</span></span>";
      i = b + 2;
    }
    return out;
  }
  function mh(s) { return "<span class=\"m\">" + mhIn(s) + "</span>"; }
  function mt(s) { return String(s).split("`").map(function (p, i) { return i % 2 ? mh(p) : esc(p); }).join(""); }

  /* ---------- Parsing Stage 3 inputs (exact rational & linear, never floats) ---------- */
  function parseNum(str) {
    var s = String(str || "").replace(/−/g, "-").replace(/\s+/g, "");
    if (!s) return null;
    var fm = s.match(/^([+-]?\d+)\/([+-]?\d+)$/);
    if (fm) {
      var num = parseInt(fm[1], 10), den = parseInt(fm[2], 10);
      return den === 0 ? null : Q(num, den);
    }
    if (/^[+-]?\d+$/.test(s)) return Q(parseInt(s, 10), 1);
    var dm = s.match(/^([+-]?)(\d*)\.(\d+)$/);
    if (dm && (dm[2] || dm[3])) {
      var sg = dm[1] === "-" ? -1 : 1, intPart = dm[2] || "0", fracPart = dm[3];
      var dPow = Math.pow(10, fracPart.length);
      return Q(sg * (parseInt(intPart, 10) * dPow + parseInt(fracPart, 10)), dPow);
    }
    return null;
  }
  function parseLin(str, v) {
    var s = String(str || "").replace(/−/g, "-").replace(/\s+/g, "");
    if (!s) return null;
    var i = 0, c = Q(0), k = Q(0);
    while (i < s.length) {
      var sg = 1;
      if (s[i] === "+" || s[i] === "-") {
        if (i === 0 || s[i - 1] === "+" || s[i - 1] === "-") { /* ok at start */ }
        sg = s[i] === "-" ? -1 : 1;
        i++;
      } else if (i > 0) return null;
      if (i >= s.length) return null;
      var j = i;
      while (j < s.length && /\d/.test(s[j])) j++;
      var coefStr = s.slice(i, j);
      i = j;
      if (i < s.length && /[A-Za-z]/.test(s[i])) {
        var ch = s[i].toLowerCase();
        if (!v || ch !== v.toLowerCase()) return null;
        i++;
        var coef = coefStr ? parseInt(coefStr, 10) : 1;
        k = add(k, Q(sg * coef, 1));
      } else {
        if (!coefStr) return null;
        c = add(c, Q(sg * parseInt(coefStr, 10), 1));
      }
    }
    return L(c, k, v || null);
  }

  /* ---------- Transformations ---------- */
  function applyTf(P, tf) {
    if (tf.type === "shift") {
      var d = typeof tf.d === "object" ? L(0, 1, tf.d.v) : linNum(tf.d);
      if (tf.dir === "left") return pt(linSub(P.x, d), P.y);
      if (tf.dir === "right") return pt(linAdd(P.x, d), P.y);
      if (tf.dir === "up") return pt(P.x, linAdd(P.y, d));
      return pt(P.x, linSub(P.y, d));
    }
    if (tf.type === "reflect") {
      if (tf.axis === "x") return pt(P.x, linNeg(P.y));
      if (tf.axis === "y") return pt(linNeg(P.x), P.y);
      return pt(linSub(linNum(2 * tf.k), P.x), P.y);
    }
    // rotate 90 / 270 about O
    var acw90 = (tf.dir === "acw" && tf.deg === 90) || (tf.dir === "cw" && tf.deg === 270);
    return acw90 ? pt(linNeg(P.y), P.x) : pt(P.y, linNeg(P.x));
  }

  function dirWord(dir) {
    return { left: "leftwards", right: "rightwards", up: "upwards", down: "downwards" }[dir];
  }
  function rotWord(dir) { return dir === "acw" ? "anticlockwise" : "clockwise"; }
  function tfSentence(fromName, toName, tf, withO) {
    if (tf.type === "shift") {
      var dTxt = typeof tf.d === "object" ? tf.d.v : tf.d;
      return fromName + " is translated " + dirWord(tf.dir) + " by " + dTxt + " units to " + toName + ".";
    }
    if (tf.type === "reflect") {
      if (tf.axis === "x") return toName + " is the reflection image of " + fromName + " with respect to the x-axis.";
      if (tf.axis === "y") return toName + " is the reflection image of " + fromName + " with respect to the y-axis.";
      return fromName + " is reflected with respect to the line x = " + tf.k + " to " + toName + ".";
    }
    var orig = withO ? "the origin O" : "O";
    return fromName + " is rotated " + rotWord(tf.dir) + " about " + orig + " through " + tf.deg + "° to " + toName + ".";
  }

  /* ---------- Wrong moves (names used on My progress; tips shown only there) ---------- */
  var TRAPS = {
    noswap:     { name: "Not swapping x and y in a rotation", tip: "A 90° or 270° rotation swaps |x| and |y|. Sketch the legs from O and check the quadrant." },
    rotdir:     { name: "Rotating the wrong way", tip: "Check anticlockwise vs clockwise from the axes. Remember 270° anticlockwise is 90° clockwise." },
    wrongaxis:  { name: "Changing the wrong coordinate", tip: "Left/right or the y-axis changes x. Up/down or the x-axis changes y." },
    shiftdir:   { name: "Shifting in the wrong direction", tip: "Right and up add to the coordinate. Left and down subtract from it." },
    lineflip:   { name: "Wrong reflection across x = k", tip: "Keep equal distance on both sides of x = k. Use x' = 2k − x, not k − x or −x." },
    slopeinv:   { name: "Swapping run and rise in slope", tip: "Slope is vertical rise over horizontal run. Put y₂ − y₁ on top and x₂ − x₁ below." },
    slopesign:  { name: "Sign slip in slope or solving", tip: "Keep the same point order on top and bottom. Watch double negatives like 5 − (−3)." },
    perpcond:   { name: "Mixing up perpendicular and collinear", tip: "Perpendicular lines satisfy m₁ × m₂ = −1. Collinear points have equal slopes m₁ = m₂." },
    whichcoord: { name: "Reading x instead of y (or vice versa)", tip: "Check the final question carefully. The first number is x; the second is y." }
  };

  var KINDS = {
    perp: "Perpendicular / slope",
    unknown: "Find an unknown",
    chain: "Two transformations"
  };
  var FAM_SHORT = {
    perp: "Perpendicular / slope",
    unknown: "Find an unknown",
    chain: "Two transformations"
  };
  var KIND_ORDER = ["perp", "unknown", "chain"];
  var STEP_KINDS = {
    shift: "Translate / reflect",
    rot: "Rotate",
    slope: "Slope & condition"
  };
  var STEP_ORDER = ["shift", "rot", "slope"];

  /* ---------- Step & distractor builders ---------- */
  function optsFrom(right, wrongs, eqFn) {
    var seen = [right], pickedByTrap = {}, traps = [], good = [];
    wrongs.forEach(function (w) {
      if (seen.some(function (u) { return eqFn(u, w); })) return;
      seen.push(w);
      good.push(w);
      if (!pickedByTrap[w.trap]) { pickedByTrap[w.trap] = []; traps.push(w.trap); }
      pickedByTrap[w.trap].push(w);
    });
    var chosen = [];
    shuffle(traps).forEach(function (t) { if (chosen.length < 3) chosen.push(pickedByTrap[t].shift()); });
    var rest = shuffle(good.filter(function (w) { return chosen.indexOf(w) < 0; }));
    while (chosen.length < 3 && rest.length) chosen.push(rest.shift());
    var out = [right].concat(chosen);
    out.forEach(function (o) { o.html = mh(o.key); });
    return out;
  }

  function makeRotStep(fromName, toName, P, tf, withO) {
    var R = applyTf(P, tf);
    var acw90 = (tf.dir === "acw" && tf.deg === 90) || (tf.dir === "cw" && tf.deg === 270);
    var x0 = P.x.c.n, y0 = P.y.c.n, rx = R.x.c.n, ry = R.y.c.n;
    var right = { ok: true, key: ptStr(R), trap: null, pt: R };
    var wrongs = [
      { ok: false, pt: pt(-rx, -ry), trap: "rotdir" },
      { ok: false, pt: pt(-x0, y0), trap: "noswap" },
      { ok: false, pt: pt(x0, -y0), trap: "noswap" },
      { ok: false, pt: pt(-x0, -y0), trap: "noswap" },
      { ok: false, pt: pt(rx, -ry), trap: "rotdir" },
      { ok: false, pt: pt(-rx, ry), trap: "rotdir" }
    ];
    wrongs.forEach(function (w) { w.key = ptStr(w.pt); });
    var opts = optsFrom(right, wrongs, function (a, b) { return ptEq(a.pt, b.pt); });
    var move = (tf.deg === 270
      ? "`270°` " + rotWord(tf.dir) + " = `90°` " + (acw90 ? "anticlockwise" : "clockwise") + ".<br>"
      : "Rotate `90°` " + rotWord(tf.dir) + " about `O`.<br>") +
      "Swap legs: `" + H1 + Math.abs(x0) + HC + "` → vertical, `" + HO + Math.abs(y0) + HC + "` → horizontal.<br>" +
      "Read quadrant signs: `" + toName + ptHlStr(R, HO, H1) + "`.";
    var showName = fromName === "point" ? "The point is `" + ptStr(P) + "`." : "The coordinates of `" + fromName + "` are `" + ptStr(P) + "`.";
    return {
      kind: "rot",
      from: fromName + ptStr(P),
      to: toName + ptStr(R),
      soFar: toName + " = " + ptStr(R),
      hlFrom: fromName + ptHlStr(P, H1, HO),
      hlTo: toName + ptHlStr(R, HO, H1),
      hlOp: "→",
      how: "Rotate `" + fromName + ptStr(P) + "` `" + tf.deg + "°` " + (tf.dir === "acw" ? "ACW" : "CW") + " about `O`:",
      move: move,
      s1show: showName + "<br>" + tfSentence(fromName, toName, tf, withO),
      s1prompt: "What are the coordinates of `" + toName + "`?",
      opts: opts,
      wrongs: wrongs,
      rightPt: R
    };
  }

  function makeShiftStep(fromName, toName, P, tf) {
    var R = applyTf(P, tf);
    var right = { ok: true, key: ptStr(R), trap: null, pt: R };
    var wrongs = [], hlFrom, hlTo, move, how;
    if (tf.type === "shift") {
      var dLin = typeof tf.d === "object" ? L(0, 1, tf.d.v) : linNum(tf.d);
      var dStr = typeof tf.d === "object" ? tf.d.v : String(tf.d);
      var isHoriz = tf.dir === "left" || tf.dir === "right";
      var opp = tf.dir === "left" ? pt(linAdd(P.x, dLin), P.y)
        : tf.dir === "right" ? pt(linSub(P.x, dLin), P.y)
        : tf.dir === "up" ? pt(P.x, linSub(P.y, dLin))
        : pt(P.x, linAdd(P.y, dLin));
      wrongs.push({ ok: false, pt: opp, trap: "shiftdir" });
      if (isHoriz) {
        wrongs.push({ ok: false, pt: pt(P.x, linAdd(P.y, dLin)), trap: "wrongaxis" });
        wrongs.push({ ok: false, pt: pt(P.x, linSub(P.y, dLin)), trap: "wrongaxis" });
        hlFrom = fromName + ptHlStr(P, H1, null);
        hlTo = toName + ptHlStr(R, H1, null);
        var sym = tf.dir === "left" ? "−" : "+";
        move = "Translate " + dirWord(tf.dir) + " by `" + dStr + "` units.<br>Only `x` changes: `" + H1 + linStr(P.x) + " " + sym + " " + dStr + HC + " = " + H1 + linStr(R.x) + HC + "`.";
      } else {
        wrongs.push({ ok: false, pt: pt(linAdd(P.x, dLin), P.y), trap: "wrongaxis" });
        wrongs.push({ ok: false, pt: pt(linSub(P.x, dLin), P.y), trap: "wrongaxis" });
        hlFrom = fromName + ptHlStr(P, null, HO);
        hlTo = toName + ptHlStr(R, null, HO);
        var symV = tf.dir === "down" ? "−" : "+";
        move = "Translate " + dirWord(tf.dir) + " by `" + dStr + "` units.<br>Only `y` changes: `" + HO + linStr(P.y) + " " + symV + " " + dStr + HC + (isZero(R.y.k) ? " = " + HO + linStr(R.y) + HC : "") + "`.";
      }
      how = "Translate `" + fromName + ptStr(P) + "` " + tf.dir + " by `" + dStr + "`:";
    } else if (tf.axis === "x") {
      wrongs.push({ ok: false, pt: pt(linNeg(P.x), P.y), trap: "wrongaxis" });
      wrongs.push({ ok: false, pt: pt(linNeg(P.x), linNeg(P.y)), trap: "wrongaxis" });
      if (Math.abs(P.x.c.n) !== Math.abs(P.y.c.n)) wrongs.push({ ok: false, pt: pt(P.y, linNeg(P.x)), trap: "noswap" });
      wrongs.push({ ok: false, pt: pt(P.x, P.y), trap: "shiftdir" });
      hlFrom = fromName + ptHlStr(P, null, HO);
      hlTo = toName + ptHlStr(R, null, HO);
      move = "Reflect in the `x`-axis.<br>Keep `x = " + linStr(P.x) + "`; flip `y` to `" + HO + linStr(R.y) + HC + "`.";
      how = "Reflect `" + fromName + ptStr(P) + "` in the `x`-axis:";
    } else if (tf.axis === "y") {
      wrongs.push({ ok: false, pt: pt(P.x, linNeg(P.y)), trap: "wrongaxis" });
      wrongs.push({ ok: false, pt: pt(linNeg(P.x), linNeg(P.y)), trap: "wrongaxis" });
      if (Math.abs(P.x.c.n) !== Math.abs(P.y.c.n)) wrongs.push({ ok: false, pt: pt(linNeg(P.y), P.x), trap: "noswap" });
      wrongs.push({ ok: false, pt: pt(P.x, P.y), trap: "shiftdir" });
      hlFrom = fromName + ptHlStr(P, H1, null);
      hlTo = toName + ptHlStr(R, H1, null);
      move = "Reflect in the `y`-axis.<br>Flip `x` to `" + H1 + linStr(R.x) + HC + "`; keep `y = " + linStr(P.y) + "`.";
      how = "Reflect `" + fromName + ptStr(P) + "` in the `y`-axis:";
    } else {
      // reflect in x = k
      var k = tf.k, x0 = P.x.c.n, y0 = P.y.c.n;
      wrongs.push({ ok: false, pt: pt(k - x0, y0), trap: "lineflip" });
      wrongs.push({ ok: false, pt: pt(-x0, y0), trap: "lineflip" });
      wrongs.push({ ok: false, pt: pt(2 * k + x0, y0), trap: "lineflip" });
      wrongs.push({ ok: false, pt: pt(x0, 2 * k - y0), trap: "wrongaxis" });
      hlFrom = fromName + ptHlStr(P, H1, null);
      hlTo = toName + ptHlStr(R, H1, null);
      move = "Reflect in the line `x = " + ns(k) + "`.<br>Equal distance: `x' = 2(" + ns(k) + ") − " + H1 + ns(x0) + HC + " = " + H1 + ns(R.x.c.n) + HC + "`.";
      how = "Reflect `" + fromName + ptStr(P) + "` in `x = " + ns(k) + "`:";
    }
    wrongs.forEach(function (w) { w.key = ptStr(w.pt); });
    var opts = optsFrom(right, wrongs, function (a, b) { return ptEq(a.pt, b.pt); });
    var showLead = fromName === "Point"
      ? "A point has coordinates `" + ptStr(P) + "`."
      : "The coordinates of `" + fromName + "` are `" + ptStr(P) + "`.";
    var fromRef = fromName === "Point" ? "The point" : fromName;
    var dispFrom = fromName === "Point" ? ptStr(P) : fromName + ptStr(P);
    if (fromName === "Point") {
      hlFrom = ptHlStr(P, tf.axis === "x" || tf.dir === "up" || tf.dir === "down" ? null : H1, tf.axis === "x" || tf.dir === "up" || tf.dir === "down" ? HO : null);
    }
    return {
      kind: "shift",
      from: dispFrom,
      to: toName + ptStr(R),
      soFar: toName + " = " + ptStr(R),
      hlFrom: hlFrom,
      hlTo: hlTo,
      hlOp: "→",
      how: how,
      move: move,
      s1show: showLead + "<br>" + tfSentence(fromRef, toName, tf, false),
      s1prompt: "What are the coordinates of `" + toName + "`?",
      opts: opts,
      wrongs: wrongs,
      rightPt: R
    };
  }

  function slopeQ(P1, P2) {
    var dy = P1.y.c.n - P2.y.c.n, dx = P1.x.c.n - P2.x.c.n;
    return Q(dy, dx);
  }
  function diffPair(a, b) { return ns(a) + (b < 0 ? " − (" + ns(b) + ")" : " − " + ns(b)); }
  function slopeFormula(P1, P2) {
    return "[[" + HO + diffPair(P1.y.c.n, P2.y.c.n) + HC + "/" + H1 + diffPair(P1.x.c.n, P2.x.c.n) + HC + "]]";
  }

  function makeSingleSlopeStep(n1, P1, n2, P2) {
    var m = slopeQ(P1, P2);
    var right = { ok: true, key: fracShow(m), trap: null, q: m };
    var wrongs = [
      { ok: false, q: neg(m), trap: "slopesign" },
      { ok: false, q: div(1, m), trap: "slopeinv" },
      { ok: false, q: div(-1, m), trap: "slopesign" }
    ];
    // Extra sign-slip candidate if distinct
    var dySlip = P1.y.c.n + P2.y.c.n, dx = P1.x.c.n - P2.x.c.n;
    if (dySlip !== 0 && dx !== 0) wrongs.push({ ok: false, q: Q(dySlip, dx), trap: "slopesign" });
    wrongs.forEach(function (w) { w.key = fracShow(w.q); });
    var opts = optsFrom(right, wrongs, function (a, b) { return eq(a.q, b.q); });
    var name = "m_{" + n1 + n2 + "}";
    var fml = slopeFormula(P1, P2);
    var ansS = fracShow(m);
    return {
      kind: "slope",
      from: "m_{" + n1 + n2 + "}",
      to: fml.replace(/[‹«›]/g, "") + " = " + ansS,
      soFar: name + " = " + ansS,
      soFarRows: [[name, "=", ansS]],
      hlFrom: name,
      hlTo: fml + " = " + ansS,
      hlOp: "=",
      how: "Find the slope of `" + n1 + n2 + "`:",
      move: "Slope `= " + HO + "Δy" + HC + " ÷ " + H1 + "Δx" + HC + "`.<br>`" + name + " = " + fml + " = " + ansS + "`.",
      s1show: "`" + n1 + ptStr(P1) + "` and `" + n2 + ptStr(P2) + "`.",
      s1prompt: "What is the slope of `" + n1 + n2 + "`?",
      opts: opts,
      wrongs: wrongs,
      rightQ: m,
      fml: fml
    };
  }

  function makePerpSecondStep(n1, P1, n2, P2, p1, q1, m1, askYn) {
    var m2 = slopeQ(P1, P2), prod = mul(m1, m2), isPerp = eq(prod, Q(-1));
    var mName = "m_{" + n1 + n2 + "}", m1Name = "m_{" + p1 + q1 + "}";
    var fml = slopeFormula(P1, P2);
    function lbl(mq, yn) {
      if (!askYn) return mName + " = " + fracShow(mq);
      return mName + " = " + fracShow(mq) + ", " + yn;
    }
    var rightYn = isPerp ? "Yes" : "No";
    var right = { ok: true, key: lbl(m2, rightYn), trap: null, q: m2, yn: rightYn };
    var wrongs = [];
    if (!askYn) {
      wrongs.push({ ok: false, q: neg(m2), trap: "slopesign" });
      wrongs.push({ ok: false, q: div(1, m2), trap: "slopeinv" });
      wrongs.push({ ok: false, q: div(-1, m2), trap: "perpcond" });
    } else {
      wrongs.push({ ok: false, q: m2, yn: isPerp ? "No" : "Yes", trap: "perpcond" });
      var negM2 = neg(m2), negIsPerp = eq(mul(m1, negM2), Q(-1));
      wrongs.push({ ok: false, q: negM2, yn: negIsPerp ? "Yes" : "No", trap: "slopesign" });
      var invM2 = div(1, m2), invIsPerp = eq(mul(m1, invM2), Q(-1));
      wrongs.push({ ok: false, q: invM2, yn: invIsPerp ? "Yes" : "No", trap: "slopeinv" });
      var negInvM2 = div(-1, m2), niIsPerp = eq(mul(m1, negInvM2), Q(-1));
      wrongs.push({ ok: false, q: negInvM2, yn: niIsPerp ? "Yes" : "No", trap: "slopesign" });
    }
    wrongs.forEach(function (w) { w.key = lbl(w.q, w.yn); });
    var opts = optsFrom(right, wrongs, function (a, b) {
      return eq(a.q, b.q) && (!askYn || a.yn === b.yn);
    });
    var prodLine = "`" + m1Name + " × " + mName + " = " + fracShow(m1) + " × " + (m2.n < 0 ? "(" + fracShow(m2) + ")" : fracShow(m2)) +
      " = " + fracShow(prod) + (isPerp ? "" : " ≠ −1") + "`";
    var move = "Slope `" + mName + " = " + fml + " = " + fracShow(m2) + "`.<br>" +
      prodLine + (askYn ? (isPerp ? " → Yes, `⊥`." : " → No, not `⊥`.") : ".");
    return {
      kind: "slope",
      from: mName,
      to: fml.replace(/[‹«›]/g, "") + " = " + fracShow(m2),
      soFar: mName + " = " + fracShow(m2) + ", " + m1Name + " × " + mName + " = " + fracShow(prod) + (askYn ? " (" + rightYn + ")" : ""),
      soFarRows: [[mName, "=", fracShow(m2)], [m1Name + " × " + mName, "=", fracShow(prod) + (askYn ? " (" + rightYn + ")" : "")]],
      hlFrom: mName,
      hlTo: fml + " = " + fracShow(m2),
      hlOp: "=",
      how: "Find `" + mName + "` and multiply slopes:",
      move: move,
      s1show: "`" + n1 + ptStr(P1) + "`, `" + n2 + ptStr(P2) + "`, and `" + m1Name + " = " + fracShow(m1) + "`.",
      s1prompt: askYn
        ? "Find `" + mName + "` and check if `" + p1 + q1 + " ⊥ " + n1 + n2 + "`."
        : "What is `" + mName + "`?",
      opts: opts,
      wrongs: wrongs,
      rightQ: m2,
      prodQ: prod,
      isPerp: isPerp,
      fml: fml
    };
  }

  /* ---------- Build the 10 forms & their twins ---------- */
  var UNK_LETTERS = ["r", "t", "k", "h", "m", "n"];
  var FORMS = {
    "2026":   { paper: "2026 Q3",      family: "unknown", spec: { kind: "2026",   P: [-6, 5], Q: [2, 1], unk: "r", dir: "down" } },
    "2025":   { paper: "2025 Q4",      family: "unknown", spec: { kind: "2025",   A: [4, -2], tf1: { type: "rotate", dir: "cw", deg: 90 }, unk: "t", dir: "up" } },
    "2022":   { paper: "2022 Q7",      family: "perp",    spec: { kind: "2022",   P1: [12, -5], P2: [-3, -7], names: ["S", "T", "S'", "T'"], tf1: { type: "rotate", dir: "acw", deg: 90 }, tf2: { type: "reflect", axis: "x" } } },
    "2017":   { paper: "2017 Q6",      family: "perp",    spec: { kind: "2017",   P1: [-3, 4], P2: [9, -9], names: ["A", "B", "A'", "B'"], tf1: { type: "rotate", dir: "acw", deg: 90 }, tf2: { type: "reflect", axis: "x" } } },
    "2014":   { paper: "2014 Q8",      family: "perp",    spec: { kind: "2014",   P1: [-3, 5], P2: [2, -7], names: ["P", "Q", "P'", "Q'"], tf1: { type: "rotate", dir: "acw", deg: 270 }, tf2: { type: "shift", dir: "left", d: 21 } } },
    "Mock":   { paper: "Mock 1 Q7",    family: "perp",    spec: { kind: "Mock",   P1: [5, 1], P2: [-2, -2], names: ["P", "Q", "P'", "Q'"], tf1: { type: "rotate", dir: "acw", deg: 90 }, tf2: { type: "reflect", axis: "y" } } },
    "2026P2": { paper: "2026 P2 Q24",  family: "chain",   spec: { kind: "2026P2", P: [3, 1], names: ["Point", "U", "V"], tf1: { type: "shift", dir: "left", d: 5 }, tf2: { type: "rotate", dir: "acw", deg: 270 }, ask: "y" } },
    "2024P2": { paper: "2024 P2 Q24",  family: "chain",   spec: { kind: "2024P2", P: [-3, -8], names: ["U", "V", "W"], tf1: { type: "rotate", dir: "acw", deg: 90 }, tf2: { type: "reflect", axis: "vline", k: 2 }, ask: "x" } },
    "2021P2": { paper: "2021 P2 Q23",  family: "chain",   spec: { kind: "2021P2", P: [7, -5], names: ["P", "Q", "R"], tf1: { type: "reflect", axis: "y" }, tf2: { type: "rotate", dir: "cw", deg: 90 }, ask: "x" } },
    "2019P2": { paper: "2019 P2 Q25",  family: "chain",   spec: { kind: "2019P2", P: [-5, -2], names: ["A", "B", "C"], tf1: { type: "shift", dir: "right", d: 9 }, tf2: { type: "rotate", dir: "acw", deg: 90 }, ask: "y" } }
  };

  var KEYS = {
    "2026":   { R: [-6, "5 − r"], r: 20 },
    "2025":   { B: [-2, -4], t: 5 },
    "2022":   { S1: [5, 12], T1: [-3, 7], m: Q(5, 8) },
    "2017":   { A1: [-4, -3], B1: [9, 9], m1: Q(-13, 12), m2: Q(12, 13), prod: Q(-1) },
    "2014":   { P1: [5, 3], Q1: [-19, -7], m1: Q(-12, 5), m2: Q(5, 12), prod: Q(-1) },
    "Mock":   { P1: [-1, 5], Q1: [2, -2], m1: Q(3, 7), m2: Q(-7, 3), prod: Q(-1), yn: "Yes" },
    "2026P2": { U: [-2, 1], V: [1, 2], ans: 2 },
    "2024P2": { V: [8, -3], W: [-4, -3], ans: -4 },
    "2021P2": { Q: [-7, -5], R: [-5, 7], ans: -5 },
    "2019P2": { B: [4, -2], C: [2, 4], ans: 4 }
  };
  var REAL_ORDER = ["2026", "2025", "2022", "2017", "2014", "Mock", "2026P2", "2024P2", "2021P2", "2019P2"];

  /* ---------- Inline SVG coordinate sketcher ---------- */
  function fmtPtLbl(name, x, y) {
    return (name === "Point" ? "" : name) + "(" + ns(x) + ", " + ns(y) + ")";
  }
  function coordSvg(cfg, aria) {
    // cfg: { pts: [{ name, x, y, cls, lbl, dx, dy }], segs: [{ x1,y1,x2,y2,cls,s }], legs: [...], arcs: [...], mirrors: [...], slopeTri: [...], ra: [...], grpPts: [...] }
    var W = 360, H = 250, PL = 36, PR = 40, PT = 26, PB = 26;
    var xs = [0], ys = [0];
    cfg.pts.forEach(function (p) { xs.push(p.x); ys.push(p.y); });
    (cfg.mirrors || []).forEach(function (m) { if (m.k !== undefined) xs.push(m.k); });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var spanX = Math.max(4, maxX - minX), spanY = Math.max(4, maxY - minY);
    var padX = Math.max(1.5, spanX * 0.16), padY = Math.max(1.5, spanY * 0.16);
    var x0 = minX - padX, x1 = maxX + padX, y0 = minY - padY, y1 = maxY + padY;
    var pw = W - PL - PR, ph = H - PT - PB;
    var sc = Math.min(pw / (x1 - x0), ph / (y1 - y0));
    var ox = PL + (pw - sc * (x1 - x0)) / 2 - x0 * sc;
    var oy = PT + (ph - sc * (y1 - y0)) / 2 + y1 * sc;
    function sx(x) { return +(ox + x * sc).toFixed(1); }
    function sy(y) { return +(oy - y * sc).toFixed(1); }

    var axX = sx(0), axY = sy(0);
    var g = "";
    // Axes
    var lx = 14, rx = W - 18, ty = 14, by = H - 14;
    g += "<line class=\"axis\" x1=\"" + lx + "\" y1=\"" + axY + "\" x2=\"" + rx + "\" y2=\"" + axY + "\"/>";
    g += "<polygon points=\"" + rx + "," + axY + " " + (rx - 6) + "," + (axY - 3.5) + " " + (rx - 6) + "," + (axY + 3.5) + "\" fill=\"#231f20\"/>";
    g += "<line class=\"axis\" x1=\"" + axX + "\" y1=\"" + by + "\" x2=\"" + axX + "\" y2=\"" + ty + "\"/>";
    g += "<polygon points=\"" + axX + "," + ty + " " + (axX - 3.5) + "," + (ty + 6) + " " + (axX + 3.5) + "," + (ty + 6) + "\" fill=\"#231f20\"/>";
    g += "<text class=\"ax\" x=\"" + (rx - 2) + "\" y=\"" + (axY + 16) + "\" text-anchor=\"end\">x</text>";
    g += "<text class=\"ax\" x=\"" + (axX + 9) + "\" y=\"" + (ty + 11) + "\">y</text>";

    function wrapGrp(s, body) {
      return s !== undefined && s !== null ? "<g class=\"rgs\" data-s=\"" + s + "\">" + body + "</g>" : body;
    }

    // Mirrors (vertical x = k or axis highlight)
    (cfg.mirrors || []).forEach(function (m) {
      var h = "";
      if (m.axis === "x") {
        h += "<line class=\"mirror\" x1=\"" + lx + "\" y1=\"" + axY + "\" x2=\"" + (rx - 8) + "\" y2=\"" + axY + "\"/>";
      } else if (m.axis === "y") {
        h += "<line class=\"mirror\" x1=\"" + axX + "\" y1=\"" + by + "\" x2=\"" + axX + "\" y2=\"" + (ty + 8) + "\"/>";
      } else {
        var mx = sx(m.k);
        h += "<line class=\"mirror\" x1=\"" + mx + "\" y1=\"" + by + "\" x2=\"" + mx + "\" y2=\"" + (ty + 8) + "\"/>";
        h += "<text class=\"lbl-m\" x=\"" + (mx + 4) + "\" y=\"" + (ty + 22) + "\">x = " + esc(ns(m.k)) + "</text>";
      }
      g += wrapGrp(m.s, h);
    });

    // Origin dot & label (choose quadrant around O clear of axis legs and nearby points)
    var oCands = [
      { dx: -7, dy: 16, qx: -1, qy: -1 },
      { dx: 7, dy: 16, qx: 1, qy: -1 },
      { dx: -7, dy: -7, qx: -1, qy: 1 },
      { dx: 7, dy: -7, qx: 1, qy: 1 }
    ];
    function hasAxisLeg(dirX, dirY) {
      return (cfg.legs || []).some(function (lg) {
        if (dirY && lg.x1 === 0 && lg.x2 === 0 && (dirY < 0 ? Math.min(lg.y1, lg.y2) < 0 : Math.max(lg.y1, lg.y2) > 0)) return true;
        if (dirX && lg.y1 === 0 && lg.y2 === 0 && (dirX < 0 ? Math.min(lg.x1, lg.x2) < 0 : Math.max(lg.x1, lg.x2) > 0)) return true;
        return false;
      });
    }
    var oPick = oCands.filter(function (c) {
      return !hasAxisLeg(0, c.qy) && !hasAxisLeg(c.qx, 0) &&
        !cfg.pts.some(function (p) { return Math.sign(p.x) === c.qx && Math.sign(p.y) === c.qy && Math.hypot(p.x, p.y) < 4; });
    })[0] || oCands.filter(function (c) { return !hasAxisLeg(0, c.qy); })[0] || oCands[0];
    var oDx = oPick.dx, oDy = oPick.dy;

    // Points and collision-free labels (exact text-box bounds check)
    var boxes = [{ x0: axX + oDx - (oDx < 0 ? 16 : 0), x1: axX + oDx + (oDx < 0 ? 0 : 16), y0: axY + oDy - 13, y1: axY + oDy + 3 }];
    function boxFor(cx, cy, dx, dy, anchor, txt) {
      var w = txt.length * 7.5 + 4, lx = cx + dx, ly = cy + dy;
      var xA = anchor === "start" ? lx : anchor === "end" ? lx - w : lx - w / 2;
      return { lx: lx, ly: ly, anchor: anchor, x0: xA, x1: xA + w, y0: ly - 13, y1: ly + 3 };
    }
    function clash(b, own) {   // how much of b is covered by labels already placed (for a least-bad spot)
      return boxes.reduce(function (t, q0) {
        if (q0.own === own) return t;
        var w = Math.min(b.x1, q0.x1 + 3) - Math.max(b.x0, q0.x0 - 3), h = Math.min(b.y1, q0.y1 + 2) - Math.max(b.y0, q0.y0 - 2);
        return t + (w > 0 && h > 0 ? w * h : 0);
      }, 0) + (b.x0 < 6 || b.x1 > W - 6 || b.y0 < 10 || b.y1 > H - 4 ? 1e6 : 0);
    }
    function fits(b, own) {
      if (b.x0 < 6 || b.x1 > W - 6 || b.y0 < 10 || b.y1 > H - 4) return false;
      return !boxes.some(function (q0) { return q0.own !== own && b.x0 < q0.x1 + 3 && b.x1 + 3 > q0.x0 && b.y0 < q0.y1 + 2 && b.y1 + 2 > q0.y0; });
    }
    // the axis letters, mirror labels, dots and rotation arcs are things a label must not cover either
    boxes.push({ x0: rx - 12, x1: rx, y0: axY + 3, y1: axY + 19 }, { x0: axX + 7, x1: axX + 19, y0: ty, y1: ty + 14 });
    (cfg.mirrors || []).forEach(function (m) { if (m.axis !== "x" && m.axis !== "y") { var mx = sx(m.k); boxes.push({ x0: mx + 2, x1: mx + 4 + 8 * ("x = " + ns(m.k)).length, y0: ty + 8, y1: ty + 26 }); } });
    cfg.pts.forEach(function (p, i) { var cx = sx(p.x), cy = sy(p.y); boxes.push({ x0: cx - 4, x1: cx + 4, y0: cy - 4, y1: cy + 4, own: "pt" + i }); });
    (cfg.arcs || []).forEach(function (a) {
      var r = Math.min(26, Math.max(14, Math.hypot(sx(a.x1) - axX, sy(a.y1) - axY) * 0.32));
      var a1 = Math.atan2(-(sy(a.y1) - axY), sx(a.x1) - axX), a2 = Math.atan2(-(sy(a.y2) - axY), sx(a.x2) - axX);
      var d = a2 - a1; if (a.cw) { while (d > 0) d -= 2 * Math.PI; } else { while (d < 0) d += 2 * Math.PI; }
      for (var k = 0; k <= 6; k++) { var t = a1 + d * k / 6, px = axX + r * Math.cos(t), py = axY - r * Math.sin(t); boxes.push({ x0: px - 2, x1: px + 2, y0: py - 2, y1: py + 2 }); }
    });
    // Radii / guide segments
    (cfg.segs || []).forEach(function (sg) {
      var h = "<line class=\"" + (sg.cls || "seg") + "\" x1=\"" + sx(sg.x1) + "\" y1=\"" + sy(sg.y1) + "\" x2=\"" + sx(sg.x2) + "\" y2=\"" + sy(sg.y2) + "\"/>";
      g += wrapGrp(sg.s, h);
    });

    // Legs (L-shapes or slope triangles or mirror distances)
    (cfg.legs || []).forEach(function (lg) {
      var px1 = sx(lg.x1), py1 = sy(lg.y1), px2 = sx(lg.x2), py2 = sy(lg.y2);
      var h = "<line class=\"" + lg.cls + "\" x1=\"" + px1 + "\" y1=\"" + py1 + "\" x2=\"" + px2 + "\" y2=\"" + py2 + "\"/>";
      if (lg.ra && lg.cx !== undefined) {
        var rcx = sx(lg.cx), rcy = sy(lg.cy), sz = 7;
        var sxDir = px1 !== rcx ? (px1 > rcx ? sz : -sz) : (px2 > rcx ? sz : -sz);
        var syDir = py1 !== rcy ? (py1 > rcy ? sz : -sz) : (py2 > rcy ? sz : -sz);
        h += "<polyline class=\"ra\" points=\"" + (rcx + sxDir) + "," + rcy + " " + (rcx + sxDir) + "," + (rcy + syDir) + " " + rcx + "," + (rcy + syDir) + "\"/>";
      }
      if (lg.lbl) {
        // try the given side (middle, then a quarter along the leg), then the other side; keep the first spot that is clear
        var mx = (px1 + px2) / 2, my = (py1 + py2) / 2;
        var ldx = lg.ldx || 0, ldy = lg.ldy || 0;
        var horiz = Math.abs(py1 - py2) < 0.5, len = horiz ? Math.abs(px2 - px1) : Math.abs(py2 - py1);
        var other = horiz ? [ldx, ldy > 0 ? -6 : 15] : [ldx ? -ldx : 8, ldy];
        var lc = [[ldx, ldy, 0], [ldx, ldy, -len / 4], [ldx, ldy, len / 4], other.concat(0), other.concat(-len / 4), other.concat(len / 4)];
        var lp = null;
        for (var li = 0; li < lc.length && !lp; li++) {
          var ax = lc[li][0] < 0 ? "end" : lc[li][0] > 0 ? "start" : "middle";
          var lb = boxFor(horiz ? mx + lc[li][2] : mx, horiz ? my : my + lc[li][2], lc[li][0], lc[li][1], ax, lg.lbl);
          if (fits(lb)) lp = lb;
        }
        if (!lp) {
          lc.forEach(function (c) {
            var b = boxFor(horiz ? mx + c[2] : mx, horiz ? my : my + c[2], c[0], c[1], c[0] < 0 ? "end" : c[0] > 0 ? "start" : "middle", lg.lbl);
            if (!lp || clash(b) < clash(lp)) lp = b;
          });
        }
        boxes.push(lp);
        h += "<text class=\"" + (lg.lcls || "") + "\" x=\"" + lp.lx.toFixed(1) + "\" y=\"" + lp.ly.toFixed(1) + "\" text-anchor=\"" + lp.anchor + "\">" + esc(lg.lbl) + "</text>";
      }
      g += wrapGrp(lg.s, h);
    });

    // Rotation arcs around O
    (cfg.arcs || []).forEach(function (a) {
      var r = Math.min(26, Math.max(14, Math.hypot(sx(a.x1) - axX, sy(a.y1) - axY) * 0.32));
      var a1 = Math.atan2(-(sy(a.y1) - axY), sx(a.x1) - axX);
      var a2 = Math.atan2(-(sy(a.y2) - axY), sx(a.x2) - axX);
      var sx1 = axX + r * Math.cos(a1), sy1 = axY - r * Math.sin(a1);
      var sx2 = axX + r * Math.cos(a2), sy2 = axY - r * Math.sin(a2);
      var sweep = a.cw ? 1 : 0;
      var large = a.large ? 1 : 0;
      var h = "<path class=\"arc\" d=\"M " + sx1.toFixed(1) + " " + sy1.toFixed(1) + " A " + r.toFixed(1) + " " + r.toFixed(1) + " 0 " + large + " " + sweep + " " + sx2.toFixed(1) + " " + sy2.toFixed(1) + "\"/>";
      // tiny arrowhead at (sx2, sy2)
      var tang = a.cw ? a2 - Math.PI / 2 : a2 + Math.PI / 2;
      var ah = 5;
      var p1x = sx2 - ah * Math.cos(tang - 0.5), p1y = sy2 + ah * Math.sin(tang - 0.5);
      var p2x = sx2 - ah * Math.cos(tang + 0.5), p2y = sy2 + ah * Math.sin(tang + 0.5);
      h += "<polyline class=\"arc\" points=\"" + p1x.toFixed(1) + "," + p1y.toFixed(1) + " " + sx2.toFixed(1) + "," + sy2.toFixed(1) + " " + p2x.toFixed(1) + "," + p2y.toFixed(1) + "\"/>";
      g += wrapGrp(a.s, h);
    });

    g += "<circle class=\"dot-org\" cx=\"" + axX + "\" cy=\"" + axY + "\" r=\"3\"/>";
    g += "<text class=\"ax\" x=\"" + (axX + oDx) + "\" y=\"" + (axY + oDy) + "\" text-anchor=\"" + (oDx < 0 ? "end" : "start") + "\">O</text>";
    cfg.pts.forEach(function (p, pi) {
      var cx = sx(p.x), cy = sy(p.y);
      var hLeg = (cfg.legs || []).filter(function (lg) {
        return lg.y1 === p.y && lg.y2 === p.y && lg.x1 !== lg.x2 && (lg.x1 === p.x || lg.x2 === p.x) && lg.x1 !== 0 && lg.x2 !== 0;
      })[0];
      var cands = [];
      if (p.dx !== undefined && p.dy !== undefined) {
        cands.push([p.dx, p.dy, p.dx > 0 ? "start" : p.dx < 0 ? "end" : "middle"]);
      } else if (hLeg) {
        var otherX = hLeg.x1 === p.x ? hLeg.x2 : hLeg.x1;
        var sdx = p.x < otherX ? -8 : 8, sa = sdx < 0 ? "end" : "start";
        cands.push([sdx, 4, sa], [0, p.y < 0 ? 17 : -9, "middle"], [0, p.y < 0 ? -9 : 17, "middle"], [-sdx, 4, sdx < 0 ? "start" : "end"]);
      } else {
        var dx0 = p.x >= 0 ? 7 : -7, a0 = dx0 > 0 ? "start" : "end";
        var dy0 = p.y >= 0 ? -7 : 16, dyOpp = p.y >= 0 ? 16 : -7;
        cands.push([dx0, dy0, a0], [dx0, dyOpp, a0], [-dx0, dy0, a0 === "start" ? "end" : "start"], [-dx0, dyOpp, a0 === "start" ? "end" : "start"], [dx0, dy0 + (dy0 < 0 ? -16 : 16), a0], [-dx0, dyOpp + (dyOpp < 0 ? -16 : 16), a0 === "start" ? "end" : "start"]);
      }
      // if every usual spot is taken, try a wider ring round the dot before giving up
      cands.push([8, -8, "start"], [-8, -8, "end"], [8, 17, "start"], [-8, 17, "end"], [0, -10, "middle"], [0, 21, "middle"],
        [8, -22, "start"], [-8, -22, "end"], [8, 31, "start"], [-8, 31, "end"]);
      var picked = null;
      for (var ci = 0; ci < cands.length; ci++) {
        var cand = boxFor(cx, cy, cands[ci][0], cands[ci][1], cands[ci][2], p.lbl);
        if (fits(cand, "pt" + pi)) { picked = cand; break; }
      }
      if (!picked) cands.forEach(function (c) {
        var b = boxFor(cx, cy, c[0], c[1], c[2], p.lbl);
        if (!picked || clash(b, "pt" + pi) < clash(picked, "pt" + pi)) picked = b;
      });
      picked.lx = Math.max(6, Math.min(W - 6, picked.lx));
      picked.ly = Math.max(16, Math.min(H - 6, picked.ly));
      boxes.push(picked);
      var h = "<circle class=\"" + (p.img ? "dot-img" : "dot") + "\" cx=\"" + cx + "\" cy=\"" + cy + "\" r=\"4.2\"/>";
      h += "<text class=\"pt" + (p.img ? " pt-img" : "") + "\" x=\"" + picked.lx + "\" y=\"" + picked.ly + "\" text-anchor=\"" + picked.anchor + "\">" + esc(p.lbl) + "</text>";
      g += wrapGrp(p.s, h);
    });

    return "<svg class=\"coord\" viewBox=\"0 0 " + W + " " + H + "\" role=\"img\" aria-label=\"" + esc(aria || "Coordinate plane sketch") + "\">" + g + "</svg>";
  }

  function rotSvgBits(x0, y0, rx, ry, tf, stepS) {
    // Original L-legs from O: horizontal blue (0,0)->(x0,0), vertical amber (x0,0)->(x0,y0)
    // Rotated L-legs from O: vertical blue (0,0)->(0,ry), horizontal amber (0,ry)->(rx,ry)
    var cw = !((tf.dir === "acw" && tf.deg === 90) || (tf.dir === "cw" && tf.deg === 270));
    return {
      origLegs: [
        { x1: 0, y1: 0, x2: x0, y2: 0, cls: "leg-x", lcls: "lbl-x", lbl: String(Math.abs(x0)), ldx: 0, ldy: y0 >= 0 ? 15 : -6 },
        { x1: x0, y1: 0, x2: x0, y2: y0, cls: "leg-y", lcls: "lbl-y", lbl: String(Math.abs(y0)), ldx: x0 >= 0 ? 7 : -7, ldy: 4, ra: true, cx: x0, cy: 0 }
      ],
      imgLegs: [
        { x1: 0, y1: 0, x2: 0, y2: ry, cls: "leg-x dash", lcls: "lbl-x", lbl: String(Math.abs(x0)), ldx: rx >= 0 ? -7 : 7, ldy: 4, s: stepS },
        { x1: 0, y1: ry, x2: rx, y2: ry, cls: "leg-y dash", lcls: "lbl-y", lbl: String(Math.abs(y0)), ldx: 0, ldy: ry >= 0 ? -6 : 15, ra: true, cx: 0, cy: ry, s: stepS }
      ],
      segs: [
        { x1: 0, y1: 0, x2: x0, y2: y0, cls: "rad" },
        { x1: 0, y1: 0, x2: rx, y2: ry, cls: "rad", s: stepS }
      ],
      arcs: [{ x1: x0, y1: y0, x2: rx, y2: ry, cw: cw, large: false, s: stepS }]
    };
  }

  /* ---------- Build question items for all 10 forms ---------- */
  function build(key, spec, real) {
    var it = {
      form: key,
      paper: FORMS[key].paper,
      label: real ? FORMS[key].paper : "Twin of " + FORMS[key].paper,
      real: !!real,
      spec: clone(spec),
      family: FORMS[key].family,
      kind: FORMS[key].family,
      kindName: KINDS[FORMS[key].family],
      unk: spec.unk || null,
      letters: spec.unk ? [spec.unk] : []
    };

    var steps = [], rows = [], solEqs = [], check = [], faster = [], svgCfg = null;

    if (spec.kind === "2026") {
      var P = pt(spec.P[0], spec.P[1]), Qp = pt(spec.Q[0], spec.Q[1]), v = spec.unk;
      var st1 = makeShiftStep("P", "R", P, { type: "shift", dir: spec.dir, d: { v: v } });
      var R = st1.rightPt;
      var dx = P.x.c.n - Qp.x.c.n, dy = P.y.c.n - Qp.y.c.n;
      var mPQ = Q(dy, dx);
      var rVal = dy + (dx * dx) / dy;
      var Rnum = pt(P.x.c.n, P.y.c.n - rVal);

      // Step 2: slopes m_PQ and m_QR
      var qrNum = L(dy, -1, v), mQRstr = "[[" + linStr(qrNum) + "/" + ns(dx) + "]]";
      var qrSlip = L(P.y.c.n + Qp.y.c.n, -1, v);
      var rightS2 = { ok: true, key: "m_{PQ} = " + fracShow(mPQ) + ", m_{QR} = " + mQRstr, m1: mPQ, cNum: qrNum.c.n, cDen: dx };
      var wrS2 = [
        { ok: false, key: "m_{PQ} = " + fracShow(div(1, mPQ)) + ", m_{QR} = [[" + ns(dx) + "/" + linStr(qrNum) + "]]", trap: "slopeinv" },
        { ok: false, key: "m_{PQ} = " + fracShow(neg(mPQ)) + ", m_{QR} = [[" + linStr(qrNum) + "/" + ns(-dx) + "]]", trap: "slopesign" },
        { ok: false, key: "m_{PQ} = " + fracShow(mPQ) + ", m_{QR} = [[" + linStr(qrSlip) + "/" + ns(dx) + "]]", trap: "slopesign" }
      ];
      var optsS2 = optsFrom(rightS2, wrS2, function (a, b) { return a.key === b.key; });
      var st2 = {
        kind: "slope",
        from: "m_{PQ}, m_{QR}",
        to: "m_{PQ} = " + fracShow(mPQ) + ", m_{QR} = " + mQRstr,
        soFar: rightS2.key,
        soFarRows: [["m_{PQ}", "=", fracShow(mPQ)], ["m_{QR}", "=", mQRstr]],
        hlFrom: "m_{PQ}, m_{QR}",
        hlTo: "m_{PQ} = " + fracShow(mPQ) + ", m_{QR} = [[" + HO + linStr(qrNum) + HC + "/" + H1 + ns(dx) + HC + "]]",
        hlOp: ":",
        how: "Find slopes `m_{PQ}` and `m_{QR}`:",
        move: "Slope `= " + HO + "Δy" + HC + " ÷ " + H1 + "Δx" + HC + "`.<br>`m_{PQ} = " + fracShow(mPQ) + "`, `m_{QR} = " + mQRstr + "`.",
        s1show: "`P" + ptStr(P) + "`, `Q" + ptStr(Qp) + "`, `R" + ptStr(R) + "`.",
        s1prompt: "What are the slopes of `PQ` and `QR`?",
        opts: optsS2,
        wrongs: wrS2
      };

      // Step 3: solve for v using ∠PQR = 90°
      var bVal = (dx * dx) / dy;
      var rightS3 = { ok: true, key: v + " = " + ns(rVal), v: rVal };
      var wrS3 = [
        { ok: false, key: v + " = " + ns(dy - bVal), trap: "perpcond" },
        { ok: false, key: v + " = " + ns(bVal - dy), trap: "slopesign" },
        { ok: false, key: v + " = " + ns(-rVal), trap: "shiftdir" }
      ];
      var optsS3 = optsFrom(rightS3, wrS3, function (a, b) { return a.key === b.key; });
      var st3 = {
        kind: "slope",
        from: fracShow(mPQ) + " × " + mQRstr,
        to: "−1, so " + v + " = " + ns(rVal),
        soFar: v + " = " + ns(rVal),
        soFarRows: [[v, "=", ns(rVal)]],
        hlFrom: H1 + fracShow(mPQ) + HC + " × " + HO + mQRstr + HC,
        hlTo: "−1, so " + v + " = " + ns(rVal),
        hlOp: "=",
        how: "Since `∠PQR = 90°`, `m_{PQ} × m_{QR} = −1`:",
        move: "Perpendicular (`90°`): `m_{PQ} × m_{QR} = −1`.<br>Solve `" + fracShow(mPQ) + " × " + mQRstr + " = −1` to get `" + v + " = " + ns(rVal) + "`.",
        s1show: "`m_{PQ} = " + fracShow(mPQ) + "`, `m_{QR} = " + mQRstr + "`.<br>`∠PQR = 90°`.",
        s1prompt: "Find `" + v + "`.",
        opts: optsS3,
        wrongs: wrS3
      };

      steps = [st1, st2, st3];
      it.stem = mt("The coordinates of the points `P` and `Q` are `" + ptStr(P) + "` and `" + ptStr(Qp) + "` respectively. `P` is translated " + dirWord(spec.dir) + " by `" + v + "` units to `R`.") +
        "<span class=\"qpart\">" + mt("(a) Write down, in terms of `" + v + "`, the coordinates of `R`.") + "</span>" +
        "<span class=\"qpart\">" + mt("(b) Find `" + v + "` such that `∠PQR = 90°`.") + "</span>";
      it.answerText = "`R = " + ptStr(R) + "`, `" + v + " = " + ns(rVal) + "`";
      rows = [
        { t: "pt", id: "R", label: "Part (a): coordinates of R", prefix: "R =", fields: ["x", "y"], ans: { xLin: R.x, yLin: R.y, wrongs: st1.wrongs } },
        { t: "num", id: "m1", label: "Part (b): slope of PQ", prefix: "m_{PQ} =", fields: ["v"], ans: { q: mPQ } },
        { t: "frac", id: "m2", label: "Part (b): slope of QR", prefix: "m_{QR} =", fields: ["t", "b"], ans: { tLin: qrNum, bLin: linNum(dx), c: div(Q(dy), Q(dx)), k: div(Q(-1), Q(dx)) } },
        { t: "num", id: "ans", label: "Part (b): value of " + v, prefix: v + " =", fields: ["v"], ans: { q: Q(rVal), wrongs: [
          { q: Q(dy - bVal), trap: "perpcond" }, { q: Q(bVal - dy), trap: "slopesign" }, { q: Q(-rVal), trap: "shiftdir" }
        ] } }
      ];
      solEqs = [
        { how: "(a) Translate `P" + ptStr(P) + "` down by `" + v + "`:" },
        ["R", "=", "(" + ns(P.x.c.n) + ", " + HO + linStr(R.y) + HC + ")"],
        { how: "(b) Slopes of `PQ` and `QR`:" },
        ["m_{PQ}", "=", "[[" + HO + diffPair(P.y.c.n, Qp.y.c.n) + HC + "/" + H1 + diffPair(P.x.c.n, Qp.x.c.n) + HC + "]] = " + fracShow(mPQ)],
        ["m_{QR}", "=", "[[" + HO + linStr(qrNum) + HC + "/" + H1 + ns(dx) + HC + "]]"],
        { how: "`∠PQR = 90°`, so `m_{PQ} × m_{QR} = −1`:" },
        [fracShow(mPQ) + " × " + mQRstr, "=", "−1"],
        [linStr(qrNum), "=", ns(-bVal)],
        [v, "=", ns(rVal)]
      ];
      check = [
        "Substitute `" + v + " = " + ns(rVal) + "` into `m_{QR}`:",
        "`m_{QR} = (" + ns(dy) + " − " + ns(rVal) + ") ÷ (" + ns(dx) + ") = " + fracShow(Q(dy - rVal, dx)) + "`.",
        "`m_{PQ} × m_{QR} = " + fracShow(mPQ) + " × " + fracShow(Q(dy - rVal, dx)) + " = −1`."
      ];
      svgCfg = {
        pts: [
          { name: "P", x: P.x.c.n, y: P.y.c.n, lbl: fmtPtLbl("P", P.x.c.n, P.y.c.n) },
          { name: "Q", x: Qp.x.c.n, y: Qp.y.c.n, lbl: fmtPtLbl("Q", Qp.x.c.n, Qp.y.c.n) },
          { name: "R", x: Rnum.x.c.n, y: Rnum.y.c.n, lbl: "R(" + ns(Rnum.x.c.n) + ", " + linStr(R.y) + ")", img: true }
        ],
        segs: [
          { x1: P.x.c.n, y1: P.y.c.n, x2: Qp.x.c.n, y2: Qp.y.c.n, cls: "seg" },
          { x1: Qp.x.c.n, y1: Qp.y.c.n, x2: Rnum.x.c.n, y2: Rnum.y.c.n, cls: "seg-img" }
        ],
        legs: [
          { x1: P.x.c.n, y1: P.y.c.n, x2: Rnum.x.c.n, y2: Rnum.y.c.n, cls: "leg-y dash", lcls: "lbl-y", lbl: "↓ " + v, ldx: -8, ldy: 4 }
        ]
      };
    } else if (spec.kind === "2025") {
      var A = pt(spec.A[0], spec.A[1]), v25 = spec.unk;
      var st1_25 = makeRotStep("A", "B", A, spec.tf1, true);
      var B = st1_25.rightPt;
      var st2_25 = makeShiftStep("B", "C", B, { type: "shift", dir: spec.dir, d: { v: v25 } });
      var C = st2_25.rightPt;
      var xA = A.x.c.n, yA = A.y.c.n, xB = B.x.c.n, yB = B.y.c.n;
      var mOA = Q(yA, xA), tVal = xA + (yA * yA) / xA;
      var ocNum = C.y, ocStr = "[[" + linStr(ocNum) + "/" + ns(xB) + "]]";
      var ocSlip = L(-yB, 1, v25);

      var rS3 = { ok: true, key: "m_{OA} = " + fracShow(mOA) + ", m_{OC} = " + ocStr };
      var wrS3_25 = [
        { ok: false, key: "m_{OA} = " + fracShow(div(1, mOA)) + ", m_{OC} = [[" + ns(xB) + "/" + linStr(ocNum) + "]]", trap: "slopeinv" },
        { ok: false, key: "m_{OA} = " + fracShow(neg(mOA)) + ", m_{OC} = [[" + linStr(ocNum) + "/" + ns(-xB) + "]]", trap: "slopesign" },
        { ok: false, key: "m_{OA} = " + fracShow(mOA) + ", m_{OC} = [[" + linStr(ocSlip) + "/" + ns(xB) + "]]", trap: "slopesign" }
      ];
      var optsS3_25 = optsFrom(rS3, wrS3_25, function (a, b) { return a.key === b.key; });
      var st3_25 = {
        kind: "slope",
        from: "m_{OA}, m_{OC}",
        to: "m_{OA} = " + fracShow(mOA) + ", m_{OC} = " + ocStr,
        soFar: rS3.key,
        soFarRows: [["m_{OA}", "=", fracShow(mOA)], ["m_{OC}", "=", ocStr]],
        hlFrom: "m_{OA}, m_{OC}",
        hlTo: "m_{OA} = " + fracShow(mOA) + ", m_{OC} = [[" + HO + linStr(ocNum) + HC + "/" + H1 + ns(xB) + HC + "]]",
        hlOp: ":",
        how: "Find slopes `m_{OA}` and `m_{OC}`:",
        move: "Slope from `O(0, 0)` is `" + HO + "y" + HC + " ÷ " + H1 + "x" + HC + "`.<br>`m_{OA} = " + fracShow(mOA) + "`, `m_{OC} = " + ocStr + "`.",
        s1show: "`A" + ptStr(A) + "`, `O(0, 0)`, `C" + ptStr(C) + "`.",
        s1prompt: "What are the slopes of `OA` and `OC`?",
        opts: optsS3_25,
        wrongs: wrS3_25
      };

      var b25 = (yA * yA) / xA;
      var rS4 = { ok: true, key: v25 + " = " + ns(tVal) };
      var wrS4_25 = [
        { ok: false, key: v25 + " = 0", trap: "perpcond" },
        { ok: false, key: v25 + " = " + ns(xA - b25), trap: "slopesign" },
        { ok: false, key: v25 + " = " + ns(-tVal), trap: "shiftdir" }
      ];
      var optsS4_25 = optsFrom(rS4, wrS4_25, function (a, b) { return a.key === b.key; });
      var st4_25 = {
        kind: "slope",
        from: ocStr,
        to: fracShow(mOA) + ", so " + v25 + " = " + ns(tVal),
        soFar: v25 + " = " + ns(tVal),
        soFarRows: [[v25, "=", ns(tVal)]],
        hlFrom: HO + ocStr + HC,
        hlTo: H1 + fracShow(mOA) + HC + ", so " + v25 + " = " + ns(tVal),
        hlOp: "=",
        how: "Since `A`, `O`, `C` are collinear, `m_{OC} = m_{OA}`:",
        move: "Collinear points share the same slope.<br>`" + ocStr + " = " + fracShow(mOA) + "` gives `" + v25 + " = " + ns(tVal) + "`.",
        s1show: "`m_{OA} = " + fracShow(mOA) + "`, `m_{OC} = " + ocStr + "`.<br>`A`, `O` and `C` are collinear.",
        s1prompt: "Find `" + v25 + "`.",
        opts: optsS4_25,
        wrongs: wrS4_25
      };

      steps = [st1_25, st2_25, st3_25, st4_25];
      it.stem = mt("The coordinates of the point `A` are `" + ptStr(A) + "`. `A` is rotated clockwise about the origin `O` through `90°` to `B`.") +
        "<span class=\"qpart\">" + mt("(a) Write down the coordinates of `B`.") + "</span>" +
        "<span class=\"qpart\">" + mt("(b) Suppose that `B` is translated upwards by `" + v25 + "` units to the point `C`. If `A`, `O` and `C` are collinear, find `" + v25 + "`.") + "</span>";
      it.answerText = "`B = " + ptStr(B) + "`, `" + v25 + " = " + ns(tVal) + "`";
      rows = [
        { t: "pt", id: "B", label: "Part (a): coordinates of B", prefix: "B =", fields: ["x", "y"], ans: { xLin: B.x, yLin: B.y, wrongs: st1_25.wrongs } },
        { t: "pt", id: "C", label: "Part (b): coordinates of C", prefix: "C =", fields: ["x", "y"], ans: { xLin: C.x, yLin: C.y, wrongs: st2_25.wrongs } },
        { t: "num", id: "m1", label: "Part (b): slope of OA", prefix: "m_{OA} =", fields: ["v"], ans: { q: mOA } },
        { t: "frac", id: "m2", label: "Part (b): slope of OC", prefix: "m_{OC} =", fields: ["t", "b"], ans: { tLin: ocNum, bLin: linNum(xB), c: div(Q(yB), Q(xB)), k: div(Q(1), Q(xB)) } },
        { t: "num", id: "ans", label: "Part (b): value of " + v25, prefix: v25 + " =", fields: ["v"], ans: { q: Q(tVal), wrongs: [
          { q: Q(0), trap: "perpcond" }, { q: Q(xA - b25), trap: "slopesign" }, { q: Q(-tVal), trap: "shiftdir" }
        ] } }
      ];
      solEqs = [
        { how: "(a) Rotate `A" + ptStr(A) + "` `90°` CW about `O`:" },
        ["B", "=", "(" + HO + ns(xB) + HC + ", " + H1 + ns(yB) + HC + ")"],
        { how: "(b) Translate `B` up by `" + v25 + "`:" },
        ["C", "=", "(" + ns(xB) + ", " + HO + linStr(C.y) + HC + ")"],
        { how: "`A`, `O`, `C` collinear → `m_{OC} = m_{OA}`:" },
        ["[[" + HO + linStr(ocNum) + HC + "/" + H1 + ns(xB) + HC + "]]", "=", "[[" + HO + ns(yA) + HC + "/" + H1 + ns(xA) + HC + "]] = " + fracShow(mOA)],
        [linStr(ocNum), "=", ns(b25)],
        [v25, "=", ns(tVal)]
      ];
      check = [
        "Substitute `" + v25 + " = " + ns(tVal) + "` into `m_{OC}`:",
        "`m_{OC} = (" + ns(yB) + " + " + ns(tVal) + ") ÷ (" + ns(xB) + ") = " + fracShow(mOA) + "`.",
        "This equals `m_{OA} = " + fracShow(mOA) + "`, so `A`, `O`, `C` are collinear."
      ];
      var rb25 = rotSvgBits(xA, yA, xB, yB, spec.tf1, 1);
      var cNumY = yB + tVal;
      svgCfg = {
        pts: [
          { name: "A", x: xA, y: yA, lbl: fmtPtLbl("A", xA, yA) },
          { name: "B", x: xB, y: yB, lbl: fmtPtLbl("B", xB, yB), img: true, s: 1 },
          { name: "C", x: xB, y: cNumY, lbl: "C(" + ns(xB) + ", " + linStr(C.y) + ")", img: true, s: 2 }
        ],
        segs: rb25.segs.concat([{ x1: xA, y1: yA, x2: xB, y2: cNumY, cls: "seg-img", s: 3 }]),
        legs: rb25.origLegs.concat(rb25.imgLegs).concat([
          { x1: xB, y1: yB, x2: xB, y2: cNumY, cls: "leg-y", lcls: "lbl-y", lbl: "↑ " + v25, ldx: -8, ldy: 4, s: 2 }
        ]),
        arcs: rb25.arcs
      };
    } else if (it.family === "perp") {
      var nm = spec.names, n1 = nm[0], n2 = nm[1], n1i = nm[2], n2i = nm[3];
      var P1 = pt(spec.P1[0], spec.P1[1]), P2 = pt(spec.P2[0], spec.P2[1]);
      var st1p = makeRotStep(n1, n1i, P1, spec.tf1, spec.kind !== "2017");
      var st2p = makeShiftStep(n2, n2i, P2, spec.tf2);
      var P1i = st1p.rightPt, P2i = st2p.rightPt;

      if (spec.kind === "2022") {
        var st3p = makeSingleSlopeStep(n1i, P1i, n2i, P2i);
        steps = [st1p, st2p, st3p];
        var mAns = st3p.rightQ, dAns = decShow(mAns);
        it.stem = mt("The coordinates of the points `" + n1 + "` and `" + n2 + "` are `" + ptStr(P1) + "` and `" + ptStr(P2) + "` respectively. " +
          tfSentence(n1, n1i, spec.tf1, true).replace("the origin O", "O").replace(/\.$/, "") + ", where `O` is the origin. " + tfSentence(n2, n2i, spec.tf2, false)) +
          "<span class=\"qpart\">" + mt("(a) Write down the coordinates of `" + n1i + "` and `" + n2i + "`.") + "</span>" +
          "<span class=\"qpart\">" + mt("(b) Find the slope of `" + n1i + n2i + "`.") + "</span>";
        it.answerText = "`" + n1i + " = " + ptStr(P1i) + "`, `" + n2i + " = " + ptStr(P2i) + "`, slope of `" + n1i + n2i + "` `= " + fracShow(mAns) + "`" + (dAns ? " (or `" + dAns + "`)" : "");
        rows = [
          { t: "pt", id: "p1i", label: "Part (a): coordinates of " + n1i, prefix: n1i + " =", fields: ["x", "y"], ans: { xLin: P1i.x, yLin: P1i.y, wrongs: st1p.wrongs } },
          { t: "pt", id: "p2i", label: "Part (a): coordinates of " + n2i, prefix: n2i + " =", fields: ["x", "y"], ans: { xLin: P2i.x, yLin: P2i.y, wrongs: st2p.wrongs } },
          { t: "num", id: "m", label: "Part (b): slope of " + n1i + n2i, prefix: "m_{" + n1i + n2i + "} =", fields: ["v"], ans: { q: mAns, wrongs: st3p.wrongs } }
        ];
        solEqs = [
          { how: "(a) Rotate `" + n1 + ptStr(P1) + "` `90°` ACW about `O`:" },
          [n1i, "=", "(" + HO + ns(P1i.x.c.n) + HC + ", " + H1 + ns(P1i.y.c.n) + HC + ")"],
          { how: "Reflect `" + n2 + ptStr(P2) + "` in the `x`-axis:" },
          [n2i, "=", "(" + ns(P2i.x.c.n) + ", " + HO + ns(P2i.y.c.n) + HC + ")"],
          { how: "(b) Find the slope of `" + n1i + n2i + "`:" },
          ["m_{" + n1i + n2i + "}", "=", st3p.fml],
          ["", "=", fracShow(mAns) + (dAns ? " (or " + dAns + ")" : "")]
        ];
        check = [
          "Type `(" + diffPair(P1i.y.c.n, P2i.y.c.n) + ") ÷ (" + diffPair(P1i.x.c.n, P2i.x.c.n) + ")`.",
          "It gives `" + (dAns || fracInline(mAns)) + "` (same as `" + fracShow(mAns) + "`)."
        ];
        var rb22 = rotSvgBits(P1.x.c.n, P1.y.c.n, P1i.x.c.n, P1i.y.c.n, spec.tf1, 1);
        svgCfg = {
          pts: [
            { name: n1, x: P1.x.c.n, y: P1.y.c.n, lbl: fmtPtLbl(n1, P1.x.c.n, P1.y.c.n) },
            { name: n2, x: P2.x.c.n, y: P2.y.c.n, lbl: fmtPtLbl(n2, P2.x.c.n, P2.y.c.n) },
            { name: n1i, x: P1i.x.c.n, y: P1i.y.c.n, lbl: fmtPtLbl(n1i, P1i.x.c.n, P1i.y.c.n), img: true, s: 1 },
            { name: n2i, x: P2i.x.c.n, y: P2i.y.c.n, lbl: fmtPtLbl(n2i, P2i.x.c.n, P2i.y.c.n), img: true, s: 2 }
          ],
          mirrors: [{ axis: "x", s: 2 }],
          segs: rb22.segs.concat([{ x1: P1i.x.c.n, y1: P1i.y.c.n, x2: P2i.x.c.n, y2: P2i.y.c.n, cls: "seg-img", s: 3 }]),
          legs: rb22.origLegs.concat(rb22.imgLegs).concat([
            { x1: P2.x.c.n, y1: P2.y.c.n, x2: P2i.x.c.n, y2: P2i.y.c.n, cls: "leg-y dash", s: 2 },
            { x1: P2i.x.c.n, y1: P2i.y.c.n, x2: P1i.x.c.n, y2: P2i.y.c.n, cls: "leg-x", lcls: "lbl-x", lbl: "Δx=" + Math.abs(P1i.x.c.n - P2i.x.c.n), ldx: 0, ldy: 15, s: 3 },
            { x1: P1i.x.c.n, y1: P2i.y.c.n, x2: P1i.x.c.n, y2: P1i.y.c.n, cls: "leg-y", lcls: "lbl-y", lbl: "Δy=" + Math.abs(P1i.y.c.n - P2i.y.c.n), ldx: 7, ldy: 4, ra: true, cx: P1i.x.c.n, cy: P2i.y.c.n, s: 3 }
          ]),
          arcs: rb22.arcs
        };
      } else {
        // 2017, 2014, Mock
        var askYn = spec.kind === "Mock";
        var st3_ab = makeSingleSlopeStep(n1, P1, n2, P2);
        var st4_ab = makePerpSecondStep(n1i, P1i, n2i, P2i, n1, n2, st3_ab.rightQ, askYn);
        steps = [st1p, st2p, st3_ab, st4_ab];
        var m1 = st3_ab.rightQ, m2 = st4_ab.rightQ, prod = st4_ab.prodQ, isPerp = st4_ab.isPerp;
        var partB = spec.kind === "Mock"
          ? "(b) Is `" + n1 + n2 + "` perpendicular to `" + n1i + n2i + "`? Explain your answer."
          : "(b) Prove that `" + n1 + n2 + "` is perpendicular to `" + n1i + n2i + "`.";
        it.stem = mt("The coordinates of the points `" + n1 + "` and `" + n2 + "` are `" + ptStr(P1) + "` and `" + ptStr(P2) + "` respectively. " +
          tfSentence(n1, n1i, spec.tf1, spec.kind !== "2017") + " " + tfSentence(n2, n2i, spec.tf2, false)) +
          "<span class=\"qpart\">" + mt("(a) Write down the coordinates of `" + n1i + "` and `" + n2i + "`.") + "</span>" +
          "<span class=\"qpart\">" + mt(partB) + "</span>";
        it.answerText = "`" + n1i + " = " + ptStr(P1i) + "`, `" + n2i + " = " + ptStr(P2i) + "`, `" +
          "m_{" + n1 + n2 + "} = " + fracShow(m1) + "`, `" + "m_{" + n1i + n2i + "} = " + fracShow(m2) + "`" +
          (askYn ? " → `" + (isPerp ? "Yes" : "No") + "`" : "");
        rows = [
          { t: "pt", id: "p1i", label: "Part (a): coordinates of " + n1i, prefix: n1i + " =", fields: ["x", "y"], ans: { xLin: P1i.x, yLin: P1i.y, wrongs: st1p.wrongs } },
          { t: "pt", id: "p2i", label: "Part (a): coordinates of " + n2i, prefix: n2i + " =", fields: ["x", "y"], ans: { xLin: P2i.x, yLin: P2i.y, wrongs: st2p.wrongs } },
          { t: "num", id: "m1", label: "Part (b): slope of " + n1 + n2, prefix: "m_{" + n1 + n2 + "} =", fields: ["v"], ans: { q: m1, wrongs: st3_ab.wrongs } },
          { t: "num", id: "m2", label: "Part (b): slope of " + n1i + n2i, prefix: "m_{" + n1i + n2i + "} =", fields: ["v"], ans: { q: m2, wrongs: st4_ab.wrongs } },
          { t: "num", id: "prod", label: "Part (b): product of slopes", prefix: "m₁ × m₂ =", fields: ["v"], ans: { q: prod, wrongs: [{ q: neg(prod), trap: "slopesign" }] } }
        ];
        if (askYn) {
          rows.push({ t: "yn", id: "yn", label: "Part (b): is " + n1 + n2 + " perpendicular to " + n1i + n2i + "?", prefix: n1 + n2 + " ⊥ " + n1i + n2i + "?", fields: ["yn"], ans: { yn: isPerp ? "Yes" : "No" } });
        }
        solEqs = [
          { how: "(a) Find `" + n1i + "` and `" + n2i + "`:" },
          [n1i, "=", "(" + HO + ns(P1i.x.c.n) + HC + ", " + H1 + ns(P1i.y.c.n) + HC + ")"],
          [n2i, "=", "(" + (spec.tf2.axis === "x" ? ns(P2i.x.c.n) + ", " + HO + ns(P2i.y.c.n) + HC : H1 + ns(P2i.x.c.n) + HC + ", " + ns(P2i.y.c.n)) + ")"],
          { how: "(b) Find both slopes:" },
          ["m_{" + n1 + n2 + "}", "=", st3_ab.fml + " = " + fracShow(m1)],
          ["m_{" + n1i + n2i + "}", "=", st4_ab.fml + " = " + fracShow(m2)],
          { how: "Multiply the slopes:" },
          ["m_{" + n1 + n2 + "} × m_{" + n1i + n2i + "}", "=", fracShow(prod) + (isPerp ? "" : " ≠ −1")],
          { how: isPerp ? "Thus `" + n1 + n2 + " ⊥ " + n1i + n2i + "`." : "Thus `" + n1 + n2 + "` is not `⊥` to `" + n1i + n2i + "`." }
        ];
        check = [
          "Multiply `" + fracInline(m1) + "` and `" + fracInline(m2) + "` on the calculator.",
          "It gives `" + (decShow(prod) || fracInline(prod)) + "`" + (isPerp ? " (`= −1`, so `⊥`)." : " (`≠ −1`, so not `⊥`).")
        ];
        if (spec.kind === "2014") {
          faster = ["`270°` anticlockwise about `O` is the same as `90°` clockwise about `O`."];
        } else if (isPerp && (spec.kind === "2017" || spec.kind === "Mock")) {
          var sameNote = spec.kind === "2017"
            ? "`" + n2 + ptStr(P2) + "` lies on `y = −x`, so reflecting in the `x`-axis equals `90°` ACW rotation."
            : "`" + n2 + ptStr(P2) + "` lies on `y = x`, so reflecting in the `y`-axis equals `90°` ACW rotation.";
          faster = [sameNote, "Both points rotated `90°` ACW about `O`, so `" + n1 + n2 + " ⊥ " + n1i + n2i + "`."];
        }
        var rbP = rotSvgBits(P1.x.c.n, P1.y.c.n, P1i.x.c.n, P1i.y.c.n, spec.tf1, undefined);
        var extraLeg = spec.tf2.type === "reflect"
          ? { x1: P2.x.c.n, y1: P2.y.c.n, x2: P2i.x.c.n, y2: P2i.y.c.n, cls: spec.tf2.axis === "x" ? "leg-y dash" : "leg-x dash" }
          : { x1: P2.x.c.n, y1: P2.y.c.n, x2: P2i.x.c.n, y2: P2i.y.c.n, cls: "leg-x dash", lcls: "lbl-x", lbl: "← " + spec.tf2.d, ldx: 0, ldy: -6 };
        svgCfg = {
          pts: [
            { name: n1, x: P1.x.c.n, y: P1.y.c.n, lbl: fmtPtLbl(n1, P1.x.c.n, P1.y.c.n) },
            { name: n2, x: P2.x.c.n, y: P2.y.c.n, lbl: fmtPtLbl(n2, P2.x.c.n, P2.y.c.n) },
            { name: n1i, x: P1i.x.c.n, y: P1i.y.c.n, lbl: fmtPtLbl(n1i, P1i.x.c.n, P1i.y.c.n), img: true },
            { name: n2i, x: P2i.x.c.n, y: P2i.y.c.n, lbl: fmtPtLbl(n2i, P2i.x.c.n, P2i.y.c.n), img: true }
          ],
          mirrors: spec.tf2.type === "reflect" ? [{ axis: spec.tf2.axis }] : [],
          segs: rbP.segs.concat([
            { x1: P1.x.c.n, y1: P1.y.c.n, x2: P2.x.c.n, y2: P2.y.c.n, cls: "seg" },
            { x1: P1i.x.c.n, y1: P1i.y.c.n, x2: P2i.x.c.n, y2: P2i.y.c.n, cls: "seg-img" }
          ]),
          legs: rbP.origLegs.concat(rbP.imgLegs).concat([extraLeg]),
          arcs: rbP.arcs
        };
      }
    } else {
      // chain: 2026P2, 2024P2, 2021P2, 2019P2
      var cnm = spec.names, c0 = cnm[0], c1 = cnm[1], c2 = cnm[2];
      var P0 = pt(spec.P[0], spec.P[1]);
      var stepA = spec.tf1.type === "rotate"
        ? makeRotStep(c0, c1, P0, spec.tf1, false)
        : makeShiftStep(c0, c1, P0, spec.tf1);
      var Pmid = stepA.rightPt;
      var stepB = spec.tf2.type === "rotate"
        ? makeRotStep(c1, c2, Pmid, spec.tf2, false)
        : makeShiftStep(c1, c2, Pmid, spec.tf2);
      var Pfin = stepB.rightPt;

      var askX = spec.ask === "x";
      var ansV = askX ? Pfin.x.c.n : Pfin.y.c.n, otherV = askX ? Pfin.y.c.n : Pfin.x.c.n;
      var rightC = { ok: true, key: ns(ansV), v: ansV };
      var wrC = [
        { ok: false, key: ns(otherV), trap: "whichcoord" },
        { ok: false, key: ns(-ansV), trap: "slopesign" },
        { ok: false, key: ns(-otherV), trap: "whichcoord" }
      ];
      var optsC = optsFrom(rightC, wrC, function (a, b) { return a.key === b.key; });
      var stepC = {
        kind: "coord",
        from: c2 + ptStr(Pfin),
        to: ns(ansV),
        soFar: (askX ? "x" : "y") + "-coordinate of " + c2 + " = " + ns(ansV),
        hlFrom: c2 + ptHlStr(Pfin, askX ? H1 : null, askX ? null : HO),
        hlTo: (askX ? H1 : HO) + ns(ansV) + HC,
        hlOp: "→",
        how: "Read the `" + spec.ask + "`-coordinate of `" + c2 + "`:",
        move: "In `(x, y)`, the `" + (askX ? "first" : "second") + "` number is `" + spec.ask + "`.<br>So the `" + spec.ask + "`-coordinate of `" + c2 + "` is `" + ns(ansV) + "`.",
        opts: optsC,
        wrongs: wrC
      };
      steps = [stepA, stepB, stepC];
      var s1Txt = spec.tf1.type === "reflect"
        ? "`" + c0 + "` is reflected with respect to the `" + spec.tf1.axis + "`-axis to the point `" + c1 + "`."
        : tfSentence(c0, "the point `" + c1 + "`", spec.tf1, false);
      var lead = c0 === "Point"
        ? "The point `" + ptStr(P0) + "` " + tfSentence("", "the point `" + c1 + "`", spec.tf1, false).replace(/^\s*is /, "is ")
        : "The coordinates of the point `" + c0 + "` are `" + ptStr(P0) + "`. " + s1Txt;
      var s2Txt = tfSentence(c1, "the point `" + c2 + "`", spec.tf2, false).replace(c1 + " is ", "`" + c1 + "` is then ");
      it.stem = mt(lead + " " + s2Txt + " Find the `" + spec.ask + "`-coordinate of `" + c2 + "`.");
      it.answerText = "`" + c1 + " = " + ptStr(Pmid) + "`, `" + c2 + " = " + ptStr(Pfin) + "`, `" + spec.ask + "`-coordinate `= " + ns(ansV) + "`";
      rows = [
        { t: "pt", id: "mid", label: "Coordinates of " + c1, prefix: c1 + " =", fields: ["x", "y"], ans: { xLin: Pmid.x, yLin: Pmid.y, wrongs: stepA.wrongs } },
        { t: "pt", id: "fin", label: "Coordinates of " + c2, prefix: c2 + " =", fields: ["x", "y"], ans: { xLin: Pfin.x, yLin: Pfin.y, wrongs: stepB.wrongs } },
        { t: "num", id: "ans", label: spec.ask + "-coordinate of " + c2, prefix: spec.ask + "-coord =", fields: ["v"], ans: { q: Q(ansV), wrongs: [{ q: Q(otherV), trap: "whichcoord" }, { q: Q(-ansV), trap: "slopesign" }] } }
      ];
      solEqs = [
        { how: stepA.how },
        [c1, "=", stepA.hlTo.replace(c1, "")],
        { how: stepB.how },
        [c2, "=", stepB.hlTo.replace(c2, "")],
        { how: "Read the `" + spec.ask + "`-coordinate of `" + c2 + "`:" },
        [spec.ask + "-coordinate of " + c2, "=", (askX ? H1 : HO) + ns(ansV) + HC]
      ];
      if ((spec.tf1.type === "rotate" && spec.tf1.deg === 270) || (spec.tf2.type === "rotate" && spec.tf2.deg === 270)) {
        faster = ["`270°` anticlockwise about `O` is the same as `90°` clockwise about `O`."];
      }
      var segsCh = [], legsCh = [], arcsCh = [], mirCh = [];
      function addTfSvg(Pfrom, Pto, tf, stIdx) {
        if (tf.type === "rotate") {
          var rb = rotSvgBits(Pfrom.x.c.n, Pfrom.y.c.n, Pto.x.c.n, Pto.y.c.n, tf, stIdx);
          rb.origLegs.forEach(function (l) { l.s = stIdx === 1 ? undefined : stIdx - 1; legsCh.push(l); });
          rb.imgLegs.forEach(function (l) { legsCh.push(l); });
          rb.segs.forEach(function (s0) { segsCh.push(s0); });
          rb.arcs.forEach(function (a0) { arcsCh.push(a0); });
        } else if (tf.type === "shift") {
          var isH = tf.dir === "left" || tf.dir === "right";
          var arrow = tf.dir === "left" ? "← " + tf.d : tf.dir === "right" ? "→ " + tf.d : tf.dir === "up" ? "↑ " + tf.d : "↓ " + tf.d;
          legsCh.push({ x1: Pfrom.x.c.n, y1: Pfrom.y.c.n, x2: Pto.x.c.n, y2: Pto.y.c.n, cls: isH ? "leg-x" : "leg-y", lcls: isH ? "lbl-x" : "lbl-y", lbl: arrow, ldx: isH ? 0 : 8, ldy: isH ? -7 : 4, s: stIdx });
        } else {
          mirCh.push({ axis: tf.axis, k: tf.k, s: stIdx });
          var isHx = tf.axis !== "x";
          if (tf.axis === "vline") {
            var d1 = Math.abs(Pfrom.x.c.n - tf.k);
            legsCh.push({ x1: Pfrom.x.c.n, y1: Pfrom.y.c.n, x2: tf.k, y2: Pfrom.y.c.n, cls: "leg-x", lcls: "lbl-x", lbl: String(d1), ldx: 0, ldy: -6, s: stIdx });
            legsCh.push({ x1: tf.k, y1: Pfrom.y.c.n, x2: Pto.x.c.n, y2: Pto.y.c.n, cls: "leg-x dash", lcls: "lbl-x", lbl: String(d1), ldx: 0, ldy: -6, s: stIdx });
          } else {
            legsCh.push({ x1: Pfrom.x.c.n, y1: Pfrom.y.c.n, x2: Pto.x.c.n, y2: Pto.y.c.n, cls: isHx ? "leg-x dash" : "leg-y dash", s: stIdx });
          }
        }
      }
      addTfSvg(P0, Pmid, spec.tf1, 1);
      addTfSvg(Pmid, Pfin, spec.tf2, 2);
      svgCfg = {
        pts: [
          { name: c0, x: P0.x.c.n, y: P0.y.c.n, lbl: fmtPtLbl(c0, P0.x.c.n, P0.y.c.n) },
          { name: c1, x: Pmid.x.c.n, y: Pmid.y.c.n, lbl: fmtPtLbl(c1, Pmid.x.c.n, Pmid.y.c.n), img: true, s: 1 },
          { name: c2, x: Pfin.x.c.n, y: Pfin.y.c.n, lbl: fmtPtLbl(c2, Pfin.x.c.n, Pfin.y.c.n), img: true, s: 2 }
        ],
        mirrors: mirCh,
        segs: segsCh,
        legs: legsCh,
        arcs: arcsCh
      };
    }

    // Build static SVG (strip data-s so all layers are visible in worked solutions)
    var staticCfg = clone(svgCfg);
    ["pts", "mirrors", "segs", "legs", "arcs"].forEach(function (k) {
      if (staticCfg[k]) staticCfg[k].forEach(function (x) { delete x.s; });
    });

    it.steps = steps;
    it.rows = rows;
    it.sig = key + "|" + (spec.dir || "") + "|" + (spec.ask || "");
    it.start = "Sketch the point and its legs on `O`.<br>Blue is `x` (horizontal); amber is `y` (vertical).<br>Swap `|x|, |y|` on `90°`/`270°` turns; use `m₁ = m₂` or `m₁ × m₂ = −1`.";
    it.solution = [{ svg: coordSvg(staticCfg, "Coordinate sketch for " + it.paper), eqs: solEqs }];
    it.check = check;
    it.faster = faster;
    it._demoSvgCfg = svgCfg;
    return it;
  }

  /* ---------- Twins: preserve structure & clean numbers ---------- */
  function pickNonZero(lo, hi, excl) {
    for (var i = 0; i < 60; i++) {
      var v = ri(lo, hi);
      if (v !== 0 && (!excl || excl.indexOf(v) < 0)) return v;
    }
    return lo !== 0 ? lo : hi;
  }
  function twinSpec(key) {
    var unk = pick(UNK_LETTERS), x1, y1, x2, y2, k, d;
    if (key === "2026") {
      var dx = pickNonZero(-10, 10), divs = [];
      for (var dy = 1; dy <= 10; dy++) {
        if ((dx * dx) % dy === 0 && dy !== Math.abs(dx) && dy + (dx * dx) / dy <= 30) divs.push(dy);
      }
      if (!divs.length) return null;
      var dy0 = pick(divs);
      var xQ = pickNonZero(-8, 8), yQ = pickNonZero(-8, 8);
      var xP = xQ + dx, yP = yQ + dy0;
      if (xP === 0 || yP === 0 || Math.abs(xP) > 12 || Math.abs(yP) > 12) return null;
      return { kind: "2026", P: [xP, yP], Q: [xQ, yQ], unk: unk, dir: "down" };
    }
    if (key === "2025") {
      var yA = pickNonZero(-12, 12);
      if (yA > 0) yA = -yA;
      var cands = [];
      for (var xA = 1; xA <= 12; xA++) {
        if ((yA * yA) % xA === 0 && xA !== Math.abs(yA) && xA + (yA * yA) / xA <= 30) cands.push(xA);
      }
      if (!cands.length) return null;
      return { kind: "2025", A: [pick(cands), yA], tf1: { type: "rotate", dir: "cw", deg: 90 }, unk: unk, dir: "up" };
    }
    if (key === "2022") {
      x1 = pickNonZero(-12, 12); y1 = pickNonZero(-12, 12, [x1, -x1]);
      x2 = pickNonZero(-10, 10); y2 = pickNonZero(-10, 10, [x2, -x2]);
      var s1x = -y1, s1y = x1, t1x = x2, t1y = -y2;
      if (s1x === t1x || s1y === t1y || Math.abs(s1y - t1y) === Math.abs(s1x - t1x)) return null;
      return { kind: "2022", P1: [x1, y1], P2: [x2, y2], names: ["S", "T", "S'", "T'"], tf1: { type: "rotate", dir: "acw", deg: 90 }, tf2: { type: "reflect", axis: "x" } };
    }
    if (key === "2017") {
      var b = pickNonZero(-12, 12);
      x1 = pickNonZero(-12, 12, [b]); y1 = pickNonZero(-12, 12, [x1, -x1, -b]);
      if (Math.abs(y1 + b) === Math.abs(x1 - b)) return null;
      return { kind: "2017", P1: [x1, y1], P2: [b, -b], names: ["A", "B", "A'", "B'"], tf1: { type: "rotate", dir: "acw", deg: 90 }, tf2: { type: "reflect", axis: "x" } };
    }
    if (key === "2014") {
      x1 = pickNonZero(-10, 10); y1 = pickNonZero(-10, 10, [x1, -x1]);
      x2 = pickNonZero(-10, 10, [x1]); y2 = pickNonZero(-10, 10, [y1, -x1]);
      if (Math.abs(y1 - y2) === Math.abs(x1 - x2)) return null;
      var num = (y1 - y2) * (x1 + y2), den = x1 - x2;
      if (num % den !== 0) return null;
      d = num / den - (y1 - x2);
      if (d < 3 || d > 30 || Math.abs(x2 - d) > 25) return null;
      return { kind: "2014", P1: [x1, y1], P2: [x2, y2], names: ["P", "Q", "P'", "Q'"], tf1: { type: "rotate", dir: "acw", deg: 270 }, tf2: { type: "shift", dir: "left", d: d } };
    }
    if (key === "Mock") {
      var wantYes = Math.random() < 0.5;
      x1 = pickNonZero(-10, 10); y1 = pickNonZero(-10, 10, [x1, -x1]);
      if (wantYes) {
        var bM = pickNonZero(-10, 10, [x1, y1]);
        x2 = bM; y2 = bM;
      } else {
        x2 = pickNonZero(-9, 9, [x1]); y2 = pickNonZero(-9, 9, [y1, x2]);
      }
      var p1ix = -y1, p1iy = x1, q1ix = -x2, q1iy = y2;
      if (x1 === x2 || y1 === y2 || p1ix === q1ix || p1iy === q1iy) return null;
      if (Math.abs(y1 - y2) === Math.abs(x1 - x2) || Math.abs(p1iy - q1iy) === Math.abs(p1ix - q1ix)) return null;
      var pr = mul(Q(y1 - y2, x1 - x2), Q(p1iy - q1iy, p1ix - q1ix));
      if (wantYes && !eq(pr, Q(-1))) return null;
      if (!wantYes && eq(pr, Q(-1))) return null;
      return { kind: "Mock", P1: [x1, y1], P2: [x2, y2], names: ["P", "Q", "P'", "Q'"], tf1: { type: "rotate", dir: "acw", deg: 90 }, tf2: { type: "reflect", axis: "y" } };
    }
    if (key === "2026P2") {
      x1 = pickNonZero(-9, 9); y1 = pickNonZero(-9, 9); d = ri(2, 12);
      var ux = x1 - d;
      if (ux === 0 || Math.abs(ux) === Math.abs(y1) || Math.abs(ux) > 12) return null;
      return { kind: "2026P2", P: [x1, y1], names: ["Point", "U", "V"], tf1: { type: "shift", dir: "left", d: d }, tf2: { type: "rotate", dir: "acw", deg: 270 }, ask: "y" };
    }
    if (key === "2024P2") {
      x1 = pickNonZero(-10, 10); y1 = pickNonZero(-10, 10, [x1, -x1]);
      k = pickNonZero(-6, 6, [-y1]);
      var wx = 2 * k + y1;
      if (wx === 0 || Math.abs(wx) === Math.abs(x1) || Math.abs(wx) > 15) return null;
      return { kind: "2024P2", P: [x1, y1], names: ["U", "V", "W"], tf1: { type: "rotate", dir: "acw", deg: 90 }, tf2: { type: "reflect", axis: "vline", k: k }, ask: "x" };
    }
    if (key === "2021P2") {
      x1 = pickNonZero(-12, 12); y1 = pickNonZero(-12, 12, [x1, -x1]);
      return { kind: "2021P2", P: [x1, y1], names: ["P", "Q", "R"], tf1: { type: "reflect", axis: "y" }, tf2: { type: "rotate", dir: "cw", deg: 90 }, ask: "x" };
    }
    // 2019P2
    x1 = pickNonZero(-9, 9); y1 = pickNonZero(-9, 9); d = ri(2, 12);
    var bx = x1 + d;
    if (bx === 0 || Math.abs(bx) === Math.abs(y1) || Math.abs(bx) > 12) return null;
    return { kind: "2019P2", P: [x1, y1], names: ["A", "B", "C"], tf1: { type: "shift", dir: "right", d: d }, tf2: { type: "rotate", dir: "acw", deg: 90 }, ask: "y" };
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
  function findRow(it, id) {
    for (var i = 0; i < it.rows.length; i++) if (it.rows[i].id === id) return it.rows[i];
    return null;
  }
  function checkRow(it, id, vals) {
    var r = findRow(it, id);
    if (!r) return { st: "wrong", trap: null };
    if (r.t === "pt") {
      if (!vals.x || !vals.y) return { st: "empty" };
      var px = parseLin(vals.x, it.unk), py = parseLin(vals.y, it.unk);
      if (!px || !py) return { st: "wrong", trap: null };
      var P = { x: px, y: py };
      if (linEq(px, r.ans.xLin) && linEq(py, r.ans.yLin)) return { st: "right" };
      for (var i = 0; i < (r.ans.wrongs || []).length; i++) {
        var w = r.ans.wrongs[i];
        if (ptEq(P, w.pt)) return { st: "wrong", trap: w.trap };
      }
      if (linEq(px, r.ans.yLin) && linEq(py, r.ans.xLin)) return { st: "wrong", trap: "noswap" };
      return { st: "wrong", trap: null };
    }
    if (r.t === "num") {
      if (!vals.v) return { st: "empty" };
      var vq = parseNum(vals.v);
      if (!vq) return { st: "wrong", trap: null };
      if (eq(vq, r.ans.q)) return { st: "right" };
      for (var j = 0; j < (r.ans.wrongs || []).length; j++) {
        var wn = r.ans.wrongs[j];
        if (wn.q && eq(vq, wn.q)) return { st: "wrong", trap: wn.trap };
      }
      if (!isZero(vq) && eq(vq, div(1, r.ans.q))) return { st: "wrong", trap: "slopeinv" };
      if (eq(vq, neg(r.ans.q))) return { st: "wrong", trap: "slopesign" };
      return { st: "wrong", trap: null };
    }
    if (r.t === "frac") {
      if (!vals.t || !vals.b) return { st: "empty" };
      var tp = parseLin(vals.t, it.unk), bt = parseLin(vals.b, it.unk);
      if (!tp || !bt || (isZero(bt.c) && isZero(bt.k))) return { st: "wrong", trap: null };
      if (!isZero(bt.k)) return { st: "wrong", trap: "slopeinv" };
      var cR = div(tp.c, bt.c), kR = div(tp.k, bt.c);
      if (eq(cR, r.ans.c) && eq(kR, r.ans.k)) return { st: "right" };
      return { st: "wrong", trap: "slopesign" };
    }
    // yn
    if (!vals.yn) return { st: "empty" };
    if (vals.yn === r.ans.yn) return { st: "right" };
    return { st: "wrong", trap: "perpcond" };
  }
  function rowAnswer(it, id) {
    var r = findRow(it, id);
    if (r.t === "pt") return { x: linTypeStr(r.ans.xLin), y: linTypeStr(r.ans.yLin) };
    if (r.t === "num") return { v: fracInline(r.ans.q) };
    if (r.t === "frac") return { t: linTypeStr(r.ans.tLin), b: linTypeStr(r.ans.bLin) };
    return { yn: r.ans.yn };
  }
  function typedMath(str) {
    var out = "", s = String(str || "");
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if ((c === "+" || c === "−") && i > 0 && s[i - 1] !== "(" && s[i - 1] !== "/") out += " " + c + " ";
      else out += c;
    }
    return out;
  }

  /* ---------- Stage 1: One step ---------- */
  function oneStep(kind, key) {
    for (var n = 0; n < 80; n++) {
      var k = key && n < 40 ? key : pick(REAL_ORDER);
      var it = Math.random() < 0.35 ? real(k) : twin(k);
      var cands = it.steps.filter(function (st) {
        return st.kind !== "coord" && (!kind || st.kind === kind);
      });
      if (!cands.length) continue;
      var st = pick(cands);
      return {
        kind: st.kind, src: it, step: st, opts: st.opts,
        show: st.s1show, prompt: st.s1prompt
      };
    }
    throw new Error("no step of kind " + kind);
  }

  /* ---------- Animated Demo (2022, 2025, 2024P2) ---------- */
  function demoSvg(it) {
    return coordSvg(it._demoSvgCfg, "Coordinate sketch for " + it.paper);
  }
  function demoFrames(it) {
    var s = it.steps;
    if (it.form === "2022") {
      return [
        { on: 0, rows: [], cap: "Sketch `S(" + H1 + "12" + HC + ", " + HO + "−5" + HC + ")` and `T(−3, −7)` with legs from `O`." },
        { on: 1, rows: [["S(" + H1 + "12" + HC + ", " + HO + "−5" + HC + ")", "→", "S'(" + HO + "5" + HC + ", " + H1 + "12" + HC + ")"]], cap: s[0].move },
        { on: 2, rows: [["S(" + H1 + "12" + HC + ", " + HO + "−5" + HC + ")", "→", "S'(" + HO + "5" + HC + ", " + H1 + "12" + HC + ")"], ["T(−3, " + HO + "−7" + HC + ")", "→", "T'(−3, " + HO + "7" + HC + ")"]], cap: s[1].move },
        { on: 3, rows: [["S'", "=", "(5, 12), T' = (−3, 7)"], ["m_{S'T'}", "=", s[2].hlTo]], cap: s[2].move },
        { on: 4, rows: [["S'", "=", "(5, 12)"], ["T'", "=", "(−3, 7)"], ["m_{S'T'}", "=", "[[5/8]]"]], cap: "So `S' = (5, 12)`, `T' = (−3, 7)`, and `m_{S'T'} = [[5/8]]`.<br>Type: perpendicular / slope." }
      ];
    }
    if (it.form === "2025") {
      return [
        { on: 0, rows: [], cap: "Plot `A(" + H1 + "4" + HC + ", " + HO + "−2" + HC + ")` with its horizontal and vertical legs from `O`." },
        { on: 1, rows: [["A(" + H1 + "4" + HC + ", " + HO + "−2" + HC + ")", "→", "B(" + HO + "−2" + HC + ", " + H1 + "−4" + HC + ")"]], cap: s[0].move },
        { on: 2, rows: [["A(" + H1 + "4" + HC + ", " + HO + "−2" + HC + ")", "→", "B(" + HO + "−2" + HC + ", " + H1 + "−4" + HC + ")"], ["B(−2, " + HO + "−4" + HC + ")", "→", "C(−2, " + HO + "−4 + t" + HC + ")"]], cap: s[1].move },
        { on: 3, rows: [["m_{OC}", "=", "[[" + HO + "−4 + t" + HC + "/" + H1 + "−2" + HC + "]]"], ["m_{OA}", "=", "[[" + HO + "−2" + HC + "/" + H1 + "4" + HC + "]] = −[[1/2]]"]], cap: s[3].move },
        { on: 4, rows: [["B", "=", "(−2, −4)"], ["t", "=", "5"]], cap: "So `B = (−2, −4)` and `t = 5` (giving `C(−2, 1)`).<br>Type: find an unknown." }
      ];
    }
    // 2024P2
    return [
      { on: 0, rows: [], cap: "Plot `U(" + H1 + "−3" + HC + ", " + HO + "−8" + HC + ")` with its legs from `O`." },
      { on: 1, rows: [["U(" + H1 + "−3" + HC + ", " + HO + "−8" + HC + ")", "→", "V(" + HO + "8" + HC + ", " + H1 + "−3" + HC + ")"]], cap: s[0].move },
      { on: 2, rows: [["U(" + H1 + "−3" + HC + ", " + HO + "−8" + HC + ")", "→", "V(" + HO + "8" + HC + ", " + H1 + "−3" + HC + ")"], ["V(" + H1 + "8" + HC + ", −3)", "→", "W(" + H1 + "−4" + HC + ", −3)"]], cap: s[1].move },
      { on: 3, rows: [["V", "=", "(8, −3)"], ["W", "=", "(" + H1 + "−4" + HC + ", −3)"], ["x-coord", "=", H1 + "−4" + HC]], cap: s[2].move + "<br>Type: two transformations." }
    ];
  }

  var api = {
    Q: Q, add: add, sub: sub, mul: mul, div: div, neg: neg, absQ: absQ, eq: eq,
    val: function (a) { return q(a).n / q(a).d; }, isInt: isInt, isZero: isZero, gcd: gcd,
    shuffle: shuffle, pick: pick, esc: esc, mh: mh, mt: mt, ns: ns, fracShow: fracShow, fracInline: fracInline, decShow: decShow,
    L: L, linNum: linNum, linEq: linEq, linStr: linStr, pt: pt, ptEq: ptEq, ptStr: ptStr, ptEval: ptEval,
    FORMS: FORMS, KEYS: KEYS, REAL_ORDER: REAL_ORDER, formKeys: REAL_ORDER.slice(),
    TRAPS: TRAPS, KINDS: KINDS, FAM_SHORT: FAM_SHORT, KIND_ORDER: KIND_ORDER, STEP_KINDS: STEP_KINDS, STEP_ORDER: STEP_ORDER,
    HO: HO, H1: H1, H2: H2, H3: H3, HC: HC, stripHl: stripHl,
    parseNum: parseNum, parseLin: parseLin, applyTf: applyTf,
    real: real, twin: twin, oneStep: oneStep,
    checkRow: checkRow, rowAnswer: rowAnswer, typedMath: typedMath,
    coordSvg: coordSvg, demoSvg: demoSvg, demoFrames: demoFrames
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CoordCore = api;
})(this);
