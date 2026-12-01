/* Laws of indices trainer: the 14 question forms, their twins, the universal-start steps and their wrong moves.
   Every question is "Simplify … and express your answer with positive indices": a fraction (or, in 2021, a product)
   of letters to powers and brackets raised to a power. A question is read into a small structure (a line), and the
   universal start runs on it one step at a time, so every line of the working, every wrong choice and every check
   comes from the same code.
   Two lines are equal when every letter has the same index overall (top minus bottom), so checks are exact.
   The real DSE questions are the forms fed the paper's own numbers and letters; twins are the same forms fed new ones.
   Maths strings: letters are variables, ^{…} or ^5 an index, [[top/bottom]] a fraction, ‹ › a shaded part; mh() turns
   them into HTML. In prose, `...` marks maths (mt()). Works in the browser (window.IdxCore) and in Node (tools/). */
(function (root) {
  "use strict";

  /* ---------- Random helpers ---------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  /* ---------- Maths to HTML ---------- */
  var HO = "‹", HC = "›";   // marks a shaded part (the demo shades the letter being worked on)
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function isLetter(c) { return /[A-Za-zα-ω]/.test(c); }
  // every letter in maths is a variable, set in the maths italic; ^ starts an index
  function plainM(s) {
    var out = "", i = 0;
    while (i < s.length) {
      var c = s[i];
      if (c === "^") {
        var inner;
        if (s[i + 1] === "{") {
          var d = 1, j = i + 2;
          while (j < s.length && d) { if (s[j] === "{") d++; else if (s[j] === "}") d--; j++; }
          inner = s.slice(i + 2, j - 1); i = j;
        } else { var m = s.slice(i + 1).match(/^[−-]?\d+|^[A-Za-zα-ω]/); inner = m ? m[0] : ""; i += 1 + inner.length; }
        out += "<sup>" + plainM(inner.replace(/-/g, "−")) + "</sup>";
        continue;
      }
      if (isLetter(c)) out += "<i>" + c + "</i>";
      else if (c === HO) out += "<span class=\"sv\">";
      else if (c === HC) out += "</span>";
      else out += esc(c);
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
      var b = s.indexOf("]]", a), inner = s.slice(a + 2, b), k = inner.indexOf("/");
      out += "<span class=\"fr\"><span class=\"fn\">" + plainM(inner.slice(0, k)) + "</span><span class=\"fd\">" + plainM(inner.slice(k + 1)) + "</span></span>";
      i = b + 2;
    }
    return out;
  }
  function mh(s) { return "<span class=\"m\">" + mhIn(s) + "</span>"; }
  // prose with maths between backticks
  function mt(s) { return String(s).split("`").map(function (p, i) { return i % 2 ? mh(p) : esc(p); }).join(""); }

  /* ---------- Lines ---------- */
  // item { x, p, bare }: a letter to the power p (bare: written with no index, so p is 1)
  // bracket { br: [items], pow }: pow is null for a bracket with no power (2021's (αβ³))
  // line { t: "frac", top: [...], bot: [...] } or { t: "prod", items: [...] }
  function ix(p) { return p < 0 ? "−" + (-p) : String(p); }
  function brk(p) { return p < 0 ? "(" + ix(p) + ")" : ix(p); }   // a negative number after + or − goes in a bracket
  function itemStr(it, hl) {
    var s;
    if (it.br) s = "(" + it.br.map(function (b) { return itemStr(b, hl && hl.inner ? hl : null); }).join("") + ")" + (it.pow != null ? "^{" + ix(it.pow) + "}" : "");
    else s = it.x + (it.bare || it.p === 1 ? "" : "^{" + ix(it.p) + "}");
    return hl && hl.f && hl.f(it) ? HO + s + HC : s;
  }
  function listStr(list, hl) { return list.length ? list.map(function (it) { return itemStr(it, hl); }).join("") : "1"; }
  function lineStr(L, hl) {
    if (L.t === "prod") return listStr(L.items, hl);
    if (!L.bot.length) return listStr(L.top, hl);
    return "[[" + listStr(L.top, hl) + "/" + listStr(L.bot, hl) + "]]";
  }
  // a shading test: every item holding the letter x (and only that letter, inside brackets)
  function hlLetter(x) { return { inner: true, f: function (it) { return !it.br && it.x === x; } }; }
  function hlPowered() { return { f: function (it) { return !!it.br && it.pow != null; } }; }
  function hlItems(list) { return { inner: true, f: function (it) { return list.indexOf(it) >= 0; } }; }

  // the index of every letter overall: top adds, bottom takes away
  function addNet(out, list, sgn) {
    list.forEach(function (it) {
      if (it.br) it.br.forEach(function (b) { out[b.x] = (out[b.x] || 0) + sgn * b.p * (it.pow == null ? 1 : it.pow); });
      else out[it.x] = (out[it.x] || 0) + sgn * it.p;
    });
    return out;
  }
  function netOf(L) {
    var out = L.t === "prod" ? addNet({}, L.items, 1) : addNet(addNet({}, L.top, 1), L.bot, -1);
    for (var k in out) if (!out[k]) delete out[k];
    return out;
  }
  function sameNet(a, b) {
    var A = netOf(a), B = netOf(b), k;
    for (k in A) if (A[k] !== B[k]) return false;
    for (k in B) if (A[k] !== B[k]) return false;
    return true;
  }
  function lettersIn(L) {
    var out = [];
    function walk(list) { list.forEach(function (it) { if (it.br) walk(it.br); else if (out.indexOf(it.x) < 0) out.push(it.x); }); }
    if (L.t === "prod") walk(L.items); else { walk(L.top); walk(L.bot); }
    return out;
  }
  function hasPowered(L) {
    var lists = L.t === "prod" ? [L.items] : [L.top, L.bot];
    return lists.some(function (l) { return l.some(function (it) { return it.br && it.pow != null; }); });
  }
  function maxIndex(L) {
    var m = 0;
    function walk(list, pw) { list.forEach(function (it) { if (it.br) { walk(it.br, it.pow == null ? 1 : it.pow); m = Math.max(m, Math.abs(it.pow || 0)); } else m = Math.max(m, Math.abs(it.p * pw)); }); }
    if (L.t === "prod") walk(L.items, 1); else { walk(L.top, 1); walk(L.bot, 1); }
    return m;
  }

  // reads "(x^4y^-5)^3 / xy^2": letters, ^ with a whole number, brackets with a power, one "/" for a fraction
  function parseList(s) {
    var i = 0, out = [];
    function num() { var m = s.slice(i).match(/^[−-]?\d+/); if (!m) throw new Error("index expected in " + s); i += m[0].length; return +m[0].replace("−", "-"); }
    function items(stop) {
      var list = [];
      while (i < s.length && s[i] !== stop) {
        var c = s[i];
        if (c === " ") { i++; continue; }
        if (c === "(") {
          i++; var inner = items(")"); i++;
          var pow = null; if (s[i] === "^") { i++; pow = num(); }
          list.push({ br: inner, pow: pow });
        } else if (isLetter(c)) {
          i++; var it = { x: c, p: 1, bare: true };
          if (s[i] === "^") { i++; it.p = num(); it.bare = false; }
          list.push(it);
        } else throw new Error("cannot read " + c + " in " + s);
      }
      return list;
    }
    out = items(null);
    return out;
  }
  function parseLine(s) {
    var parts = s.split("/");
    if (parts.length === 1) return { t: "prod", items: parseList(parts[0].trim()) };
    return { t: "frac", top: parseList(parts[0].trim()), bot: parseList(parts[1].trim()) };
  }

  /* ---------- The universal start, and the wrong moves at each step ---------- */
  // 1 Remove the brackets: each index inside times the power. f(item, pow, j) gives the new item.
  function RIGHT_BR(b, pow) { return { x: b.x, p: b.p * pow, bare: false }; }
  function expandList(list, f, keepBr) {
    var out = [];
    list.forEach(function (it) {
      if (it.br && it.pow != null) {
        var inner = it.br.map(function (b, j) { return f(b, it.pow, j, it.br.length); });
        if (keepBr) out.push({ br: inner, pow: null }); else out = out.concat(inner);
      } else out.push(clone(it));
    });
    return out;
  }
  function expandLine(L, f) {
    return L.t === "frac" ? { t: "frac", top: expandList(L.top, f), bot: expandList(L.bot, f) } : { t: "prod", items: expandList(L.items, f, true) };
  }
  // every powered item in order (the boxes of stage 3's first row)
  function poweredItems(L) {
    var out = [];
    (L.t === "prod" ? [L.items] : [L.top, L.bot]).forEach(function (list) {
      list.forEach(function (it) { if (it.br && it.pow != null) it.br.forEach(function (b) { out.push({ b: b, pow: it.pow }); }); });
    });
    return out;
  }
  function bracketWrongs(L) {
    var P = poweredItems(L), out = [], anyBare = P.some(function (q) { return q.b.bare; });
    var anyNeg = P.some(function (q) { return q.b.p < 0 || q.pow < 0; });
    function add(trap, f) { out.push({ trap: trap, line: expandLine(L, f) }); }
    // adding the power to the index (a letter with no index gets the power, or 1 + the power)
    add("addpow", function (b, pow) { return { x: b.x, p: b.bare ? pow : b.p + pow, bare: false }; });
    add("addpow", function (b, pow) { return { x: b.x, p: b.p + pow, bare: false }; });
    P.forEach(function (q0) { add("addpow", function (b, pow) { return b === q0.b ? { x: b.x, p: b.p + pow, bare: false } : RIGHT_BR(b, pow); }); });
    // not every letter in the bracket raised
    if (anyBare) add("inner", function (b, pow) { return b.bare ? clone(b) : RIGHT_BR(b, pow); });
    add("inner", function (b, pow, j, n) { return j === 0 || n === 1 ? RIGHT_BR(b, pow) : clone(b); });
    add("inner", function (b, pow, j, n) { return j === n - 1 || n === 1 ? RIGHT_BR(b, pow) : clone(b); });
    // the minus sign lost
    if (anyNeg) {
      add("sign", function (b, pow) { return { x: b.x, p: Math.abs(b.p * pow), bare: false }; });
      P.forEach(function (q0) { if (q0.b.p * q0.pow < 0) add("sign", function (b, pow) { return b === q0.b ? { x: b.x, p: Math.abs(b.p * pow), bare: false } : RIGHT_BR(b, pow); }); });
    }
    return out;
  }

  // 2 Combine each letter: index on top minus index on bottom (a product: add them)
  function sidesOf(L, order) {
    var info = {};
    order.forEach(function (x) { info[x] = { T: [], B: [], Tb: [], Bb: [] }; });
    function walk(list, side) {
      list.forEach(function (it) {
        if (it.br) { walk(it.br.map(function (b) { return { x: b.x, p: b.p * (it.pow == null ? 1 : it.pow), bare: b.bare && it.pow == null }; }), side); return; }
        info[it.x][side].push(it.p); info[it.x][side + "b"].push(!!it.bare);
      });
    }
    if (L.t === "prod") walk(L.items, "T"); else { walk(L.top, "T"); walk(L.bot, "B"); }
    return info;
  }
  function sumA(a) { return a.reduce(function (s, v) { return s + v; }, 0); }
  function combineWith(L, order, fn) {
    var info = sidesOf(L, order), items = [];
    order.forEach(function (x) { var p = fn(info[x], x); if (p) items.push({ x: x, p: p, bare: p === 1 }); });
    return { t: "prod", items: items };
  }
  function rightComb(L) { return function (s) { return L.t === "prod" ? sumA(s.T) : sumA(s.T) - sumA(s.B); }; }
  // the working: x^{12 − 1}, y^{−15 − 2}, n^{0 − (−35)}, α^{1 + (−10)}
  function combWork(L, order) {
    var info = sidesOf(L, order);
    return order.map(function (x) {
      var s = info[x], w;
      if (L.t === "prod") w = s.T.map(function (v, i) { return i ? brk(v) : ix(v); }).join(" + ");
      else {
        var top = s.T.length ? s.T.map(function (v, i) { return i ? brk(v) : ix(v); }).join(" + ") : "0";
        if (!s.B.length) w = top;
        else w = top + " − " + (s.B.length > 1 ? "(" + s.B.map(function (v, i) { return i ? brk(v) : ix(v); }).join(" + ") + ")" : brk(s.B[0]));
      }
      return { x: x, w: w, v: L.t === "prod" ? sumA(s.T) : sumA(s.T) - sumA(s.B), only: L.t === "frac" && (!s.B.length ? "top" : !s.T.length ? "bot" : null), T: s.T, B: s.B, bare: s.Tb.concat(s.Bb).some(Boolean) };
    });
  }
  function combWrongs(L, order) {
    var out = [], right = rightComb(L), info = sidesOf(L, order);
    var anyBare = order.some(function (x) { return info[x].Tb.concat(info[x].Bb).some(Boolean); });
    var fns = [];
    if (L.t === "frac") {
      fns.push({ trap: "minus", f: function (s) { return sumA(s.T) + sumA(s.B); } });
      fns.push({ trap: "wayround", f: function (s) { return sumA(s.B) - sumA(s.T); } });
    } else {
      fns.push({ trap: "prodsub", f: function (s) { return s.T.length > 1 ? s.T[0] - sumA(s.T.slice(1)) : s.T[0]; } });
      fns.push({ trap: "mult", f: function (s) { return s.T.reduce(function (a, v) { return a * v; }, 1); } });
    }
    if (anyBare) fns.push({ trap: "zero", f: function (s) {
      var T = s.T.map(function (v, i) { return s.Tb[i] ? 0 : v; }), B = s.B.map(function (v, i) { return s.Bb[i] ? 0 : v; });
      return L.t === "prod" ? sumA(T) : sumA(T) - sumA(B);
    } });
    fns.forEach(function (w) {
      out.push({ trap: w.trap, line: combineWith(L, order, w.f) });
      order.forEach(function (x0) { out.push({ trap: w.trap, line: combineWith(L, order, function (s, x) { return x === x0 ? w.f(s) : right(s); }) }); });
    });
    return out;
  }

  // 3 Make every index positive: a letter with a negative index goes to the bottom
  function positiveOf(P) {
    return { t: "frac", top: P.items.filter(function (it) { return it.p > 0; }).map(clone), bot: P.items.filter(function (it) { return it.p < 0; }).map(function (it) { return { x: it.x, p: -it.p, bare: it.p === -1 }; }) };
  }
  function posWrongs(P) {
    var pos = P.items.filter(function (it) { return it.p > 0; }), neg = P.items.filter(function (it) { return it.p < 0; });
    function ab(it) { return { x: it.x, p: Math.abs(it.p), bare: Math.abs(it.p) === 1 }; }
    return [
      { trap: "drop", line: { t: "prod", items: P.items.map(ab) } },
      { trap: "keepneg", line: { t: "frac", top: pos.map(clone), bot: neg.map(clone) } },
      { trap: "alldown", line: { t: "frac", top: [], bot: P.items.map(ab) } },
      { trap: "upside", line: { t: "frac", top: neg.map(clone), bot: pos.map(clone) } }
    ];
  }

  /* ---------- Wrong moves (names used on My progress; tips shown only there) ---------- */
  var TRAPS = {
    addpow:   { name: "Adding the outside index instead of multiplying", tip: "Multiply each index in the bracket by the outside index. `(x^5)^6 = x^{30}`, not `x^{11}`." },
    inner:    { name: "Not raising every letter in the bracket", tip: "The outside index applies to every letter inside. `(x^5y)^6 = x^{30}y^6`, not `x^{30}y`." },
    sign:     { name: "Losing a minus sign when multiplying", tip: "Negative × positive is negative. `(y^{−2})^3 = y^{−6}` and `(x^7)^{−6} = x^{−42}`." },
    minus:    { name: "Subtracting the denominator index wrongly", tip: "Use top index − bottom index, keeping its sign. `[[y^{14}/y^{−6}]] = y^{14 − (−6)} = y^{20}`." },
    wayround: { name: "Subtracting in the wrong order", tip: "Always top − bottom. `[[x^{20}/x^{30}]] = x^{20 − 30} = x^{−10}`, not `x^{10}`." },
    zero:     { name: "Treating a letter with no index as index 0", tip: "A letter with no index has index 1. `[[x^{12}/x]] = x^{12 − 1} = x^{11}`." },
    prodsub:  { name: "Subtracting when multiplying", tip: "In a product, add the indices. `α × α^{−10} = α^{1 + (−10)} = α^{−9}`." },
    mult:     { name: "Multiplying the indices in a product", tip: "In a product, add the indices. `β^3 × β^{20} = β^{23}`, not `β^{60}`." },
    drop:     { name: "Dropping a minus sign instead of moving the letter", tip: "`x^{−10}` is not `x^{10}`. `x^{−10} = [[1/x^{10}]]`, so the letter moves to the denominator." },
    keepneg:  { name: "Moving a letter but keeping its minus sign", tip: "Remove the minus sign when the letter moves down. `x^{−10} = [[1/x^{10}]]`, not `[[1/x^{−10}]]`." },
    alldown:  { name: "Moving every letter to the denominator", tip: "Only a letter with a negative index moves. `x^{−10}y^7 = [[y^7/x^{10}]]`." },
    upside:   { name: "Moving the wrong letter", tip: "Move the letter with the negative index. `x^{−10}y^7 = [[y^7/x^{10}]]`." },
    notmoved: { name: "Leaving a negative index in the answer", tip: "The answer needs positive indices. `x^{−10}y^7 = [[y^7/x^{10}]]`." }
  };

  // the families, by where the brackets are (the cue students see first)
  var KINDS = { top: "Bracket on top", bot: "Bracket on the bottom", two: "Two brackets", none: "No bracket" };
  var KIND_ORDER = ["top", "bot", "two", "none"];
  var STEP_KINDS = { bracket: "Remove the brackets", combine: "Combine each letter", positive: "Make every index positive" };
  var STEP_ORDER = ["bracket", "combine", "positive"];
  function stepKind(k) { return k; }
  function familyOf(L) {
    if (L.t === "prod") return "two";
    var t = L.top.some(function (it) { return it.br && it.pow != null; }), b = L.bot.some(function (it) { return it.br && it.pow != null; });
    return t && b ? "two" : t ? "top" : b ? "bot" : "none";
  }

  /* ---------- The 14 question forms (the paper's own numbers and letters) ---------- */
  // t: the expression, with #1, #2, … for numbers (-#2 is a negative index) and @1, @2 for the letters.
  // P: each number as [paper's value, lowest, highest] for twins. L: the paper's letters.
  var FORMS = {
    "2012": { paper: "2012 Q1", t: "@1^-#1@2^#2 / @2^#3", P: { 1: [12, 2, 15], 2: [8, 3, 15], 3: [3, 2, 12] }, L: ["m", "n"] },
    "2013": { paper: "2013 Q1", t: "@1^#1@2^#2 / (@1^#3@2)^#4", P: { 1: [20, 3, 30], 2: [13, 3, 20], 3: [5, 2, 8], 4: [6, 2, 6] }, L: ["x", "y"] },
    "2014": { paper: "2014 Q1", t: "(@1@2^-#1)^#2 / @2^#3", P: { 1: [2, 2, 6], 2: [3, 2, 5], 3: [4, 2, 9] }, L: ["x", "y"] },
    "2015": { paper: "2015 Q1", t: "@1^#1 / (@1^#2@2^-#3)^#4", P: { 1: [9, 2, 20], 2: [3, 2, 6], 3: [7, 2, 9], 4: [5, 2, 6] }, L: ["m", "n"] },
    "2016": { paper: "2016 Q1", t: "(@1^#1@2^#2)^#3 / @1^#4@2^-#5", P: { 1: [8, 2, 9], 2: [7, 2, 9], 3: [2, 2, 4], 4: [5, 2, 12], 5: [6, 2, 9] }, L: ["x", "y"] },
    "2017": { paper: "2017 Q2", t: "(@1^#1@2^-#2)^#3 / (@1^-#4)^#5", P: { 1: [4, 2, 7], 2: [1, 1, 3], 3: [3, 2, 5], 4: [2, 2, 5], 5: [5, 2, 5] }, L: ["m", "n"] },
    "2018": { paper: "2018 Q2", t: "@1@2^#1 / (@1^-#2@2^#3)^#4", P: { 1: [7, 2, 12], 2: [2, 2, 5], 3: [3, 2, 6], 4: [4, 2, 5] }, L: ["x", "y"] },
    "2020": { paper: "2020 Q1", t: "(@1@2^-#1)^#2 / @1^-#3", P: { 1: [2, 2, 6], 2: [5, 2, 6], 3: [4, 2, 9] }, L: ["m", "n"] },
    "2021": { paper: "2021 Q1", t: "(@1@2^#1)(@1^-#2@2^#3)^#4", P: { 1: [3, 2, 9], 2: [2, 2, 5], 3: [4, 2, 6], 4: [5, 2, 6] }, L: ["α", "β"] },
    "2022": { paper: "2022 Q1", t: "(@1^#1@2^-#2)^#3 / @1^-#4@2^#5", P: { 1: [3, 2, 7], 2: [2, 2, 5], 3: [4, 2, 5], 4: [5, 2, 9], 5: [6, 2, 9] }, L: ["a", "b"] },
    "2023": { paper: "2023 Q2", t: "@1^-#1@2 / (@1^#2@2^#3)^-#4", P: { 1: [8, 2, 12], 2: [7, 2, 9], 3: [9, 2, 9], 4: [6, 2, 6] }, L: ["x", "y"] },
    "2025": { paper: "2025 Q1", t: "(@1^#1@2^-#2)^#3 / @1@2^#4", P: { 1: [4, 2, 7], 2: [5, 2, 7], 3: [3, 2, 5], 4: [2, 2, 9] }, L: ["x", "y"] },
    "2026": { paper: "2026 Q2", t: "(@1@2^#1)^#2 / @1^#3@2^-#4", P: { 1: [2, 2, 6], 2: [5, 2, 6], 3: [7, 2, 12], 4: [3, 2, 9] }, L: ["u", "v"] },
    "Mock": { paper: "Mock 1 Q2", t: "(@1^-#1@2^#2)^#3 / @1^#4@2^-#5", P: { 1: [3, 2, 6], 2: [2, 2, 6], 3: [4, 2, 5], 4: [5, 2, 12], 5: [1, 1, 4] }, L: ["a", "b"] }
  };
  // the paper's first line (1M) and answer (1A), checked by tools/check_core.js
  var PAPER_L1 = {
    "2013": "[[x^{20}y^{13}/x^{30}y^{6}]]", "2014": "[[x^{3}y^{−6}/y^{4}]]", "2015": "[[m^{9}/m^{15}n^{−35}]]", "2016": "[[x^{16}y^{14}/x^{5}y^{−6}]]",
    "2017": "[[m^{12}n^{−3}/m^{−10}]]", "2018": "[[xy^{7}/x^{−8}y^{12}]]", "2020": "[[m^{5}n^{−10}/m^{−4}]]", "2021": "(αβ^{3})(α^{−10}β^{20})",
    "2022": "[[a^{12}b^{−8}/a^{−5}b^{6}]]", "2023": "[[x^{−8}y/x^{−42}y^{−54}]]", "2025": "[[x^{12}y^{−15}/xy^{2}]]", "2026": "[[u^{5}v^{10}/u^{7}v^{−3}]]",
    "Mock": "[[a^{−12}b^{8}/a^{5}b^{−1}]]"
  };
  var KEYS = {
    "2012": "[[n^{5}/m^{12}]]", "2013": "[[y^{7}/x^{10}]]", "2014": "[[x^{3}/y^{10}]]", "2015": "[[n^{35}/m^{6}]]", "2016": "x^{11}y^{20}",
    "2017": "[[m^{22}/n^{3}]]", "2018": "[[x^{9}/y^{5}]]", "2020": "[[m^{9}/n^{10}]]", "2021": "[[β^{23}/α^{9}]]", "2022": "[[a^{17}/b^{14}]]",
    "2023": "x^{34}y^{55}", "2025": "[[x^{11}/y^{17}]]", "2026": "[[v^{13}/u^{2}]]", "Mock": "[[b^{9}/a^{17}]]"
  };
  var REAL_ORDER = ["2026", "2025", "2023", "2022", "2021", "2020", "2018", "2017", "2016", "2015", "2014", "2013", "2012", "Mock"];

  function fillT(t, nums, L) {
    return t.replace(/@(\d)/g, function (a, i) { return L[+i - 1]; }).replace(/#(\d)/g, function (a, i) { return String(nums[+i]); });
  }
  function realNums(f) { var n = {}; for (var k in f.P) n[k] = f.P[k][0]; return n; }

  /* ---------- Building a question ---------- */
  // four different choices for a step: the right line first, then three wrong lines, one wrong move each where possible
  function optsFor(right, wrongs) {
    var opts = [{ ok: true, trap: null, line: right, key: lineStr(right) }], seen = {};
    seen[opts[0].key] = 1;
    var good = wrongs.filter(function (w) {
      var k = lineStr(w.line);
      if (seen[k] || sameNet(w.line, right)) return false;
      seen[k] = 1; w.key = k; return true;
    });
    var byTrap = {}, traps = [];
    good.forEach(function (w) { if (!byTrap[w.trap]) { byTrap[w.trap] = []; traps.push(w.trap); } byTrap[w.trap].push(w); });
    var picked = [];
    shuffle(traps).forEach(function (t) { if (picked.length < 3) picked.push(byTrap[t].shift()); });
    var rest = shuffle(good.filter(function (w) { return picked.indexOf(w) < 0; }));
    while (picked.length < 3 && rest.length) picked.push(rest.shift());
    picked.forEach(function (w) { opts.push({ ok: false, trap: w.trap, line: w.line, key: w.key }); });
    opts.forEach(function (o) { o.html = mh(o.key); });
    return opts;
  }
  function powersText(L) {
    var pw = poweredItems(L).map(function (q) { return q.pow; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    return pw.length === 1 ? "`" + brk(pw[0]) + "`" : "the power outside its bracket";
  }
  function runSteps(q, order) {
    var steps = [], cur = q;
    if (hasPowered(q)) {
      var to = expandLine(q, RIGHT_BR);
      var bare = poweredItems(q).filter(function (p) { return p.b.bare; }).map(function (p) { return p.b.x; });
      var move = "Remove the brackets.<br>Multiply each index by " + powersText(q) + "." + (bare.length ? "<br>`" + bare[0] + "` has no index, so its index is `1`." : "");
      steps.push({ kind: "bracket", from: q, to: to, move: move, note: "", how: "Remove the brackets:" });
      cur = to;
    }
    var work = combWork(cur, order), comb = combineWith(cur, order, rightComb(cur));
    var lines = work.map(function (w) {
      if (w.only === "top") return "`" + w.x + "` is only on top: its index stays `" + ix(w.v) + "`.";
      return "`" + w.x + "`: `" + w.w + " = " + ix(w.v) + "`.";
    });
    steps.push({ kind: "combine", from: cur, to: comb, work: work, workStr: work.map(function (w) { return w.x + "^{" + w.w + "}"; }).join(""),
      move: (cur.t === "prod" ? "Combine each letter: add the indices." : "Combine each letter: top − bottom.") + "<br>" + lines.join("<br>"),
      how: cur.t === "prod" ? "Combine each letter, adding the indices:" : "Combine each letter, top − bottom:" });
    cur = comb;
    if (cur.items.some(function (it) { return it.p < 0; })) {
      var pos = positiveOf(cur), negs = cur.items.filter(function (it) { return it.p < 0; });
      steps.push({ kind: "positive", from: cur, to: pos, how: "Make every index positive:",
        move: "Make every index positive.<br>" + negs.map(function (it) { return "`" + itemStr(it) + "` goes to the bottom as `" + it.x + (it.p === -1 ? "" : "^{" + (-it.p) + "}") + "`."; }).join("<br>") });
      cur = pos;
    }
    return { steps: steps, answer: cur };
  }
  function stemOf(q) { return "Simplify <span class=\"qf\">" + mh(lineStr(q)) + "</span> and express your answer with positive indices."; }
  // the working as rows [left, =, right, note], with { how } rows before each step
  function rowsOf(it) {
    var rows = [], first = true;
    it.steps.forEach(function (st) {
      rows.push({ how: st.how });
      var left = first ? lineStr(it.q) : "";
      first = false;
      if (st.kind === "combine") {
        rows.push([left, "=", st.workStr, ""]);
        rows.push(["", "=", lineStr(st.to), ""]);
      } else rows.push([left, "=", lineStr(st.to), ""]);
    });
    return rows;
  }
  function shortStart(it) {
    var w = { bracket: "remove the brackets", combine: "combine each letter", positive: "make every index positive" };
    var a = it.steps.map(function (x) { return w[x.kind]; }).join(", ");
    return a.charAt(0).toUpperCase() + a.slice(1) + ".";
  }
  // optional route, behind "Show a faster route": the papers put each letter straight on the side with the larger index
  function fasterOf(it) {
    var st = it.steps.filter(function (s) { return s.kind === "combine"; })[0];
    if (!it.steps.some(function (s) { return s.kind === "positive"; }) || st.from.t !== "frac") return [];
    var top = [], bot = [];
    st.work.forEach(function (w) {
      var t = sumA(w.T), b = sumA(w.B);
      if (w.only) { var s = w.only === "top" ? t : -b; (s > 0 ? top : bot).push(w.x + "^{" + Math.abs(s) + "}"); return; }
      if (t > b) top.push(w.x + "^{" + brk(t).replace(/^\((.*)\)$/, "$1") + " − " + brk(b) + "}");
      else bot.push(w.x + "^{" + ix(b) + " − " + brk(t) + "}");
    });
    var mid = "[[" + (top.join("") || "1") + "/" + bot.join("") + "]]";
    return ["Move each letter directly to the side with the larger index. Subtract the smaller index from the larger one. No negative index is left to move.",
      "`" + lineStr(st.from) + " = " + mid + " = " + lineStr(it.answer) + "`"];
  }
  // checking the answer on the calculator with CALC (the students' calculators have no SOLVE); not a faster route (owner)
  function calcLetters(V) {
    if (V.join("") === "xy") return ["X", "Y"];
    if (V.join("") === "ab") return ["A", "B"];
    return ["X", "Y"];
  }
  var CALC_VALS = [2, 3];
  function calcStr(L, map) {
    function itemC(it) {
      if (it.br) return "(" + it.br.map(itemC).join("") + ")" + (it.pow != null ? "^{" + ix(it.pow) + "}" : "");
      return map[it.x] + (it.bare || it.p === 1 ? "" : "^{" + ix(it.p) + "}");
    }
    function listC(list) { return list.length ? list.map(itemC).join("") : "1"; }
    if (L.t === "prod") return listC(L.items);
    if (!L.bot.length) return listC(L.top);
    var bot = listC(L.bot);
    return listC(L.top) + " ÷ " + (L.bot.length > 1 ? "(" + bot + ")" : bot);
  }
  // the value as the calculator shows it: 10 significant digits, × 10 to a power when very small or very large
  function calcShow(v) {
    var neg = v < 0; v = Math.abs(v);
    var e = Math.floor(Math.log10(v)), m = v / Math.pow(10, e);
    if (m >= 9.9999999995) { m /= 10; e++; }
    var ms = m.toFixed(9).replace(/\.?0+$/, "");
    if (e >= 10 || e < -2) return (neg ? "−" : "") + ms + " × 10^{" + ix(e) + "}";
    var s = v.toPrecision(10);
    if (s.indexOf("e") >= 0) s = Number(s).toString();
    if (s.indexOf(".") >= 0) s = s.replace(/\.?0+$/, "");
    return (neg ? "−" : "") + s;
  }
  function calcCheckOf(it) {
    var V = it.letters, C = calcLetters(V), map = {}, net = netOf(it.answer), v = 1;
    V.forEach(function (x, i) { map[x] = C[i]; v *= Math.pow(CALC_VALS[i], net[x] || 0); });
    var names = V.map(function (x, i) { return C[i] + " for " + x; }).join(" and ");
    var at = V.map(function (x, i) { return C[i] + " = " + CALC_VALS[i]; }).join(", ");
    var shown = calcShow(v);
    return "Use " + names + ". Type the question `" + calcStr(it.q, map) + "`. Press CALC and enter " + at + ": it gives `" + shown + "`. Type your answer `" + calcStr(it.answer, map) + "` and press CALC again. It must also give `" + shown + "`.";
  }
  function solutionOf(it) { return [{ eqs: rowsOf(it) }]; }
  function signature(it) {
    var net = netOf(it.answer);
    return it.steps.map(function (s) { return s.kind; }).join(",") + "|" + it.letters.map(function (x) { return net[x] > 0 ? "+" : "-"; }).join("");
  }
  function build(key, nums, L, real) {
    var f = FORMS[key], q = parseLine(fillT(f.t, nums, L)), order = L.slice();
    var run = runSteps(q, order);
    var it = {
      form: key, paper: f.paper, label: real ? f.paper : "Like DSE " + f.paper, real: !!real, q: q, letters: order,
      family: familyOf(q), steps: run.steps, answer: run.answer, nums: nums, L: L
    };
    it.kind = it.family; it.kindName = KINDS[it.family];
    var ok = true;
    it.steps.forEach(function (st) {
      var w = st.kind === "bracket" ? bracketWrongs(st.from) : st.kind === "combine" ? combWrongs(st.from, order) : posWrongs(st.from);
      st.opts = optsFor(st.to, w);
      if (st.opts.length < 4) ok = false;
    });
    if (!ok) return null;
    it.sig = signature(it);
    it.stem = stemOf(q);
    it.start = shortStart(it);
    it.answerText = "`" + lineStr(it.answer) + "`";
    it.solution = solutionOf(it);
    it.faster = fasterOf(it);
    it.check = calcCheckOf(it);
    it.rows = rowsSpec(it);
    return it;
  }

  /* ---------- Twins: the same form with new numbers and letters ---------- */
  var PAIRS = [["x", "y"], ["m", "n"], ["a", "b"], ["p", "q"], ["u", "v"], ["h", "k"], ["r", "s"], ["c", "d"]];
  function twinLetters(key) { return key === "2021" && Math.random() < 0.5 ? ["α", "β"] : pick(PAIRS).slice(); }
  function twinNums(f) { var n = {}; for (var k in f.P) { var p = f.P[k]; n[k] = ri(p[1], p[2]); } return n; }
  function tidyNumbers(it) {
    // every index in the working stays a manageable size, and no letter ends with index 1 or −1 (the papers never do)
    var net = netOf(it.answer), ok = true;
    it.letters.forEach(function (x) { var v = Math.abs(net[x] || 0); if (v < 2 || v > 60) ok = false; });
    it.steps.forEach(function (st) { if (maxIndex(st.to) > 60) ok = false; });
    return ok;
  }
  var realCache = {};
  function real(key) {
    if (!realCache[key]) { var f = FORMS[key]; realCache[key] = build(key, realNums(f), f.L.slice(), true); }
    return realCache[key];
  }
  function twin(key) {
    var ref = real(key), f = FORMS[key];
    for (var t = 0; t < 4000; t++) {
      var nums = twinNums(f), L = twinLetters(key);
      if (JSON.stringify(nums) === JSON.stringify(ref.nums)) continue;
      var it = build(key, nums, L, false);
      if (!it || it.sig !== ref.sig || !tidyNumbers(it)) continue;
      return it;
    }
    throw new Error("no twin found for " + key);
  }

  /* ---------- Stage 3: the rows a student fills, and checking them ---------- */
  // br: the line with no brackets, one box for each index from a bracket; comb: one box for each letter's index;
  // ans: the answer as top / bottom, typed with letters and numbers (a number after a letter is its index)
  function tplList(list, keepBr, ctr) {
    var parts = [];
    list.forEach(function (it) {
      if (it.br && it.pow != null) {
        if (keepBr) parts.push({ m: "(" });
        it.br.forEach(function (b) { parts.push({ x: b.x, f: "i" + ctr.n++ }); });
        if (keepBr) parts.push({ m: ")" });
      } else parts.push({ m: itemStr(it) });
    });
    return parts;
  }
  function rowsSpec(it) {
    var r = [];
    if (it.steps[0].kind === "bracket") {
      var ctr = { n: 0 }, q = it.q, tpl = q.t === "frac" ? { t: "frac", top: tplList(q.top, false, ctr), bot: tplList(q.bot, false, ctr) } : { t: "prod", items: tplList(q.items, true, ctr) };
      var fs = []; for (var i = 0; i < ctr.n; i++) fs.push("i" + i);
      r.push({ t: "br", label: "Remove the brackets", tpl: tpl, fields: fs });
    }
    r.push({ t: "comb", label: "Combine each letter", tpl: { t: "prod", items: it.letters.map(function (x, i) { return { x: x, f: "c" + i }; }) }, fields: it.letters.map(function (x, i) { return "c" + i; }) });
    r.push({ t: "ans", label: "Answer with positive indices", fields: ["t", "b"] });
    return r;
  }
  function stepOf(it, kind) { return it.steps.filter(function (s) { return s.kind === kind; })[0] || null; }
  function parseIndex(s) { s = String(s || "").replace(/[−–]/g, "-"); return /^-?\d{1,3}$/.test(s) ? +s : null; }
  // the line a student's index boxes make
  function typedBr(it, vals) {
    var k = 0, bad = false;
    var L = expandLine(it.q, function (b) { var v = parseIndex(vals["i" + k++]); if (v === null) bad = true; return { x: b.x, p: v === null ? 0 : v, bare: false }; });
    return bad ? null : L;
  }
  function typedComb(it, vals) {
    var items = [], bad = false;
    it.letters.forEach(function (x, i) { var v = parseIndex(vals["c" + i]); if (v === null) bad = true; else if (v) items.push({ x: x, p: v, bare: v === 1 }); });
    return bad ? null : { t: "prod", items: items };
  }
  // one side of a typed answer: "y7", "x10y3", "x", "1" (null if it cannot be read)
  function typedSide(it, s) {
    s = String(s || "").replace(/[−–]/g, "-").replace(/\^/g, "");
    if (s === "" || s === "1") return [];
    var out = [], re = /([A-Za-zα-ω])(-?\d*)/g, m, used = 0;
    while ((m = re.exec(s))) {
      if (m.index !== used || it.letters.indexOf(m[1]) < 0 || m[2] === "-") return null;
      out.push({ x: m[1], p: m[2] === "" ? 1 : +m[2], bare: m[2] === "" });
      used = re.lastIndex;
    }
    return used === s.length && out.length ? out : null;
  }
  // a line written in the question's letter order, so two ways of writing the same line match
  function canon(L) {
    var order = {};
    function sortL(list) { return list.slice().sort(function (a, b) { return (order[a.x] || 0) - (order[b.x] || 0); }); }
    lettersIn(L).forEach(function (x, i) { order[x] = i; });
    return L.t === "prod" ? { t: "prod", items: sortL(L.items) } : { t: "frac", top: sortL(L.top), bot: sortL(L.bot) };
  }
  function canonKey(it, L) {
    var order = {};
    it.letters.forEach(function (x, i) { order[x] = i; });
    function k(list) { return list.slice().sort(function (a, b) { return order[a.x] - order[b.x]; }).map(function (i) { return itemStr(i); }).join("") || "1"; }
    if (L.t === "prod") return k(L.items) + "/1";
    return k(L.top) + "/" + (L.bot.length ? k(L.bot) : "1");
  }
  function trapOf(it, kind, L) {
    var st = stepOf(it, kind); if (!st) return null;
    var key = lineStr(L);
    var o = st.opts.filter(function (x) { return !x.ok && x.key === key; })[0];
    return o ? o.trap : null;
  }
  // vals: the typed boxes of one row; gives { st: "right" | "wrong" | "empty", trap }
  function checkRow(it, rt, vals) {
    var row = it.rows.filter(function (r) { return r.t === rt; })[0];
    if (rt === "br" || rt === "comb") {
      if (row.fields.some(function (f) { return !vals[f]; })) return { st: "empty" };
      var L = rt === "br" ? typedBr(it, vals) : typedComb(it, vals);
      if (!L) return { st: "wrong" };
      var st = stepOf(it, rt === "br" ? "bracket" : "combine");
      if (lineStr(L) === lineStr(st.to)) return { st: "right" };
      return { st: "wrong", trap: trapOf(it, st.kind, L) };
    }
    if (!vals.t) return { st: "empty" };
    var top = typedSide(it, vals.t), bot = typedSide(it, vals.b);
    if (!top || !bot) return { st: "wrong" };
    var T = { t: "frac", top: top, bot: bot }, seen = {}, twice = false;
    top.concat(bot).forEach(function (i) { if (seen[i.x]) twice = true; seen[i.x] = 1; });
    var positive = top.concat(bot).every(function (i) { return i.p > 0; });
    if (!twice && positive && sameNet(T, it.answer)) return { st: "right" };
    // which wrong move it matches
    var key = canonKey(it, T), trap = null, pst = stepOf(it, "positive"), cst = stepOf(it, "combine");
    if (pst) pst.opts.forEach(function (o) { if (!o.ok && canonKey(it, o.line) === key) trap = o.trap; });
    if (!trap && cst && canonKey(it, cst.to) === key && !positive) trap = "notmoved";
    if (!trap && cst) cst.opts.forEach(function (o) { if (!o.ok && (canonKey(it, o.line) === key || (pst && canonKey(it, positiveOf(o.line)) === key))) trap = o.trap; });
    if (!trap && !positive) trap = "notmoved";
    return { st: "wrong", trap: trap };
  }
  // what the tray would type
  function sideType(list) { return list.map(function (i) { return i.x + (i.bare || i.p === 1 ? "" : ix(i.p)); }).join(""); }
  function rowAnswer(it, rt) {
    var out = {};
    if (rt === "br") { var P = poweredItems(it.q); P.forEach(function (q0, k) { out["i" + k] = ix(q0.b.p * q0.pow); }); return out; }
    if (rt === "comb") {
      var net = netOf(stepOf(it, "combine").to);
      it.letters.forEach(function (x, i) { out["c" + i] = ix(net[x] || 0); });
      return out;
    }
    var A = it.answer;
    return A.t === "prod" ? { t: sideType(A.items), b: "" } : { t: sideType(A.top) || "1", b: sideType(A.bot) };
  }
  // the tray's typed characters shown as maths: a number after a letter is its index
  function typedMath(str) { return String(str || "").replace(/-/g, "−").replace(/([A-Za-zα-ω])(−?\d+)/g, "$1^{$2}"); }

  /* ---------- Stage 1, One step: one line, pick the next ---------- */
  function oneStep(kind, key) {
    for (var n = 0; n < 60; n++) {
      var k = key && n < 30 ? key : pick(REAL_ORDER), it = Math.random() < 0.3 ? real(k) : twin(k);
      var cands = it.steps.filter(function (st) { return !kind || st.kind === kind; });
      if (!cands.length) continue;
      var st = pick(cands), first = st === it.steps[0];
      return { kind: st.kind, src: it, step: st, opts: st.opts, first: first,
        show: (first ? "Simplify, with positive indices:" : "Current line (use positive indices):") + "<span class=\"qdisp\">" + mh(lineStr(st.from)) + "</span>",
        prompt: "What is the next line?" };
    }
    throw new Error("no step of kind " + kind);
  }

  /* ---------- The demo: the universal start, one move at a time ---------- */
  // frames of { rows, cap }: each row [left, =, right, note]; the part being worked on is shaded
  function demoFrames(it) {
    var frames = [], chain = [lineStr(it.q)];
    function rowsOfChain(ch) {
      if (ch.length === 1) return [[ch[0], "", "", ""]];
      var rows = [[ch[0], "=", ch[1], ""]];
      for (var i = 2; i < ch.length; i++) rows.push(["", "=", ch[i], ""]);
      return rows;
    }
    function snap(ch, cap) { frames.push({ rows: rowsOfChain(ch), cap: cap }); }
    snap(chain, "Simplify, with positive indices.<br>" + (it.steps[0].kind === "bracket" ? "Step 1 removes the brackets." : "There is no bracket, so start at step 2."));
    it.steps.forEach(function (st) {
      var prev = chain.slice(0, -1);
      if (st.kind === "bracket") {
        var tagged = expandLine(st.from, function (b, pow) { var r = RIGHT_BR(b, pow); r.hot = true; return r; });
        snap(prev.concat([lineStr(st.from, hlPowered()), lineStr(tagged, { inner: true, f: function (i) { return !!i.hot; } })]), st.move);
        chain.push(lineStr(st.to));
      } else if (st.kind === "combine") {
        var partial = [], prod = st.from.t === "prod";
        st.work.forEach(function (w, wi) {
          partial.push(w.x + "^{" + w.w + "}");
          var shown = partial.map(function (p, pi) { return pi === wi ? HO + p + HC : p; }).join("");
          var cap;
          if (w.only === "top") cap = "Combine `" + w.x + "`: it is only on top.<br>Its index stays `" + ix(w.v) + "`.";
          else cap = "Combine `" + w.x + "`: " + (prod ? "add the indices." : "top − bottom.") + "<br>`" + w.w + " = " + ix(w.v) + "`." +
            (w.only === "bot" ? "<br>`" + w.x + "` is not on top, so its index there is `0`." : w.bare ? "<br>`" + w.x + "` has no index, so its index is `1`." : "");
          snap(prev.concat([lineStr(st.from, hlLetter(w.x)), shown]), cap);
        });
        chain.push(st.workStr); chain.push(lineStr(st.to));
        snap(chain, "Work out each index.");
      } else {
        var negs = st.from.items.filter(function (i) { return i.p < 0; }).map(function (i) { return i.x; });
        var hlN = { inner: true, f: function (i) { return !i.br && negs.indexOf(i.x) >= 0; } };
        snap(prev.concat([lineStr(st.from, hlN), lineStr(st.to, hlN)]), st.move);
        chain.push(lineStr(st.to));
      }
    });
    snap(chain, "So the answer is " + it.answerText + ".<br>Type: " + KINDS[it.family].toLowerCase() + ".");
    return frames;
  }

  var api = {
    shuffle: shuffle, pick: pick, esc: esc, mh: mh, mt: mt, ix: ix,
    FORMS: FORMS, KEYS: KEYS, PAPER_L1: PAPER_L1, REAL_ORDER: REAL_ORDER, TRAPS: TRAPS, KINDS: KINDS, KIND_ORDER: KIND_ORDER, STEP_KINDS: STEP_KINDS, STEP_ORDER: STEP_ORDER,
    parseLine: parseLine, lineStr: lineStr, netOf: netOf, sameNet: sameNet, stepKind: stepKind, canonKey: canonKey, typedSide: typedSide,
    real: real, twin: twin, oneStep: oneStep, formKeys: REAL_ORDER.slice(), checkRow: checkRow, rowAnswer: rowAnswer, typedMath: typedMath,
    demoFrames: demoFrames, calcShow: calcShow, HO: HO, HC: HC
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.IdxCore = api;
})(this);
