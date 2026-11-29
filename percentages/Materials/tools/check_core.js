// Checks the percentages trainer (site/js/core.js). Run: node tools/check_core.js
// 1. Every real DSE question, built from the paper's own numbers, gives the paper's answer.
// 2. Every form, generated 2000 times, gives a clean question: a whole-number or terminating answer,
//    four different first lines (only the first one right), no NaN / undefined in any text,
//    wrong answers that differ from the right one, and trap names that exist.
// 3. "Of what?", generated 2000 times, gives four different options with exactly one right.
var C = require("../site/js/core.js");

var fails = 0, N = Number(process.argv[2]) || 2000;
function fail(where, msg, extra) { fails++; if (fails <= 40) console.log("FAIL " + where + ": " + msg + (extra ? "\n     " + extra : "")); }
var BAD = /NaN|undefined|Infinity|null|\[object/;
var LONG = /\d\.\d{5,}/;   // a decimal with 5+ places means dec() was fed a non-terminating value

function texts(it) {
  var out = [it.stem, it.ask, it.start].concat(it.answers, it.solution, it.lines.map(function (l) { return l.text; }));
  if (it.faster) out.push(it.faster);
  return out;
}

// returns an error if a letter is used in a formula before the sentence that lets it
function letFirst(t, letters) {
  for (var i = 0; i < letters.length; i++) {
    var v = letters[i];
    var letRe = new RegExp("(Let \\$?" + v + " be|\\$" + v + " the|\\$" + v + " be)");
    var useRe = new RegExp("(^|[^A-Za-z$])" + v + "(?![A-Za-z’])");
    var u = t.search(useRe); if (u < 0) continue;
    var l = t.search(letRe);
    if (l < 0 || l > u) return v + " is used before it is let";
  }
  return null;
}

function checkItem(where, it) {
  if (!it.valid) { fail(where, "not valid"); return; }
  if (!C.terminates(it.answer)) fail(where, "answer does not terminate", JSON.stringify(it.answer));
  if (C.val(it.answer) <= 0) fail(where, "answer not positive", C.dec(it.answer));
  if (it.lines.length !== 4) fail(where, "lines.length " + it.lines.length);
  if (!it.lines[0].ok || it.lines.slice(1).some(function (l) { return l.ok; })) fail(where, "line 0 must be the only right line");
  var lt = it.lines.map(function (l) { return l.text; });
  if (new Set(lt).size !== 4) fail(where, "first lines repeat", lt.join(" | "));
  it.lines.slice(1).forEach(function (l) { if (!C.TRAPS[l.trap]) fail(where, "unknown line trap " + l.trap); });
  it.traps.forEach(function (t) {
    if (!C.TRAPS[t.t]) fail(where, "unknown answer trap " + t.t);
    if (C.eq(t.v, it.answer)) fail(where, "a trap value equals the answer");
    // the app matches a typed answer to a trap after rounding to 2 dp, so a trap must not round to the answer
    if (Math.abs(C.val(t.v) - C.val(it.answer)) < 0.01) fail(where, "a trap value is within 0.01 of the answer");
  });
  texts(it).forEach(function (s) {
    if (typeof s !== "string") { fail(where, "non-string text", String(s)); return; }
    if (BAD.test(s)) fail(where, "bad text", s);
    if (LONG.test(s)) fail(where, "long decimal (non-terminating value shown)", s);
  });
  if (!it.kindName || !it.start || !it.family) fail(where, "missing kind / start / family");
  // the "Let" step comes before any formula that uses the letter (owner's rule)
  // (the options leave the Let sentence out on purpose; the worked solution and faster route keep the rule)
  var texts2 = [it.solution.join("\n")];
  if (it.faster) texts2.push(it.faster);
  if (it.family === "price") texts2.forEach(function (t) { var e = letFirst(t, "CMS"); if (e) fail(where, e, t); });
  it.lines.forEach(function (l) { if (/^Let /.test(l.text)) fail(where, "an option still starts with Let", l.text); });
  it.lines.forEach(function (l) { if (/^X /.test(l.text)) fail(where, "x capitalised to X", l.text); });
  // price-chain questions use $C for the cost (owner's choice), never a bare x
  if (it.family === "price") it.lines.map(function (l) { return l.text; }).concat(it.solution).forEach(function (t) {
    if (/(^|[^A-Za-z])x(?![A-Za-z])/.test(t)) fail(where, "price-chain text still uses x", t);
  });
  // comparison questions name every quantity with one capital letter in the question itself (owner, 2026-11-29)
  if (it.family === "compare") {
    var def = (it.stem.match(/<span class="qpart qdef">([^<]*)<\/span>/) || [])[1];
    if (!def || !/^Let /.test(def)) fail(where, "comparison stem has no Let sentence", it.stem);
    if (new Set(it.vars).size !== it.vars.length) fail(where, "two quantities share a letter", it.vars.join(","));
    it.vars.forEach(function (v) {
      if (!/^[A-HJ-NPR-Z]$/.test(v)) fail(where, "quantity is not one capital letter (I, O, Q not allowed)", v);
      if (def && !new RegExp("(^|[ $])" + v + " (be )?(the |[A-Z][a-z]+’s)").test(def)) fail(where, "letter " + v + " is not defined in the question", def);
    });
    if (def && it.solution.join(" ").indexOf("Let ") >= 0) fail(where, "solution defines a letter again", it.solution.join(" / "));
    it.steps.map(function (st) { return st.text; }).concat(it.solution, [it.calc.v]).forEach(function (t) {
      if (/(^|[^A-Za-z])x(?![A-Za-z])/.test(t)) fail(where, "comparison text still uses x", t);
    });
    if (it.vars.indexOf(it.calc.v) < 0) fail(where, "calculator letter is not one of the question's letters", it.calc.v);
  }
  // a comparison option that uses x says first which quantity x is (owner, 2026-11-29); one equation per row
  if (it.family === "compare") it.lines.forEach(function (l) {
    var r = l.text.split("\n");
    if (/(^|[^A-Za-z])x(?![A-Za-z])/.test(r.slice(1).join(" ")) && !/^x = \S/.test(r[0])) fail(where, "comparison option uses x without saying which quantity x is", l.text);
    if (r.length > 3) fail(where, "comparison option has more than 3 rows", l.text);
  });
  // stage 2 and 3: every sentence is an exact piece of the stem, its equation holds for the true values,
  // no wrong choice holds, and the fill-in form has only one right filling (two for a sum, written either way round)
  if (!it.steps || it.steps.length < 2) fail(where, "fewer than 2 sentences");
  else it.steps.forEach(function (s, k) {
    var w = where + " sentence " + (k + 1);
    if (it.stem.split(s.c).length !== 2) fail(w, "sentence not found exactly once in the stem", s.c);
    if (k && s.at <= it.steps[k - 1].at) fail(w, "sentences out of order");
    if (!C.holds(s.e, it.vals)) fail(w, "the right equation does not hold", s.text);
    // after a wrong pick, stage 2 shows the formula the equation comes from; only a plain value (C = 390) has none
    if (s.e.t !== "val" && !C.formulaOf(it.family, s.e, s.c)) fail(w, "no formula for this equation", s.text);
    if (s.opts.length < 3) fail(w, "fewer than 3 choices", s.opts.map(function (o) { return o.text; }).join(" | "));
    if (new Set(s.opts.map(function (o) { return o.text; })).size !== s.opts.length) fail(w, "choices repeat");
    s.opts.forEach(function (o) {
      if (BAD.test(o.text) || LONG.test(o.text)) fail(w, "bad choice text", o.text);
      if (!o.ok && !C.TRAPS[o.trap]) fail(w, "unknown trap " + o.trap);
    });
    var boxes = s.tpl.filter(function (p) { return p[0] === "box"; }).map(function (p) { return p[1]; }), sign = s.tpl.some(function (p) { return p[0] === "sign"; });
    var good = 0;
    it.vars.forEach(function (a) {
      (boxes.indexOf("b") >= 0 ? it.vars : [undefined]).forEach(function (b) {
        (sign ? [1, -1] : [undefined]).forEach(function (sg) {
          if (C.fillCheck(s, it.vals, a, b, sg)) good++;
        });
      });
    });
    if (good !== (s.e.t === "sum" ? 2 : 1)) fail(w, good + " right fillings of the boxes", s.text);
  });
  Object.keys(it.vals || {}).forEach(function (k) { if (!C.terminates(it.vals[k]) || C.val(it.vals[k]) <= 0) fail(where, "value of " + k + " is not a positive terminating number"); });

  // the calculator check: substitute X into both sides of the SOLVE equation
  if (!it.calc || !C.terminates(it.calc.x) || C.val(it.calc.x) <= 0) fail(where, "calculator X missing, negative or non-terminating");
  else {
    var sides = it.calc.eq.split(" = ").map(function (e) {
      var js = e.replace(/−/g, "-").replace(/×/g, "*").replace(/(\d|\))\(/g, "$1*(").replace(/(\d)X/g, "$1*X");
      return new Function("X", "return " + js)(C.val(it.calc.x));
    });
    if (sides.length !== 2 || Math.abs(sides[0] - sides[1]) > 1e-6) fail(where, "calculator equation not satisfied", it.calc.eq + " at X = " + C.dec(it.calc.x));
    if (BAD.test(it.calc.eq) || LONG.test(it.calc.eq)) fail(where, "bad calculator text", it.calc.eq);
  }
}

// 1. Real questions
console.log("Real DSE questions:");
C.REAL.forEach(function (r, i) {
  var it = C.real(i), got = C.dec(it.answer);
  checkItem(r.label, it);
  var ok = got === r.key;
  if (!ok) fail(r.label, "answer " + got + ", paper says " + r.key);
  console.log("  " + (ok ? "ok  " : "BAD ") + r.label + " (" + r.form + "): " + got + (it.unit === "%" ? "%" : "") + "   " + it.answers.join("; ") + "   SOLVE " + it.calc.eq + " → X = " + C.dec(it.calc.x));
});

// 2. Twins
console.log("\nTwins (" + N + " per form):");
C.formKeys.forEach(function (k) {
  var answers = new Set(), withFaster = 0, trapCounts = 0;
  for (var i = 0; i < N; i++) {
    var it;
    try { it = C.twin(k); } catch (e) { fail(k, e.message); break; }
    checkItem(k + " twin " + i, it);
    answers.add(C.dec(it.answer));
    if (it.faster) withFaster++;
    trapCounts += it.traps.length;
  }
  console.log("  " + k + ": " + answers.size + " different answers, faster route on " + withFaster + "/" + N + ", " + (trapCounts / N).toFixed(1) + " answer traps on average");
});

// 3. Of what?
var ow = new Set();
for (var j = 0; j < N; j++) {
  var o = C.ofWhat();
  ow.add(o.sentence);
  if (o.opts.length !== 4) fail("ofWhat", "opts " + o.opts.length);
  if (o.opts.filter(function (x) { return x.ok; }).length !== 1 || !o.opts[0].ok) fail("ofWhat", "exactly opts[0] must be right", o.sentence);
  if (new Set(o.opts.map(function (x) { return x.text; })).size !== 4) fail("ofWhat", "options repeat", o.sentence);
  o.opts.slice(1).forEach(function (x) { if (!C.TRAPS[x.trap]) fail("ofWhat", "unknown trap " + x.trap, o.sentence); });
  // the working shown after a wrong pick: formula, formula with the numbers, then the right option
  if (!o.work || o.work.length !== 3 || o.work[2] !== o.opts[0].text) fail("ofWhat", "working must end with the right option", o.sentence);
  // a comparison sentence comes with its letters; every letter in the options is one of them
  if (/ than /.test(o.sentence)) {
    if (!o.def) fail("ofWhat", "comparison sentence has no letters", o.sentence);
    else o.opts.forEach(function (x) {
      (x.text.match(/[A-Z]/g) || []).forEach(function (L) { if (!new RegExp("(^|and |Let )" + L + " ").test(o.def)) fail("ofWhat", "option letter " + L + " is not defined", o.def + " / " + x.text); });
    });
  }
  [o.sentence, o.base].concat(o.opts.map(function (x) { return x.text; })).forEach(function (s) {
    if (BAD.test(s) || LONG.test(s)) fail("ofWhat", "bad text", s);
  });
}
console.log("\nOf what?: " + ow.size + " different sentences from " + C.OFWHAT_COUNT + " templates");

console.log(fails ? "\n" + fails + " FAILURES" : "\nAll checks passed.");
process.exit(fails ? 1 : 0);
