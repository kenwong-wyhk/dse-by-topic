/* Compound inequalities trainer page. Needs js/core.js (window.IneqCore).
   Three stages: 1 One step (solve one inequality, join two ranges, or answer part (b)), 2 Step by step (each part of a
   question in turn), 3 Fill and solve (x [sign] [number] for each inequality, the joined range, then part (b)).
   Progress lives in localStorage on this device only; every read and write is wrapped so the page works without it. */
(function () {
  "use strict";
  var C = window.IneqCore;
  var KEY = "ineq-trainer-v1", MAXLOG = 3000;
  var TABS = { "one-step": "one", "step-by-step": "step", "fill-and-solve": "fill", "progress": "progress" };
  var TAB_HASH = { one: "#one-step", step: "#step-by-step", fill: "#fill-and-solve" };
  var DRILL_NAME = { one: "One step", step: "Step by step", fill: "Fill and solve" };
  var FAMILY = { and: "“and”", or: "“or”" };

  /* ---------- Storage ---------- */
  var store = { v: 1, log: [], prefs: {} };
  try {
    var raw = window.localStorage.getItem(KEY);
    var s0 = raw ? JSON.parse(raw) : null;
    if (s0 && s0.v === 1 && Array.isArray(s0.log)) { store = s0; if (!store.prefs) store.prefs = {}; }
  } catch (e) { /* no storage: progress lasts for this visit only */ }
  function save() { try { window.localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { } }

  var session = { one: [], step: [], fill: [] };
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
    tab: "one",
    src: ["twin", "real", "both"].indexOf(store.prefs.src) >= 0 ? store.prefs.src : "both",
    fam: ["all", "and", "or"].indexOf(store.prefs.fam) >= 0 ? store.prefs.fam : "all",
    sk: ["all", "solve", "join", "ints"].indexOf(store.prefs.sk) >= 0 ? store.prefs.sk : "all",
    cur: { one: null, step: null, fill: null },
    lastForm: null, lastReal: null, realQueue: [], queueFam: null,
    t0: 0, timer: null, confirmReset: false,
    focus: null   // a short practice set started from My progress: { tab, kind, sk, trap, forms, n, idx, done, right, label }
  };
  var drill = document.getElementById("drill");
  var filters = document.getElementById("filters");

  /* ---------- Small helpers ---------- */
  var esc = C.esc, mh = C.mh, mt = C.mt;
  function secs(ms) { return Math.round(ms / 1000); }
  function median(a) { if (!a.length) return null; var b = a.slice().sort(function (x, y) { return x - y; }), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; }
  function lines(arr) { return arr.map(mt).join("<br>"); }   // one sentence per line (owner)
  function trapHtml(t) { var tr = C.TRAPS[t]; return tr ? "<strong>" + esc(tr.name) + ".</strong><br>" + lines(sentences(tr.tip)) : ""; }
  // split a tip into sentences, keeping maths in backticks whole
  function sentences(t) { return t.split(/(?<=[.?!”])\s+(?=[A-Z“`<≤>≥0-9−])/); }
  function famOk(key) { return state.fam === "all" || C.FORMS[key].conn === state.fam; }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  // the static text of the page: maths between backticks
  function mathifyTree(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = w.nextNode())) if (n.nodeValue.indexOf("`") >= 0) nodes.push(n);
    nodes.forEach(function (node) {
      var tpl = document.createElement("template"); tpl.innerHTML = mt(node.nodeValue);
      node.parentNode.replaceChild(tpl.content, node);
    });
  }

  /* ---------- Worked solutions, shared by the cards and the stages ---------- */
  function eqsHtml(rows, lastHl) {
    return "<div class=\"ieqs\">" + rows.map(function (r, i) {
      var last = lastHl && i === rows.length - 1 ? " last" : "";
      return "<span class=\"l\">" + mh(r[0]) + "</span><span>" + mh(r[1]) + "</span><span class=\"r" + last + "\">" + mh(r[2]) + "</span><span class=\"nt\">" + esc(r[3] || "") + "</span>";
    }).join("") + "</div>";
  }
  function blocksHtml(blocks) {
    return blocks.map(function (b) {
      if (b.part) return "<p class=\"wpart\">" + b.part + "</p>";
      if (b.how) return "<p class=\"how\">" + mt(b.how) + "</p>";
      if (b.eqs) return eqsHtml(b.eqs);
      if (b.p) return "<p>" + lines(b.p) + "</p>" + (b.nl ? C.joinLine(b.nl.r1, b.nl.r2, b.nl.r, b.nl.conn) : "");
      return "";
    }).join("");
  }
  function plainStem(it) { return it.stem; }
  // the worked examples under the universal start, built from the real questions so they always match the drills
  function fillExamples() {
    document.querySelectorAll("[data-wx]").forEach(function (box) {
      var it = C.real(box.getAttribute("data-wx")), only = box.getAttribute("data-only"), q, sol;
      if (only === "0") {
        var p = it.pieces[0];
        q = "Solve " + p.html + ".";
        sol = "<p class=\"how\">" + mt("Clear the fraction, expand, move `x` terms left.") + "</p>" + eqsHtml(p.work) +
          "<p>" + lines(["The number in front of `x` is negative.", "So the sign is reversed."]) + "</p>";
      } else if (only === "b") {
        var a = it.pieces[3];
        var r = it.range, up = a.right + 1;
        q = "In (a), " + mt(C.rangeText(r)) + ".<br>Write down the greatest integer satisfying both inequalities in (a).";
        sol = "<p>" + lines(a.explain) + "</p>" + (r.t === "btw" ? "<p>" + lines(["`" + C.ns(up) + "` is outside the range, as `" + C.ns(up) + (r.hiInc ? " > " : " ≥ ") + C.dec(r.hi) + "`."]) + "</p>" : "");
      } else { q = plainStem(it); sol = blocksHtml(it.solution); }
      box.innerHTML = "<div class=\"wq\"><p class=\"wlab\">Question</p><div class=\"stem\">" + q + "</div></div><p class=\"wlab\">Solution</p>" + sol;
    });
  }

  /* ---------- Choosing a question ---------- */
  function nextReal() {
    if (!state.realQueue.length || state.queueFam !== state.fam) {
      state.realQueue = C.shuffle(C.REAL_ORDER.filter(famOk)); state.queueFam = state.fam;
      if (state.realQueue.length > 1 && state.realQueue[0] === state.lastReal) state.realQueue.push(state.realQueue.shift());
    }
    var k = state.realQueue.shift(); state.lastReal = k;
    return copyItem(C.real(k));
  }
  function nextTwin() {
    var all = C.formKeys.filter(famOk), keys2 = all.filter(function (k) { return k !== state.lastForm; });
    var k = C.pick(keys2.length ? keys2 : all); state.lastForm = k;
    return C.twin(k);
  }
  // a real question is cached in core: give each stage its own copy of the parts it changes
  function copyItem(it) { var c = {}; for (var k in it) c[k] = it[k]; return c; }
  function nextItem() {
    var f = state.focus;
    if (f && f.tab === state.tab && f.forms.length) { f.idx++; return focusItem(f); }
    var real = state.src === "real" || (state.src === "both" && Math.random() < 0.4);
    return real ? nextReal() : nextTwin();
  }

  /* ---------- Practice sets started from My progress ---------- */
  var FOCUS_N = 5;
  function hasTrap(it, t) { return it.pieces.some(function (p) { return p.opts.some(function (o) { return !o.ok && o.trap === t; }); }); }
  var trapForms = {};
  function formsWithTrap(t) {
    if (!trapForms[t]) trapForms[t] = C.formKeys.filter(function (k) {
      for (var i = 0; i < 4; i++) if (hasTrap(C.twin(k), t)) return true;
      return false;
    });
    return trapForms[t];
  }
  function focusItem(f) {
    var reals = f.forms.filter(function (k) { return k !== state.lastReal; });
    if (reals.length && Math.random() < 0.3) {
      var k0 = C.pick(reals), r = C.real(k0);
      if (!f.trap || hasTrap(r, f.trap)) { state.lastReal = k0; return copyItem(r); }
    }
    var keys = f.forms.filter(function (k) { return k !== state.lastForm; });
    var k = C.pick(keys.length ? keys : f.forms), it = null;
    for (var n = 0; n < 30; n++) { it = C.twin(k); if (!f.trap || hasTrap(it, f.trap)) break; }
    state.lastForm = k;
    return it;
  }
  function nextOne() {
    var f = state.focus, sk = state.sk === "all" ? null : state.sk;
    if (f && f.tab === "one") { f.idx++; sk = f.sk || null; }
    var keys = C.formKeys, q = C.oneStep(sk, C.pick(keys));
    if (f && f.tab === "one" && f.trap) for (var n = 0; n < 300 && !q.opts.some(function (o) { return o.trap === f.trap; }); n++) q = C.oneStep(sk, C.pick(keys));
    return q;
  }
  function startFocus(tab, kind, sk, trap) {
    var forms = tab === "one" ? [] : kind ? C.formKeys.filter(function (k) { return C.real(k).kind === kind; }) : formsWithTrap(trap);
    if (tab !== "one" && !forms.length) tab = "one";
    var label = kind ? C.KINDS[kind] + " (" + DRILL_NAME[tab] + ")" : sk ? C.STEP_KINDS[sk] + " (" + DRILL_NAME.one + ")" : C.TRAPS[trap].name;
    state.focus = { tab: tab, kind: kind || null, sk: sk || null, trap: trap || null, forms: forms, n: FOCUS_N, idx: 0, done: 0, right: 0, label: label };
    state.cur[tab] = null; state.scrollUp = true;
    if (location.hash === TAB_HASH[tab]) fromHash(); else location.hash = TAB_HASH[tab];
  }
  function focusBar(tab) {
    var f = state.focus; if (!f || f.tab !== tab) return "";
    return "<div class=\"focusbar\"><p><strong>Practice:</strong> " + esc(f.label) + "<br>Question " + Math.max(1, Math.min(f.idx, f.n)) + " of " + f.n + "</p>" +
      "<button type=\"button\" class=\"btn\" data-act=\"focus-stop\">Stop practice</button></div>";
  }
  function focusOver() { var f = state.focus; return !!(f && f.tab === state.tab && f.idx >= f.n); }
  function renderFocusDone() {
    var f = state.focus; stopTimer();
    drill.innerHTML = "<h2>Practice done</h2>" + (f.trap ? "" : "<p>" + esc(f.label) + "</p>") +
      "<p class=\"verdict" + (f.right === f.done ? "" : " bad") + "\">" + f.right + " of " + f.done + " right first time.</p>" +
      (f.trap ? "<p class=\"trapline\">" + trapHtml(f.trap) + "</p>" : "") +
      "<div class=\"actions\"><button type=\"button\" class=\"btn primary\" data-act=\"focus-more\">Practise " + f.n + " more</button>" +
      "<button type=\"button\" class=\"btn\" data-act=\"focus-stop\">Back to My progress</button></div>";
  }

  /* ---------- Timer ---------- */
  function startTimer(from) {
    stopTimer();
    state.t0 = from || Date.now();
    var box = drill.querySelector(".timer"); if (!box) return;
    var numEl = box.querySelector(".tnum");
    function tick() { numEl.textContent = Math.floor((Date.now() - state.t0) / 1000) + " s"; }
    tick(); state.timer = setInterval(tick, 250);
  }
  function stopTimer() { if (state.timer) { clearInterval(state.timer); state.timer = null; } return Date.now() - state.t0; }
  function timerHtml() { return "<span class=\"timer\" aria-hidden=\"true\"><span class=\"tnum\">0 s</span></span>"; }
  function runTimer(it, done, ms) {
    if (!done) { startTimer(it.t0); return; }
    stopTimer();
    var tn = drill.querySelector(".tnum"); if (tn) tn.textContent = secs(ms || 0) + " s";
  }
  function sessionLine(d) {
    var a = session[d]; if (!a.length) return "";
    return a.filter(function (e) { return e.ok; }).length + " of " + a.length + " right so far";
  }
  function tagHtml(item) { return item.real ? "<span class=\"tag real\">DSE " + esc(item.label) + "</span>" : "<span class=\"tag\">" + esc(item.label) + "</span>"; }
  function typeLine(item) {
    return "<p class=\"startline\">This is an " + FAMILY[item.conn] + " question (" + esc(item.kindName) + ").<br><strong>Universal start:</strong> " + esc(item.start) + "</p>";
  }
  function fasterHtml(item) {
    if (!item.faster.length) return "";
    return "<details class=\"more\"><summary>Show a faster route (optional)</summary><div class=\"body\">" +
      item.faster.map(function (t) { return "<p>" + lines(sentences(t)) + "</p>"; }).join("") +
      "<p class=\"small\">Not every question allows this.<br>The universal start always works.</p></div></details>";
  }
  function solutionHtml(item, open) {
    return "<details class=\"more\"" + (open ? " open" : "") + "><summary>Show the worked solution</summary><div class=\"body\">" + blocksHtml(item.solution) + "</div></details>";
  }
  function dfootHtml(d, label) {
    return "<div class=\"dfoot\"><span class=\"dscore\">" + sessionLine(d) + "</span><button type=\"button\" class=\"btn\" data-act=\"next\">" + label + "</button></div>";
  }
  function finishFoot(d) {
    var foot = drill.querySelector(".dfoot");
    foot.querySelector(".dscore").textContent = sessionLine(d);
    var n = foot.querySelector("[data-act=next]"); n.textContent = focusOver() ? "See how you did" : "Next question"; n.classList.add("primary"); n.focus({ preventScroll: true });
  }
  function optsHtml(opts, order) {
    return "<div class=\"opts short\">" + order.map(function (o, i) {
      return "<button type=\"button\" class=\"opt\" data-i=\"" + o + "\"><span>" + opts[o].html + "</span></button>";
    }).join("") + "</div>";
  }
  function markOptions(opts, chosen) {
    drill.querySelectorAll(".opt").forEach(function (b) {
      var i = +b.getAttribute("data-i"); b.disabled = true;
      if (opts[i].ok) b.classList.add("right");
      if (i === chosen && !opts[i].ok) b.classList.add("wrong");
    });
  }
  // what a wrong pick shows (owner: no tip, just the working that gives the right answer)
  function pieceWork(p, it) {
    if (p.t === "ineq") return eqsHtml(p.work, true);
    if (p.t === "join") {
      var rule = p.conn === "or" ? "“or” keeps every number that is shaded at least once." : "“and” keeps only the overlap, where the lines cross.";
      return "<p class=\"rule\">" + mt(rule) + "</p>" + C.joinLine(p.r1, p.r2, p.right, p.conn) + "<p>So " + mt(C.rangeText(p.right)) + ".</p>";
    }
    return "<p>" + lines(p.explain) + "</p>";
  }

  /* ---------- Stage 1: One step ---------- */
  function renderOne() {
    var q = state.cur.one;
    if (!q || q.done) { q = state.cur.one = nextOne(); q.order = C.shuffle([0, 1, 2, 3]); q.done = false; }
    drill.innerHTML = focusBar("one") +
      "<div class=\"qmeta\">" + tagHtml(q.src) + timerHtml() + "</div>" +
      (q.show ? "<p class=\"sentence\">" + q.show + "</p>" : "") +
      "<p class=\"prompt\">" + esc(q.prompt) + "</p>" +
      optsHtml(q.opts, q.order) +
      "<div class=\"feed\" hidden></div>" +
      dfootHtml("one", "Skip");
    startTimer(0);
  }
  function answerOne(i) {
    var q = state.cur.one; if (q.done) return;
    q.done = true; var ms = stopTimer(), o = q.opts[i];
    record({ d: "one", ok: !!o.ok, ms: ms, tr: o.ok ? null : o.trap || null, sk: q.kind });
    markOptions(q.opts, i);
    var f = drill.querySelector(".feed"); f.hidden = false;
    f.innerHTML = o.ok ? "<p class=\"verdict\">Right, in " + secs(ms) + " s.</p>" : "<p class=\"verdict bad\">Not this one.</p>" + pieceWork(q.piece);
    finishFoot("one");
  }

  /* ---------- Shared by stages 2 and 3 ---------- */
  // the stem with some parts highlighted: marks = { k: class }
  function stemHtml(it, marks) {
    var tpl = document.createElement("template"); tpl.innerHTML = it.stem;
    tpl.content.querySelectorAll(".pc").forEach(function (el) {
      var ks = el.getAttribute("data-k").split(" ").filter(function (k) { return marks[k] !== undefined; });
      if (!ks.length) return;
      el.classList.add("hl");
      if (ks.length > 1) el.classList.add("both"); else if (marks[ks[0]]) el.classList.add(marks[ks[0]]);
    });
    var d = document.createElement("div"); d.appendChild(tpl.content); return d.innerHTML;
  }
  function legendHtml(it) { return it.legend ? "<p class=\"legend\">" + mt(it.legend) + "</p>" : ""; }
  function pieceResult(p) { return p.t === "ineq" ? mh(C.rayText(p.right.op, p.right.v)) : p.t === "join" ? mt(C.rangeText(p.right)) : mt(C.ansText(p.right)); }
  var RK = ["1st inequality", "2nd inequality", "Joined", "Part (b)"];
  function rangesHtml(it, upto, title) {
    var rows = it.pieces.filter(function (p, k) { return k < upto; });
    if (!rows.length) return "";
    return "<div class=\"ranges\"><p class=\"setup-h\">" + title + "</p>" + rows.map(function (p) {
      return "<p><span class=\"rk\">" + RK[p.k] + (p.given ? " (given)" : "") + ":</span>" + pieceResult(p) + "</p>";
    }).join("") + "</div>";
  }

  /* ---------- Stage 2: Step by step ---------- */
  function seqOf(it) { return it.pieces.map(function (p, k) { return k; }).filter(function (k) { return !it.pieces[k].given; }); }
  function stepPrompt(it, n) {
    var p = it.pieces[it.seq[n]], head = "Step " + (n + 1) + " of " + it.seq.length + ": ";
    if (p.t === "ineq") return head + "which range does the highlighted inequality give?";
    if (p.t === "join") return head + "join the two ranges. Which range does the highlighted part give?";
    return head + "what is the answer to the highlighted question?";
  }
  function renderStep() {
    var it = state.cur.step;
    if (!it || it.stepDone) {
      it = state.cur.step = nextItem();
      it.seq = seqOf(it); it.n = 0; it.res = []; it.stepDone = false;
      it.ord = it.pieces.map(function (p) { return C.shuffle(p.opts.map(function (o, i) { return i; })); });
      it.t0 = Date.now();
    }
    var k = it.seq[it.n], p = it.pieces[k], answered = it.res[it.n] !== undefined, marks = {};
    marks[k] = "";
    drill.innerHTML = focusBar("step") +
      "<div class=\"qmeta\">" + tagHtml(it) + timerHtml() + "</div>" +
      "<div class=\"stem\">" + stemHtml(it, marks) + "</div>" +
      legendHtml(it) +
      rangesHtml(it, answered ? k : k, "So far") +
      "<p class=\"prompt\">" + esc(stepPrompt(it, it.n)) + "</p>" +
      optsHtml(p.opts, it.ord[k]) +
      "<div class=\"feed\" hidden></div>" +
      dfootHtml("step", "Skip");
    runTimer(it, it.stepDone, it.ms);
    if (answered) showStepFeed(it, it.res[it.n].i);
  }
  function answerStep(i) {
    var it = state.cur.step, n = it.n, p = it.pieces[it.seq[n]], o = p.opts[i];
    if (it.res[n] !== undefined || it.stepDone) return;
    it.res[n] = { i: i, ok: !!o.ok, trap: o.ok ? null : o.trap || null };
    if (n === it.seq.length - 1) {
      it.stepDone = true;
      var ms = stopTimer(), nok = it.res.filter(function (r) { return r.ok; }).length;
      var trs = it.res.filter(function (r) { return !r.ok && r.trap; }).map(function (r) { return r.trap; });
      record({ d: "step", ok: nok === it.seq.length, n: it.seq.length, nok: nok, ms: ms, trs: trs, k: it.kind, f: it.conn, fm: it.form, r: it.real });
      it.ms = ms;
    }
    showStepFeed(it, i);
  }
  function showStepFeed(it, i) {
    var n = it.n, p = it.pieces[it.seq[n]], o = p.opts[i], last = n === it.seq.length - 1;
    markOptions(p.opts, i);
    var f = drill.querySelector(".feed"); f.hidden = false;
    var v = o.ok ? "<p class=\"verdict\">Right.</p>" : "<p class=\"verdict bad\">Not this one.</p>" + pieceWork(p);
    if (!last) {
      f.innerHTML = v + "<div class=\"actions\"><button type=\"button\" class=\"btn primary\" data-act=\"nextpart\">Next step</button></div>";
      var b = f.querySelector("[data-act=nextpart]"); if (b) b.focus({ preventScroll: true });
      return;
    }
    var nok = it.res.filter(function (r) { return r.ok; }).length;
    f.innerHTML = v +
      "<p class=\"verdict" + (nok === it.seq.length ? "" : " bad") + "\">" + nok + " of " + it.seq.length + " steps right" + (it.ms ? ", in " + secs(it.ms) + " s" : "") + ".</p>" +
      rangesHtml(it, 4, "The answers") + typeLine(it) +
      "<div class=\"actions\"><button type=\"button\" class=\"btn\" data-act=\"carry\">Fill and solve this question</button></div>";
    finishFoot("step");
  }

  /* ---------- Stage 3: Fill and solve ---------- */
  // Each row is filled by tapping a blank, then a sign, a form or keys in the tray under the rows (owner: no dropdowns;
  // the next empty blank highlights itself). A keyboard works too: < > = for a sign, digits − . / for a number.
  var FORMS3 = [
    { f: "one", html: mh("x") + " <span class=\"ph\"></span> <span class=\"ph\"></span>", name: "one side" },
    { f: "btw", html: "<span class=\"ph\"></span> <span class=\"ph\"></span> " + mh("x") + " <span class=\"ph\"></span> <span class=\"ph\"></span>", name: "between two numbers" },
    { f: "all", html: "all real numbers", name: "all real numbers" },
    { f: "except", html: mh("x ≠") + " <span class=\"ph\"></span>", name: "every number except one" },
    { f: "none", html: "no solution", name: "no solution" }
  ];
  function formOf(r) { return r.t === "lt" || r.t === "gt" ? "one" : r.t; }
  function fieldsOf(it, k) {
    var p = it.pieces[k];
    if (p.t === "ineq") return p.given ? [] : ["s", "n"];
    if (p.t === "ask") return ["n"];
    var f = it.fs[k].f;
    return ["f"].concat(f === "one" ? ["s", "n"] : f === "btw" ? ["n", "s", "s2", "n2"] : f === "except" ? ["n"] : []);
  }
  function newFill(it) {
    it.fs = it.pieces.map(function (p) {
      var v = { f: "", s: "", n: "", s2: "", n2: "" };
      if (p.t === "ineq" && p.given) { v.s = p.right.op; v.n = C.num(p.right.v).replace(/\[\[|\]\]/g, ""); }
      return v;
    });
    it.rows = it.pieces.map(function () { return null; });
    it.allOk = false; it.firstDone = false; it.shown = false; it.fillDone = false; it.recorded = false;
    it.active = blanks(it)[0] || null;
    it.t0 = Date.now();
    return it;
  }
  function blanks(it) {
    var out = [];
    it.pieces.forEach(function (p, k) { fieldsOf(it, k).forEach(function (f) { out.push({ k: k, f: f }); }); });
    return out;
  }
  function nextEmpty(it, from) {
    var all = blanks(it), i0 = 0;
    if (from) all.forEach(function (b, i) { if (b.k === from.k && b.f === from.f) i0 = i + 1; });
    for (var j = 0; j < all.length; j++) { var b = all[(i0 + j) % all.length]; if (!it.fs[b.k][b.f]) return b; }
    return null;
  }
  function isActive(it, k, f) { return !it.fillDone && it.active && it.active.k === k && it.active.f === f; }
  var LABEL = { s: "sign", s2: "second sign", n: "number", n2: "second number", f: "form" };
  function blankHtml(it, k, f) {
    var v = it.fs[k][f], on = isActive(it, k, f), lock = it.fillDone || it.allOk || (it.pieces[k].given);
    var cls = f === "f" ? "box form" + (v ? " set" : "") : f.charAt(0) === "s" ? "sign ineq" + (v ? "" : " unset") : "box num" + (it.pieces[k].ask === "all" ? " wide" : "");
    var shown = f === "f" ? (v ? FORMS3.filter(function (x) { return x.f === v; })[0].name : "choose the form") : f.charAt(0) === "s" ? (v || "?") : esc(v);
    if (f === "f" && v) shown = "change form";
    return "<button type=\"button\" class=\"" + cls + (on ? " on" : "") + "\" data-act=\"blank\" data-k=\"" + k + "\" data-f=\"" + f + "\"" +
      " aria-label=\"" + cap(LABEL[f]) + ", " + RK[k] + ": " + (v ? esc(v) : "empty") + (on ? ", selected" : "") + "\"" + (lock ? " disabled" : "") + ">" + shown + "</button>";
  }
  function txt(t) { return "<span class=\"m\">" + C.mh(t).replace(/^<span class="m">|<\/span>$/g, "") + "</span>"; }
  function rowTplHtml(it, k) {
    var p = it.pieces[k], B = function (f) { return blankHtml(it, k, f); };
    if (p.t === "ineq") return "<span class=\"side\">" + txt("x") + B("s") + B("n") + (p.given ? "<span class=\"given\">given</span>" : "") + "</span>";
    if (p.t === "ask") return "<span class=\"side\"><span class=\"rlab\">(b)</span>" + B("n") + "</span>";
    var f = it.fs[k].f, body = "";
    if (f === "one") body = txt("x") + B("s") + B("n");
    else if (f === "btw") body = B("n") + B("s") + txt("x") + B("s2") + B("n2");
    else if (f === "all") body = "<span>all real numbers</span>";
    else if (f === "except") body = txt("x ≠") + B("n");
    else if (f === "none") body = "<span>no solution</span>";
    return "<span class=\"side\">" + body + "</span><span class=\"side\">" + B("f") + "</span>";
  }
  function markHtml(ok) {
    return "<span class=\"mark\" role=\"img\" aria-label=\"" + (ok ? "Right" : "Wrong") + "\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\">" +
      (ok ? "<path d=\"M3.5 13.5 L9 19 L20.5 4.5\"/>" : "<path d=\"M5 5 L19 19 M19 5 L5 19\"/>") + "</svg></span>";
  }
  function fillRowHtml(it, k) {
    var st = it.rows[k], mark = st === "right" ? markHtml(true) : st === "wrong" || st === "empty" ? markHtml(false) : "";
    return "<div class=\"fillrow" + (st ? " " + st : "") + "\"><div class=\"frow c" + k + "\"><span class=\"sr\">" + RK[k] + "</span>" +
      "<div class=\"tpl\">" + rowTplHtml(it, k) + "</div>" + mark + "</div></div>";
  }
  var COARSE = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  function trayHtml(it) {
    if (it.fillDone || it.allOk) return "";
    var a = it.active, act = COARSE ? "Tap" : "Click";
    if (!a) return "<div class=\"tray\"><span class=\"tray-h\">" + act + " a box to change it.</span></div>";
    var p = it.pieces[a.k], keys, cls = "", tip;
    if (a.f === "f") {
      tip = act + " the form of the joined range.";
      cls = " forms";
      keys = FORMS3.map(function (x) { return ["form:" + x.f, x.html, x.name]; });
    } else if (a.f.charAt(0) === "s") {
      tip = act + " a sign for the highlighted box" + (COARSE ? "." : ", or type < or > (then = for ≤ or ≥).");
      cls = " signs";
      var between = p.t === "join" && it.fs[a.k].f === "btw";
      keys = (between ? ["<", "≤"] : ["<", "≤", ">", "≥"]).map(function (s) { return ["sign:" + s, s, s]; });
    } else {
      tip = act + " the keys to write the number" + (COARSE ? "." : ", or type it.") + (p.t === "ask" && p.ask === "all" ? "<br>Put a comma between the integers." : "");
      cls = " keys";
      keys = "7 8 9 4 5 6 1 2 3 − 0 .".split(" ").map(function (c) { return ["key:" + c, c, c === "−" ? "minus" : c === "." ? "point" : c]; });
      keys.push(["key:/", "/", "fraction bar"]);
      if (p.t === "ask" && p.ask === "all") keys.push(["key:,", ",", "comma"]);
      keys.push(["del", "⌫", "delete"], ["done", "Next", "next box"]);
    }
    return "<div class=\"tray" + cls + "\" role=\"group\" aria-label=\"" + (cls === " keys" ? "Keys" : cls === " forms" ? "Forms" : "Signs") + "\"><span class=\"tray-h\">" + tip + "</span>" +
      keys.map(function (x) {
        var wd = /^(del|done|form:all|form:none)$/.test(x[0]) || x[0].indexOf("form:") === 0 ? " wd" : "";
        return "<button type=\"button\" class=\"tl" + wd + "\" data-act=\"tray\" data-v=\"" + esc(x[0]) + "\" aria-label=\"" + esc(x[2]) + "\">" + x[1] + "</button>";
      }).join("") + "</div>";
  }
  function renderFill() {
    var it = state.cur.fill;
    if (!it) it = state.cur.fill = newFill(nextItem());
    if (!it.fs) newFill(it);
    var marks = { 0: "c0", 1: "c1", 2: "c2", 3: "c3" };
    drill.innerHTML = focusBar("fill") +
      "<div class=\"qmeta\">" + tagHtml(it) + timerHtml() + "</div>" +
      "<div class=\"stem\">" + stemHtml(it, marks) + "</div>" +
      legendHtml(it) +
      "<p class=\"prompt\">Fill in a row for each highlighted part.</p>" +
      it.pieces.map(function (p, k) { return fillRowHtml(it, k); }).join("") + trayHtml(it) +
      (it.allOk ? "" : "<div class=\"actions\"><button type=\"button\" class=\"btn primary\" data-act=\"checkfill\">Check</button><button type=\"button\" class=\"btn\" data-act=\"showfill\">Show the answers</button></div>") +
      "<div class=\"feed\" id=\"fillmsg\"" + (it.allOk ? "" : " hidden") + ">" + (it.allOk ? doneFeed(it) : "") + "</div>" +
      dfootHtml("fill", it.allOk ? "Next question" : "Skip");
    runTimer(it, it.allOk, it.ms);
    if (it.allOk) { var n = drill.querySelector("[data-act=next]"); n.classList.add("primary"); }
  }
  function doneFeed(it) { return (it.shown ? "" : "<p class=\"verdict\">All right" + (it.ms ? ", in " + secs(it.ms) + " s" : "") + ".</p>") + typeLine(it) + solutionHtml(it, it.shown) + fasterHtml(it); }
  function putTray(v) {
    var it = state.cur.fill; if (!it || it.allOk || !it.active) return;
    var a = it.active, fs = it.fs[a.k];
    if (v.indexOf("form:") === 0) {
      fs.f = v.slice(5); fs.s = fs.n = fs.s2 = fs.n2 = "";
      it.rows[a.k] = null;
      it.active = fieldsOf(it, a.k).length > 1 ? { k: a.k, f: fieldsOf(it, a.k)[1] } : nextEmpty(it, a);
    } else if (v.indexOf("sign:") === 0) {
      fs[a.f] = v.slice(5); it.rows[a.k] = null; it.active = nextEmpty(it, a);
    } else if (v.indexOf("key:") === 0) {
      var c = v.slice(4);
      if (fs[a.f].length < 14) fs[a.f] += c;
      it.rows[a.k] = null;
    } else if (v === "del") { fs[a.f] = fs[a.f].slice(0, -1); it.rows[a.k] = null; }
    else if (v === "done") { var nx = nextEmpty(it, a); if (nx) it.active = nx; else { checkFill(); return; } }
    renderFill(); focusFill();
  }
  function focusFill() {
    var t = drill.querySelector(".box.on, .sign.on") || drill.querySelector("[data-act=checkfill]");
    if (t) t.focus({ preventScroll: true });
  }
  // the range a filled join row stands for
  function rowRange(fs) {
    var a = C.parseQ(fs.n), b = C.parseQ(fs.n2);
    if (fs.f === "one") return a && fs.s ? C.ray(fs.s, a) : null;
    if (fs.f === "btw") return a && b && fs.s && fs.s2 ? { t: "btw", lo: a, loInc: fs.s === "≤", hi: b, hiInc: fs.s2 === "≤" } : null;
    if (fs.f === "except") return a ? { t: "except", v: a } : null;
    if (fs.f === "all" || fs.f === "none") return { t: fs.f };
    return null;
  }
  function askValue(p, s) {
    if (p.ask === "all") {
      var parts = s.split(",").map(function (x) { return C.parseQ(x); });
      if (!parts.length || parts.some(function (x) { return !x || !C.isInt(x); })) return null;
      return parts.map(function (x) { return x.n; }).sort(function (x, y) { return x - y; });
    }
    var v = C.parseQ(s); return v && C.isInt(v) ? v.n : (v ? C.val(v) : null);
  }
  // check one row: "right", "wrong" or "empty", and the wrong move it shows
  function checkRow(it, k) {
    var p = it.pieces[k], fs = it.fs[k];
    if (fieldsOf(it, k).some(function (f) { return !fs[f]; })) return { st: "empty" };
    if (p.t === "ineq") {
      var v = C.parseQ(fs.n); if (!v) return { st: "wrong" };
      var key = C.rayKey({ op: fs.s, v: v });
      if (key === C.rayKey(p.right)) return { st: "right" };
      var o = p.opts.filter(function (x) { return x.key === key; })[0];
      return { st: "wrong", trap: o ? o.trap : C.eq(v, p.right.v) && fs.s === C.FLIP[p.right.op] ? (p.sol.A < 0 ? "noflip" : "flip") : null };
    }
    if (p.t === "join") {
      var r = rowRange(fs); if (!r) return { st: "wrong" };
      var rk = C.rangeKey(r);
      if (rk === C.rangeKey(p.right)) return { st: "right" };
      var o2 = p.opts.filter(function (x) { return x.key === rk; })[0];
      return { st: "wrong", trap: o2 ? o2.trap : null };
    }
    var a = askValue(p, fs.n); if (a === null) return { st: "wrong" };
    var ak = C.ansKey(a);
    if (ak === C.ansKey(p.right)) return { st: "right" };
    var o3 = p.opts.filter(function (x) { return x.key === ak; })[0];
    return { st: "wrong", trap: o3 ? o3.trap : null };
  }
  function checkFill() {
    var it = state.cur.fill; if (it.allOk) return;
    var res = it.pieces.map(function (p, k) { return checkRow(it, k); });
    res.forEach(function (r, k) { it.rows[k] = r.st; });
    var complete = res.every(function (r) { return r.st !== "empty"; }), allOk = res.every(function (r) { return r.st === "right"; });
    if (complete && !it.recorded) {
      var rows = it.pieces.filter(function (p) { return !p.given; }).length, nok = res.filter(function (r, k) { return r.st === "right" && !it.pieces[k].given; }).length;
      it.recorded = true;
      record({ d: "fill", ok: allOk, n: rows, nok: nok, ms: Date.now() - it.t0, trs: res.filter(function (r) { return r.trap; }).map(function (r) { return r.trap; }), k: it.kind, f: it.conn, fm: it.form, r: it.real });
    }
    if (allOk) { it.allOk = true; it.fillDone = true; it.ms = stopTimer(); it.active = null; }
    else {
      var bad = 0; while (bad < res.length && res[bad].st === "right") bad++;
      it.active = blanks(it).filter(function (b) { return b.k === bad && !it.fs[b.k][b.f]; })[0] || blanks(it).filter(function (b) { return b.k === bad; })[0] || nextEmpty(it, null);
    }
    renderFill();
    if (allOk) { var n = drill.querySelector("[data-act=next]"); if (n) n.focus({ preventScroll: true }); drill.querySelector(".dscore").textContent = sessionLine("fill"); }
    else focusFill();
  }
  function showFill() {
    var it = state.cur.fill;
    it.pieces.forEach(function (p, k) {
      var fs = it.fs[k], r = p.right;
      if (p.t === "ineq") { fs.s = r.op; fs.n = C.dec(r.v); }
      else if (p.t === "ask") fs.n = Array.isArray(r) ? r.map(C.ns).join(", ") : C.ns(r);
      else {
        fs.f = formOf(r);
        if (r.t === "lt" || r.t === "gt") { fs.s = C.rayOp(r); fs.n = C.dec(r.v); }
        if (r.t === "btw") { fs.n = C.dec(r.lo); fs.s = r.loInc ? "≤" : "<"; fs.s2 = r.hiInc ? "≤" : "<"; fs.n2 = C.dec(r.hi); }
        if (r.t === "except") fs.n = C.dec(r.v);
      }
      if (it.rows[k] !== "right") it.rows[k] = "shown";
    });
    if (!it.recorded) {
      it.recorded = true;
      record({ d: "fill", ok: false, n: it.pieces.filter(function (p) { return !p.given; }).length, nok: 0, ms: Date.now() - it.t0, trs: [], k: it.kind, f: it.conn, fm: it.form, r: it.real });
    }
    it.shown = true; it.allOk = true; it.fillDone = true; it.ms = stopTimer(); it.active = null;
    renderFill();
    drill.querySelector(".dscore").textContent = sessionLine("fill");
  }

  /* ---------- Progress: what to practise next, then the results ---------- */
  var RECENT = 50, WEAK = 0.8;
  function pct(a, b) { return b ? Math.round(a / b * 100) + "%" : "–"; }
  function sum(list, f) { return list.reduce(function (a, e) { return a + (e[f] || 0); }, 0); }
  function practiseBtn(stage, kind, sk, trap, label, primary) {
    return "<button type=\"button\" class=\"btn" + (primary ? " primary" : "") + "\" data-act=\"practise\" data-stage=\"" + stage + "\"" +
      (kind ? " data-kind=\"" + kind + "\"" : "") + (sk ? " data-sk=\"" + sk + "\"" : "") + (trap ? " data-trap=\"" + trap + "\"" : "") + ">" + label + "</button>";
  }
  function score(d, list) {
    if (d === "one") { var ok = list.filter(function (e) { return e.ok; }).length; return { r: ok / list.length, text: ok + " of " + list.length + " right first time" }; }
    return { r: sum(list, "nok") / Math.max(1, sum(list, "n")), text: sum(list, "nok") + " of " + sum(list, "n") + (d === "step" ? " steps" : " rows") + " right first time" };
  }
  function practiseNext() {
    var recent = store.log.slice(-RECENT), counts = {}, where = {};
    recent.forEach(function (e) {
      (e.tr ? [e.tr] : []).concat(e.trs || []).forEach(function (t) {
        counts[t] = (counts[t] || 0) + 1;
        where[t] = where[t] || { one: 0, step: 0, fill: 0 }; where[t][e.d]++;
      });
    });
    var traps = Object.keys(counts).filter(function (t) { return counts[t] >= 2 && C.TRAPS[t]; }).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 2);
    var weak = [];
    ["fill", "step"].forEach(function (d) {
      C.KIND_ORDER.forEach(function (k) {
        var list = store.log.filter(function (e) { return e.d === d && e.k === k; }).slice(-10);
        if (list.length < 2) return;
        var sc = score(d, list); if (sc.r < WEAK) weak.push({ d: d, k: k, sc: sc, n: list.length });
      });
    });
    Object.keys(C.STEP_KINDS).forEach(function (sk) {
      var list = store.log.filter(function (e) { return e.d === "one" && e.sk === sk; }).slice(-10);
      if (list.length < 3) return;
      var sc = score("one", list); if (sc.r < WEAK) weak.push({ d: "one", sk: sk, sc: sc, n: list.length });
    });
    weak.sort(function (a, b) { return a.sc.r - b.sc.r; }); weak = weak.slice(0, 2);
    var items = traps.map(function (t) {
      var w = where[t], stage = ["fill", "step", "one"].reduce(function (a, d) { return w[d] > w[a] ? d : a; }, "one");
      return "<li class=\"trap\"><p><strong>" + esc(C.TRAPS[t].name) + "</strong><br><span class=\"small\">" + counts[t] + " times in your last " + Math.min(RECENT, recent.length) + " answers</span></p>" +
        "<p>" + lines(sentences(C.TRAPS[t].tip)) + "</p>" + practiseBtn(stage, null, null, t, "Practise this: " + FOCUS_N + " questions", true) + "</li>";
    }).concat(weak.map(function (x) {
      var name = x.k ? C.KINDS[x.k] : C.STEP_KINDS[x.sk];
      return "<li><p><strong>" + esc(name) + "</strong> in " + DRILL_NAME[x.d] + "<br><span class=\"small\">Your last " + x.n + " questions of this type:</span></p>" +
        "<p>" + x.sc.text + ".</p>" + practiseBtn(x.d, x.k, x.sk, null, "Practise this: " + FOCUS_N + " questions", true) + "</li>";
    }));
    return items.length ? "<ul class=\"todo\">" + items.join("") + "</ul>"
      : "<p class=\"empty\">Nothing stands out in your recent answers.<br>Keep going with Fill and solve, or try Real DSE questions.</p>";
  }
  function table(d) {
    var keys = d === "one" ? Object.keys(C.STEP_KINDS) : C.KIND_ORDER;
    var head = d === "one" ? "<th class=\"n\">Questions</th><th class=\"n\">Right first time</th><th class=\"n\">Median time</th>"
      : "<th class=\"n\">Questions</th><th class=\"n\">" + (d === "step" ? "Steps" : "Rows") + " right first time</th><th class=\"n\">All right first time</th><th class=\"n\">Median time</th>";
    var rows = keys.map(function (k) {
      var list = store.log.filter(function (e) { return e.d === d && (d === "one" ? e.sk === k : e.k === k); }), n = list.length, med = median(list.map(function (e) { return e.ms; }));
      var cells = d === "one" ? "<td class=\"n\">" + pct(list.filter(function (e) { return e.ok; }).length, n) + "</td>"
        : "<td class=\"n\">" + pct(sum(list, "nok"), sum(list, "n")) + "</td><td class=\"n\">" + pct(list.filter(function (e) { return e.ok; }).length, n) + "</td>";
      return "<tr><td>" + esc(d === "one" ? C.STEP_KINDS[k] : C.KINDS[k]) + "</td><td class=\"n\">" + n + "</td>" + cells + "<td class=\"n\">" + (n ? secs(med) + " s" : "–") + "</td>" +
        "<td class=\"act\">" + practiseBtn(d, d === "one" ? null : k, d === "one" ? k : null, null, "Practise", false) + "</td></tr>";
    }).join("");
    return "<div class=\"scroll\"><table><thead><tr><th>Type</th>" + head + "<th><span class=\"sr\">Practise</span></th></tr></thead><tbody>" + rows + "</tbody></table></div>";
  }
  function tile(name, big, subs) {
    return "<div class=\"tile\"><h3>" + name + "</h3><div class=\"big\">" + big + "</div>" + subs.map(function (s) { return "<div class=\"sub\">" + s + "</div>"; }).join("") + "</div>";
  }
  function renderProgress() {
    stopTimer();
    var log = store.log;
    if (!log.length) { drill.innerHTML = "<h2>My progress</h2><p class=\"empty\">No answers yet.<br>Start with <a href=\"#one-step\">1 One step</a>.</p>"; return; }
    function t(d) {
      var l = log.filter(function (e) { return e.d === d; });
      if (!l.length) return tile(DRILL_NAME[d], "–", ["no answers yet"]);
      var ok = l.filter(function (e) { return e.ok; }).length, med = "median " + secs(median(l.map(function (e) { return e.ms; }))) + " s" + (d === "one" ? "" : " a question");
      return d === "one" ? tile(DRILL_NAME[d], pct(ok, l.length), ["right first time, " + ok + " of " + l.length, med])
        : tile(DRILL_NAME[d], pct(sum(l, "nok"), sum(l, "n")), ["of " + (d === "step" ? "steps" : "rows") + " right first time", ok + " of " + l.length + " questions all right", med]);
    }
    drill.innerHTML = "<h2>My progress</h2>" +
      "<h3>Practise next</h3>" + practiseNext() +
      "<h3 style=\"margin-top:1.4rem\">All your answers</h3><div class=\"tiles\">" + t("one") + t("step") + t("fill") + "</div>" +
      "<h3 style=\"margin-top:1.2rem\">One step, by step</h3>" + table("one") +
      "<h3 style=\"margin-top:1.2rem\">Step by step, by type</h3>" + table("step") +
      "<h3 style=\"margin-top:1.2rem\">Fill and solve, by type</h3>" + table("fill") +
      "<p class=\"small\" style=\"margin-top:1rem\">Saved on this device only.</p>" +
      (state.confirmReset
        ? "<div class=\"confirm\" role=\"alert\"><span>Clear every saved answer on this device? This cannot be undone.</span><button type=\"button\" class=\"btn primary\" data-act=\"reset-yes\">Clear progress</button><button type=\"button\" class=\"btn\" data-act=\"reset-no\">Keep it</button></div>"
        : "<div class=\"actions\"><button type=\"button\" class=\"btn\" data-act=\"reset\">Clear my progress</button></div>");
  }

  /* ---------- Tabs, filters, keys ---------- */
  function render() {
    document.querySelectorAll("nav.tabs a").forEach(function (a) {
      if (a.getAttribute("data-tab") === state.tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    var inFocus = !!(state.focus && state.focus.tab === state.tab);
    filters.hidden = state.tab === "progress" || inFocus;
    filters.querySelectorAll("[data-for]").forEach(function (g) { g.hidden = g.getAttribute("data-for") === "one" ? state.tab !== "one" : state.tab === "one"; });
    filters.querySelectorAll("[data-src]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-src") === state.src)); });
    filters.querySelectorAll("[data-fam]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-fam") === state.fam)); });
    filters.querySelectorAll("[data-sk]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-sk") === state.sk)); });
    if (state.tab === "one") renderOne();
    else if (state.tab === "step") renderStep();
    else if (state.tab === "fill") renderFill();
    else renderProgress();
  }
  function fromHash() {
    var h = (location.hash || "").replace(/^#/, "");
    state.tab = TABS[h] || "one"; state.confirmReset = false;
    if (state.focus && state.focus.tab !== state.tab) state.focus = null;
    render();
    if (state.scrollUp) {
      state.scrollUp = false;
      var nav = document.querySelector("nav.tabs");
      if (nav.getBoundingClientRect().top < 0) nav.scrollIntoView({ block: "start" });
    }
  }
  function savePrefs() { store.prefs.src = state.src; store.prefs.fam = state.fam; store.prefs.sk = state.sk; save(); }

  filters.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.hasAttribute("data-src")) state.src = b.getAttribute("data-src");
    if (b.hasAttribute("data-fam")) state.fam = b.getAttribute("data-fam");
    if (b.hasAttribute("data-sk")) { state.sk = b.getAttribute("data-sk"); state.cur.one = null; }
    else { state.cur.step = null; state.cur.fill = null; state.realQueue = []; }
    savePrefs(); render();
  });

  drill.addEventListener("click", function (e) {
    var opt = e.target.closest(".opt");
    if (opt && !opt.disabled) {
      var i = +opt.getAttribute("data-i");
      if (state.tab === "one") answerOne(i); else if (state.tab === "step") answerStep(i);
      return;
    }
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.getAttribute("data-act");
    if (act === "next") {
      if (focusOver()) { renderFocusDone(); drill.scrollIntoView({ block: "nearest" }); return; }
      state.cur[state.tab] = null;
      render();
      drill.scrollIntoView({ block: "nearest" });
    } else if (act === "nextpart") { state.cur.step.n++; render(); }
    else if (act === "carry") {
      var src = state.cur.step, c = {}; for (var k in src) c[k] = src[k];
      state.cur.fill = newFill(c);
      location.hash = "#fill-and-solve";
    } else if (act === "blank") {
      var itb = state.cur.fill; itb.active = { k: +b.getAttribute("data-k"), f: b.getAttribute("data-f") };
      renderFill(); focusFill();
    } else if (act === "tray") putTray(b.getAttribute("data-v"));
    else if (act === "checkfill") checkFill();
    else if (act === "showfill") showFill();
    else if (act === "practise") startFocus(b.getAttribute("data-stage"), b.getAttribute("data-kind"), b.getAttribute("data-sk"), b.getAttribute("data-trap"));
    else if (act === "focus-more") { var f = state.focus; f.idx = 0; f.done = 0; f.right = 0; state.cur[state.tab] = null; render(); }
    else if (act === "focus-stop") { state.focus = null; location.hash = "#progress"; }
    else if (act === "reset") { state.confirmReset = true; renderProgress(); }
    else if (act === "reset-no") { state.confirmReset = false; renderProgress(); }
    else if (act === "reset-yes") { store.log = []; session = { one: [], step: [], fill: [] }; save(); state.confirmReset = false; renderProgress(); }
  });

  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    var tab = state.tab, fi = tab === "fill" && state.cur.fill, a = fi && !fi.allOk && fi.active;
    if (a) {
      var fs = fi.fs[a.k];
      if (a.f.charAt(0) === "s") {
        if (e.key === "<" || e.key === ">" || e.key === "≤" || e.key === "≥") { e.preventDefault(); fs[a.f] = e.key; fi.rows[a.k] = null; renderFill(); focusFill(); return; }
        if (e.key === "=" && (fs[a.f] === "<" || fs[a.f] === ">")) { e.preventDefault(); fs[a.f] = C.SWAP[fs[a.f]]; fi.rows[a.k] = null; renderFill(); focusFill(); return; }
        if ((e.key === "Tab" && !e.shiftKey || e.key === "Enter") && fs[a.f]) { e.preventDefault(); putTray("done"); return; }
        // a sign is in: the first digit or minus sign moves on to the number box and is written there
        if (fs[a.f] && /^[0-9.\-−]$/.test(e.key)) {
          var nx = nextEmpty(fi, a);
          if (nx && nx.k === a.k && nx.f.charAt(0) === "n") { e.preventDefault(); fi.active = nx; putTray("key:" + (e.key === "-" ? "−" : e.key)); return; }
        }
      } else if (a.f === "f") {
        if (/^[1-5]$/.test(e.key)) { e.preventDefault(); putTray("form:" + FORMS3[+e.key - 1].f); return; }
      } else {
        if (/^[0-9./,]$/.test(e.key)) { e.preventDefault(); putTray("key:" + e.key); return; }
        if (e.key === "-" || e.key === "−") { e.preventDefault(); putTray("key:−"); return; }
        if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); putTray("del"); return; }
        if ((e.key === "Enter" || (e.key === "Tab" && !e.shiftKey)) && tag !== "a" && tag !== "summary") { e.preventDefault(); putTray("done"); return; }
      }
    }
    if ((tab === "one" || tab === "step") && /^[1-4]$/.test(e.key)) {
      var btn = drill.querySelectorAll(".opt:not(:disabled)")[+e.key - 1];
      if (btn) { e.preventDefault(); btn.click(); }
    } else if (e.key === "Enter" && tag !== "button" && tag !== "a" && tag !== "summary") {
      var n = drill.querySelector("[data-act=nextpart]");
      if (n) { e.preventDefault(); n.click(); return; }
      n = drill.querySelector("[data-act=next]");
      var done = tab === "one" ? state.cur.one && state.cur.one.done : tab === "step" ? state.cur.step && state.cur.step.stepDone : tab === "fill" ? state.cur.fill && state.cur.fill.allOk : false;
      if (n && done) { e.preventDefault(); n.click(); }
    }
  });

  try { mathifyTree(document.querySelector(".starts")); mathifyTree(document.querySelector(".s2e")); fillExamples(); } catch (e) { if (window.console) console.error(e); }

  // a question's clock starts when the student can first see it, not while they read the universal start or watch the demo
  (function clockOnSight() {
    if (!window.IntersectionObserver || !drill) return;
    var io = new IntersectionObserver(function (en) {
      if (!en.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      var now = Date.now(), t = state.tab, it = t === "step" ? state.cur.step : t === "fill" ? state.cur.fill : null;
      if (it && !it.stepDone && !it.fillDone && !it.recorded) it.t0 = now;
      if (state.timer) state.t0 = now;
    }, { rootMargin: "0px 0px -40% 0px" });
    io.observe(drill);
  })();

  // The universal start: each topic folds open and closed from its heading (owner), remembered on this device.
  // Wide screens: the left column never gets a scroll bar of its own (owner). While it fits the window it stays in view;
  // a taller one scrolls with the page and stops at whichever end comes into view. A tapped heading never moves.
  (function topics() {
    var rail = document.querySelector(".starts"), TKEY = "ineq-topics", shut = {};
    if (!rail) return;
    try { shut = JSON.parse(window.localStorage.getItem(TKEY) || "{}") || {}; } catch (e) { shut = {}; }
    Array.prototype.forEach.call(rail.querySelectorAll("details.topic"), function (d) { if (shut[d.getAttribute("data-topic")]) d.open = false; });
    rail.addEventListener("toggle", function (e) {
      var d = e.target;
      if (!d.classList || !d.classList.contains("topic")) return;
      shut[d.getAttribute("data-topic")] = !d.open;
      try { window.localStorage.setItem(TKEY, JSON.stringify(shut)); } catch (err) { }
    }, true);
    var layout = rail.parentNode, wide = window.matchMedia ? window.matchMedia("(min-width: 1100px)") : null;
    var probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
    var on = false, free = false, T = 0, lastY = window.pageYOffset;
    function stick(t) { free = false; T = t; rail.style.position = "sticky"; rail.style.top = t + "px"; }
    function loose(r) { var n = layout.getBoundingClientRect().top; free = true; rail.style.position = "relative"; rail.style.top = Math.max(0, r - n) + "px"; }
    function onScroll() {
      var y = window.pageYOffset, dy = y - lastY;
      lastY = y;
      if (!on || !dy) return;
      var vh = probe.offsetHeight || window.innerHeight, lo = Math.min(0, vh - rail.offsetHeight), r = rail.getBoundingClientRect().top;
      if (free) {
        if (dy > 0 && r <= lo) stick(r + dy > lo ? lo : r);
        else if (dy < 0 && r >= 0) stick(0);
      } else if ((dy > 0 && T > lo) || (dy < 0 && T < 0)) {
        loose(r);
        r = rail.getBoundingClientRect().top;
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
      if (Math.max(need, keep) > layout.offsetHeight) layout.style.minHeight = Math.max(need, keep) + "px";
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", mode);
    mode();
  })();

  window.addEventListener("hashchange", fromHash);
  fromHash();

  // A link straight to a stage or to My progress opens at the Practise section (owner), except on a reload.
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
