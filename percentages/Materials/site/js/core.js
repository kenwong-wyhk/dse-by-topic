/* Percentages trainer: the 13 question forms, their twins, and the "Of what?" drill.
   Every number is an exact fraction built from integers, so answers are checked without rounding.
   Each form has build(params) and random(). The real DSE questions are build() fed the paper's own numbers.
   Works in the browser (window.PctCore) and in Node (require) for tools/check_core.js. */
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
  function div(a, b) { a = q(a); b = q(b); if (b.n === 0) throw new Error("divide by zero"); return Q(a.n * b.d, a.d * b.n); }
  function eq(a, b) { a = q(a); b = q(b); return a.n === b.n && a.d === b.d; }
  function isInt(a) { return q(a).d === 1; }
  function val(a) { a = q(a); return a.n / a.d; }
  function abs(a) { a = q(a); return Q(Math.abs(a.n), a.d); }
  function pos(a) { return q(a).n > 0; }
  function pc(p) { return Q(p, 100); }          // p%
  function up(p) { return Q(100 + p, 100); }    // 1 + p%
  function down(p) { return Q(100 - p, 100); }  // 1 - p%

  // exact decimal (only for terminating values: multipliers and money); minus sign is U+2212
  function dec(a) {
    a = q(a);
    var neg = a.n < 0, n = Math.abs(a.n), d = a.d, s = String(Math.floor(n / d)), r = n % d, k = 0;
    if (r) { s += "."; while (r && k < 8) { r *= 10; s += Math.floor(r / d); r %= d; k++; } }
    return (neg ? "−" : "") + s;
  }
  function terminates(a) { var d = q(a).d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; }
  // for wrong answers that may not terminate: 2 decimal places at most
  function approx(a) { var v = Math.round(val(a) * 100) / 100; return String(v).replace("-", "−"); }
  function money(a) { return "$" + dec(a); }

  /* ---------- Random helpers ---------- */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function art(w) { return /^[aeiou]/i.test(w) ? "an" : "a"; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  var ITEMS = ["vase", "wallet", "fan", "lamp", "toy", "book", "calculator", "shirt", "souvenir", "ring", "watch",
    "bag", "kettle", "clock", "jacket", "camera", "handbag", "umbrella", "rice cooker", "table lamp", "backpack", "teapot"];

  /* ---------- The wrong first moves (same names as the review doc) ---------- */
  var TRAPS = {
    base:   { name: "Percentage of the wrong base", tip: "Ask “of what?”. Markup and profit percentages are of the cost, a discount is of the marked price, and in “A is r% more than B” the base is B." },
    undo:   { name: "Undoing a percentage by subtracting it", tip: "Going backward, divide by the same multiplier. If the selling price is 1.15 × the cost, then the cost is the selling price ÷ 1.15, not the selling price × 0.85." },
    add:    { name: "Adding the percentages", tip: "Percentages in a chain multiply: 1.4 × 0.75 = 1.05, not 1 + 0.4 − 0.25." },
    disc:   { name: "Discount taken on the cost", tip: "A discount is always a percentage of the marked price: selling price = (1 − discount %) × marked price." },
    loss:   { name: "A loss written as a profit", tip: "Profit = selling price − cost, and loss = cost − selling price. If your answer comes out negative, check the sign." },
    sp:     { name: "Percentage profit over the selling price", tip: "Percentage profit = profit ÷ cost × 100%. The cost is the base." },
    change: { name: "Applying the percentage before the change", tip: "Do the change first (leave, take out, join), then apply the percentage to the new amounts." },
    less:   { name: "Flipping “less than”", tip: "“A is r% less than B” means A = (1 − r%)B. B is still the base." },
    above:  { name: "Reversing “above”", tip: "“The marked price is $80 above the cost” means marked price = cost + 80, so the cost is the smaller one." },
    sign:   { name: "Using the wrong sign", tip: "Above, more, markup and profit mean (1 + r%). Below, less, discount and loss mean (1 − r%)." },
    one:    { name: "Forgetting the 1", tip: "C × r% is only the change. The new amount is C × (1 + r%) for an increase, or C × (1 − r%) for a decrease." },
    which:  { name: "Giving the amount to the wrong quantity", tip: "Reread the sentence and match the amount to the quantity it names. For prices, C is the cost, M the marked price and S the selling price." },
    amount: { name: "Mixing up the profit and the selling price", tip: "C × (1 + r%) is the selling price. The profit itself is C × r%." },
    mp:     { name: "Using the marked price for profit or loss", tip: "Profit and loss compare the selling price with the cost: profit = S − C and loss = C − S. The marked price is not what the buyer pays." },
    dollar: { name: "Treating an amount as a percentage", tip: "A dollar amount is added, not used as a percentage: “$80 above the cost” means C + 80 = M." },
    order:  { name: "Subtracting the wrong way round", tip: "A difference is the larger quantity minus the smaller one. The quantity that is r% more is the larger." },
    total:  { name: "Mixing up a total and a difference", tip: "A total or sum adds the two quantities. A difference subtracts them." },
    whole:  { name: "Leaving out one group", tip: "The total counts both groups, so add them." },
    asked:  { name: "Answering the unknown, not the question", tip: "Your unknown is usually the cost or the base. Reread what is asked and convert it in the last line." }
  };

  var KINDS = {
    given: "A price is given",
    both: "Profit in $ and as a %",
    rates: "Markup and discount",
    diff: "Marked price $ above cost",
    chain: "A chain of comparisons",
    total: "A total or a difference",
    change: "Something changes first"
  };

  // shown after "Universal start:" once a question is done; kept to one line on a MacBook or iPad (owner, 2026-11-29).
  // The Let line for prices is already shown in grey under every price question.
  var START = {
    price: "write S and M in terms of C.",
    compare: "A = (1 ± r%)B, in the order of the words."
  };

  // comparison questions name each quantity with one capital letter in the question itself (owner, 2026-11-29)
  function defLine(pairs) {   // pairs: [[letter, "the number of boys"], ...]
    var t = pairs.map(function (x, i) { return x[0] + (i === 0 ? " be " : " ") + x[1]; });
    return "<span class=\"qpart qdef\">Let " + (t.length === 2 ? t[0] + " and " + t[1] : t.slice(0, -1).join(", ") + " and " + t[t.length - 1]) + ".</span>";
  }
  function parts(list) { return list.map(function (s) { return "<span class=\"qpart\">" + s + "</span>"; }).join(""); }
  function wrong(text, trap) { return { text: text, ok: false, trap: trap }; }
  function right(text) { return { text: text, ok: true }; }
  // a comparison option: the first row says which quantity is x, then one equation per row
  function rows() { return Array.prototype.slice.call(arguments).join("\n"); }
  // The "Let" step, always before any formula: L("CMS") gives "Let $C be the cost, $M the marked price and $S the selling price."
  var NAME = { C: "cost", M: "marked price", S: "selling price" };
  function L(syms, of) {
    var parts = syms.split("").map(function (v, i) { return "$" + v + (i === 0 ? " be" : "") + " the " + NAME[v]; });
    var str = parts.length === 1 ? parts[0] : parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1];
    return "Let " + str + (of ? " of the " + of : "") + ".";
  }

  /* ---------- Price chain forms ---------- */
  var FORMS = {};

  // 2014 Q6: marked price given, discount, then percentage profit
  FORMS.A_M = {
    family: "price", kind: "given", paper: "2014 Q6",
    build: function (p) {
      var S = mul(p.M, down(p.d)), C = div(S, up(p.p)), it = p.item;
      return {
        valid: isInt(S) && isInt(C) && pos(C),
        stem: "The marked price of " + art(it) + " " + it + " is $" + p.M + ". The " + it + " is now sold at a discount of " + p.d + "% on its marked price." +
          parts(["(a) Find the selling price of the " + it + ".", "(b) If the percentage profit is " + p.p + "%, find the cost of the " + it + "."]),
        ask: "the cost of the " + it, unit: "$", answer: C,
        answers: ["(a) " + money(S), "(b) " + money(C)],
        lines: [
          right(L("CS") + " S = " + p.M + " × " + dec(down(p.d)) + " = " + dec(S) + ", so " + dec(up(p.p)) + "C = " + dec(S) + "."),
          wrong(L("SC") + " S = " + p.M + " × " + dec(down(p.d)) + " = " + dec(S) + ", so C = " + dec(S) + " × " + dec(down(p.p)) + ".", "undo"),
          wrong(L("C") + " " + dec(down(p.d)) + "C = " + p.M + ".", "disc"),
          wrong(L("C") + " (1 − " + dec(pc(p.d)) + " + " + dec(pc(p.p)) + ")C = " + p.M + ".", "add")
        ],
        solution: [L("CMS", it) + " M = " + p.M + ".", "(a) S = (1 − " + p.d + "%)M = " + p.M + "(1 − " + p.d + "%) = " + money(S),   // all three letters, as in the rows the student fills (owner)
          "(b) (1 + " + p.p + "%)C = " + dec(S), "C = " + dec(S) + " ÷ " + dec(up(p.p)) + " = " + dec(C),
          "The cost is " + money(C) + "."],
        faster: "A price is given, so you can walk the chain without letting a variable: cost = " + p.M + " × " + dec(down(p.d)) + " ÷ " + dec(up(p.p)) + " = " + dec(C) + ", in one line on the calculator.",
        traps: [{ v: mul(S, down(p.p)), t: "undo" }, { v: div(p.M, down(p.d)), t: "disc" }, { v: div(p.M, add(sub(1, pc(p.d)), pc(p.p))), t: "add" }, { v: S, t: "asked" }]
      };
    },
    random: function () {
      var C = ri(6, 120) * 10, pp = pick([2, 4, 5, 6, 8, 10, 12, 15, 20, 25]), d = pick([10, 15, 20, 25, 30, 40, 50]);
      var S = mul(C, up(pp)), M = div(S, down(d));
      if (!isInt(S) || !isInt(M) || val(M) > 5000) return null;
      return { item: pick(ITEMS), M: val(M), d: d, p: pp };
    }
  };

  // 2015 Q6: cost given, percentage profit, then discount
  FORMS.A_C = {
    family: "price", kind: "given", paper: "2015 Q6",
    build: function (p) {
      var S = mul(p.C, up(p.p)), M = div(S, down(p.d)), it = p.item;
      return {
        valid: isInt(S) && isInt(M),
        stem: "The cost of " + art(it) + " " + it + " is $" + p.C + ". The " + it + " is now sold and the percentage profit is " + p.p + "%." +
          parts(["(a) Find the selling price of the " + it + ".", "(b) If the " + it + " is sold at a discount of " + p.d + "% on its marked price, find the marked price of the " + it + "."]),
        ask: "the marked price of the " + it, unit: "$", answer: M,
        answers: ["(a) " + money(S), "(b) " + money(M)],
        lines: [
          right(L("CMS") + " C = " + p.C + ", S = " + dec(up(p.p)) + " × " + p.C + " = " + dec(S) + " and " + dec(down(p.d)) + "M = " + dec(S) + "."),
          wrong(L("SM") + " S = " + dec(up(p.p)) + " × " + p.C + " = " + dec(S) + ", so M = " + dec(S) + " × " + dec(up(p.d)) + ".", "undo"),
          wrong(L("SM") + " S = " + dec(up(p.p)) + " × " + p.C + " = " + dec(S) + ", and M = " + p.C + " ÷ " + dec(down(p.d)) + ".", "disc"),
          wrong(L("M") + " M = " + p.C + " × (1 + " + dec(pc(p.p)) + " + " + dec(pc(p.d)) + ").", "add")
        ],
        solution: [L("CMS", it) + " C = " + p.C + ".", "(a) S = (1 + " + p.p + "%)C = " + p.C + "(1 + " + p.p + "%) = " + money(S), "(b) (1 − " + p.d + "%)M = " + dec(S),
          "M = " + dec(S) + " ÷ " + dec(down(p.d)) + " = " + dec(M), "The marked price is " + money(M) + "."],
        faster: "Walk the chain in one line on the calculator: marked price = " + p.C + " × " + dec(up(p.p)) + " ÷ " + dec(down(p.d)) + " = " + dec(M) + ".",
        traps: [{ v: mul(S, up(p.d)), t: "undo" }, { v: div(p.C, down(p.d)), t: "disc" }, { v: mul(p.C, add(add(1, pc(p.p)), pc(p.d))), t: "add" }, { v: S, t: "asked" }]
      };
    },
    random: function () {
      var C = ri(5, 120) * 10, pp = pick([10, 12, 15, 20, 25, 30, 40, 50]), d = pick([10, 15, 20, 25, 30, 40]);
      var S = mul(C, up(pp)), M = div(S, down(d));
      if (!isInt(S) || !isInt(M) || val(M) > 5000) return null;
      return { item: pick(ITEMS), C: C, p: pp, d: d };
    }
  };

  // 2019 Q5: selling price given, discount, percentage profit
  FORMS.A_S = {
    family: "price", kind: "given", paper: "2019 Q5",
    build: function (p) {
      var M = div(p.S, down(p.d)), C = div(p.S, up(p.p)), it = p.item;
      return {
        valid: isInt(M) && isInt(C),
        stem: cap(art(it)) + " " + it + " is sold at a discount of " + p.d + "% on its marked price. The selling price of the " + it + " is $" + p.S + "." +
          parts(["(a) Find the marked price of the " + it + ".", "(b) After selling the " + it + ", the percentage profit is " + p.p + "%. Find the cost of the " + it + "."]),
        ask: "the cost of the " + it, unit: "$", answer: C,
        answers: ["(a) " + money(M), "(b) " + money(C)],
        lines: [
          right(L("CM") + " " + dec(up(p.p)) + "C = " + p.S + " and " + dec(down(p.d)) + "M = " + p.S + "."),
          wrong(L("MC") + " M = " + p.S + " × " + dec(up(p.d)) + " and C = " + p.S + " × " + dec(down(p.p)) + ".", "undo"),
          wrong(L("MC") + " M = " + p.S + " ÷ " + dec(down(p.d)) + " = " + dec(M) + " and C = " + dec(M) + " ÷ " + dec(up(p.p)) + ".", "base"),
          wrong(L("C") + " " + dec(down(p.d)) + "C = " + p.S + ".", "disc")
        ],
        // all three letters, as in the rows the student fills (owner)
        solution: [L("CMS", it) + " S = " + p.S + ".", "(a) (1 − " + p.d + "%)M = " + p.S, "M = " + p.S + " ÷ " + dec(down(p.d)) + " = " + dec(M),
          "(b) (1 + " + p.p + "%)C = " + p.S, "C = " + p.S + " ÷ " + dec(up(p.p)) + " = " + dec(C), "The cost is " + money(C) + "."],
        faster: null,
        traps: [{ v: mul(p.S, down(p.p)), t: "undo" }, { v: div(M, up(p.p)), t: "base" }, { v: M, t: "asked" }]
      };
    },
    random: function () {
      var C = ri(5, 150) * 10, pp = pick([5, 10, 12, 15, 20, 25, 30, 40, 50]), d = pick([10, 15, 20, 25, 30, 40]);
      var S = mul(C, up(pp)), M = div(S, down(d));
      if (!isInt(S) || !isInt(M) || val(M) > 5000) return null;
      return { item: pick(ITEMS), S: val(S), d: d, p: pp };
    }
  };

  // 2025 Q7: selling price given, discount, markup; gain or loss
  FORMS.A_S2 = {
    family: "price", kind: "given", paper: "2025 Q7",
    build: function (p) {
      var k = mul(up(p.m), down(p.d)), M = div(p.S, down(p.d)), C = div(M, up(p.m)), it = p.item;
      var gain = val(p.S) > val(C), a1 = sub(add(1, pc(p.m)), pc(p.d));
      var traps = [{ v: mul(M, down(p.m)), t: "base" }, { v: M, t: "asked" }];
      if (pos(a1)) traps.unshift({ v: div(p.S, a1), t: "add" });
      return {
        valid: isInt(M) && isInt(C) && !eq(p.S, C) && p.m < 100,
        stem: "The selling price of " + art(it) + " " + it + " is $" + p.S + ". The " + it + " is sold at a discount of " + p.d + "% on its marked price. The marked price of the " + it + " is " + p.m + "% above its cost." +
          parts(["(a) Find the marked price of the " + it + ".", "(b) Find the cost of the " + it + ".", "(c) Determine whether there is a gain or a loss after selling the " + it + ". Explain your answer."]),
        ask: "the cost of the " + it + " (part (b))", unit: "$", answer: C,
        answers: ["(a) " + money(M), "(b) " + money(C), "(c) a " + (gain ? "gain" : "loss")],
        lines: [
          right(L("CMS") + " M = " + dec(up(p.m)) + "C and S = " + dec(down(p.d)) + " × " + dec(up(p.m)) + "C = " + dec(k) + "C, so " + dec(k) + "C = " + p.S + "."),
          wrong(L("CS") + " S = (1 + " + dec(pc(p.m)) + " − " + dec(pc(p.d)) + ")C = " + dec(a1) + "C = " + p.S + ".", "add"),
          wrong(L("MCS") + " C = " + dec(down(p.m)) + "M and S = " + dec(down(p.d)) + "M = " + p.S + ".", "base"),
          wrong(L("CMS") + " M = " + dec(up(p.m)) + "C and S = " + dec(down(p.d)) + "C = " + p.S + ".", "disc")
        ],
        solution: [L("CMS", it), "M = (1 + " + p.m + "%)C = " + dec(up(p.m)) + "C", "S = (1 − " + p.d + "%)M = " + dec(k) + "C = " + p.S,
          "C = " + p.S + " ÷ " + dec(k) + " = " + dec(C), "(a) M = " + dec(up(p.m)) + " × " + dec(C) + " = " + money(M) + "   (b) the cost is " + money(C),
          "(c) The selling price (" + money(p.S) + ") is " + (gain ? "greater" : "less") + " than the cost (" + money(C) + "), so there is a " + (gain ? "gain" : "loss") + "."],
        faster: "A price is given, so you can walk the chain without letting a variable: cost = " + p.S + " ÷ " + dec(down(p.d)) + " ÷ " + dec(up(p.m)) + " = " + dec(C) + ", in one line on the calculator.",
        traps: traps
      };
    },
    random: function () {
      var C = ri(5, 150) * 10, m = pick([20, 25, 30, 40, 50, 60, 75, 80]), d = pick([10, 15, 20, 25, 30, 40, 50, 60]);
      var M = mul(C, up(m)), S = mul(M, down(d));
      if (!isInt(M) || !isInt(S) || val(M) > 5000 || eq(S, C)) return null;
      return { item: pick(ITEMS), S: val(S), d: d, m: m };
    }
  };

  // 2022 Q5: profit in dollars and as a percentage, then discount
  FORMS.B = {
    family: "price", kind: "both", paper: "2022 Q5",
    build: function (p) {
      var C = div(p.P, pc(p.p)), S = add(C, p.P), M = div(S, down(p.d)), it = p.item;
      return {
        valid: isInt(C) && isInt(M),
        stem: cap(art(it)) + " " + it + " is sold at a discount of " + p.d + "% on its marked price. After selling the " + it + ", the profit is $" + p.P + " and the percentage profit is " + p.p + "%. Find the marked price of the " + it + ".",
        ask: "the marked price of the " + it, unit: "$", answer: M,
        answers: [money(M)],
        lines: [
          right(L("CMS") + " " + dec(pc(p.p)) + "C = " + p.P + ", then S = C + " + p.P + " and " + dec(down(p.d)) + "M = S."),
          wrong(L("S") + " " + dec(pc(p.p)) + "S = " + p.P + ".", "sp"),
          wrong(L("M") + " " + dec(pc(p.p)) + "M = " + p.P + ".", "base"),
          wrong(L("CS") + " S = " + dec(down(p.d)) + "C, and " + dec(down(p.d)) + "C − C = " + p.P + ".", "disc")
        ],
        solution: [L("CMS", it), p.p + "% × C = " + p.P + ", so C = " + p.P + " ÷ " + dec(pc(p.p)) + " = " + dec(C),
          "S = " + dec(C) + " + " + p.P + " = " + dec(S), "(1 − " + p.d + "%)M = " + dec(S),
          "M = " + dec(S) + " ÷ " + dec(down(p.d)) + " = " + dec(M), "The marked price is " + money(M) + "."],
        faster: null,
        traps: [{ v: C, t: "asked" }, { v: S, t: "asked" }, { v: div(C, down(p.d)), t: "sp" }]
      };
    },
    random: function () {
      var C = ri(10, 150) * 10, pp = pick([4, 5, 6, 8, 10, 12, 15, 16, 20, 24, 25, 26, 30, 35, 40]), d = pick([10, 15, 20, 25, 30, 40]);
      var P = mul(C, pc(pp)), S = add(C, P), M = div(S, down(d));
      if (!isInt(P) || !isInt(M) || val(M) > 5000) return null;
      return { item: pick(ITEMS), d: d, P: val(P), p: pp };
    }
  };

  // 2018 Q7, 2024 Q6, Mock 1 Q6: markup %, discount %, profit or loss in dollars
  FORMS.CS = {
    family: "price", kind: "rates", paper: "2024 Q6",
    build: function (p) {
      var k = mul(up(p.m), down(p.d)), gain = val(k) > 1, it = p.item, kind = gain ? "profit" : "loss";
      var valid = !eq(k, 1) && p.m < 100, C = Q(0), M = Q(0), S = Q(0);
      if (valid) { C = div(p.A, abs(sub(k, 1))); M = mul(C, up(p.m)); S = mul(C, k); valid = isInt(C) && isInt(M) && isInt(S); }
      var verb = p.verb || "above";
      var stem = p.order === "loss-first"
        ? "The marked price of " + art(it) + " " + it + " is " + p.m + "% " + verb + " its cost. A " + kind + " of $" + p.A + " is made by selling the " + it + " at a discount of " + p.d + "% on its marked price. Find the marked price of the " + it + "."
        : "The marked price of " + art(it) + " " + it + " is " + p.m + "% " + verb + " its cost. The " + it + " is sold at a discount of " + p.d + "% on its marked price and the " + kind + " is $" + p.A + ". Find the marked price of the " + it + ".";
      var a1 = sub(add(1, pc(p.m)), pc(p.d)), traps = [{ v: C, t: "asked" }];
      if (!eq(a1, 1)) traps.push({ v: mul(div(p.A, abs(sub(a1, 1))), up(p.m)), t: "add" });
      if (p.m !== p.d) traps.push({ v: div(p.A, abs(pc(p.m - p.d))), t: "base" });
      var fourth = gain
        ? wrong(L("CMS") + " M = " + dec(up(p.m)) + "C and S = " + dec(down(p.d)) + "C.", "disc")
        : wrong(L("CS") + " S = " + dec(k) + "C and " + dec(k) + "C − C = " + p.A + ".", "loss");
      return {
        valid: valid,
        stem: stem, ask: "the marked price of the " + it, unit: "$", answer: M,
        answers: [money(M)],
        lines: [
          right(L("CMS") + " M = " + dec(up(p.m)) + "C and S = " + dec(down(p.d)) + " × " + dec(up(p.m)) + "C = " + dec(k) + "C."),
          wrong(L("CS") + " S = (1 + " + dec(pc(p.m)) + " − " + dec(pc(p.d)) + ")C = " + dec(a1) + "C.", "add"),
          wrong(L("MCS") + " C = " + dec(down(p.m)) + "M and S = " + dec(down(p.d)) + "M.", "base"),
          fourth
        ],
        solution: [L("CMS", it), "M = (1 + " + p.m + "%)C = " + dec(up(p.m)) + "C", "S = (1 − " + p.d + "%)M = " + dec(k) + "C",
          gain ? dec(k) + "C − C = " + p.A : "C − " + dec(k) + "C = " + p.A, "C = " + p.A + " ÷ " + dec(abs(sub(k, 1))) + " = " + dec(C),
          "M = " + dec(up(p.m)) + " × " + dec(C) + " = " + dec(M), "The marked price is " + money(M) + "."],
        faster: "Multiply the multipliers first: " + dec(up(p.m)) + " × " + dec(down(p.d)) + " = " + dec(k) + ", so the " + kind + " is " + dec(mul(abs(sub(k, 1)), 100)) + "% of the cost. Cost = " + p.A + " ÷ " + dec(abs(sub(k, 1))) + " = " + dec(C) + ", then marked price = " + dec(up(p.m)) + " × " + dec(C) + " = " + dec(M) + ".",
        traps: traps
      };
    },
    random: function () {
      var m = pick([20, 25, 30, 40, 50, 60, 75, 80]), d = pick([10, 15, 20, 25, 30, 40, 50]), C = ri(5, 200) * 10;
      var k = mul(up(m), down(d));
      if (eq(k, 1)) return null;
      var A = mul(C, abs(sub(k, 1))), M = mul(C, up(m)), S = mul(C, k);
      if (!isInt(A) || !isInt(M) || !isInt(S) || val(M) > 6000 || val(A) < 5) return null;
      return { item: pick(ITEMS), m: m, d: d, A: val(A), verb: pick(["above", "higher than"]), order: pick(["loss-first", "after"]) };
    }
  };

  // 2021 Q6: marked price $D above cost, discount, percentage profit
  FORMS.C_DIFF = {
    family: "price", kind: "diff", paper: "2021 Q6",
    build: function (p) {
      var x = div(mul(down(p.d), p.D), add(pc(p.p), pc(p.d))), M = add(x, p.D), S = mul(down(p.d), M), it = p.item;
      var undoM = div(p.D, sub(1, mul(down(p.p), down(p.d))));
      return {
        valid: isInt(x) && isInt(M) && eq(S, mul(up(p.p), x)) && pos(x),
        stem: "The marked price of " + art(it) + " " + it + " is higher than its cost by $" + p.D + ". The " + it + " is sold at a discount of " + p.d + "% on its marked price. After selling the " + it + ", the percentage profit is " + p.p + "%. Find the marked price of the " + it + ".",
        ask: "the marked price of the " + it, unit: "$", answer: M,
        answers: [money(M)],
        lines: [
          right(L("CMS") + " M = C + " + p.D + " and S = " + dec(down(p.d)) + "(C + " + p.D + ") = " + dec(up(p.p)) + "C."),
          wrong(L("MCS") + " C = M + " + p.D + " and S = " + dec(down(p.d)) + "M = " + dec(up(p.p)) + "(M + " + p.D + ").", "above"),
          wrong(L("MSC") + " S = " + dec(down(p.d)) + "M and C = " + dec(down(p.p)) + " × " + dec(down(p.d)) + "M.", "undo"),
          wrong(L("CMS") + " M = C + " + p.D + " and S = " + dec(down(p.d)) + "C.", "disc")
        ],
        solution: [L("CMS", it), "M = C + " + p.D, "S = (1 − " + p.d + "%)(C + " + p.D + ")",
          dec(down(p.d)) + "(C + " + p.D + ") = (1 + " + p.p + "%)C", dec(down(p.d)) + "C + " + dec(mul(down(p.d), p.D)) + " = " + dec(up(p.p)) + "C",
          dec(add(pc(p.p), pc(p.d))) + "C = " + dec(mul(down(p.d), p.D)), "C = " + dec(x), "M = " + dec(x) + " + " + p.D + " = " + dec(M), "The marked price is " + money(M) + "."],
        faster: null,
        traps: [{ v: x, t: "asked" }, { v: undoM, t: "undo" }]
      };
    },
    random: function () {
      var d = pick([5, 10, 15, 20, 25]), pp = pick([5, 10, 15, 20, 25, 30, 40]), x = ri(5, 120) * 10;
      var D = div(mul(x, add(pc(pp), pc(d))), down(d));
      if (!isInt(D) || val(D) < 10) return null;
      return { item: pick(ITEMS), D: val(D), d: d, p: pp };
    }
  };

  // 2026 Q7: profit in dollars, discount, marked price $D above cost; find the percentage profit
  FORMS.C_PCT = {
    family: "price", kind: "diff", paper: "2026 Q7",
    build: function (p) {
      var x = div(sub(mul(down(p.d), p.D), p.P), pc(p.d)), it = p.item, S = add(x, p.P), pct = mul(div(p.P, x), 100);
      return {
        valid: isInt(x) && pos(x) && isInt(pct),
        stem: "A profit of $" + p.P + " is made by selling " + art(it) + " " + it + " at a discount of " + p.d + "% on its marked price. The marked price of the " + it + " is $" + p.D + " above its cost. Find the percentage profit.",
        ask: "the percentage profit", unit: "%", answer: pct,
        answers: [dec(pct) + "%"],
        lines: [
          right(L("CMS") + " M = C + " + p.D + ", S = " + dec(down(p.d)) + "(C + " + p.D + ") and S − C = " + p.P + "."),
          wrong(L("CMS") + " M = C + " + p.D + " and S = " + dec(down(p.d)) + "C.", "disc"),
          wrong(L("MCS") + " C = M + " + p.D + " and S = " + dec(down(p.d)) + "M.", "above"),
          wrong(L("CM") + " M = C + " + p.D + " and C − " + dec(down(p.d)) + "(C + " + p.D + ") = " + p.P + ".", "loss")
        ],
        solution: [L("CMS", it), "M = C + " + p.D, "S = (1 − " + p.d + "%)(C + " + p.D + ")",
          dec(down(p.d)) + "(C + " + p.D + ") − C = " + p.P, dec(mul(down(p.d), p.D)) + " − " + p.P + " = " + dec(pc(p.d)) + "C",
          "C = " + dec(x), "Percentage profit = " + p.P + " ÷ " + dec(x) + " × 100% = " + dec(pct) + "%"],
        faster: null,
        traps: [{ v: mul(div(p.P, S), 100), t: "sp" }]
      };
    },
    random: function () {
      var d = pick([5, 10, 15, 20, 25]), x = ri(10, 150) * 10, pct = pick([10, 12, 15, 16, 20, 24, 25, 30, 36, 40]);
      var P = mul(x, pc(pct)), D = sub(div(add(x, P), down(d)), x);
      if (!isInt(P) || !isInt(D) || !pos(D) || val(D) < 10) return null;
      return { item: pick(ITEMS), P: val(P), d: d, D: val(D) };
    }
  };

  /* ---------- Comparison forms ---------- */
  var NAMES = ["Ada", "Billy", "Christine", "David", "Emma", "Felix", "Grace", "Henry", "Jason", "Karen", "Leo"];   // different first letters

  // 2012 Q4: a chain of comparisons, one value given
  FORMS.D1 = {
    family: "compare", kind: "chain", paper: "2012 Q4",
    build: function (p) {
      var Av = mul(p.Bv, up(p.r1)), Cv = div(p.Bv, down(p.r2)), A = p.A, B = p.B, C = p.C, a = A.charAt(0), b = B.charAt(0), c = C.charAt(0);
      var high = val(Av) > val(Cv) ? A : C, hv = val(Av) > val(Cv) ? Av : Cv;
      var addLine = p.r1 === p.r2
        ? wrong(A + " and " + C + " earn the same, because +" + p.r1 + "% and −" + p.r2 + "% cancel", "add")
        : wrong(A + "’s wage = " + C + "’s wage × (1 + " + dec(pc(p.r1)) + " − " + dec(pc(p.r2)) + ")", "add");
      return {
        valid: isInt(Av) && isInt(Cv) && !eq(Av, Cv),
        stem: "The daily wage of " + A + " is " + p.r1 + "% higher than that of " + B + " while the daily wage of " + B + " is " + p.r2 + "% lower than that of " + C + ". It is given that the daily wage of " + B + " is $" + p.Bv + "." +
          defLine([["$" + a, A + "’s daily wage"], ["$" + b, B + "’s"], ["$" + c, C + "’s"]]) + parts(["(a) Find the daily wage of " + A + ".", "(b) Who has the highest daily wage? Explain your answer."]),
        ask: C + "’s daily wage (you need it for part (b))", unit: "$", answer: Cv,
        answers: ["(a) " + money(Av), "(b) " + high + " (" + money(hv) + ")"],
        lines: [
          right(rows("x = " + C + "’s daily wage", B + "’s wage = " + dec(down(p.r2)) + "x = " + p.Bv, A + "’s wage = " + dec(up(p.r1)) + " × " + p.Bv)),
          wrong(rows(C + "’s wage = " + p.Bv + " × " + dec(up(p.r2)), A + "’s wage = " + dec(up(p.r1)) + " × " + p.Bv), "undo"),
          wrong(rows(A + "’s wage = " + p.Bv + " ÷ " + dec(up(p.r1)), C + "’s wage = " + p.Bv + " ÷ " + dec(down(p.r2))), "base"),
          addLine
        ],
        baseL: c,
        solution: ["(a) " + a + " = (1 + " + p.r1 + "%)" + b + " = " + dec(up(p.r1)) + " × " + p.Bv + " = " + dec(Av) + ". So " + A + "’s daily wage is " + money(Av) + ".",
          "(b) " + b + " = (1 − " + p.r2 + "%)" + c, p.Bv + " = " + dec(down(p.r2)) + c, c + " = " + p.Bv + " ÷ " + dec(down(p.r2)) + " = " + dec(Cv),
          high + " has the highest daily wage (" + money(hv) + "). " + B + " earns less than both."],
        faster: "Walk the chain without letting a variable: " + C + "’s wage = " + p.Bv + " ÷ " + dec(down(p.r2)) + " = " + dec(Cv) + ", one division.",
        traps: [{ v: mul(p.Bv, up(p.r2)), t: "undo" }, { v: Av, t: p.r1 === p.r2 ? "add" : "asked" }]
      };
    },
    random: function () {
      var r1 = pick([10, 12, 15, 20, 25, 30, 40, 50]), r2 = pick([10, 15, 20, 25, 30, 40]), Bv = ri(20, 120) * 10;
      if (!isInt(mul(Bv, up(r1))) || !isInt(div(Bv, down(r2)))) return null;
      var n = shuffle(NAMES).slice(0, 3);
      return { A: n[0], B: n[1], C: n[2], r1: r1, r2: r2, Bv: Bv };
    }
  };

  var GROUPS_T = [
    { place: "recreation club", members: "members", A: "male members", B: "female members", la: "M", lb: "F" },
    { place: "choir", members: "members", A: "girls", B: "boys", la: "G", lb: "B" },
    { place: "library", members: "books", A: "English books", B: "Chinese books", la: "E", lb: "C" },
    { place: "car park", members: "vehicles", A: "private cars", B: "motorcycles", la: "P", lb: "M" },
    { place: "summer camp", members: "campers", A: "junior campers", B: "senior campers", la: "J", lb: "S" }
  ];

  // 2016 Q5: a total and "r% more (or less) than"
  FORMS.D2T = {
    family: "compare", kind: "total", paper: "2016 Q5",
    build: function (p) {
      var g = p.g, m = p.dir === "less" ? down(p.r) : up(p.r), x = div(p.T, add(1, m)), other = mul(m, x), diff = abs(sub(other, x));
      var wordOp = p.dir === "less" ? "−" : "+", flip = p.dir === "less" ? up(p.r) : down(p.r);
      var traps;
      if (p.askDiff) {
        var wA = mul(pc(p.r), p.T);
        traps = [{ v: abs(sub(p.T, mul(2, wA))), t: "base" }, { v: mul(pc(p.r), div(p.T, add(1, flip))), t: "undo" }, { v: x, t: "asked" }];
      } else {
        traps = [{ v: x, t: "asked" }, { v: div(p.T, add(1, m)), t: "base" }, { v: mul(pc(p.r), p.T), t: "base" }];
      }
      return {
        valid: isInt(x) && isInt(other) && pos(x),
        stem: "In a " + g.place + ", there are " + p.T + " " + g.members + " and the number of " + g.A + " is " + p.r + "% " + p.dir + " than the number of " + g.B + ". " +
          (p.askDiff ? "Find the difference of the number of " + g.A + " and the number of " + g.B + "." : "Find the number of " + g.A + " in the " + g.place + ".") +
          defLine([[g.la, "the number of " + g.A], [g.lb, "the number of " + g.B]]),
        ask: p.askDiff ? "the difference" : "the number of " + g.A, unit: "", answer: p.askDiff ? diff : other,
        answers: [p.askDiff ? dec(diff) : dec(other)],
        lines: [
          right(rows("x = number of " + g.B, g.A + " = " + dec(m) + "x", "x + " + dec(m) + "x = " + p.T)),
          wrong(rows("x = number of " + g.A, g.B + " = " + dec(m) + "x", "x + " + dec(m) + "x = " + p.T), "base"),
          wrong(rows("x = number of " + g.A, g.B + " = " + dec(flip) + "x", "x + " + dec(flip) + "x = " + p.T), p.dir === "less" ? "less" : "undo"),
          wrong(rows(g.A + " = " + dec(pc(p.r)) + " × " + p.T, g.B + " = " + p.T + " − " + dec(pc(p.r)) + " × " + p.T), "base")
        ],
        baseL: g.lb,
        solution: [g.la + " = (1 " + wordOp + " " + p.r + "%)" + g.lb + " = " + dec(m) + g.lb, g.la + " + " + g.lb + " = " + p.T,
          dec(m) + g.lb + " + " + g.lb + " = " + p.T, g.lb + " = " + p.T + " ÷ " + dec(add(1, m)) + " = " + dec(x),
          g.la + " = " + dec(m) + " × " + dec(x) + " = " + dec(other),
          p.askDiff ? "The difference is " + (p.dir === "less" ? g.lb + " − " + g.la : g.la + " − " + g.lb) + " = " + dec(diff) + "." : "There are " + dec(other) + " " + g.A + "."],
        faster: null,
        traps: traps
      };
    },
    random: function () {
      var r = pick([10, 20, 25, 30, 40, 50, 60, 75]), dir = pick(["more", "more", "less"]), x = ri(20, 200);
      var m = dir === "less" ? down(r) : up(r), other = mul(m, x);
      if (!isInt(other) || (dir === "less" && r >= 60)) return null;
      return { g: pick(GROUPS_T), r: r, dir: dir, T: val(add(x, other)), askDiff: Math.random() < 0.5 };
    }
  };

  var GROUPS_D = [
    { place: "recruitment exercise", A: "male applicants", B: "female applicants", la: "M", lb: "F" },
    { place: "school", A: "students who walk to school", B: "students who take the bus", la: "W", lb: "B" },
    { place: "housing estate", A: "small flats", B: "large flats", la: "S", lb: "L" },
    { place: "marathon", A: "male runners", B: "female runners", la: "M", lb: "F" }
  ];

  // 2020 Q5: a difference and "r% more than"
  FORMS.D2D = {
    family: "compare", kind: "total", paper: "2020 Q5",
    build: function (p) {
      var g = p.g, x = div(p.Dif, pc(p.r)), A = mul(up(p.r), x);
      return {
        valid: isInt(x) && isInt(A),
        stem: "In a " + g.place + ", the number of " + g.A + " is " + p.r + "% more than the number of " + g.B + ". The difference of the number of " + g.A + " and the number of " + g.B + " is " + p.Dif + ". Find the number of " + g.A + " in the " + g.place + "." +
          defLine([[g.la, "the number of " + g.A], [g.lb, "the number of " + g.B]]),
        ask: "the number of " + g.A, unit: "", answer: A,
        answers: [dec(A)],
        lines: [
          right(rows("x = number of " + g.B, g.A + " = " + dec(up(p.r)) + "x", dec(up(p.r)) + "x − x = " + p.Dif)),
          wrong(rows("x = number of " + g.A, g.B + " = " + dec(up(p.r)) + "x", dec(up(p.r)) + "x − x = " + p.Dif), "base"),
          wrong(rows("x = number of " + g.A, "x = " + p.Dif + " ÷ " + dec(pc(p.r)), g.B + " = x − " + p.Dif), "base"),
          wrong(rows("x = number of " + g.A, g.B + " = " + dec(down(p.r)) + "x", "x − " + dec(down(p.r)) + "x = " + p.Dif), "undo")
        ],
        baseL: g.lb,
        solution: [g.la + " = (1 + " + p.r + "%)" + g.lb + " = " + dec(up(p.r)) + g.lb, g.la + " − " + g.lb + " = " + p.Dif,
          dec(up(p.r)) + g.lb + " − " + g.lb + " = " + p.Dif, dec(pc(p.r)) + g.lb + " = " + p.Dif, g.lb + " = " + dec(x),
          g.la + " = " + dec(up(p.r)) + " × " + dec(x) + " = " + dec(A), "There are " + dec(A) + " " + g.A + "."],
        faster: null,
        traps: [{ v: x, t: "asked" }]
      };
    },
    random: function () {
      var r = pick([10, 12, 15, 20, 24, 25, 28, 30, 35, 40, 60]), x = ri(10, 160) * 5;
      var Dif = mul(pc(r), x), A = mul(up(r), x);
      if (!isInt(Dif) || !isInt(A) || val(Dif) < 5) return null;
      return { g: pick(GROUPS_D), r: r, Dif: val(Dif) };
    }
  };

  var GROUPS_F = [
    { on: "On a", place: "ferry", F: "female passengers", M: "male passengers", lf: "F", lm: "M" },
    { on: "On a", place: "tram", F: "adults", M: "children", lf: "A", lm: "C" },
    { on: "In a", place: "cinema", F: "teenagers", M: "adults", lf: "T", lm: "A" },
    { on: "In a", place: "swimming pool", F: "swimmers", M: "lifeguards and staff", lf: "S", lm: "L" }
  ];

  // 2023 Q5: "r1% more than", then some leave and the comparison flips
  FORMS.D3F = {
    family: "compare", kind: "change", paper: "2023 Q5",
    build: function (p) {
      var g = p.g, k = mul(up(p.r1), up(p.r2)), x = div(mul(up(p.r2), p.n), sub(k, 1)), F = mul(up(p.r1), x);
      var traps = [{ v: div(p.n, sub(k, 1)), t: "change" }, { v: F, t: "asked" }];
      var u = sub(up(p.r1), down(p.r2));
      if (pos(u)) traps.push({ v: div(p.n, u), t: "undo" });
      return {
        valid: isInt(x) && isInt(F) && pos(sub(F, p.n)) && eq(x, mul(up(p.r2), sub(F, p.n))),
        stem: g.on + " " + g.place + ", the number of " + g.F + " is " + p.r1 + "% more than the number of " + g.M + ". If " + p.n + " " + g.F + " leave the " + g.place + ", then the number of " + g.M + " is " + p.r2 + "% more than the number of " + g.F + ". Find the number of " + g.M + " " + g.on.split(" ")[0].toLowerCase() + " the " + g.place + "." +
          defLine([[g.lf, "the number of " + g.F], [g.lm, "the number of " + g.M]]),
        ask: "the number of " + g.M, unit: "", answer: x,
        answers: [dec(x)],
        lines: [
          right(rows("x = number of " + g.M, g.F + " = " + dec(up(p.r1)) + "x", "After " + p.n + " leave, x = " + dec(up(p.r2)) + "(" + dec(up(p.r1)) + "x − " + p.n + ")")),
          wrong(rows("x = number of " + g.M, g.F + " = " + dec(up(p.r1)) + "x", "After " + p.n + " leave, x = " + dec(up(p.r2)) + " × " + dec(up(p.r1)) + "x − " + p.n), "change"),
          wrong(rows("x = number of " + g.M, g.F + " = " + dec(up(p.r1)) + "x", "After " + p.n + " leave, x = " + dec(down(p.r2)) + "(" + dec(up(p.r1)) + "x − " + p.n + ")"), "less"),
          wrong(rows("x = number of " + g.M, g.F + " = " + dec(up(p.r1)) + "x", "After " + p.n + " leave, " + dec(up(p.r1)) + "x − " + p.n + " = " + dec(down(p.r2)) + "x"), "undo")
        ],
        baseL: g.lm,
        solution: [g.lf + " = (1 + " + p.r1 + "%)" + g.lm + " = " + dec(up(p.r1)) + g.lm,
          "After " + p.n + " leave: " + g.lm + " = (1 + " + p.r2 + "%)(" + g.lf + " − " + p.n + ")",
          g.lm + " = " + dec(up(p.r2)) + "(" + dec(up(p.r1)) + g.lm + " − " + p.n + ")",
          g.lm + " = " + dec(k) + g.lm + " − " + dec(mul(up(p.r2), p.n)), dec(sub(k, 1)) + g.lm + " = " + dec(mul(up(p.r2), p.n)), g.lm + " = " + dec(x),
          "There are " + dec(x) + " " + g.M + "."],
        faster: null,
        traps: traps
      };
    },
    random: function () {
      var r1 = pick([20, 25, 40, 50, 60]), r2 = pick([10, 20, 25, 40, 50]), x = ri(4, 80) * 5;
      var F = mul(up(r1), x), after = div(x, up(r2)), n = sub(F, after);
      if (!isInt(F) || !isInt(after) || !pos(n) || val(n) < 2) return null;
      return { g: pick(GROUPS_F), r1: r1, r2: r2, n: val(n) };
    }
  };

  var GROUPS_R = [
    { place: "box", B: "blue pens", R: "red pens", lb: "B", lr: "R" },
    { place: "bag", B: "green marbles", R: "white marbles", lb: "G", lr: "W" },
    { place: "basket", B: "apples", R: "pears", lb: "A", lr: "P" },
    { place: "drawer", B: "black socks", R: "grey socks", lb: "B", lr: "G" }
  ];

  // 2026 Q5: a total, some are taken out, then "r% less (or more) than"
  FORMS.D3T = {
    family: "compare", kind: "change", paper: "2026 Q5",
    build: function (p) {
      var g = p.g, m = p.dir === "less" ? down(p.r) : up(p.r), flip = p.dir === "less" ? up(p.r) : down(p.r);
      var x = div(p.T - p.n, add(1, m)), Bafter = mul(m, x), Borig = sub(p.T, x);
      var wordOp = p.dir === "less" ? "−" : "+";
      return {
        valid: isInt(x) && isInt(Bafter) && pos(Bafter) && eq(add(Bafter, p.n), Borig),
        stem: "The sum of the number of " + g.B + " and the number of " + g.R + " in a " + g.place + " is " + p.T + ". If " + p.n + " " + g.B + " are taken out from the " + g.place + ", then the number of " + g.B + " in the " + g.place + " is " + p.r + "% " + p.dir + " than the number of " + g.R + " in the " + g.place + ". Find the number of " + g.R + " in the " + g.place + "." +
          defLine([[g.lb, "the number of " + g.B], [g.lr, "the number of " + g.R]]),
        ask: "the number of " + g.R, unit: "", answer: x,
        answers: [dec(x)],
        lines: [
          right(rows("x = number of " + g.R, g.B + " after = " + dec(m) + "x", dec(m) + "x + " + p.n + " + x = " + p.T)),
          wrong(rows("x = number of " + g.R, g.B + " after = " + p.T + " − x − " + p.n, "x = " + dec(flip) + "(" + p.T + " − x − " + p.n + ")"), p.dir === "less" ? "less" : "base"),
          wrong(rows("x = number of " + g.R, g.B + " = " + p.T + " − x", p.T + " − x = " + dec(m) + "x"), "change"),
          wrong(rows("x = number of " + g.B, g.R + " = " + dec(m) + "(x − " + p.n + ")", "x + " + dec(m) + "(x − " + p.n + ") = " + p.T), "base")
        ],
        baseL: g.lr,
        solution: [g.lb + " + " + g.lr + " = " + p.T,
          "After " + p.n + " are taken out: " + g.lb + " − " + p.n + " = (1 " + wordOp + " " + p.r + "%)" + g.lr + " = " + dec(m) + g.lr,
          "So " + g.lb + " = " + dec(m) + g.lr + " + " + p.n, dec(m) + g.lr + " + " + p.n + " + " + g.lr + " = " + p.T,
          dec(add(1, m)) + g.lr + " = " + (p.T - p.n), g.lr + " = " + dec(x), "There are " + dec(x) + " " + g.R + "."],
        faster: null,
        traps: [{ v: div(mul(flip, p.T - p.n), add(1, flip)), t: p.dir === "less" ? "less" : "base" }, { v: div(p.T, add(1, m)), t: "change" }, { v: Borig, t: "asked" }]
      };
    },
    random: function () {
      var r = pick([10, 20, 25, 30, 40, 50]), dir = pick(["less", "less", "more"]), x = ri(20, 400), n = ri(5, 150);
      var m = dir === "less" ? down(r) : up(r), Bafter = mul(m, x);
      if (!isInt(Bafter)) return null;
      return { g: pick(GROUPS_R), r: r, dir: dir, T: val(add(add(Bafter, n), x)), n: n };
    }
  };

  /* ---------- Calculator check: the universal equation, typed into SOLVE ---------- */
  // Each entry gives the equation in X (the unknown of the universal start) and the X it solves to.
  function mx(m) { return dec(m) + "X"; }
  var CALC = {
    A_M: function (p) { return [mx(up(p.p)) + " = " + p.M + " × " + dec(down(p.d)), div(mul(p.M, down(p.d)), up(p.p))]; },
    A_C: function (p) { return [mx(down(p.d)) + " = " + p.C + " × " + dec(up(p.p)), div(mul(p.C, up(p.p)), down(p.d))]; },
    A_S: function (p) { return [mx(up(p.p)) + " = " + p.S, div(p.S, up(p.p))]; },
    A_S2: function (p) { return [dec(down(p.d)) + " × " + mx(up(p.m)) + " = " + p.S, div(p.S, mul(up(p.m), down(p.d)))]; },
    B: function (p) { return [mx(pc(p.p)) + " = " + p.P, div(p.P, pc(p.p))]; },
    CS: function (p) {
      var k = mul(up(p.m), down(p.d)), gain = val(k) > 1, t = dec(down(p.d)) + " × " + mx(up(p.m));
      return [(gain ? t + " − X" : "X − " + t) + " = " + p.A, div(p.A, abs(sub(k, 1)))];
    },
    C_DIFF: function (p) { return [dec(down(p.d)) + "(X + " + p.D + ") = " + mx(up(p.p)), div(mul(down(p.d), p.D), add(pc(p.p), pc(p.d)))]; },
    C_PCT: function (p) { return [dec(down(p.d)) + "(X + " + p.D + ") − X = " + p.P, div(sub(mul(down(p.d), p.D), p.P), pc(p.d))]; },
    D1: function (p) { return [mx(down(p.r2)) + " = " + p.Bv, div(p.Bv, down(p.r2))]; },
    D2T: function (p) { var m = p.dir === "less" ? down(p.r) : up(p.r); return ["X + " + mx(m) + " = " + p.T, div(p.T, add(1, m))]; },
    D2D: function (p) { return [mx(up(p.r)) + " − X = " + p.Dif, div(p.Dif, pc(p.r))]; },
    D3F: function (p) { var k = mul(up(p.r1), up(p.r2)); return ["X = " + dec(up(p.r2)) + "(" + mx(up(p.r1)) + " − " + p.n + ")", div(mul(up(p.r2), p.n), sub(k, 1))]; },
    D3T: function (p) { var m = p.dir === "less" ? down(p.r) : up(p.r); return [mx(m) + " + " + p.n + " + X = " + p.T, div(p.T - p.n, add(1, m))]; }
  };

  /* ---------- The real DSE questions (the paper's own numbers and objects) ---------- */
  var CLUB = GROUPS_T[0], RECRUIT = GROUPS_D[0], FERRY = GROUPS_F[0], PENS = GROUPS_R[0];
  var REAL = [
    { label: "2026 Q7", form: "C_PCT", p: { item: "ring", P: 162, d: 15, D: 270 }, key: "36" },
    { label: "2026 Q5", form: "D3T", p: { g: PENS, T: 795, n: 123, r: 25, dir: "less" }, key: "384" },
    { label: "2025 Q7", form: "A_S2", p: { item: "souvenir", S: 378, d: 60, m: 75 }, key: "540" },
    { label: "2024 Q6", form: "CS", p: { item: "calculator", m: 40, d: 25, A: 13, verb: "higher than", order: "after" }, key: "364" },
    { label: "2023 Q5", form: "D3F", p: { g: FERRY, r1: 40, r2: 40, n: 24 }, key: "35" },
    { label: "2022 Q5", form: "B", p: { item: "fan", d: 30, P: 78, p: 26 }, key: "540" },
    { label: "2021 Q6", form: "C_DIFF", p: { item: "shirt", D: 80, d: 10, p: 30 }, key: "260" },
    { label: "2020 Q5", form: "D2D", p: { g: RECRUIT, r: 28, Dif: 91 }, key: "416" },
    { label: "2019 Q5", form: "A_S", p: { item: "wallet", S: 690, d: 25, p: 15 }, key: "600" },
    { label: "2018 Q7", form: "CS", p: { item: "vase", m: 30, d: 40, A: 88, verb: "above", order: "loss-first" }, key: "520" },
    { label: "2016 Q5", form: "D2T", p: { g: CLUB, r: 40, dir: "more", T: 180, askDiff: true }, key: "30" },
    { label: "2015 Q6", form: "A_C", p: { item: "book", C: 250, p: 20, d: 25 }, key: "400" },
    { label: "2014 Q6", form: "A_M", p: { item: "toy", M: 255, d: 40, p: 2 }, key: "150" },
    { label: "2012 Q4", form: "D1", p: { A: "Ada", B: "Billy", C: "Christine", r1: 20, r2: 20, Bv: 480 }, key: "600" },
    { label: "Mock 1 Q6", form: "CS", p: { item: "lamp", m: 50, d: 20, A: 96, verb: "above", order: "after" }, key: "720" }
  ];

  /* ---------- Sentence by sentence: each sentence of a question and the one equation it gives ---------- */
  // An equation is a small spec, so it can be shown as text, checked against the true values, turned into
  // wrong choices, and turned into a fill-in form with boxes and a +/− toggle.
  //   mul:  a × (1 ± r%) = b          (comparison order, in the order of the words: b = (1 ± r%)a); ao / bo subtract an amount from a / b,
  //                                     oo subtracts it after multiplying (a "change" mistake)
  //   mulr: a × r% = b                 (a mistake: the 1 is missing)
  //   mulk: a × (1 ± r%) = k           (a mistake: the selling price written as the profit)
  //   pct:  a × r% = k                 diff: a − b = k     plus: a + k = b     sum: a + b = k     val: a = k
  var PRICE_VARS = ["C", "M", "S"];
  function E(t, x) { var e = { t: t }; for (var k in x) e[k] = x[k]; return e; }
  function sgn(s) { return s > 0 ? "+" : "−"; }
  function grp(v, off) { return off ? "(" + v + " − " + off + ")" : v; }
  function side(v, off) { return off ? v + " − " + off : v; }
  function eqText(e) {
    var f = "(1 " + sgn(e.s) + " " + e.r + "%)";
    switch (e.t) {
      case "mul": return e.o === "cmp"
        ? side(e.b, e.bo) + " = " + f + grp(e.a, e.ao) + (e.oo ? " − " + e.oo : "")
        : grp(e.a, e.ao) + " × " + f + (e.oo ? " − " + e.oo : "") + " = " + side(e.b, e.bo);
      case "mulr": return e.o === "cmp" ? side(e.b, e.bo) + " = " + e.r + "%" + grp(e.a, e.ao) : grp(e.a, e.ao) + " × " + e.r + "% = " + side(e.b, e.bo);
      case "mulk": return e.a + " × " + f + " = " + e.k;
      case "pct": return e.o === "cmp" ? e.r + "%" + e.a + " = " + e.k : e.a + " × " + e.r + "% = " + e.k;
      case "diff": return e.a + " − " + e.b + " = " + e.k;
      case "plus": return e.a + " + " + e.k + " = " + e.b;
      case "sum": return e.a + " + " + e.b + " = " + e.k;
      case "val": return e.a + " = " + e.k;
    }
    throw new Error("unknown equation " + e.t);
  }
  // the formula from the universal start that a sentence's equation comes from, shown after a wrong pick (owner:
  // "just mention the formula"); null for a plain value such as C = 390, where there is no formula to show
  var PRICE_MUL = { "C,M,1": "C × (1 + markup %) = M", "M,S,-1": "M × (1 − discount %) = S", "C,S,1": "C × (1 + profit %) = S", "C,S,-1": "C × (1 − loss %) = S" };
  function formulaOf(family, e, clause) {
    var loss = /loss/.test(clause || "");
    if (family === "compare") {
      if (e.t === "mul") return "A = (1 " + sgn(e.s) + " r%)B";
      if (e.t === "diff") return "larger − smaller = difference";
      if (e.t === "sum") return "A + B = total";
      return null;
    }
    if (e.t === "mul") return PRICE_MUL[[e.a, e.b, e.s].join(",")] || null;
    if (e.t === "diff") return e.a === "S" ? "S − C = profit" : "C − S = loss";
    if (e.t === "pct") return loss ? "C × loss % = loss" : "C × profit % = profit";
    if (e.t === "plus") return "C + amount above the cost = M";
    return null;
  }
  // does the equation hold for the question's true values?
  function holds(e, vals) {
    function V(k) { if (!(k in vals)) throw new Error("no value for " + k); return vals[k]; }
    var A = e.ao ? sub(V(e.a), e.ao) : null;
    switch (e.t) {
      case "mul": { var L = mul(A || V(e.a), e.s > 0 ? up(e.r) : down(e.r)); if (e.oo) L = sub(L, e.oo); return eq(L, e.bo ? sub(V(e.b), e.bo) : V(e.b)); }
      case "mulr": return eq(mul(A || V(e.a), pc(e.r)), e.bo ? sub(V(e.b), e.bo) : V(e.b));
      case "mulk": return eq(mul(V(e.a), e.s > 0 ? up(e.r) : down(e.r)), e.k);
      case "pct": return eq(mul(V(e.a), pc(e.r)), e.k);
      case "diff": return eq(sub(V(e.a), V(e.b)), e.k);
      case "plus": return eq(add(V(e.a), e.k), V(e.b));
      case "sum": return eq(add(V(e.a), V(e.b)), e.k);
      case "val": return eq(V(e.a), e.k);
    }
    return false;
  }
  function others(vars, used) { return vars.filter(function (v) { return used.indexOf(v) < 0; }); }
  // the usual wrong equations for a sentence, each with the mistake it shows
  function wrongEqs(e, fam, vars) {
    var w = [];
    function W(x, trap) { var n = E(e.t, e); for (var k in x) n[k] = x[k]; w.push([n, trap]); }
    if (e.t === "mul") {
      W({ a: e.b, ao: e.bo, b: e.a, bo: e.ao }, "base");
      W({ s: -e.s }, "sign");
      if (fam === "price") {
        if (e.a === "M" && e.b === "S") W({ a: "C" }, "disc"); else W({ t: "mulr" }, "one");
      } else if (e.ao) W({ ao: 0, oo: e.ao }, "change");
      else if (e.bo) W({ bo: 0 }, "change");
      else W({ a: e.b, ao: e.bo, b: e.a, bo: e.ao, s: -e.s }, "undo");
    } else if (e.t === "pct") {
      W({ a: "S" }, "sp"); W({ a: "M" }, "base"); W({ t: "mulk", s: 1 }, "amount");
    } else if (e.t === "diff") {
      if (fam === "price") {
        W({ a: e.b, b: e.a }, "loss");
        if (e.a === "S") { W({ a: "M" }, "mp"); W({ a: "M", b: "S" }, "mp"); }
        else { W({ a: "M" }, "mp"); W({ b: "M" }, "mp"); }
      } else { W({ a: e.b, b: e.a }, "order"); W({ t: "sum" }, "total"); }
    } else if (e.t === "plus") {
      W({ a: e.b, b: e.a }, "above");
      W({ t: "mul", s: 1, r: e.k }, "dollar");
      others(vars, [e.a, e.b]).forEach(function (v) { W({ b: v }, "which"); });
    } else if (e.t === "sum") {
      W({ t: "diff" }, "total"); W({ t: "val" }, "whole"); W({ t: "val", a: e.b }, "whole");
    } else if (e.t === "val") {
      others(vars, [e.a]).forEach(function (v) { W({ a: v }, "which"); });
    }
    return w;
  }
  // the fill-in form: text pieces, boxes ("a" or "b") and the +/− toggle ("s")
  function tplOf(e) {
    var r = " " + e.r + "%)";
    switch (e.t) {
      case "mul": return e.o === "cmp"
        ? [["box", "b"]].concat(e.bo ? [["txt", " − " + e.bo]] : [], [["txt", " = (1"], ["sign"], ["txt", r + (e.ao ? "(" : "")], ["box", "a"]], e.ao ? [["txt", " − " + e.ao + ")"]] : [])
        : (e.ao ? [["txt", "("]] : []).concat([["box", "a"]], e.ao ? [["txt", " − " + e.ao + ")"]] : [], [["txt", " × (1"], ["sign"], ["txt", r + " ="], ["box", "b"]], e.bo ? [["txt", " − " + e.bo]] : []);
      case "pct": return [["box", "a"], ["txt", " × " + e.r + "% = " + e.k]];
      case "diff": return [["box", "a"], ["txt", " −"], ["box", "b"], ["txt", " = " + e.k]];
      case "plus": return [["box", "a"], ["txt", " + " + e.k + " ="], ["box", "b"]];
      case "sum": return [["box", "a"], ["txt", " +"], ["box", "b"], ["txt", " = " + e.k]];
      case "val": return [["box", "a"], ["txt", " = " + e.k]];
    }
    throw new Error("no form for " + e.t);
  }
  function mulE(a, s, r, b, x) { var e = E("mul", { a: a, s: s, r: r, b: b }); for (var k in x) e[k] = x[k]; return e; }
  function sd(dir) { return dir === "less" ? -1 : 1; }

  // For each form: the true values of every quantity, and each sentence (an exact piece of the stem) with its equation.
  var STEPS = {
    A_M: function (p) {
      var S = mul(p.M, down(p.d)), it = p.item;
      return { vals: { M: q(p.M), S: S, C: div(S, up(p.p)) }, steps: [
        { c: "The marked price of " + art(it) + " " + it + " is $" + p.M, e: E("val", { a: "M", k: p.M }) },
        { c: "sold at a discount of " + p.d + "% on its marked price", e: mulE("M", -1, p.d, "S") },
        { c: "the percentage profit is " + p.p + "%", e: mulE("C", 1, p.p, "S") }] };
    },
    A_C: function (p) {
      var S = mul(p.C, up(p.p)), it = p.item;
      return { vals: { C: q(p.C), S: S, M: div(S, down(p.d)) }, steps: [
        { c: "The cost of " + art(it) + " " + it + " is $" + p.C, e: E("val", { a: "C", k: p.C }) },
        { c: "the percentage profit is " + p.p + "%", e: mulE("C", 1, p.p, "S") },
        { c: "sold at a discount of " + p.d + "% on its marked price", e: mulE("M", -1, p.d, "S") }] };
    },
    A_S: function (p) {
      return { vals: { S: q(p.S), M: div(p.S, down(p.d)), C: div(p.S, up(p.p)) }, steps: [
        { c: "sold at a discount of " + p.d + "% on its marked price", e: mulE("M", -1, p.d, "S") },
        { c: "The selling price of the " + p.item + " is $" + p.S, e: E("val", { a: "S", k: p.S }) },
        { c: "the percentage profit is " + p.p + "%", e: mulE("C", 1, p.p, "S") }] };
    },
    A_S2: function (p) {
      var M = div(p.S, down(p.d)), it = p.item;
      return { vals: { S: q(p.S), M: M, C: div(M, up(p.m)) }, steps: [
        { c: "The selling price of " + art(it) + " " + it + " is $" + p.S, e: E("val", { a: "S", k: p.S }) },
        { c: "sold at a discount of " + p.d + "% on its marked price", e: mulE("M", -1, p.d, "S") },
        { c: "The marked price of the " + it + " is " + p.m + "% above its cost", e: mulE("C", 1, p.m, "M") }] };
    },
    B: function (p) {
      var C = div(p.P, pc(p.p)), S = add(C, p.P);
      return { vals: { C: C, S: S, M: div(S, down(p.d)) }, steps: [
        { c: "sold at a discount of " + p.d + "% on its marked price", e: mulE("M", -1, p.d, "S") },
        { c: "the profit is $" + p.P + " and the percentage profit is " + p.p + "%", e: E("pct", { a: "C", r: p.p, k: p.P }) }] };
    },
    CS: function (p) {
      var k = mul(up(p.m), down(p.d)), gain = val(k) > 1, kind = gain ? "profit" : "loss", it = p.item;
      var C = div(p.A, abs(sub(k, 1)));
      return { vals: { C: C, M: mul(C, up(p.m)), S: mul(C, k) }, steps: [
        { c: "The marked price of " + art(it) + " " + it + " is " + p.m + "% " + (p.verb || "above") + " its cost", e: mulE("C", 1, p.m, "M") },
        { c: "a discount of " + p.d + "% on its marked price", e: mulE("M", -1, p.d, "S") },
        { c: p.order === "loss-first" ? "A " + kind + " of $" + p.A + " is made" : "the " + kind + " is $" + p.A,
          e: E("diff", gain ? { a: "S", b: "C", k: p.A } : { a: "C", b: "S", k: p.A }) }] };
    },
    C_DIFF: function (p) {
      var C = div(mul(down(p.d), p.D), add(pc(p.p), pc(p.d))), M = add(C, p.D), it = p.item;
      return { vals: { C: C, M: M, S: mul(down(p.d), M) }, steps: [
        { c: "The marked price of " + art(it) + " " + it + " is higher than its cost by $" + p.D, e: E("plus", { a: "C", k: p.D, b: "M" }) },
        { c: "sold at a discount of " + p.d + "% on its marked price", e: mulE("M", -1, p.d, "S") },
        { c: "the percentage profit is " + p.p + "%", e: mulE("C", 1, p.p, "S") }] };
    },
    C_PCT: function (p) {
      var C = div(sub(mul(down(p.d), p.D), p.P), pc(p.d));
      return { vals: { C: C, S: add(C, p.P), M: add(C, p.D) }, steps: [
        { c: "A profit of $" + p.P + " is made", e: E("diff", { a: "S", b: "C", k: p.P }) },
        { c: "a discount of " + p.d + "% on its marked price", e: mulE("M", -1, p.d, "S") },
        { c: "The marked price of the " + p.item + " is $" + p.D + " above its cost", e: E("plus", { a: "C", k: p.D, b: "M" }) }] };
    },
    D1: function (p) {
      var a = p.A.charAt(0), b = p.B.charAt(0), c = p.C.charAt(0), vals = {};
      vals[a] = mul(p.Bv, up(p.r1)); vals[b] = q(p.Bv); vals[c] = div(p.Bv, down(p.r2));
      return { vars: [a, b, c], vals: vals, steps: [
        { c: "The daily wage of " + p.A + " is " + p.r1 + "% higher than that of " + p.B, e: mulE(b, 1, p.r1, a) },
        { c: "the daily wage of " + p.B + " is " + p.r2 + "% lower than that of " + p.C, e: mulE(c, -1, p.r2, b) },
        { c: "the daily wage of " + p.B + " is $" + p.Bv, e: E("val", { a: b, k: p.Bv }) }] };
    },
    D2T: function (p) {
      var g = p.g, m = p.dir === "less" ? down(p.r) : up(p.r), x = div(p.T, add(1, m)), vals = {};
      vals[g.la] = mul(m, x); vals[g.lb] = x;
      return { vars: [g.la, g.lb], vals: vals, steps: [
        { c: "there are " + p.T + " " + g.members, e: E("sum", { a: g.la, b: g.lb, k: p.T }) },
        { c: "the number of " + g.A + " is " + p.r + "% " + p.dir + " than the number of " + g.B, e: mulE(g.lb, sd(p.dir), p.r, g.la) }] };
    },
    D2D: function (p) {
      var g = p.g, x = div(p.Dif, pc(p.r)), vals = {};
      vals[g.la] = mul(up(p.r), x); vals[g.lb] = x;
      return { vars: [g.la, g.lb], vals: vals, steps: [
        { c: "the number of " + g.A + " is " + p.r + "% more than the number of " + g.B, e: mulE(g.lb, 1, p.r, g.la) },
        { c: "The difference of the number of " + g.A + " and the number of " + g.B + " is " + p.Dif, e: E("diff", { a: g.la, b: g.lb, k: p.Dif }),
          w: [[E("pct", { a: g.la, r: p.r, k: p.Dif }), "base"]] }] };
    },
    D3F: function (p) {
      var g = p.g, k = mul(up(p.r1), up(p.r2)), x = div(mul(up(p.r2), p.n), sub(k, 1)), vals = {};
      vals[g.lm] = x; vals[g.lf] = mul(up(p.r1), x);
      return { vars: [g.lf, g.lm], vals: vals, steps: [
        { c: "the number of " + g.F + " is " + p.r1 + "% more than the number of " + g.M, e: mulE(g.lm, 1, p.r1, g.lf) },
        { c: "If " + p.n + " " + g.F + " leave the " + g.place + ", then the number of " + g.M + " is " + p.r2 + "% more than the number of " + g.F,
          e: mulE(g.lf, 1, p.r2, g.lm, { ao: p.n }) }] };
    },
    D3T: function (p) {
      var g = p.g, m = p.dir === "less" ? down(p.r) : up(p.r), x = div(p.T - p.n, add(1, m)), vals = {};
      vals[g.lr] = x; vals[g.lb] = add(mul(m, x), p.n);
      return { vars: [g.lb, g.lr], vals: vals, steps: [
        { c: "The sum of the number of " + g.B + " and the number of " + g.R + " in a " + g.place + " is " + p.T, e: E("sum", { a: g.lb, b: g.lr, k: p.T }) },
        { c: "If " + p.n + " " + g.B + " are taken out from the " + g.place + ", then the number of " + g.B + " in the " + g.place + " is " + p.r + "% " + p.dir + " than the number of " + g.R + " in the " + g.place,
          e: mulE(g.lr, sd(p.dir), p.r, g.lb, { bo: p.n }) }] };
    }
  };

  // attach the sentences to a built question: right equation, wrong choices, and the fill-in form
  function addSteps(formKey, item, p) {
    var fam = FORMS[formKey].family, st = STEPS[formKey](p), vars = fam === "price" ? PRICE_VARS : st.vars;
    item.vars = vars; item.vals = st.vals;
    item.steps = st.steps.map(function (s) {
      var e = s.e; if (fam === "compare") e.o = "cmp";
      var opts = [{ text: eqText(e), ok: true }], seen = {}; seen[opts[0].text] = 1;
      (s.w || []).concat(wrongEqs(e, fam, vars)).forEach(function (w) {
        if (opts.length >= 4) return;
        if (fam === "compare") w[0].o = "cmp";
        var t = eqText(w[0]);
        if (seen[t] || holds(w[0], st.vals)) return;   // never offer a wrong choice that is also true
        seen[t] = 1; opts.push({ text: t, ok: false, trap: w[1] });
      });
      return { c: s.c, e: e, text: opts[0].text, opts: opts, tpl: tplOf(e), at: item.stem.indexOf(s.c) };
    }).sort(function (a, b) { return a.at - b.at; });
    return item;
  }
  // a filled-in form is right when it is this sentence's equation (a sum may be written either way round).
  // It is not enough for it to be true: in some questions another true equation fits the same boxes.
  function fillCheck(step, vals, a, b, s) {
    var e = step.e;
    if (e.t === "sum") return (a === e.a && b === e.b) || (a === e.b && b === e.a);
    return a === e.a && (e.b === undefined || b === e.b) && (e.s === undefined || s === e.s);
  }
  function fillText(step, a, b, s) {
    var e = E(step.e.t, step.e);
    if (a !== undefined) e.a = a;
    if (b !== undefined) e.b = b;
    if (s !== undefined) e.s = s;
    return eqText(e);
  }

  function finish(formKey, item, label, real, p) {
    var f = FORMS[formKey], c = CALC[formKey](p);
    item.calc = { eq: c[0], x: c[1], v: f.family === "price" ? (formKey === "A_C" ? "M" : "C") : item.baseL };
    // the options leave out the "Let" sentence: students are assumed to follow the universal start (owner's rule)
    item.lines.forEach(function (l) {
      var t = l.text.replace(/^Let [^.]*\.\s*(Then\s+)?/, "");
      // capitalise a row that starts with a word, never a variable such as x
      l.text = t.split("\n").map(function (r) { return /^[a-z]{2}/.test(r) ? cap(r) : r; }).join("\n");
    });
    item.form = formKey; item.family = f.family; item.kind = f.kind; item.kindName = KINDS[f.kind];
    item.start = START[f.family]; item.label = label; item.real = !!real;
    addSteps(formKey, item, p);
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
      item = finish(formKey, item, "Twin of " + f.paper, false, p);
      var texts = item.lines.map(function (l) { return l.text; });
      if (new Set(texts).size !== 4) continue;
      if (!item.steps.every(function (s) { return s.at >= 0 && s.opts.length >= 3; })) continue;
      return item;
    }
    throw new Error("no twin found for " + formKey);
  }

  function real(i) {
    var r = REAL[i];
    return finish(r.form, FORMS[r.form].build(r.p), r.label, true, r.p);
  }

  /* ---------- "Of what?": one sentence, pick the equation ---------- */
  // [name, letter] for the quantity before "than", then the one after it
  var PAIRS = [[["boys", "B"], ["girls", "G"]], [["adults", "A"], ["children", "C"]], [["cats", "C"], ["dogs", "D"]], [["red cars", "R"], ["white cars", "W"]], [["senior students", "S"], ["junior students", "J"]]];
  function pairDef(g) { return "Let " + g[0][1] + " be the number of " + g[0][0] + " and " + g[1][1] + " the number of " + g[1][0] + "."; }
  function m4(x) { return dec(x); }
  var OFWHAT = [
    function () {
      var r = pick([20, 25, 30, 40, 60, 75, 80]), it = pick(ITEMS);
      return { s: "The marked price of " + art(it) + " " + it + " is " + r + "% above its cost.", base: "the cost",
        w: ["C × (1 + markup %) = M", "C × (1 + " + r + "%) = M"],
        o: [["C × " + m4(up(r)) + " = M"], ["M × " + m4(down(r)) + " = C", "undo"], ["C × " + m4(pc(r)) + " = M", "one"], ["M × " + m4(up(r)) + " = C", "base"]] };
    },
    function () {
      var d = pick([10, 15, 20, 25, 30, 35, 40]), it = pick(ITEMS);
      return { s: "The " + it + " is sold at a discount of " + d + "% on its marked price.", base: "the marked price",
        w: ["M × (1 − discount %) = S", "M × (1 − " + d + "%) = S"],
        o: [["M × " + m4(down(d)) + " = S"], ["M × " + m4(pc(d)) + " = S", "one"], ["S × " + m4(down(d)) + " = M", "base"], ["C × " + m4(down(d)) + " = S", "disc"]] };
    },
    function () {
      var p = pick([5, 8, 12, 15, 20, 25, 35]), it = pick(ITEMS);
      return { s: "After selling the " + it + ", the percentage profit is " + p + "%.", base: "the cost",
        w: ["C × (1 + profit %) = S", "C × (1 + " + p + "%) = S"],
        o: [["C × " + m4(up(p)) + " = S"], ["S × " + m4(down(p)) + " = C", "undo"], ["M × " + m4(up(p)) + " = S", "base"], ["S × " + m4(up(p)) + " = C", "sp"]] };
    },
    function () {
      var l = pick([5, 8, 12, 15, 20, 25, 35]), it = pick(ITEMS);
      return { s: "After selling the " + it + ", the percentage loss is " + l + "%.", base: "the cost",
        w: ["C × (1 − loss %) = S", "C × (1 − " + l + "%) = S"],
        o: [["C × " + m4(down(l)) + " = S"], ["C × " + m4(up(l)) + " = S", "loss"], ["S × " + m4(down(l)) + " = C", "base"], ["S × " + m4(up(l)) + " = C", "undo"]] };
    },
    function () {
      var p = pick([4, 5, 8, 10, 12, 15, 20, 25, 26, 30]), C = ri(5, 90) * 10, P = mul(C, pc(p));
      if (!isInt(P)) return null;
      return { s: "After selling a watch, the profit is $" + val(P) + " and the percentage profit is " + p + "%.", base: "the cost",
        w: ["C × profit % = profit", "C × " + p + "% = " + val(P)],
        o: [["C × " + m4(pc(p)) + " = " + val(P)], ["S × " + m4(pc(p)) + " = " + val(P), "sp"], [val(P) + " × " + m4(pc(p)) + " = C", "base"], ["M × " + m4(pc(p)) + " = " + val(P), "base"]] };
    },
    function () {
      var r = pick([10, 20, 25, 30, 40, 60]), g = pick(PAIRS), A = g[0][1], B = g[1][1];
      return { s: "The number of " + g[0][0] + " is " + r + "% more than the number of " + g[1][0] + ".", def: pairDef(g), base: "the number of " + g[1][0],
        w: ["A = (1 + r%)B", A + " = (1 + " + r + "%)" + B],
        o: [[A + " = " + m4(up(r)) + B], [B + " = " + m4(up(r)) + A, "base"], [B + " = " + m4(down(r)) + A, "undo"], [A + " = " + m4(pc(r)) + B, "one"]] };
    },
    function () {
      var r = pick([10, 20, 25, 30, 40]), g = pick(PAIRS), A = g[0][1], B = g[1][1];
      return { s: "The number of " + g[0][0] + " is " + r + "% less than the number of " + g[1][0] + ".", def: pairDef(g), base: "the number of " + g[1][0],
        w: ["A = (1 − r%)B", A + " = (1 − " + r + "%)" + B],
        o: [[A + " = " + m4(down(r)) + B], [B + " = " + m4(up(r)) + A, "less"], [B + " = " + m4(down(r)) + A, "base"], [A + " = " + m4(pc(r)) + B, "one"]] };
    },
    function () {
      var d = pick([10, 15, 20, 25, 30, 40]), S = ri(10, 90) * 10;
      return { s: "After a discount of " + d + "% on the marked price, the selling price is $" + S + ".", base: "the marked price",
        w: ["M × (1 − discount %) = S", "M × (1 − " + d + "%) = " + S],
        o: [["M × " + m4(down(d)) + " = " + S], [S + " × " + m4(up(d)) + " = M", "undo"], [S + " × " + m4(down(d)) + " = M", "base"], ["M × " + m4(pc(d)) + " = " + S, "one"]] };
    },
    function () {
      var m = pick([20, 25, 40, 50, 60, 80]), d = pick([10, 15, 20, 25, 30, 40]), it = pick(ITEMS);
      return { s: "The marked price of " + art(it) + " " + it + " is " + m + "% above its cost, and it is sold at a discount of " + d + "% on its marked price.", base: "the cost, then the marked price",
        w: ["C × (1 + markup %) × (1 − discount %) = S", "C × (1 + " + m + "%) × (1 − " + d + "%) = S"],
        o: [["C × " + m4(up(m)) + " × " + m4(down(d)) + " = S"], ["C × (1 + " + m4(pc(m)) + " − " + m4(pc(d)) + ") = S", "add"], ["C × " + m4(down(d)) + " = S", "disc"], ["S × " + m4(up(m)) + " × " + m4(down(d)) + " = C", "base"]] };
    },
    function () {
      var r = pick([10, 20, 25, 40, 50]), n = ri(3, 30), g = pick(PAIRS), A = g[0][1], B = g[1][1];
      return { s: "After " + n + " " + g[1][0] + " leave, the number of " + g[0][0] + " is " + r + "% more than the number of " + g[1][0] + ".", def: pairDef(g), base: "the number of " + g[1][0] + " after they leave",
        w: ["A = (1 + r%)B", A + " = (1 + " + r + "%)(" + B + " − " + n + ")"],
        o: [[A + " = " + m4(up(r)) + "(" + B + " − " + n + ")"], [A + " = " + m4(up(r)) + B + " − " + n, "change"], [B + " − " + n + " = " + m4(up(r)) + A, "base"], [A + " = " + m4(down(r)) + "(" + B + " − " + n + ")", "less"]] };
    }
  ];

  function ofWhat() {
    for (var tries = 0; tries < 1000; tries++) {
      var t = pick(OFWHAT)();
      if (!t) continue;
      var opts = t.o.map(function (o, i) { return { text: o[0], ok: i === 0, trap: o[1] }; });
      if (new Set(opts.map(function (o) { return o.text; })).size !== 4) continue;
      // work: the formula from the universal start, the same with this sentence's numbers, then the right equation
      return { sentence: t.s, def: t.def || null, base: t.base, opts: opts, work: t.w.concat([t.o[0][0]]) };
    }
    throw new Error("no Of what? question");
  }

  var api = {
    Q: Q, add: add, sub: sub, mul: mul, div: div, eq: eq, val: val, dec: dec, approx: approx, terminates: terminates, isInt: isInt,
    shuffle: shuffle, pick: pick, FORMS: FORMS, REAL: REAL, TRAPS: TRAPS, KINDS: KINDS, START: START,
    twin: twin, real: real, ofWhat: ofWhat, OFWHAT_COUNT: OFWHAT.length,
    eqText: eqText, formulaOf: formulaOf, holds: holds, fillCheck: fillCheck, fillText: fillText, PRICE_VARS: PRICE_VARS,
    formKeys: Object.keys(FORMS)
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PctCore = api;
})(this);
