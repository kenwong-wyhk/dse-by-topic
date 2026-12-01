/* Laws of indices trainer page. Needs js/core.js (window.IdxCore).
   Three stages: 1 One step (pick the next line of the working), 2 Step by step (every line of one question in turn),
   3 Fill and solve (write the indices after removing the brackets, each letter's index, then the answer).
   Progress lives in localStorage on this device only; every read and write is wrapped so the page works without it. */
(function () {
  "use strict";
  var C = window.IdxCore;
  var KEY = "idx-trainer-v1", MAXLOG = 3000;
  var TABS = { "one-step": "one", "step-by-step": "step", "fill-and-solve": "fill", "progress": "progress" };
  var TAB_HASH = { one: "#one-step", step: "#step-by-step", fill: "#fill-and-solve" };
  var DRILL_NAME = { one: "One step", step: "Step by step", fill: "Fill and solve" };
  var FAM_SHORT = C.KINDS;   // the names on the filter and in My progress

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
    fam: ["all", "top", "bot", "two", "none"].indexOf(store.prefs.fam) >= 0 ? store.prefs.fam : "all",
    sk: ["all", "bracket", "combine", "positive"].indexOf(store.prefs.sk) >= 0 ? store.prefs.sk : "all",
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
  // split a text into sentences, keeping maths in backticks whole (no look-behind: older iPad Safari cannot read it)
  function sentences(t) { return String(t).replace(/([.?!”])\s+(?=[A-Z“`0-9−])/g, "$1\u0000").split("\u0000"); }
  function moveHtml(move) { return move.split("<br>").map(mt).join("<br>"); }
  function trapHtml(t) { var tr = C.TRAPS[t]; return tr ? "<strong>" + esc(tr.name) + ".</strong><br>" + lines(sentences(tr.tip)) : ""; }
  function famOk(key) { return state.fam === "all" || C.real(key).family === state.fam; }
  function plain(html) { return String(html).replace(/<[^>]*>/g, ""); }

  // the static text of the page: maths between backticks
  function mathifyTree(root) {
    if (!root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = w.nextNode())) if (n.nodeValue.indexOf("`") >= 0) nodes.push(n);
    nodes.forEach(function (node) {
      var tpl = document.createElement("template"); tpl.innerHTML = mt(node.nodeValue);
      node.parentNode.replaceChild(tpl.content, node);
    });
  }

  /* ---------- Worked solutions, shared by the cards and the stages ---------- */
  // rows: [left, "=", right, note] lines of the working, and { how } lines that say what the next lines do
  function eqsHtml(rows, lastHl) {
    var lastI = -1;
    rows.forEach(function (r, i) { if (!r.how) lastI = i; });
    return "<div class=\"ieqs\">" + rows.map(function (r, i) {
      if (r.how) return "<span class=\"how\">" + mt(r.how) + "</span>";
      var last = lastHl && i === lastI ? " last" : "";
      return "<span class=\"l\">" + mh(r[0]) + "</span><span>" + mh(r[1]) + "</span><span class=\"r" + last + "\">" + mh(r[2]) + "</span><span class=\"nt" + (r.now ? " now" : "") + "\">" + mt(r[3] || "") + "</span>";
    }).join("") + "</div>";
  }
  // a chain of lines as rows: the question on the left of the first =, each later line under it
  function chainRows(lines) {
    if (lines.length === 1) return [[lines[0], "", "", ""]];
    return lines.slice(1).map(function (l, i) { return [i ? "" : lines[0], "=", l, ""]; });
  }
  function blocksHtml(blocks) {
    return blocks.map(function (b) {
      if (b.part) return "<p class=\"wpart\">" + b.part + "</p>";
      if (b.how) return "<p class=\"how\">" + mt(b.how) + "</p>";
      if (b.eqs) return eqsHtml(b.eqs);
      if (b.p) return "<p>" + lines(b.p) + "</p>";
      return "";
    }).join("");
  }
  // the worked examples on the cards, built from the real questions so they always match the drills
  function fillExamples() {
    document.querySelectorAll("[data-wx]").forEach(function (box) {
      var it = C.real(box.getAttribute("data-wx"));
      box.innerHTML = "<div class=\"wq\"><p class=\"wlab\">Question</p><div class=\"stem\">" + it.stem + "</div></div><p class=\"wlab\">Solution</p>" + blocksHtml(it.solution);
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
  // a real question is cached in core: give each stage its own copy to add its state to
  function copyItem(it) { var c = {}; for (var k in it) c[k] = it[k]; return c; }
  function nextItem() {
    var f = state.focus;
    if (f && f.tab === state.tab && f.forms.length) { f.idx++; return focusItem(f); }
    var real = state.src === "real" || (state.src === "both" && Math.random() < 0.4);
    return real ? nextReal() : nextTwin();
  }

  /* ---------- Practice sets started from My progress ---------- */
  var FOCUS_N = 5;
  // "Leaving a negative index in the answer" is never a choice: it is practised on questions that end with a negative index
  function stepHasTrap(st, t) { return t === "notmoved" ? st.kind === "positive" : st.opts.some(function (o) { return !o.ok && o.trap === t; }); }
  function hasTrap(it, t) { return it.steps.some(function (st) { return stepHasTrap(st, t); }); }
  var trapForms = {};
  function formsWithTrap(t) {
    if (!trapForms[t]) trapForms[t] = C.formKeys.filter(function (k) {
      if (hasTrap(C.real(k), t)) return true;
      for (var i = 0; i < 3; i++) if (hasTrap(C.twin(k), t)) return true;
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
    var q = C.oneStep(sk, C.pick(C.formKeys));
    if (f && f.tab === "one" && f.trap) for (var n = 0; n < 40 && !stepHasTrap(q.step, f.trap); n++) q = C.oneStep(sk, C.pick(C.formKeys));
    return q;
  }
  function startFocus(tab, kind, sk, trap) {
    var forms = tab === "one" ? [] : kind ? C.formKeys.filter(function (k) { return C.real(k).family === kind; }) : formsWithTrap(trap);
    if (tab !== "one" && !forms.length) tab = "one";
    var label = kind ? FAM_SHORT[kind] + " (" + DRILL_NAME[tab] + ")" : sk ? C.STEP_KINDS[sk] + " (" + DRILL_NAME.one + ")" : C.TRAPS[trap].name;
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
  // each sentence on its own line, and the universal start on a line of its own so it never breaks (owner)
  function typeLine(item) {
    return "<p class=\"startline\"><strong>Type:</strong> " + esc(C.KINDS[item.family]) + ".<br><strong>Universal start:</strong><br>" + mt(item.start) + "</p>";
  }
  function answersHtml(item, title) {
    return "<div class=\"answers\"><p class=\"setup-h\">" + title + "</p><p>" + mt(item.answerText) + "</p></div>";
  }
  // the optional faster route, shown only when the question has one
  function fasterHtml(item) {
    if (!item.faster.length) return "";
    return "<details class=\"more\"><summary>Show a faster route (optional)</summary><div class=\"body\">" +
      item.faster.map(function (t) { return "<p>" + lines(sentences(t)) + "</p>"; }).join("") +
      "<p class=\"small\">Not every question allows a faster route.<br>The universal start always works.</p></div></details>";
  }
  // checking the answer on the calculator: not a faster route (owner), so it has its own button
  function checkHtml(item) {
    if (!item.check) return "";
    return "<details class=\"more\"><summary>Check your answer on the calculator</summary><div class=\"body\"><p>" + lines(sentences(item.check)) + "</p></div></details>";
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
  // the four choices are four plain boxes, with no A–D or 1–4 labels (owner, 2026-11-29);
  // two columns when every choice is a short line, one column otherwise
  function optsHtml(opts, order) {
    var short = opts.every(function (o) { return plain(o.html).length <= 20; });
    return "<div class=\"opts" + (short ? " short" : "") + "\">" + order.map(function (o, i) {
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
  // what a wrong pick shows (owner: no tip, just the move and the working that gives the right line)
  function stepWork(st) {
    var move = "<p class=\"startline\">" + moveHtml(st.move) + "</p>";
    var ls = [C.lineStr(st.from)].concat(st.kind === "combine" ? [st.workStr] : []).concat([C.lineStr(st.to)]);
    return move + eqsHtml(chainRows(ls), true);
  }

  /* ---------- Stage 1: One step ---------- */
  function renderOne() {
    var q = state.cur.one;
    if (!q || q.done) { q = state.cur.one = nextOne(); q.order = C.shuffle([0, 1, 2, 3]); q.done = false; }
    drill.innerHTML = focusBar("one") +
      "<div class=\"qmeta\">" + tagHtml(q.src) + timerHtml() + "</div>" +
      "<p class=\"sentence\">" + q.show + "</p>" +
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
    f.innerHTML = o.ok ? "<p class=\"verdict\">Right, in " + secs(ms) + " s.</p>" : "<p class=\"verdict bad\">Not this one.</p>" + stepWork(q.step);
    finishFoot("one");
  }

  /* ---------- Stage 2: Step by step ---------- */
  function soFar(it, upto) {
    var ls = [C.lineStr(it.q)];
    it.steps.forEach(function (st, i) { if (i < upto) ls.push(C.lineStr(st.to)); });
    return "<div class=\"sofar\"><p class=\"setup-h\">So far</p>" + eqsHtml(chainRows(ls), upto > 0) + "</div>";
  }
  function stepPrompt(it, n) {
    var st = it.steps[n], head = "Step " + (n + 1) + " of " + it.steps.length + ": ";
    return head + "what is the next line?";
  }
  function renderStep() {
    var it = state.cur.step;
    if (!it || it.stepDone) {
      it = state.cur.step = nextItem();
      it.n = 0; it.res = []; it.stepDone = false;
      it.ord = it.steps.map(function (st) { return C.shuffle(st.opts.map(function (o, i) { return i; })); });
      it.t0 = Date.now();
    }
    var st = it.steps[it.n], answered = it.res[it.n] !== undefined;
    drill.innerHTML = focusBar("step") +
      "<div class=\"qmeta\">" + tagHtml(it) + timerHtml() + "</div>" +
      "<div class=\"stem\">" + it.stem + "</div>" +
      soFar(it, it.n) +
      "<p class=\"prompt\">" + mt(stepPrompt(it, it.n)) + "</p>" +
      optsHtml(st.opts, it.ord[it.n]) +
      "<div class=\"feed\" hidden></div>" +
      dfootHtml("step", "Skip");
    runTimer(it, it.stepDone, it.ms);
    if (answered) showStepFeed(it, it.res[it.n].i);
  }
  function answerStep(i) {
    var it = state.cur.step, n = it.n, o = it.steps[n].opts[i];
    if (it.res[n] !== undefined || it.stepDone) return;
    it.res[n] = { i: i, ok: !!o.ok, trap: o.ok ? null : o.trap || null };
    if (n === it.steps.length - 1) {
      it.stepDone = true;
      var ms = stopTimer(), nok = it.res.filter(function (r) { return r.ok; }).length;
      var trs = it.res.filter(function (r) { return !r.ok && r.trap; }).map(function (r) { return r.trap; });
      record({ d: "step", ok: nok === it.steps.length, n: it.steps.length, nok: nok, ms: ms, trs: trs, k: it.family, fm: it.form, r: it.real });
      it.ms = ms;
    }
    showStepFeed(it, i);
  }
  function showStepFeed(it, i) {
    var n = it.n, st = it.steps[n], o = st.opts[i], last = n === it.steps.length - 1;
    markOptions(st.opts, i);
    var f = drill.querySelector(".feed"); f.hidden = false;
    var v = o.ok ? "<p class=\"verdict\">Right.</p>" : "<p class=\"verdict bad\">Not this one.</p>" + stepWork(st);
    if (!last) {
      f.innerHTML = v + "<div class=\"actions\"><button type=\"button\" class=\"btn primary\" data-act=\"nextpart\">Next step</button></div>";
      var b = f.querySelector("[data-act=nextpart]"); if (b) b.focus({ preventScroll: true });
      return;
    }
    var nok = it.res.filter(function (r) { return r.ok; }).length;
    f.innerHTML = v +
      "<p class=\"verdict" + (nok === it.steps.length ? "" : " bad") + "\">" + nok + " of " + it.steps.length + " steps right" + (it.ms ? ", in " + secs(it.ms) + " s" : "") + ".</p>" +
      answersHtml(it, "The answer") + typeLine(it) + checkHtml(it) + fasterHtml(it) +
      "<div class=\"actions\"><button type=\"button\" class=\"btn\" data-act=\"carry\">Fill and solve this question</button></div>";
    finishFoot("step");
  }

  /* ---------- Stage 3: Fill and solve ---------- */
  // Each box is filled by tapping it, then the keys in the tray under the rows (owner: no dropdowns; the next empty box
  // highlights itself). A keyboard works too: digits and - for an index; letters, digits and - for the answer, / to the bottom.
  function fieldsOf(it, k) { return it.rows[k].fields; }
  function isIdx(f) { return f !== "t" && f !== "b"; }
  function phOf(f) { return f === "t" ? "top" : f === "b" ? "bottom" : "index"; }
  function newFill(it) {
    it.fs = it.rows.map(function () { return {}; });
    it.rst = it.rows.map(function () { return null; });
    it.allOk = false; it.shown = false; it.fillDone = false; it.recorded = false;
    it.active = { k: 0, f: fieldsOf(it, 0)[0] };
    it.t0 = Date.now();
    return it;
  }
  function blanks(it) {
    var out = [];
    it.rows.forEach(function (r, k) { fieldsOf(it, k).forEach(function (f) { out.push({ k: k, f: f }); }); });
    return out;
  }
  // the next empty box; the bottom of the answer may stay empty, so it is visited only straight after its top
  function nextEmpty(it, from) {
    var all = blanks(it), i0 = 0;
    if (from) all.forEach(function (b, i) { if (b.k === from.k && b.f === from.f) i0 = i + 1; });
    for (var j = 0; j < all.length; j++) {
      var b = all[(i0 + j) % all.length];
      if (b.f === "b" && !(j === 0 && from && from.k === b.k && from.f === "t")) continue;
      if (!it.fs[b.k][b.f]) return b;
    }
    return null;
  }
  function isActive(it, k, f) { return !it.fillDone && it.active && it.active.k === k && it.active.f === f; }
  function idxLabel(it, k, f) {
    var tpl = it.rows[k].tpl, found = null;
    if (tpl) (tpl.t === "frac" ? tpl.top.concat(tpl.bot) : tpl.items).forEach(function (p) { if (p.f === f) found = p.x; });
    return found ? "index of " + found : phOf(f);
  }
  function blankHtml(it, k, f) {
    var v = it.fs[k][f] || "", on = isActive(it, k, f), lock = it.fillDone || it.allOk, idx = isIdx(f);
    var shown = v ? mh(idx ? v.replace(/-/g, "−") : C.typedMath(v)) : idx ? "" : "<span class=\"ph0\">" + phOf(f) + "</span>";
    return "<button type=\"button\" class=\"box " + (idx ? "ix" : "ex") + (on ? " on" : "") + "\" data-act=\"blank\" data-k=\"" + k + "\" data-f=\"" + f + "\"" +
      " aria-label=\"" + esc(plain(mt(it.rows[k].label))) + ", " + esc(idxLabel(it, k, f)) + ": " + (v ? esc(v) : "empty") + (on ? ", selected" : "") + "\"" + (lock ? " disabled" : "") + ">" + shown + "</button>";
  }
  // a letter with its index box raised beside it, like a written index
  function partsHtml(it, k, parts) {
    return parts.map(function (p) {
      if (p.f) return "<span class=\"pw\"><span class=\"m\"><i>" + esc(p.x) + "</i></span>" + blankHtml(it, k, p.f) + "</span>";
      return "<span class=\"pm\">" + mh(p.m) + "</span>";
    }).join("");
  }
  function rowTplHtml(it, k) {
    var r = it.rows[k], B = function (f) { return blankHtml(it, k, f); };
    if (r.t === "ans") return "<span class=\"side\"><span class=\"fbox\">" + B("t") + "<span class=\"bar\"></span>" + B("b") + "</span></span>";
    var tpl = r.tpl;
    if (tpl.t === "frac") return "<span class=\"side\"><span class=\"ifr\"><span class=\"ifn\">" + partsHtml(it, k, tpl.top) + "</span><span class=\"ifd\">" + partsHtml(it, k, tpl.bot) + "</span></span></span>";
    return "<span class=\"side iprod\">" + partsHtml(it, k, tpl.items) + "</span>";
  }
  function markHtml(ok) {
    return "<span class=\"mark\" role=\"img\" aria-label=\"" + (ok ? "Right" : "Wrong") + "\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\">" +
      (ok ? "<path d=\"M3.5 13.5 L9 19 L20.5 4.5\"/>" : "<path d=\"M5 5 L19 19 M19 5 L5 19\"/>") + "</svg></span>";
  }
  function fillRowHtml(it, k) {
    var st = it.rst[k], mark = st === "right" ? markHtml(true) : st === "wrong" || st === "empty" ? markHtml(false) : "";
    return "<div class=\"fillrow" + (st ? " " + st : "") + "\" data-row=\"" + it.rows[k].t + "\"><div class=\"frow\"><span class=\"rlab\">" + mt(it.rows[k].label) + "</span>" +
      "<div class=\"tpl\">" + rowTplHtml(it, k) + "</div>" + mark + "</div></div>";
  }
  var COARSE = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  function keyBtn(v, label, aria, cls) {
    return "<button type=\"button\" class=\"tl" + (cls ? " " + cls : "") + "\" data-act=\"tray\" data-v=\"" + esc(v) + "\" aria-label=\"" + esc(aria) + "\">" + label + "</button>";
  }
  function trayHtml(it) {
    if (it.fillDone || it.allOk) return "";
    var a = it.active, act = COARSE ? "Tap" : "Click";
    if (!a) return "<div class=\"tray\"><span class=\"tray-h\">" + act + " a box to change it.</span></div>";
    var del = keyBtn("del", "⌫", "delete", "wd"), done = keyBtn("done", "Next", "next box", "wd"), tip, rowsK;
    var digits = "1 2 3 4 5 6 7 8 9 0".split(" ").map(function (c) { return keyBtn("key:" + c, c, c); }).join("");
    if (isIdx(a.f)) {
      tip = act + " the keys to write the index of " + mh(idxLabel(it, a.k, a.f).replace("index of ", "")) + (COARSE ? "." : ", or type it.");
      rowsK = [digits, keyBtn("key:−", "−", "minus") + del + done];
    } else {
      tip = act + " a letter, then its index" + (COARSE ? "." : ", or type them.") + "<br>" + mt("`y` then `7` gives `y^7`.") +
        (!COARSE && it.letters.indexOf("α") >= 0 ? "<br>Type a for α, b for β." : "") +
        (a.f === "b" ? "<br>Leave the bottom empty if there is no denominator." : "");
      rowsK = [it.letters.map(function (L) { return keyBtn("key:" + L, esc(L), L, "lt"); }).join(""), digits, keyBtn("key:−", "−", "minus") + del + done];
    }
    return "<div class=\"tray keys\" role=\"group\" aria-label=\"Keys\"><span class=\"tray-h\">" + tip + "</span>" +
      rowsK.map(function (r) { return "<div class=\"krow\">" + r + "</div>"; }).join("") + "</div>";
  }
  function renderFill() {
    var it = state.cur.fill;
    if (!it) it = state.cur.fill = newFill(nextItem());
    if (!it.fs) newFill(it);
    drill.innerHTML = focusBar("fill") +
      "<div class=\"qmeta\">" + tagHtml(it) + timerHtml() + "</div>" +
      "<div class=\"stem\">" + it.stem + "</div>" +
      "<p class=\"prompt\">Fill in these lines of the working.</p>" +
      it.rows.map(function (r, k) { return fillRowHtml(it, k); }).join("") + trayHtml(it) +
      (it.allOk ? "" : "<div class=\"actions\"><button type=\"button\" class=\"btn primary\" data-act=\"checkfill\">Check</button><button type=\"button\" class=\"btn\" data-act=\"showfill\">Show the answers</button></div>") +
      "<div class=\"feed\" id=\"fillmsg\"" + (it.allOk ? "" : " hidden") + ">" + (it.allOk ? doneFeed(it) : "") + "</div>" +
      dfootHtml("fill", it.allOk ? "Next question" : "Skip");
    runTimer(it, it.allOk, it.ms);
    if (it.allOk) { var n = drill.querySelector("[data-act=next]"); n.classList.add("primary"); }
  }
  function doneFeed(it) { return (it.shown ? "" : "<p class=\"verdict\">All correct" + (it.ms ? ", in " + secs(it.ms) + " s" : "") + ".</p>") + typeLine(it) + solutionHtml(it, it.shown) + checkHtml(it) + fasterHtml(it); }
  function putTray(v) {
    var it = state.cur.fill; if (!it || it.allOk || !it.active) return;
    var a = it.active, fs = it.fs[a.k];
    if (v.indexOf("key:") === 0) {
      var cur = fs[a.f] || "";
      if (cur.length < (isIdx(a.f) ? 3 : 14)) fs[a.f] = cur + v.slice(4);
      it.rst[a.k] = null;
    } else if (v === "del") { fs[a.f] = (fs[a.f] || "").slice(0, -1); it.rst[a.k] = null; }
    else if (v === "done") {
      var nx = nextEmpty(it, a);
      if (nx && !(nx.k === a.k && nx.f === a.f)) it.active = nx; else { checkFill(); return; }
    }
    renderFill(); focusFill();
  }
  function moveTo(k, f) { var it = state.cur.fill; it.active = { k: k, f: f }; renderFill(); focusFill(); }
  function focusFill() {
    var t = drill.querySelector(".box.on") || drill.querySelector("[data-act=checkfill]");
    if (t) t.focus({ preventScroll: true });
  }
  function checkFill() {
    var it = state.cur.fill; if (it.allOk) return;
    var res = it.rows.map(function (r, k) { return C.checkRow(it, r.t, it.fs[k]); });
    res.forEach(function (r, k) { it.rst[k] = r.st; });
    var complete = res.every(function (r) { return r.st !== "empty"; }), allOk = res.every(function (r) { return r.st === "right"; });
    if (complete && !it.recorded) {
      it.recorded = true;
      record({ d: "fill", ok: allOk, n: res.length, nok: res.filter(function (r) { return r.st === "right"; }).length, ms: Date.now() - it.t0,
        trs: res.filter(function (r) { return r.trap; }).map(function (r) { return r.trap; }), k: it.family, fm: it.form, r: it.real });
    }
    if (allOk) { it.allOk = true; it.fillDone = true; it.ms = stopTimer(); it.active = null; }
    else {
      var bad = 0; while (bad < res.length && res[bad].st === "right") bad++;
      var f0 = fieldsOf(it, bad).filter(function (f) { return !it.fs[bad][f] && f !== "b"; })[0] || fieldsOf(it, bad)[0];
      it.active = { k: bad, f: f0 };
    }
    renderFill();
    if (allOk) { var n = drill.querySelector("[data-act=next]"); if (n) n.focus({ preventScroll: true }); drill.querySelector(".dscore").textContent = sessionLine("fill"); }
    else focusFill();
  }
  function showFill() {
    var it = state.cur.fill;
    it.rows.forEach(function (r, k) {
      var a = C.rowAnswer(it, r.t), fs = it.fs[k];
      for (var f in a) fs[f] = a[f];
      if (it.rst[k] !== "right") it.rst[k] = "shown";
    });
    if (!it.recorded) {
      it.recorded = true;
      record({ d: "fill", ok: false, n: it.rows.length, nok: 0, ms: Date.now() - it.t0, trs: [], k: it.family, fm: it.form, r: it.real });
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
      var name = x.k ? FAM_SHORT[x.k] : C.STEP_KINDS[x.sk];
      return "<li><p><strong>" + esc(name) + "</strong><br><span class=\"small\">" + DRILL_NAME[x.d] + ", your last " + x.n + " questions of this type:</span></p>" +
        "<p>" + x.sc.text + ".</p>" + practiseBtn(x.d, x.k, x.sk, null, "Practise this: " + FOCUS_N + " questions", true) + "</li>";
    }));
    return items.length ? "<ul class=\"todo\">" + items.join("") + "</ul>"
      : "<p class=\"empty\">No weak spots in your recent answers.<br>Keep going with Fill and solve, or try Real DSE questions.</p>";
  }
  function table(d) {
    var keys = d === "one" ? Object.keys(C.STEP_KINDS) : C.KIND_ORDER;
    var head = d === "one" ? "<th class=\"n\">Questions</th><th class=\"n\">Right first time</th><th class=\"n\">Median time</th>"
      : "<th class=\"n\">Questions</th><th class=\"n\">" + (d === "step" ? "Steps" : "Rows") + " right first time</th><th class=\"n\">All right first time</th><th class=\"n\">Median time</th>";
    var rows = keys.map(function (k) {
      var list = store.log.filter(function (e) { return e.d === d && (d === "one" ? e.sk === k : e.k === k); }), n = list.length, med = median(list.map(function (e) { return e.ms; }));
      var cells = d === "one" ? "<td class=\"n\">" + pct(list.filter(function (e) { return e.ok; }).length, n) + "</td>"
        : "<td class=\"n\">" + pct(sum(list, "nok"), sum(list, "n")) + "</td><td class=\"n\">" + pct(list.filter(function (e) { return e.ok; }).length, n) + "</td>";
      return "<tr><td>" + esc(d === "one" ? C.STEP_KINDS[k] : FAM_SHORT[k]) + "</td><td class=\"n\">" + n + "</td>" + cells + "<td class=\"n\">" + (n ? secs(med) + " s" : "–") + "</td>" +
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
      var ok = l.filter(function (e) { return e.ok; }).length, med = "median " + secs(median(l.map(function (e) { return e.ms; }))) + " s" + (d === "one" ? "" : " per question");
      return d === "one" ? tile(DRILL_NAME[d], pct(ok, l.length), ["right first time, " + ok + " of " + l.length, med])
        : tile(DRILL_NAME[d], pct(sum(l, "nok"), sum(l, "n")), ["of " + (d === "step" ? "steps" : "rows") + " right first time", ok + " of " + l.length + " questions all right", med]);
    }
    drill.innerHTML = "<h2>My progress</h2>" +
      "<h3>Practise next</h3>" + practiseNext() +
      "<h3 style=\"margin-top:1.4rem\">All your answers</h3><div class=\"tiles\">" + t("one") + t("step") + t("fill") + "</div>" +
      "<h3 style=\"margin-top:1.2rem\">One step, by skill</h3>" + table("one") +
      "<h3 style=\"margin-top:1.2rem\">Step by step, by type</h3>" + table("step") +
      "<h3 style=\"margin-top:1.2rem\">Fill and solve, by type</h3>" + table("fill") +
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
    } else if (act === "blank") { moveTo(+b.getAttribute("data-k"), b.getAttribute("data-f")); }
    else if (act === "tray") putTray(b.getAttribute("data-v"));
    else if (act === "checkfill") checkFill();
    else if (act === "showfill") showFill();
    else if (act === "practise") startFocus(b.getAttribute("data-stage"), b.getAttribute("data-kind"), b.getAttribute("data-sk"), b.getAttribute("data-trap"));
    else if (act === "focus-more") { var f = state.focus; f.idx = 0; f.done = 0; f.right = 0; state.cur[state.tab] = null; render(); }
    else if (act === "focus-stop") { state.focus = null; location.hash = "#progress"; }
    else if (act === "reset") { state.confirmReset = true; renderProgress(); }
    else if (act === "reset-no") { state.confirmReset = false; renderProgress(); }
    else if (act === "reset-yes") { store.log = []; session = { one: [], step: [], fill: [] }; save(); state.confirmReset = false; renderProgress(); }
  });

  // a typed letter is the question's letter with that name (a and b stand for α and β)
  function letterFor(it, ch) {
    if (it.letters.indexOf(ch) >= 0) return ch;
    var lo = ch.toLowerCase();
    if (it.letters.indexOf(lo) >= 0) return lo;
    var greek = { a: "α", b: "β" }[lo];
    return greek && it.letters.indexOf(greek) >= 0 ? greek : null;
  }
  function fillKey(e, fi, a, tag) {
    var k = e.key;
    function put(v) { e.preventDefault(); putTray(v); return true; }
    if (k === "Backspace" || k === "Delete") return put("del");
    if ((k === "Enter" || (k === "Tab" && !e.shiftKey)) && tag !== "a" && tag !== "summary") return put("done");
    if (/^[0-9]$/.test(k)) return put("key:" + k);
    if (k === "-" || k === "−") return put("key:−");
    if (isIdx(a.f)) return false;
    if (k === "^") { e.preventDefault(); return true; }
    if (k === "/" && a.f === "t") { e.preventDefault(); moveTo(a.k, "b"); return true; }
    if (k.length === 1 && /[a-zA-Zα-ω]/.test(k)) { var L = letterFor(fi, k); if (L) return put("key:" + L); e.preventDefault(); return true; }
    return false;
  }
  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    var tab = state.tab, fi = tab === "fill" && state.cur.fill, a = fi && !fi.allOk && fi.active;
    if (a && fillKey(e, fi, a, tag)) return;
    if (e.key === "Enter" && tag !== "button" && tag !== "a" && tag !== "summary") {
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
    var rail = document.querySelector(".starts"), TKEY = "idx-topics", shut = {};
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
