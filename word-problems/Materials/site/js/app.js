/* Word problems trainer page. Needs js/core.js (window.WpCore).
   Three stages: 1 Spot the equation (one sentence, one equation), 2 Step by step (each sentence of a question in turn),
   3 Fill and solve (fill the letter boxes and the +/− signs for each sentence, then type the answer).
   Progress lives in localStorage on this device only; every read and write is wrapped so the page works without it. */
(function () {
  "use strict";
  var C = window.WpCore;
  var KEY = "wp-trainer-v1", MAXLOG = 3000;
  var TABS = { "spot-the-equation": "ofwhat", "step-by-step": "step", "fill-and-solve": "fill", "progress": "progress" };
  var DRILL_NAME = { ofwhat: "Spot the equation", step: "Step by step", fill: "Fill and solve" };
  var FAMILY = { total: "totals", change: "before and after" };
  var KIND_ORDER = ["multiple", "rates", "ratio", "gives", "join"];

  /* ---------- Storage ---------- */
  var store = { v: 2, log: [], prefs: {} };
  try {
    var raw = window.localStorage.getItem(KEY);
    var s = raw ? JSON.parse(raw) : null;
    if (s && s.v === 2 && Array.isArray(s.log)) { store = s; if (!store.prefs) store.prefs = {}; }
  } catch (e) { /* no storage: progress lasts for this visit only */ }
  function save() { try { window.localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { } }

  var session = { ofwhat: [], step: [], fill: [] };
  function record(e) {
    e.t = Date.now();
    store.log.push(e);
    if (store.log.length > MAXLOG) store.log = store.log.slice(-MAXLOG);
    save();
    session[e.d].push(e);
    var f = state.focus;
    if (f && f.tab === e.d) { f.done++; if (e.ok) f.right++; }
  }

  /* ---------- State ---------- */
  var state = {
    tab: "ofwhat",
    src: ["twin", "real", "both"].indexOf(store.prefs.src) >= 0 ? store.prefs.src : "both",
    fam: ["all", "total", "change"].indexOf(store.prefs.fam) >= 0 ? store.prefs.fam : "all",
    cur: { ofwhat: null, step: null, fill: null },   // the question on each stage, kept while unfinished
    lastForm: null, lastReal: null, realQueue: [], queueFam: null,
    t0: 0, timer: null, confirmReset: false,
    focus: null   // a short practice set started from My progress: { tab, kind or trap, forms, n, idx, done, right, label }
  };

  var drill = document.getElementById("drill");
  var filters = document.getElementById("filters");

  /* ---------- Small helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function secs(ms) { return Math.round(ms / 1000); }
  function median(a) { if (!a.length) return null; var b = a.slice().sort(function (x, y) { return x - y; }), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; }
  function fmtAns(item, v) { var d = C.dec(v); return item.unit === "$" ? "$" + d : item.unit === "min" ? d + " minutes" : d; }
  // one sentence per line (owner): a line break after each full stop that ends a sentence
  function lines(html) { return html.replace(/([.?!]”?(?:<\/(?:strong|b)>)?)\s+(?=(?:<[^>]+>)*[A-Z“(\d])/g, "$1<br>"); }
  // two columns of choices only when every choice fits on one line in half the width (an iPad in landscape)
  function optCols(opts) { return opts.every(function (o) { return o.text.length <= 22; }) ? " short" : ""; }
  function trapHtml(t) { var tr = C.TRAPS[t]; return tr ? lines("<strong>" + mx(tr.name) + ".</strong> " + mx(tr.tip)) : ""; }

  /* ---------- Maths font: variables and equations ---------- */
  // Text is split into tokens. A run of numbers, variables and operators that holds a variable or one of = + − × ÷ ±
  // is set in the maths font (KaTeX Main, variables in KaTeX Math italic). Words stay in the text font.
  // every capital letter can be a quantity (I and O are never used: they look like 1 and 0; Q only names a city),
  // and the small letters the questions and formulas use (x, y, m, n; k, d, p, q in the formulas)
  var VARS = { x: 1, y: 1, m: 1, n: 1, k: 1, d: 1, p: 1, q: 1, z: 1 };
  "ABCDEFGHJKLMNPQRSTUVWXYZ".split("").forEach(function (c) { VARS[c] = 1; });
  var TOK = /(\d+(?:\.\d+)?)|([A-Za-z]+(?:’[a-z]+)?)|([=+−×÷±%()$:/])|(\s+)|([^\sA-Za-z\d=+−×÷±%()$:/]+)/g;
  function tokens(text) {
    var out = [], m; TOK.lastIndex = 0;
    while ((m = TOK.exec(text))) {
      var t = m[0], k = m[1] ? "num" : m[2] ? "word" : m[3] ? "op" : m[4] ? "sp" : "other";
      // two letters side by side are a product of two quantities (kB, MF, xy), except the unit km
      if (k === "word" && t.length === 2 && t !== "km" && VARS[t.charAt(0)] && VARS[t.charAt(1)]) { out.push({ t: t.charAt(0), k: "var" }, { t: t.charAt(1), k: "var" }); continue; }
      // Q is only ever a city ("city Q"); "Q4" is a question number
      if (k === "word" && t === "Q" && /^\d/.test(text.slice(TOK.lastIndex))) { out.push({ t: t, k: "word" }); continue; }
      if (k === "word" && t.length === 1 && VARS[t]) {
        var after = text.slice(TOK.lastIndex, TOK.lastIndex + 6);
        // "A car", "A total" are the article; "A is", "A =", "Let A be", "A gives", "A to B" are the variable
        k = (t === "A" && /^ [a-z]/.test(after) && !/^ (is|be|and|the|gives|to|has|or|loses|gains|becomes|minus|plus)\b/.test(after)) ? "word" : "var";
      }
      out.push({ t: t, k: k });
    }
    return out;
  }
  function tokHtml(tk) { return tk.k === "var" ? "<i>" + esc(tk.t) + "</i>" : tk.k === "word" ? "<span class=\"t\">" + esc(tk.t) + "</span>" : esc(tk.t); }
  function isM(tk) { return tk.k === "num" || tk.k === "var" || tk.k === "op"; }
  // whole: the text is one equation (Spot the equation options): all of it in the maths font, words as text
  function mx(text, whole) {
    var tk = tokens(String(text));
    if (whole) return "<span class=\"m\">" + tk.map(tokHtml).join("") + "</span>";
    var html = "", i = 0;
    while (i < tk.length) {
      if (!isM(tk[i])) { html += esc(tk[i].t); i++; continue; }
      var j = i, last = i;
      while (j < tk.length && (isM(tk[j]) || tk[j].k === "sp")) { if (tk[j].k !== "sp") last = j; j++; }
      var a = i, b = last;
      while (a <= b && (tk[a].t === ")" || tk[a].t === ":" || tk[a].t === "/")) a++;
      while (b >= a && (tk[b].t === "(" || tk[b].t === "$" || tk[b].t === ":" || tk[b].t === "/")) b--;
      var run = tk.slice(a, b + 1), opens = 0, closes = 0;
      run.forEach(function (x) { if (x.t === "(") opens++; if (x.t === ")") closes++; });
      if (opens > closes && run.length && run[0].t === "(") { a++; run = run.slice(1); }
      var real = run.some(function (x) { return x.k === "var" || /^[=+−×÷±]$/.test(x.t); });
      for (var q = i; q < a; q++) html += esc(tk[q].t);
      html += real ? "<span class=\"m\">" + run.map(tokHtml).join("") + "</span>" : run.map(function (x) { return esc(x.t); }).join("");
      for (q = a + run.length; q <= last; q++) html += esc(tk[q].t);
      i = last + 1;
    }
    return html;
  }
  // question text with its highlights: letters and equations in the maths font, the tags kept
  function mxHtml(h) { return h.split(/(<[^>]+>)/).map(function (x, i) { return i % 2 ? x : mx(x); }).join(""); }
  // set the static text of the page (the universal starts) the same way
  // an option written as rows (comparison: which quantity is x, then one equation per row)
  function rowsHtml(t) { return t.split("\n").map(function (r) { return mx(r); }).join("<br>"); }

  function mathifyTree(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = w.nextNode())) if (!n.parentNode.closest(".m, h2, h3")) nodes.push(n);
    nodes.forEach(function (node) {
      var html = mx(node.nodeValue);
      if (html === esc(node.nodeValue)) return;
      var tpl = document.createElement("template"); tpl.innerHTML = html;
      node.parentNode.replaceChild(tpl.content, node);
    });
  }


  /* ---------- Choosing a question ---------- */
  function famOk(form) { return state.fam === "all" || C.FORMS[form].family === state.fam; }
  function nextReal() {
    if (!state.realQueue.length || state.queueFam !== state.fam) {
      var idx = C.REAL.map(function (r, i) { return i; }).filter(function (i) { return famOk(C.REAL[i].form); });
      state.realQueue = C.shuffle(idx); state.queueFam = state.fam;
      if (state.realQueue.length > 1 && state.realQueue[0] === state.lastReal) state.realQueue.push(state.realQueue.shift());
    }
    var i = state.realQueue.shift(); state.lastReal = i;
    return C.real(i);
  }
  function nextTwin() {
    var all = C.formKeys.filter(famOk), keys2 = all.filter(function (k) { return k !== state.lastForm; });
    var k = C.pick(keys2.length ? keys2 : all); state.lastForm = k;
    return C.twin(k);
  }
  function nextItem() {
    var f = state.focus;
    if (f && f.tab === state.tab && f.forms.length) { f.idx++; return focusItem(f); }
    var real = state.src === "real" || (state.src === "both" && Math.random() < 0.4);
    return real ? nextReal() : nextTwin();
  }

  /* ---------- Practice sets started from My progress ---------- */
  var FOCUS_N = 5;
  var TAB_HASH = { ofwhat: "#spot-the-equation", step: "#step-by-step", fill: "#fill-and-solve" };
  // does this question offer the wrong move t (as a wrong choice for a sentence, or as a wrong final answer)?
  function hasTrap(it, t) {
    return it.steps.some(function (s) { return s.opts.some(function (o) { return !o.ok && o.trap === t; }); }) ||
      (it.traps || []).some(function (x) { return x.t === t; });
  }
  var trapForms = {};
  function formsWithTrap(t) {
    if (!trapForms[t]) trapForms[t] = C.formKeys.filter(function (k) {
      for (var i = 0; i < 4; i++) if (hasTrap(C.twin(k), t)) return true;
      return false;
    });
    return trapForms[t];
  }
  // one question of the set: a real paper question now and then, otherwise a twin; for a wrong move, one that offers it
  function focusItem(f) {
    var reals = C.REAL.map(function (r, i) { return i; }).filter(function (i) { return f.forms.indexOf(C.REAL[i].form) >= 0 && i !== state.lastReal; });
    if (reals.length && Math.random() < 0.3) {
      var i = C.pick(reals), r = C.real(i);
      if (!f.trap || hasTrap(r, f.trap)) { state.lastReal = i; return r; }
    }
    var keys = f.forms.filter(function (k) { return k !== state.lastForm; });
    var k = C.pick(keys.length ? keys : f.forms), it = null;
    for (var n = 0; n < 30; n++) { it = C.twin(k); if (!f.trap || hasTrap(it, f.trap)) break; }
    state.lastForm = k;
    return it;
  }
  function nextOfWhat() {
    var f = state.focus, q = C.ofWhat();
    if (f && f.tab === "ofwhat") {
      f.idx++;
      if (f.trap) for (var n = 0; n < 400 && !q.opts.some(function (o) { return o.trap === f.trap; }); n++) q = C.ofWhat();
    }
    return q;
  }
  function startFocus(tab, kind, trap) {
    var forms = tab === "ofwhat" ? [] : kind ? C.formKeys.filter(function (k) { return C.FORMS[k].kind === kind; }) : formsWithTrap(trap);
    if (tab !== "ofwhat" && !forms.length) tab = "ofwhat";
    state.focus = { tab: tab, kind: kind || null, trap: trap || null, forms: forms, n: FOCUS_N, idx: 0, done: 0, right: 0,
      label: kind ? C.KINDS[kind] + " (" + DRILL_NAME[tab] + ")" : C.TRAPS[trap].name };
    state.cur[tab] = null; state.scrollUp = true;
    location.hash = TAB_HASH[tab];
  }
  function focusBar(tab) {
    var f = state.focus; if (!f || f.tab !== tab) return "";
    return "<div class=\"focusbar\"><p><strong>Practice:</strong> " + mx(f.label) + "<br>Question " + Math.max(1, Math.min(f.idx, f.n)) + " of " + f.n + "</p>" +
      "<button type=\"button\" class=\"btn\" data-act=\"focus-stop\">Stop practice</button></div>";
  }
  function focusOver() { var f = state.focus; return !!(f && f.tab === state.tab && f.idx >= f.n); }
  function renderFocusDone() {
    var f = state.focus; stopTimer();
    drill.innerHTML = "<h2>Practice done</h2>" + (f.trap ? "" : "<p>" + mx(f.label) + "</p>") +
      "<p class=\"verdict" + (f.right === f.done ? "" : " bad") + "\">" + f.right + " of " + f.done + " right first time.</p>" +
      (f.trap ? "<p class=\"trapline\">" + trapHtml(f.trap) + "</p>" : "") +
      "<div class=\"actions\"><button type=\"button\" class=\"btn primary\" data-act=\"focus-more\">Practise " + f.n + " more</button>" +
      "<button type=\"button\" class=\"btn\" data-act=\"focus-stop\">Back to My progress</button></div>";
  }

  /* ---------- Timer ---------- */
  function startTimer(target, from) {
    stopTimer();
    state.t0 = from || Date.now();
    var box = drill.querySelector(".timer"); if (!box) return;
    var num = box.querySelector(".tnum");
    function tick() {
      var s = (Date.now() - state.t0) / 1000;
      num.textContent = Math.floor(s) + " s";
      box.classList.toggle("over", target && s > target);
    }
    tick(); state.timer = setInterval(tick, 250);
  }
  function stopTimer() { if (state.timer) { clearInterval(state.timer); state.timer = null; } return Date.now() - state.t0; }
  function timerHtml(label) {
    return "<span class=\"timer\" aria-hidden=\"true\"><span class=\"tnum\">0 s</span>" + (label ? "<span>" + label + "</span>" : "") + "</span>";
  }

  function sessionLine(d) {
    var a = session[d]; if (!a.length) return "";
    var ok = a.filter(function (e) { return e.ok; }).length;
    return ok + " of " + a.length + " right so far";
  }
  function tagHtml(item) { return item.real ? "<span class=\"tag real\">DSE " + esc(item.label) + "</span>" : "<span class=\"tag\">" + esc(item.label) + "</span>"; }
  function typeLine(item) {
    return "<p class=\"startline\">" + lines("This is a <strong>" + FAMILY[item.family] + "</strong> question (" + esc(item.kindName) + "). " +
      "<strong>Universal start:</strong> " + mx(item.start)) + "</p>";
  }
  function fasterHtml(item) {
    if (!item.faster) return "";
    return "<details class=\"more\"><summary>Show a faster route (optional)</summary><div class=\"body\"><p>" + lines(mx(item.faster)) +
      "</p><p class=\"small\">Not every question allows this.<br>The universal start always works.</p></div></details>";
  }
  function solutionHtml(item, open) {
    var all = item.answers.length > 1 ? "<p class=\"small\">All parts: " + item.answers.map(esc).join("; ") + "</p>" : "";
    return "<details class=\"more\"" + (open ? " open" : "") + "><summary>Show the worked solution</summary><div class=\"body\"><ol class=\"sol\">" +
      item.solution.map(function (l) { return "<li>" + lines(mx(l)) + "</li>"; }).join("") + "</ol>" + all + "</div></details>";   // no SOLVE check: the students' calculators have no SOLVE (owner)
  }

  /* ---------- Drill 1: Spot the equation ---------- */
  function renderOfWhat() {
    var q = state.cur.ofwhat;
    if (!q || q.done) { q = state.cur.ofwhat = nextOfWhat(); q.order = C.shuffle([0, 1, 2, 3]); q.done = false; }
    drill.innerHTML = focusBar("ofwhat") +
      "<div class=\"qmeta\"><span></span>" + timerHtml("") + "</div>" +
      "<p class=\"sentence\">" + lines(mx(q.sentence)) + "</p>" +
      (q.def ? "<p class=\"legend\">" + mx(q.def) + "</p>" : "") +
      "<p class=\"prompt\">Which equation does this sentence give?</p>" +
      "<div class=\"opts" + optCols(q.opts) + "\">" + q.order.map(function (o, i) {
        return "<button type=\"button\" class=\"opt\" data-i=\"" + o + "\"><span>" + mx(q.opts[o].text, true) + "</span></button>";
      }).join("") + "</div>" +
      "<div class=\"feed\" hidden></div>" +
      "<div class=\"dfoot\"><span class=\"dscore\">" + sessionLine("ofwhat") + "</span><button type=\"button\" class=\"btn primary\" data-act=\"next\">" + "Skip" + "</button></div>";
    startTimer(0);
  }
  function workHtml(w, lab) {
    lab = lab || ["Formula", "This sentence", "So"];
    return "<div class=\"fwork\">" + w.map(function (l, i) {
      return "<span class=\"wl\">" + lab[i] + "</span><span class=\"wq" + (i === w.length - 1 ? " last" : "") + "\">" + mx(l, true) + "</span>";
    }).join("") + "</div>";
  }
  function answerOfWhat(i) {
    var q = state.cur.ofwhat; if (q.done) return;
    q.done = true; var ms = stopTimer(), o = q.opts[i];
    record({ d: "ofwhat", ok: o.ok, ms: ms, tr: o.ok ? null : o.trap });
    markOptions(q.opts, i);
    var f = drill.querySelector(".feed"); f.hidden = false;
    // a wrong pick: no long tip (owner), just the formula and the equation set up from it
    f.innerHTML = o.ok
      ? "<p class=\"verdict\">Right, in " + secs(ms) + " s.</p><p class=\"startline\"><strong>Formula:</strong> " + mx(q.work[0], true) + "</p>"
      : "<p class=\"verdict bad\">Not this one.</p>" + workHtml(q.work);
    finishFoot("ofwhat");
  }

  /* ---------- Shared by stages 2 and 3 ---------- */
  function markOptions(opts, chosen) {
    drill.querySelectorAll(".opt").forEach(function (b) {
      var i = +b.getAttribute("data-i"); b.disabled = true;
      if (opts[i].ok) b.classList.add("right");
      if (i === chosen && !opts[i].ok) b.classList.add("wrong");
    });
  }
  function finishFoot(d) {
    var foot = drill.querySelector(".dfoot");
    foot.querySelector(".dscore").textContent = sessionLine(d);
    var n = foot.querySelector("[data-act=next]"); n.textContent = focusOver() ? "See how you did" : "Next question"; n.classList.add("primary"); n.focus({ preventScroll: true });
  }
  // the stem, with one sentence highlighted
  // the letters a question names ("Let M be ...") are shown under the question in grey
  var QDEF = /<span class="qpart qdef">([^<]*)<\/span>/;
  // noParts (stage 2 only sets up equations): leave out the parts (a), (b), … unless one holds a sentence to convert
  function stemHtml(it, k, noParts) {
    var st = it.stem.replace(QDEF, "");
    if (noParts) st = st.replace(/<span class="qpart">([^<]*)<\/span>/g, function (all, t) {
      return it.steps.some(function (s) { return t.indexOf(s.c) >= 0; }) ? "<span class=\"qpart\">" + t.replace(/^\([a-z]\)\s*/, "") + "</span>" : "";
    });
    if (k === undefined || k < 0) return st;
    var c = it.steps[k].c, i = st.indexOf(c);
    return i < 0 ? st : st.slice(0, i) + "<mark class=\"hl\">" + c + "</mark>" + st.slice(i + c.length);
  }
  // stage 3: every sentence highlighted at once, each in its own colour; its equation row has the same colour (owner, no numbers)
  function stemColoursHtml(it) {
    var st = stemHtml(it);
    it.steps.map(function (s, k) { return { i: st.indexOf(s.c), c: s.c, k: k }; })
      .filter(function (m) { return m.i >= 0; })
      .sort(function (a, b) { return b.i - a.i; })   // from the last one, so the earlier positions stay right
      .forEach(function (m) {
        st = st.slice(0, m.i) + "<mark class=\"hl c" + (m.k % 4) + "\">" + m.c + "</mark>" + st.slice(m.i + m.c.length);
      });
    return st;
  }
  function legendHtml(it) {
    var def = (it.stem.match(QDEF) || [])[1];
    return def ? "<p class=\"legend\">" + mx(def) + "</p>" : "";
  }
  // the equations so far, one per line
  function setupHtml(it, upto, title) {
    if (!upto) return "";
    return "<div class=\"setup\"><p class=\"setup-h\">" + title + "</p>" +
      it.steps.slice(0, upto).map(function (s) { return "<p>" + mx(s.text, true) + "</p>"; }).join("") + "</div>";
  }
  function runTimer(it, done, ms) {
    if (!done) { startTimer(0, it.t0); return; }
    stopTimer();
    var tn = drill.querySelector(".tnum"); if (tn) tn.textContent = secs(ms || 0) + " s";
  }
  function dfootHtml(d, label) {
    return "<div class=\"dfoot\"><span class=\"dscore\">" + sessionLine(d) + "</span><button type=\"button\" class=\"btn\" data-act=\"next\">" + label + "</button></div>";
  }

  /* ---------- Stage 2: Step by step ---------- */
  function renderStep() {
    var it = state.cur.step;
    if (!it || it.stepDone) {
      it = state.cur.step = nextItem();
      it.k = 0; it.res = []; it.stepDone = false;
      it.ord = it.steps.map(function (s) { return C.shuffle(s.opts.map(function (o, i) { return i; })); });
      it.t0 = Date.now();
    }
    var k = it.k, s = it.steps[k], answered = it.res[k] !== undefined;
    drill.innerHTML = focusBar("step") +
      "<div class=\"qmeta\">" + tagHtml(it) + timerHtml("") + "</div>" +
      "<div class=\"stem\">" + mxHtml(stemHtml(it, k, true)) + "</div>" +
      legendHtml(it) +
      setupHtml(it, k, "Your equations so far") +
      "<p class=\"prompt\">Sentence " + (k + 1) + " of " + it.steps.length + ": which equation does the highlighted part give?</p>" +
      "<div class=\"opts" + optCols(s.opts) + "\">" + it.ord[k].map(function (o, i) {
        return "<button type=\"button\" class=\"opt\" data-i=\"" + o + "\"><span>" + mx(s.opts[o].text, true) + "</span></button>";
      }).join("") + "</div>" +
      "<div class=\"feed\" hidden></div>" +
      dfootHtml("step", "Skip");
    runTimer(it, it.stepDone, it.ms);
    if (answered) showStepFeed(it, it.res[k].i);
  }
  function answerStep(i) {
    var it = state.cur.step, k = it.k, o = it.steps[k].opts[i];
    if (it.res[k] !== undefined || it.stepDone) return;
    it.res[k] = { i: i, ok: !!o.ok, trap: o.ok ? null : o.trap };
    if (k === it.steps.length - 1) {
      it.stepDone = true;
      var ms = stopTimer(), nok = it.res.filter(function (r) { return r.ok; }).length;
      var trs = it.res.filter(function (r) { return !r.ok; }).map(function (r) { return r.trap; });
      record({ d: "step", ok: nok === it.steps.length, n: it.steps.length, nok: nok, ms: ms, trs: trs, k: it.kind, f: it.family, fm: it.form, r: it.real });
      it.ms = ms;
    }
    showStepFeed(it, i);
  }
  function showStepFeed(it, i) {
    var k = it.k, s = it.steps[k], o = s.opts[i], last = k === it.steps.length - 1;
    markOptions(s.opts, i);
    var f = drill.querySelector(".feed"); f.hidden = false;
    // a wrong pick: no tip (owner), just the formula and the right equation
    var fm = C.formulaOf(s.e), right = C.eqText(s.e);
    var v = o.ok ? "<p class=\"verdict\">Right.</p>" : "<p class=\"verdict bad\">Not this one.</p>" + (fm ? workHtml([fm, right], ["Formula", "So"]) : workHtml([right], ["So"]));
    if (!last) {
      f.innerHTML = v + "<div class=\"actions\"><button type=\"button\" class=\"btn primary\" data-act=\"nextsent\">Next sentence</button></div>";
      var b = f.querySelector("[data-act=nextsent]"); if (b) b.focus({ preventScroll: true });
      return;
    }
    var nok = it.res.filter(function (r) { return r.ok; }).length;
    f.innerHTML = v +
      "<p class=\"verdict" + (nok === it.steps.length ? "" : " bad") + "\">" + nok + " of " + it.steps.length + " sentences right" + (it.ms ? ", in " + secs(it.ms) + " s" : "") + ".</p>" +
      setupHtml(it, it.steps.length, "The equations") +
      typeLine(it) +
      "<div class=\"actions\"><button type=\"button\" class=\"btn\" data-act=\"carry\">Fill and solve this question</button></div>";
    finishFoot("step");
  }

  /* ---------- Stage 3: Fill and solve ---------- */
  function newFill(it) {
    it.fs = it.steps.map(function () { return { a: "", b: "", s: 0, t: 0 }; });
    it.rows = it.steps.map(function () { return null; });   // null, "right", "wrong" or "empty" after a check
    it.setupOk = false; it.setupFirst = null; it.shown = false; it.fillDone = false; it.recorded = false;
    it.active = boxOrder(it)[0] || null;   // the box the next letter goes into
    it.t0 = Date.now();
    return it;
  }
  function needs(s) {
    var n = { a: false, b: false, s: false, t: false };
    s.tpl.forEach(function (p) { n[p[1]] = true; });
    return n;
  }
  // Stage 3 boxes: tap (or click) a box, then a letter in the tray under the rows; on a keyboard, type the letter.
  // After each letter the next empty box becomes active, so a student can fill every box in order with one tap each.
  // (Owner asked for something easier than dropdowns on MacBook and iPad; dragging was not chosen: it is slower on a
  // trackpad and fights page scrolling on an iPad.)
  function boxOrder(it) {
    var out = [];
    // every blank in reading order: letter boxes (f "a" or "b") and the sign (f "s"), all filled the same way (owner asked
    // how a student would know to tap +/−: so the sign is highlighted in turn and the tray shows + and − for it)
    it.steps.forEach(function (s, k) { s.tpl.forEach(function (p) { if (p[0] === "box" || p[0] === "sign") out.push({ k: k, f: p[1] }); }); });
    return out;
  }
  function nextEmpty(it, from) {
    var all = boxOrder(it), i0 = 0;
    if (from) all.forEach(function (b, i) { if (b.k === from.k && b.f === from.f) i0 = i + 1; });
    for (var j = 0; j < all.length; j++) { var b = all[(i0 + j) % all.length]; if (!it.fs[b.k][b.f]) return b; }
    return null;
  }
  function isActive(it, k, f) { return !it.setupOk && it.active && it.active.k === k && it.active.f === f; }
  function boxHtml(it, k, f) {
    var cur = it.fs[k][f], on = isActive(it, k, f);
    return "<button type=\"button\" class=\"box letter" + (on ? " on" : "") + "\" data-act=\"box\" data-k=\"" + k + "\" data-f=\"" + f + "\"" +
      " aria-label=\"" + (f === "a" ? "First" : "Second") + " box, sentence " + (k + 1) + ": " + (cur ? esc(cur) : "empty") + (on ? ", selected" : "") + "\"" +
      (it.setupOk ? " disabled" : "") + ">" + (cur ? esc(cur) : "") + "</button>";
  }
  var COARSE = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  function trayHtml(it) {
    if (it.setupOk) return "";
    var sign = isSign(it.active), act = COARSE ? "Tap" : "Click";
    var tip = !it.active ? act + " a box to change it."
      : sign ? act + " + or − for the highlighted box" + (COARSE ? "." : ", or type it.")
      : act + " a letter for the highlighted box" + (COARSE ? "." : ", or type it.");
    var keys = sign ? [["1", "+", "plus"], ["-1", "−", "minus"]] : it.vars.map(function (v) { return [v, v, v]; });
    return "<div class=\"tray" + (sign ? " signs" : "") + "\" role=\"group\" aria-label=\"" + (sign ? "Signs" : "Letters") + "\"><span class=\"tray-h\">" + tip + "</span>" +
      keys.map(function (x) { return "<button type=\"button\" class=\"tl\" data-act=\"letter\" data-v=\"" + esc(x[0]) + "\" aria-label=\"Put " + x[2] + " in the highlighted box\"" + (it.active ? "" : " disabled") + ">" + x[1] + "</button>"; }).join("") + "</div>";
  }
  function isSign(a) { return !!a && (a.f === "s" || a.f === "t"); }
  function putLetter(v) {
    var it = state.cur.fill; if (!it || it.setupOk || !it.active) return;
    var a = it.active;
    it.fs[a.k][a.f] = isSign(a) ? (+v || 0) : v; it.rows[a.k] = null;   // an edited row loses its old tick or cross
    it.active = v ? nextEmpty(it, a) : a;
    renderFill(); focusFill();
  }
  function focusFill() {
    var t = drill.querySelector(".box.on, .sign.on") || drill.querySelector("[data-act=checkfill]");
    if (t) t.focus({ preventScroll: true });
  }
  function signHtml(it, k, f) {
    var s = it.fs[k][f], on = isActive(it, k, f);
    return "<button type=\"button\" class=\"sign" + (s ? "" : " unset") + (on ? " on" : "") + "\" data-act=\"box\" data-k=\"" + k + "\" data-f=\"" + f + "\"" +
      " aria-label=\"" + (f === "s" ? "First" : "Second") + " plus or minus, sentence " + (k + 1) + ": " + (s > 0 ? "plus" : s < 0 ? "minus" : "empty") + (on ? ", selected" : "") + "\"" +
      (it.setupOk ? " disabled" : "") + ">" + (s > 0 ? "+" : s < 0 ? "−" : "?") + "</button>";
  }
  // a red tick or cross, as a teacher marks (owner, 2026-11-29)
  function markHtml(ok) {
    return "<span class=\"mark\" role=\"img\" aria-label=\"" + (ok ? "Right" : "Wrong") + "\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\">" +
      (ok ? "<path d=\"M3.5 13.5 L9 19 L20.5 4.5\"/>" : "<path d=\"M5 5 L19 19 M19 5 L5 19\"/>") + "</svg></span>";
  }
  function fillRowHtml(it, s, k) {
    // a wrong or empty row gets the red cross only, no tip under it (owner)
    var st = it.rows[k], msg = "", mark = st === "right" ? markHtml(true) : st === "wrong" || st === "empty" ? markHtml(false) : "";
    return "<div class=\"fillrow" + (st ? " " + st : "") + "\">" +
      "<div class=\"frow c" + (k % 4) + "\"><span class=\"sr\">Sentence " + (k + 1) + ": " + esc(s.c) + "</span>" +
      "<div class=\"tpl\">" + tplHtml(it, s, k) + "</div>" + mark + "</div>" + msg + "</div>";
  }
  // the two sides of the equation each stay on one line where they fit; a narrow screen breaks the line after "="
  function tplHtml(it, s, k) {
    function txt(t) { return "<span class=\"m\">" + tokens(t).map(tokHtml).join("") + "</span>"; }
    var sides = [[]];
    s.tpl.forEach(function (p) {
      var cur = sides[sides.length - 1];
      if (p[0] === "box") cur.push(boxHtml(it, k, p[1]));
      else if (p[0] === "sign") cur.push(signHtml(it, k, p[1]));
      else if (p[1].indexOf("=") >= 0) {
        var i = p[1].indexOf("="), before = p[1].slice(0, i).trim(), after = p[1].slice(i + 1).trim();
        cur.push(txt((before ? before + " " : "") + "="));
        sides.push(after ? [txt(after)] : []);
      } else cur.push(txt(p[1].trim()));
    });
    return sides.filter(function (g) { return g.length; }).map(function (g) { return "<span class=\"side\">" + g.join("") + "</span>"; }).join("");
  }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function renderFill() {
    var it = state.cur.fill;
    if (!it || it.fillDone) it = state.cur.fill = newFill(nextItem());
    if (!it.fs) newFill(it);
    var pre = it.unit === "$" ? "<span class=\"unit\">$</span>" : "", post = it.unit === "min" ? "<span class=\"unit after\">minutes</span>" : "";
    drill.innerHTML = focusBar("fill") +
      "<div class=\"qmeta\">" + tagHtml(it) + timerHtml("") + "</div>" +
      "<div class=\"stem\">" + mxHtml(stemColoursHtml(it)) + "</div>" +
      legendHtml(it) +
      "<p class=\"prompt\">Fill in each equation in the matching coloured row.</p>" +
      it.steps.map(function (s, k) { return fillRowHtml(it, s, k); }).join("") + trayHtml(it) +
      (it.setupOk ? "" : "<div class=\"actions\"><button type=\"button\" class=\"btn primary\" data-act=\"checkfill\">Check</button><button type=\"button\" class=\"btn\" data-act=\"showfill\">Show the equations</button></div>") +
      (it.setupOk
        ? "<form class=\"ansrow\" id=\"ansform\" autocomplete=\"off\"><label for=\"ans\">Now solve: find " + mx(it.ask) + ".</label>" +
          "<span class=\"ansbox\">" + pre + "<input id=\"ans\" name=\"ans\" type=\"text\" inputmode=\"decimal\" enterkeyhint=\"done\" aria-describedby=\"ansmsg\"" + (it.fillDone ? " disabled" : "") + ">" + post + "</span>" +
          "<span class=\"ansmark\">" + (it.ansMark ? markHtml(it.ansMark === "right") : "") + "</span>" +
          "<button type=\"submit\" class=\"btn primary\"" + (it.fillDone ? " disabled" : "") + ">Check</button></form>"
        : "") +
      "<div class=\"feed\" id=\"ansmsg\" hidden></div>" +
      dfootHtml("fill", "Skip");
    runTimer(it, it.fillDone, it.ms);
    var form = drill.querySelector("#ansform");
    if (form) form.addEventListener("submit", function (e) { e.preventDefault(); checkFinish(); });
  }
  function checkFill() {
    var it = state.cur.fill; if (it.setupOk) return;
    var complete = true, allOk = true;
    it.steps.forEach(function (s, k) {
      var n = needs(s), fs = it.fs[k];
      if ((n.a && !fs.a) || (n.b && !fs.b) || (n.s && !fs.s) || (n.t && !fs.t)) { it.rows[k] = "empty"; complete = false; allOk = false; return; }
      var ok = C.fillCheck(s, { a: n.a ? fs.a : undefined, b: n.b ? fs.b : undefined, s: fs.s, t: fs.t });
      it.rows[k] = ok ? "right" : "wrong"; if (!ok) allOk = false;
    });
    if (complete && it.setupFirst === null) it.setupFirst = allOk;
    if (allOk) it.setupOk = true;
    else {
      var bad = 0; while (bad < it.rows.length && it.rows[bad] === "right") bad++;   // the first row to fix
      it.active = boxOrder(it).filter(function (b) { return b.k === bad && !it.fs[b.k][b.f]; })[0] ||
        boxOrder(it).filter(function (b) { return b.k === bad; })[0] || nextEmpty(it, null);
    }
    renderFill();
    if (it.setupOk) drill.querySelector("#ans").focus(); else focusFill();
  }
  function showFill() {
    var it = state.cur.fill;
    it.steps.forEach(function (s, k) { it.fs[k] = C.rightFill(s); if (it.rows[k] !== "right") it.rows[k] = "shown"; });
    if (it.setupFirst === null) it.setupFirst = false;
    it.shown = true; it.setupOk = true;
    renderFill();
  }
  function parseNum(s) {
    s = String(s).replace(/[−–]/g, "-").replace(/[$,%\s]/g, "");
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    return Number(s);
  }
  function near(v, q) { var t = C.val(q); return Math.abs(v - t) <= Math.max(0.01, Math.abs(t) * 0.005); }
  function recordFill(it, ok, trap) {
    if (it.recorded) return;
    it.recorded = true;
    record({ d: "fill", ok: ok, so: !!it.setupFirst, ms: Date.now() - it.t0, tr: trap, k: it.kind, f: it.family, fm: it.form, r: it.real });
  }
  function checkFinish() {
    var it = state.cur.fill; if (it.fillDone) return;
    var input = drill.querySelector("#ans"), f = drill.querySelector(".feed"), v = parseNum(input.value);
    f.hidden = false;
    if (v === null) { f.innerHTML = "<p class=\"verdict bad\">Type a number</p><p>For example 54." + (it.unit === "$" ? " You can leave out the $ sign." : "") + "</p>"; input.focus(); return; }
    var ok = Math.abs(v - C.val(it.answer)) < 0.005, trap = null;
    if (!ok) for (var i = 0; i < it.traps.length; i++) if (near(v, it.traps[i].v)) { trap = it.traps[i].t; break; }
    recordFill(it, ok, trap);
    it.ansMark = ok ? "right" : "wrong";
    drill.querySelector(".ansmark").innerHTML = markHtml(ok);
    if (ok) {
      it.fillDone = true; var ms2 = stopTimer(); it.ms = ms2;
      input.disabled = true; drill.querySelectorAll("#ansform button").forEach(function (b) { b.disabled = true; });
      f.innerHTML = typeLine(it) + solutionHtml(it, false) + fasterHtml(it);
      finishFoot("fill");
      return;
    }
    var msg = "";   // a wrong answer: the red cross beside it, no tip (owner); the wrong move is still recorded for My progress
    f.innerHTML = msg + "<div class=\"actions\"><button type=\"button\" class=\"btn\" data-act=\"retry\">Try again</button>" +
      "<button type=\"button\" class=\"btn\" data-act=\"reveal\">Show the worked solution</button></div>";
    drill.querySelector(".dfoot .dscore").textContent = sessionLine("fill");
  }
  function revealFinish() {
    var it = state.cur.fill; recordFill(it, false, null);
    it.fillDone = true; it.ms = stopTimer();
    var input = drill.querySelector("#ans"); if (input) input.disabled = true;
    drill.querySelectorAll("#ansform button").forEach(function (b) { b.disabled = true; });
    var f = drill.querySelector(".feed"); f.hidden = false;
    f.innerHTML = "<p class=\"verdict\">The answer is " + esc(fmtAns(it, it.answer)) + ".</p>" + typeLine(it) + solutionHtml(it, true) + fasterHtml(it);
    finishFoot("fill");
  }

  /* ---------- Progress: what to practise next, then the results by type ---------- */
  // Each weak spot comes with a button that starts a short practice set on it (owner: a report alone gives no way to improve).
  var RECENT = 50, WEAK = 0.8;
  function pct(a, b) { return b ? Math.round(a / b * 100) + "%" : "–"; }
  function sum(list, f) { return list.reduce(function (a, e) { return a + (e[f] || 0); }, 0); }
  function practiseBtn(stage, kind, trap, label, primary) {
    return "<button type=\"button\" class=\"btn" + (primary ? " primary" : "") + "\" data-act=\"practise\" data-stage=\"" + stage + "\"" +
      (kind ? " data-kind=\"" + kind + "\"" : "") + (trap ? " data-trap=\"" + trap + "\"" : "") + ">" + label + "</button>";
  }
  // right first time on one stage and type: sentences for Step by step; equations and answer for Fill and solve
  function typeScore(d, list) {
    if (d === "step") return { r: sum(list, "nok") / Math.max(1, sum(list, "n")), text: sum(list, "nok") + " of " + sum(list, "n") + " sentences right first time" };
    var so = list.filter(function (e) { return e.so; }).length, ok = list.filter(function (e) { return e.ok; }).length;
    return { r: (so + ok) / (2 * list.length), text: so + " of " + list.length + " with every equation right first time.<br>" + ok + " of " + list.length + " answers right first time" };
  }
  function practiseNext() {
    var recent = store.log.slice(-RECENT), counts = {}, where = {};
    recent.forEach(function (e) {
      (e.tr ? [e.tr] : []).concat(e.trs || []).forEach(function (t) {
        counts[t] = (counts[t] || 0) + 1;
        where[t] = where[t] || { ofwhat: 0, step: 0, fill: 0 }; where[t][e.d]++;
      });
    });
    var traps = Object.keys(counts).filter(function (t) { return counts[t] >= 2 && C.TRAPS[t]; })
      .sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 2);
    var types = [];
    ["fill", "step"].forEach(function (d) {
      KIND_ORDER.forEach(function (k) {
        var list = store.log.filter(function (e) { return e.d === d && e.k === k; }).slice(-10);
        if (list.length < 2) return;
        var sc = typeScore(d, list);
        if (sc.r < WEAK) types.push({ d: d, k: k, sc: sc });
      });
    });
    types.sort(function (a, b) { return a.sc.r - b.sc.r; }); types = types.slice(0, 2);
    var items = traps.map(function (t) {
      var w = where[t], stage = ["fill", "step", "ofwhat"].reduce(function (a, d) { return w[d] > w[a] ? d : a; }, "ofwhat");
      return "<li class=\"trap\"><p><strong>" + mx(C.TRAPS[t].name) + "</strong><br><span class=\"small\">" + counts[t] + " times in your last " + Math.min(RECENT, recent.length) + " answers</span></p>" +
        "<p>" + lines(mx(C.TRAPS[t].tip)) + "</p>" + practiseBtn(stage, null, t, "Practise this: " + FOCUS_N + " questions", true) + "</li>";
    }).concat(types.map(function (x) {
      return "<li><p><strong>" + esc(C.KINDS[x.k]) + "</strong> in " + DRILL_NAME[x.d] + "<br><span class=\"small\">Your last " + Math.min(10, store.log.filter(function (e) { return e.d === x.d && e.k === x.k; }).length) + " questions of this type:</span></p>" +
        "<p>" + x.sc.text + ".</p>" + practiseBtn(x.d, x.k, null, "Practise this: " + FOCUS_N + " questions", true) + "</li>";
    }));
    return items.length
      ? "<ul class=\"todo\">" + items.join("") + "</ul>"
      : "<p class=\"empty\">No weak spots in your recent answers.<br>Keep going with Fill and solve, or try Real DSE questions.</p>";
  }
  function kindTable(d) {
    var head = d === "step"
      ? "<th class=\"n\">Questions</th><th class=\"n\">Sentences right first time</th><th class=\"n\">Median time</th>"
      : "<th class=\"n\">Questions</th><th class=\"n\">Equations right first time</th><th class=\"n\">Answer right first time</th><th class=\"n\">Median time</th>";
    var rows = KIND_ORDER.map(function (k) {
      var list = store.log.filter(function (e) { return e.d === d && e.k === k; }), n = list.length, med = median(list.map(function (e) { return e.ms; }));
      var cells = d === "step"
        ? "<td class=\"n\">" + pct(sum(list, "nok"), sum(list, "n")) + "</td>"
        : "<td class=\"n\">" + pct(list.filter(function (e) { return e.so; }).length, n) + "</td><td class=\"n\">" + pct(list.filter(function (e) { return e.ok; }).length, n) + "</td>";
      return "<tr><td class=\"kn\">" + esc(C.KINDS[k]) + "</td><td class=\"n\">" + n + "</td>" + cells + "<td class=\"n\">" + (n ? secs(med) + " s" : "–") + "</td>" +
        "<td class=\"act\">" + practiseBtn(d, k, null, "Practise", false) + "</td></tr>";
    }).join("");
    return "<div class=\"scroll\"><table><thead><tr><th>Type</th>" + head + "<th><span class=\"sr\">Practise</span></th></tr></thead><tbody>" + rows + "</tbody></table></div>";
  }
  function tile(name, big, subs) {
    return "<div class=\"tile\"><h3>" + name + "</h3><div class=\"big\">" + big + "</div>" + subs.map(function (s) { return "<div class=\"sub\">" + s + "</div>"; }).join("") + "</div>";
  }
  function renderProgress() {
    stopTimer();
    var log = store.log;
    if (!log.length) {
      drill.innerHTML = "<h2>My progress</h2><p class=\"empty\">No answers yet.<br>Start with <a href=\"#spot-the-equation\">1 Spot the equation</a>.</p>";
      return;
    }
    var o = log.filter(function (e) { return e.d === "ofwhat"; }), st = log.filter(function (e) { return e.d === "step"; }), fl = log.filter(function (e) { return e.d === "fill"; });
    var oOk = o.filter(function (e) { return e.ok; }).length;
    var tiles =
      (o.length ? tile(DRILL_NAME.ofwhat, pct(oOk, o.length), ["right first time", oOk + " of " + o.length, "median " + secs(median(o.map(function (e) { return e.ms; }))) + " s"]) : tile(DRILL_NAME.ofwhat, "–", ["no answers yet"])) +
      (st.length ? tile(DRILL_NAME.step, pct(sum(st, "nok"), sum(st, "n")), ["sentences right first time", sum(st, "nok") + " of " + sum(st, "n"), "median " + secs(median(st.map(function (e) { return e.ms; }))) + " s per question"]) : tile(DRILL_NAME.step, "–", ["no answers yet"])) +
      (fl.length ? tile(DRILL_NAME.fill, pct(fl.filter(function (e) { return e.ok; }).length, fl.length), ["answers right first time", pct(fl.filter(function (e) { return e.so; }).length, fl.length) + " all equations right", "median " + secs(median(fl.map(function (e) { return e.ms; }))) + " s per question"]) : tile(DRILL_NAME.fill, "–", ["no answers yet"]));
    drill.innerHTML = "<h2>My progress</h2>" +
      "<h3>Practise next</h3>" + practiseNext() +
      "<h3 style=\"margin-top:1.4rem\">All your answers</h3><div class=\"tiles\">" + tiles + "</div>" +
      "<h3 style=\"margin-top:1.2rem\">Step by step, by type</h3>" + kindTable("step") +
      "<h3 style=\"margin-top:1.2rem\">Fill and solve, by type</h3>" + kindTable("fill") +
      "<p class=\"small\" style=\"margin-top:1rem\">Saved on this device only.</p>" +
      (state.confirmReset
        ? "<div class=\"confirm\" role=\"alert\"><span>Clear every saved answer on this device?<br>This cannot be undone.</span><button type=\"button\" class=\"btn primary\" data-act=\"reset-yes\">Clear progress</button><button type=\"button\" class=\"btn\" data-act=\"reset-no\">Keep it</button></div>"
        : "<div class=\"actions\"><button type=\"button\" class=\"btn\" data-act=\"reset\">Clear my progress</button></div>");
  }

  /* ---------- Tabs, filters, keys ---------- */
  function render() {
    document.querySelectorAll("nav.tabs a").forEach(function (a) {
      if (a.getAttribute("data-tab") === state.tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    filters.hidden = !(state.tab === "step" || state.tab === "fill") || !!(state.focus && state.focus.tab === state.tab);
    filters.querySelectorAll("[data-src]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-src") === state.src)); });
    filters.querySelectorAll("[data-fam]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-fam") === state.fam)); });
    if (state.tab === "ofwhat") renderOfWhat();
    else if (state.tab === "step") renderStep();
    else if (state.tab === "fill") renderFill();
    else renderProgress();
  }
  function fromHash() {
    var h = (location.hash || "").replace(/^#/, "");
    state.tab = TABS[h] || "ofwhat"; state.confirmReset = false;
    if (state.focus && state.focus.tab !== state.tab) state.focus = null;
    render();
    if (state.scrollUp) {   // a practice set starts at the top of the drill, not where the progress page was scrolled
      state.scrollUp = false;
      var nav = document.querySelector("nav.tabs");
      if (nav.getBoundingClientRect().top < 0) nav.scrollIntoView({ block: "start" });
    }
  }
  function savePrefs() { store.prefs.src = state.src; store.prefs.fam = state.fam; save(); }

  filters.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.hasAttribute("data-src")) state.src = b.getAttribute("data-src");
    if (b.hasAttribute("data-fam")) state.fam = b.getAttribute("data-fam");
    state.cur.step = null; state.cur.fill = null; state.realQueue = [];
    savePrefs(); render();
  });

  drill.addEventListener("click", function (e) {
    var opt = e.target.closest(".opt");
    if (opt && !opt.disabled) {
      var i = +opt.getAttribute("data-i");
      if (state.tab === "ofwhat") answerOfWhat(i); else if (state.tab === "step") answerStep(i);
      return;
    }
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.getAttribute("data-act");
    if (act === "next") {
      if (focusOver()) { renderFocusDone(); drill.scrollIntoView({ block: "nearest" }); return; }
      if (state.tab === "ofwhat") state.cur.ofwhat = null;
      if (state.tab === "step") state.cur.step = null;
      if (state.tab === "fill") state.cur.fill = null;
      render();
      drill.scrollIntoView({ block: "nearest" });
    } else if (act === "nextsent") { state.cur.step.k++; render(); }
    else if (act === "carry") {
      state.cur.fill = newFill(Object.assign({}, state.cur.step));
      location.hash = "#fill-and-solve";
    } else if (act === "box") {
      var itb = state.cur.fill; itb.active = { k: +b.getAttribute("data-k"), f: b.getAttribute("data-f") };
      renderFill(); focusFill();
    } else if (act === "letter") putLetter(b.getAttribute("data-v")); else if (act === "checkfill") checkFill();
    else if (act === "showfill") showFill();
    else if (act === "retry") { var inp = drill.querySelector("#ans"); drill.querySelector(".feed").hidden = true; state.cur.fill.ansMark = null; drill.querySelector(".ansmark").innerHTML = ""; inp.select(); inp.focus(); }
    else if (act === "reveal") revealFinish();
    else if (act === "practise") startFocus(b.getAttribute("data-stage"), b.getAttribute("data-kind"), b.getAttribute("data-trap"));
    else if (act === "focus-more") { var f = state.focus; f.idx = 0; f.done = 0; f.right = 0; state.cur[state.tab] = null; render(); }
    else if (act === "focus-stop") { state.focus = null; location.hash = "#progress"; }
    else if (act === "reset") { state.confirmReset = true; renderProgress(); }
    else if (act === "reset-no") { state.confirmReset = false; renderProgress(); }
    else if (act === "reset-yes") {
      store.log = []; session = { ofwhat: [], step: [], fill: [] }; save();
      state.confirmReset = false; renderProgress();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    var tab = state.tab;
    var fi = tab === "fill" && state.cur.fill;
    if (fi && !fi.setupOk && isSign(fi.active) && /^[-+=−]$/.test(e.key)) { e.preventDefault(); putLetter(e.key === "-" || e.key === "−" ? "-1" : "1"); return; }
    var typed = fi && !fi.setupOk && fi.active && !isSign(fi.active) && e.key.length === 1 ? fi.vars.filter(function (v) { return v.toLowerCase() === e.key.toLowerCase(); })[0] : null;
    if (typed) { e.preventDefault(); putLetter(typed); return; }
    if (fi && !fi.setupOk && fi.active && (e.key === "Backspace" || e.key === "Delete")) { e.preventDefault(); putLetter(""); return; }
    if ((tab === "ofwhat" || tab === "step") && /^[1-4]$/.test(e.key)) {
      var btn = drill.querySelectorAll(".opt:not(:disabled)")[+e.key - 1];
      if (btn) { e.preventDefault(); btn.click(); }
    } else if (e.key === "Enter" && tag !== "button" && tag !== "a" && tag !== "summary") {
      var n = drill.querySelector("[data-act=nextsent]");
      if (n) { e.preventDefault(); n.click(); return; }
      n = drill.querySelector("[data-act=next]");
      var done = tab === "ofwhat" ? state.cur.ofwhat && state.cur.ofwhat.done : tab === "step" ? state.cur.step && state.cur.step.stepDone : tab === "fill" ? state.cur.fill && state.cur.fill.fillDone : false;
      if (n && done) { e.preventDefault(); n.click(); }
    }
  });

  try { mathifyTree(document.querySelector(".starts")); } catch (e) { }

  // A question's clock starts when the student can first see it. Before this, time spent reading the universal start and
  // watching the demo on a first visit was counted as time on the first question ("Right, in 150 s"), and it raised the median times.
  (function clockOnSight() {
    if (!window.IntersectionObserver || !drill) return;
    var io = new IntersectionObserver(function (en) {
      if (!en.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      var now = Date.now(), t = state.tab;
      var it = t === "step" ? state.cur.step : t === "fill" ? state.cur.fill : null;
      if (it && !it.stepDone && !it.fillDone && !it.recorded) it.t0 = now;
      if (state.timer) state.t0 = now;
    }, { rootMargin: "0px 0px -40% 0px" });   // seen = some of it is in the top 60% of the window, not just peeking in at the bottom
    io.observe(drill);
  })();

  // The universal start: each topic folds open and closed from its heading (owner), and the folds are remembered on this device.
  (function topics() {
    var rail = document.querySelector(".starts"), TKEY = "wp-topics", shut = {};
    if (!rail) return;
    try { shut = JSON.parse(window.localStorage.getItem(TKEY) || "{}") || {}; } catch (e) { shut = {}; }
    Array.prototype.forEach.call(rail.querySelectorAll("details.topic"), function (d) { if (shut[d.getAttribute("data-topic")]) d.open = false; });
    rail.addEventListener("toggle", function (e) {
      var d = e.target;
      if (!d.classList || !d.classList.contains("topic")) return;
      shut[d.getAttribute("data-topic")] = !d.open;
      try { window.localStorage.setItem(TKEY, JSON.stringify(shut)); } catch (err) { }
    }, true);   // toggle does not bubble

    // Wide screens: the rail never gets a scroll bar of its own (owner). A rail shorter than the window simply stays in view.
    // A taller one (a worked example open) scrolls with the page and stops at whichever end comes into view: its bottom on the way down,
    // its top on the way up. Opening or closing something in it never moves the heading that was tapped.
    var layout = rail.parentNode, wide = window.matchMedia ? window.matchMedia("(min-width: 1100px)") : null;
    var probe = document.createElement("div");   // the smallest window height: iPad Safari's toolbars change innerHeight while scrolling
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
    var on = false, free = false, T = 0, lastY = window.pageYOffset;
    function stick(t) { free = false; T = t; rail.style.position = "sticky"; rail.style.top = t + "px"; }
    function loose(r) {   // scroll with the page from where it is now
      var n = layout.getBoundingClientRect().top;
      free = true; rail.style.position = "relative"; rail.style.top = Math.max(0, r - n) + "px";
    }
    function onScroll() {
      var y = window.pageYOffset, dy = y - lastY;
      lastY = y;
      if (!on || !dy) return;
      var vh = probe.offsetHeight || window.innerHeight, lo = Math.min(0, vh - rail.offsetHeight), r = rail.getBoundingClientRect().top;
      if (free) {
        if (dy > 0 && r <= lo) stick(r + dy > lo ? lo : r);   // reached its bottom; if a closed topic already left it short, hold it where it is
        else if (dy < 0 && r >= 0) stick(0);
      } else if ((dy > 0 && T > lo) || (dy < 0 && T < 0)) {
        loose(r);
        r = rail.getBoundingClientRect().top;   // a long jump (a link, a new practice set) may already be past an end
        if (dy > 0 && r <= lo) stick(lo); else if (dy < 0 && r >= 0) stick(0);
      }
    }
    function mode() {
      var w = !!(wide && wide.matches);
      if (w === on) return;
      on = w;
      rail.classList.toggle("stick", on);
      layout.style.minHeight = "";
      if (on) stick(0); else { free = false; T = 0; rail.style.position = ""; rail.style.top = ""; }
    }
    // Tapping a heading in the rail: hold the rail where it is while it grows or shrinks, and let the page grow if the rail needs room
    // (near the end of the page a taller rail would otherwise be pushed up, and the tapped heading with it).
    rail.addEventListener("click", function (e) {
      var s = e.target.closest && e.target.closest("summary");
      if (!on || !s || !rail.contains(s) || s.parentNode.tagName !== "DETAILS") return;
      e.preventDefault();
      var r0 = rail.getBoundingClientRect().top, d = s.parentNode;
      var prevH = layout.offsetHeight, slack = document.documentElement.scrollHeight - (window.pageYOffset + window.innerHeight);
      d.open = !d.open;
      loose(r0);
      layout.style.minHeight = "";
      var need = Math.ceil(r0 - layout.getBoundingClientRect().top + rail.offsetHeight), keep = Math.ceil(prevH - slack);
      if (Math.max(need, keep) > layout.offsetHeight) layout.style.minHeight = Math.max(need, keep) + "px";   // keep = the page must not get shorter under the student
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", mode);
    mode();
  })();

  window.addEventListener("hashchange", fromHash);
  fromHash();

  // A link straight to a stage or to My progress opens at the question, not at the top of the page (owner).
  // Only when the page is first opened: a reload keeps the place the student had scrolled to.
  (function openAtStage() {
    if (!TABS[(location.hash || "").replace(/^#/, "")]) return;
    var nav = window.performance && performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
    if (nav && nav.type === "reload") return;
    function go() {
      var tr = document.querySelector(".trainer");
      if (tr) tr.scrollIntoView({ block: "start" });
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  })();
})();
