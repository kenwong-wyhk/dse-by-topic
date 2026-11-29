// Checks the word problems trainer (site/js/core.js). Run: node tools/check_core.js [twins per form]
// 1. Every real DSE question, built from the paper's own numbers, gives the paper's answer.
// 2. Every form, generated 2000 times, gives a clean question: a positive whole-number answer (or terminating),
//    no NaN / undefined in any text, wrong answers that differ from the right one, and trap names that exist.
//    For stages 2 and 3: every sentence is found once in the question, its equation is true for the question's values,
//    no wrong choice is also true, and the boxes have only one right filling (two when the equation can be written
//    either way round). Every letter is one capital (never I, O or Q) defined in the question, or the question's own x, y, m, n.
// 3. "Spot the equation", generated 2000 times, gives four different options with exactly the first one right,
//    every letter defined, and the working ending with the right option.
var C = require("../site/js/core.js");

var fails = 0, N = Number(process.argv[2]) || 2000;
function fail(where, msg, extra) { fails++; if (fails <= 40) console.log("FAIL " + where + ": " + msg + (extra ? "\n     " + extra : "")); }
var BAD = /NaN|undefined|Infinity|null|\[object/;
var LONG = /\d\.\d{5,}/;   // a decimal with 5+ places means dec() was fed a non-terminating value
var OWN = ["x", "y", "m", "n"];   // letters a question gives itself ("Let x and y be two numbers.")

function texts(it) {
  var out = [it.stem, it.ask].concat(it.answers, it.solution, it.steps.map(function (s) { return s.text; }));
  if (it.faster) out.push(it.faster);
  return out;
}
function letterOk(v) { return /^[A-HJ-NPR-Z]$/.test(v) || OWN.indexOf(v) >= 0; }

function checkItem(where, it) {
  if (!it.valid) { fail(where, "not valid"); return; }
  if (!C.terminates(it.answer)) fail(where, "answer does not terminate", JSON.stringify(it.answer));
  if (C.val(it.answer) <= 0) fail(where, "answer not positive", C.dec(it.answer));
  it.traps.forEach(function (t) {
    if (!C.TRAPS[t.t]) fail(where, "unknown answer trap " + t.t);
    if (C.eq(t.v, it.answer)) fail(where, "a trap value equals the answer");
    if (Math.abs(C.val(t.v) - C.val(it.answer)) < 0.01) fail(where, "a trap value is within 0.01 of the answer");
  });
  texts(it).forEach(function (s) {
    if (typeof s !== "string") { fail(where, "non-string text", String(s)); return; }
    if (BAD.test(s)) fail(where, "bad text", s);
    if (LONG.test(s)) fail(where, "long decimal (non-terminating value shown)", s);
  });
  if (!it.kindName || !it.start || !it.family) fail(where, "missing kind / start / family");
  // letters: one capital (never I, O, Q) or the question's own; each defined in the question, none shared
  var def = (it.stem.match(/<span class="qpart qdef">([^<]*)<\/span>/) || [])[1] || "";
  var own = /^Let ([a-z]) and ([a-z]) be two numbers\./.exec(it.stem);
  if (!def && !own) fail(where, "the question does not name its letters", it.stem);
  if (new Set(it.vars).size !== it.vars.length) fail(where, "two quantities share a letter", it.vars.join(","));
  it.vars.forEach(function (v) {
    if (!letterOk(v)) fail(where, "letter is not allowed (I, O, Q never; x, y, m, n only when the question gives them)", v);
    var named = own ? (own[1] === v || own[2] === v) : new RegExp("(Let |and )\\$?" + v + " (and \\$?[A-Z] )?(be )?the ").test(def);
    if (!named) fail(where, "letter " + v + " is not defined in the question", def || it.stem);
  });
  if (/Let /.test(it.solution[0] || "") && !/so let /.test(it.solution[0])) fail(where, "solution defines a letter again", it.solution[0]);
  // no letter in the solution that the question did not name, except k after "let ... = pk"
  var sol = it.solution.join(" "), usesK = /let [a-zA-Z] = \d+k/.test(sol);
  (sol.match(/(^|[^A-Za-z’])([A-Za-z])(?=[^A-Za-z’]|$)/g) || []).forEach(function (m) {
    var L = m.replace(/^[^A-Za-z]/, "");
    if (L === "a" || L === "A" && /A [a-z]/.test(sol) && it.vars.indexOf("A") < 0) return;
    if (/^[A-Z]$/.test(L) && it.vars.indexOf(L) < 0 && ["P", "Q", "R"].indexOf(L) < 0) fail(where, "solution uses a letter the question does not name: " + L, sol);
    if (/^[a-z]$/.test(L) && L !== "a" && it.vars.indexOf(L) < 0 && !(L === "k" && usesK)) fail(where, "solution uses a lower-case letter the question does not name: " + L, sol);
  });
  if (!it.steps || it.steps.length < 2) fail(where, "fewer than 2 sentences");
  else it.steps.forEach(function (s, k) {
    var w = where + " sentence " + (k + 1);
    if (it.stem.split(s.c).length !== 2) fail(w, "sentence not found exactly once in the stem", s.c);
    if (k && s.at <= it.steps[k - 1].at) fail(w, "sentences out of order");
    if (!C.holds(s.e, it.vals)) fail(w, "the right equation does not hold", s.text);
    if (!C.formulaOf(s.e)) fail(w, "no formula for this equation", s.text);
    if (s.opts.length < 3) fail(w, "fewer than 3 choices", s.opts.map(function (o) { return o.text; }).join(" | "));
    if (new Set(s.opts.map(function (o) { return o.text; })).size !== s.opts.length) fail(w, "choices repeat");
    s.opts.forEach(function (o, i) {
      if (BAD.test(o.text) || LONG.test(o.text)) fail(w, "bad choice text", o.text);
      if (i && C.holds(o.e || { t: "none" }, it.vals)) fail(w, "a wrong choice is true", o.text);
      if (!o.ok && !C.TRAPS[o.trap]) fail(w, "unknown trap " + o.trap);
      (o.text.match(/[A-Za-z]+/g) || []).forEach(function (t) {
        t.split("").forEach(function (L) { if (it.vars.indexOf(L) < 0) fail(w, "a choice uses a letter the question does not name: " + L, o.text); });
      });
    });
    var boxes = s.tpl.filter(function (p) { return p[0] === "box"; }).map(function (p) { return p[1]; });
    var signs = s.tpl.filter(function (p) { return p[0] === "sign"; }).map(function (p) { return p[1]; });
    var good = 0;
    it.vars.forEach(function (a) {
      (boxes.indexOf("b") >= 0 ? it.vars : [undefined]).forEach(function (b) {
        (signs.indexOf("s") >= 0 ? [1, -1] : [0]).forEach(function (sv) {
          (signs.indexOf("t") >= 0 ? [1, -1] : [0]).forEach(function (tv) {
            if (C.fillCheck(s, { a: a, b: b, s: sv, t: tv })) good++;
          });
        });
      });
    });
    var expect = s.e.t === "sum" || (s.e.t === "times" && s.e.k === 1 && s.e.ao && s.e.bo) ? 2 : 1;
    if (good !== expect) fail(w, good + " right fillings of the boxes (expected " + expect + ")", s.text);
    if (!C.fillCheck(s, C.rightFill(s))) fail(w, "Show the equations does not fill a right answer", s.text);
    // the form shows the same equation as the text, once its boxes are filled the right way
    var f = C.rightFill(s), shown = s.tpl.map(function (p) {
      if (p[0] === "box") return f[p[1]];
      if (p[0] === "sign") return f[p[1]] > 0 ? "+ " : "− ";
      return p[1];
    }).join("").replace(/\s+/g, " ").replace(/\( /g, "(").replace(/([A-Za-z])\s+(\+|−)/g, "$1 $2").trim();
    var norm = function (t) { return t.replace(/\s+/g, "").replace(/×/g, "×"); };
    if (norm(shown) !== norm(s.text)) fail(w, "the fill-in form does not match the equation", shown + "  vs  " + s.text);
  });
  Object.keys(it.vals || {}).forEach(function (k) { if (!C.isInt(it.vals[k]) || C.val(it.vals[k]) <= 0) fail(where, "value of " + k + " is not a positive whole number", C.dec(it.vals[k])); });
}

// 1. Real questions
console.log("Real DSE questions:");
C.REAL.forEach(function (r, i) {
  var it = C.real(i), got = C.dec(it.answer);
  checkItem(r.label, it);
  var ok = got === r.key;
  if (!ok) fail(r.label, "answer " + got + ", paper says " + r.key);
  console.log("  " + (ok ? "ok  " : "BAD ") + r.label + " (" + r.form + "): " + got + "   " + it.steps.map(function (s) { return s.text; }).join(";  "));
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

// 3. Spot the equation
var ow = new Set(), trapSeen = {};
for (var j = 0; j < N; j++) {
  var o = C.ofWhat();
  ow.add(o.sentence);
  if (o.opts.length !== 4) fail("spot", "opts " + o.opts.length);
  if (o.opts.filter(function (x) { return x.ok; }).length !== 1 || !o.opts[0].ok) fail("spot", "exactly opts[0] must be right", o.sentence);
  if (new Set(o.opts.map(function (x) { return x.text; })).size !== 4) fail("spot", "options repeat", o.sentence);
  o.opts.slice(1).forEach(function (x) { trapSeen[x.trap] = 1; if (!C.TRAPS[x.trap]) fail("spot", "unknown trap " + x.trap, o.sentence); });
  if (!o.work || o.work.length !== 3 || o.work[2] !== o.opts[0].text) fail("spot", "working must end with the right option", o.sentence);
  if (!o.def || !/^Let /.test(o.def)) fail("spot", "no Let sentence", o.sentence);
  o.opts.forEach(function (x) {
    (x.text.match(/[A-Za-z]/g) || []).forEach(function (L) {
      if (o.vars.indexOf(L) < 0) fail("spot", "option letter " + L + " is not one of the sentence's letters", o.def + " / " + x.text);
      if (!new RegExp("(Let |and )\\$?" + L + " ").test(o.def)) fail("spot", "option letter " + L + " is not defined", o.def + " / " + x.text);
    });
  });
  o.vars.forEach(function (v) { if (!letterOk(v)) fail("spot", "letter not allowed: " + v, o.def); });
  [o.sentence, o.def].concat(o.opts.map(function (x) { return x.text; }), o.work).forEach(function (s) {
    if (BAD.test(s) || LONG.test(s)) fail("spot", "bad text", s);
  });
}
console.log("\nSpot the equation: " + ow.size + " different sentences from " + C.SPOT_COUNT + " templates; wrong moves offered: " + Object.keys(trapSeen).sort().join(", "));
Object.keys(C.TRAPS).forEach(function (t) {
  if (!trapSeen[t] && t !== "asked") console.log("  (trap " + t + " is never offered in Spot the equation)");
});

console.log(fails ? "\n" + fails + " FAILURES" : "\nAll checks passed.");
process.exit(fails ? 1 : 0);
