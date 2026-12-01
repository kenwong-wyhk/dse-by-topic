/* Factorization trainer page. Needs js/core.js (window.FactCore).
   Three stages: 1 First move (one line, pick the next move), 2 Step by step (a whole question, one line at a time),
   3 Write it out (type each part's answer, and in the last part the other terms with the bracket first).
   Progress lives in localStorage on this device only; every read and write is wrapped so the page works without it. */
(function () {
  "use strict";
  var C = window.FactCore;
  var KEY = "fact-trainer-v1", MAXLOG = 3000;
  var TABS = { "first-move": "one", "step-by-step": "step", "write-it-out": "fill", "progress": "progress" };
  var TAB_HASH = { one: "#first-move", step: "#step-by-step", fill: "#write-it-out" };
  var DRILL_NAME = { one: "First move", step: "Step by step", fill: "Write it out" };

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
  var SKS = ["all"].concat(Object.keys(C.STEP_KINDS));
  var state = {
    tab: "one",
    src: ["twin", "real", "both"].indexOf(store.prefs.src) >= 0 ? store.prefs.src : "both",
    sk: SKS.indexOf(store.prefs.sk) >= 0 ? store.prefs.sk : "all",
    cur: { one: null, step: null, fill: null },
    lastForm: null, lastReal: null, realQueue: [],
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
  // split a text into sentences, keeping maths in backticks whole (a full stop inside maths never splits)
  function sentences(t) {
    var maths = [];
    var masked = String(t).replace(/`[^`]*`/g, function (m) { maths.push(m); return "`" + (maths.length - 1) + "`"; });
    return masked.split(/(?<=[.?!])\s+(?=[A-Z`“0-9−(])|(?<=`)\s+(?=[A-Z])/).map(function (x) {
      return x.replace(/`(\d+)`/g, function (_, i) { return maths[+i]; }).trim();
    }).filter(Boolean);
  }
  function sl(arr) { return lines([].concat.apply([], arr.map(sentences))); }   // every sentence of a list on its own line
  function trapHtml(t) { var tr = C.TRAPS[t]; return tr ? "<strong>" + esc(tr.name) + ".</strong><br>" + lines(sentences(tr.tip)) : ""; }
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

  /* ---------- Working: the expression, then one "= line" per step ---------- */
  // rows: [[maths, note]]; the first row is the expression itself
  function workHtml(rows, lastHl) {
    if (rows.length === 1) return "<div class=\"wk\"><span class=\"l" + (lastHl ? " last" : "") + "\">" + mh(rows[0][0]) + "</span><span></span><span></span></div>";
    return "<div class=\"wk\">" + rows.slice(1).map(function (r, i) {
      var last = lastHl && i === rows.length - 2 ? " last" : "";
      return "<span class=\"l\">" + (i ? "" : mh(rows[0][0])) + "</span><span class=\"e\">" + mh("=") + "</span>" +
        "<span class=\"r\"><span class=\"rl" + last + "\">" + mh(r[0]) + "</span>" + (r[1] ? "<span class=\"nt\">" + esc(r[1]) + "</span>" : "") + "</span>";
    }).join("") + "</div>";
  }
  function blocksHtml(blocks, only) {
    return blocks.filter(function (b) { return only === undefined || b.pi === only; }).map(function (b) {
      if (b.part) return only === undefined ? "<p class=\"wpart\">" + b.part + "</p>" : "";
      if (b.how) return "<p class=\"how\">" + sl(b.how) + "</p>";
      if (b.work) return workHtml(b.work);
      if (b.p) return "<p>" + sl(b.p) + "</p>";
      return "";
    }).join("");
  }
  // the worked examples under the universal start, built from the real questions so they always match the drills
  function fillExamples() {
    document.querySelectorAll("[data-wx]").forEach(function (box) {
      var it = C.real(box.getAttribute("data-wx")), only = box.getAttribute("data-only"), q, sol;
      if (only !== null) {
        var pt = it.parts[+only];
        q = "Factorize " + mh(pt.q.s) + ".";
        sol = blocksHtml(it.solution, +only);
      } else { q = it.stem; sol = blocksHtml(it.solution); }
      box.innerHTML = "<div class=\"wq\"><p class=\"wlab\">Question</p><div class=\"stem\">" + q + "</div></div><p class=\"wlab\">Solution</p>" + sol;
    });
  }

  /* ---------- Choosing a question ---------- */
  function nextReal() {
    if (!state.realQueue.length) {
      state.realQueue = C.shuffle(C.REAL_ORDER.slice());
      if (state.realQueue.length > 1 && state.realQueue[0] === state.lastReal) state.realQueue.push(state.realQueue.shift());
    }
    var k = state.realQueue.shift(); state.lastReal = k;
    return copyItem(C.real(k));
  }
  function nextTwin() {
    var all = C.formKeys, keys2 = all.filter(function (k) { return k !== state.lastForm; });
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
  function hasTrap(it, t) { return it.steps.some(function (st) { return st.opts.some(function (o) { return !o.ok && o.trap === t; }); }); }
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
  function canTrap(q, t) { return C.MOVES.some(function (m) { return m[0] !== q.right && C.decideTrap(q.right, m[0], q.kind) === t; }); }
  function nextOne() {
    var f = state.focus, sk = state.sk === "all" ? null : state.sk;
    if (f && f.tab === "one") { f.idx++; sk = f.sk || null; }
    var q = C.oneStep(sk);
    if (f && f.tab === "one" && f.trap) for (var n = 0; n < 300 && !canTrap(q, f.trap); n++) q = C.oneStep(sk);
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
    return "<p class=\"startline\">Type: " + esc(item.kindName) + ".<br><strong>The universal start</strong><br>" + lines(item.start) + "</p>";
  }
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
  function markOptions(chosen, okOf) {
    drill.querySelectorAll(".opt").forEach(function (b) {
      var i = b.getAttribute("data-i"); b.disabled = true;
      if (okOf(i)) b.classList.add("right");
      if (i === chosen && !okOf(i)) b.classList.add("wrong");
    });
  }
  function ctxHtml(ctx) { return ctx && ctx.length ? "<p class=\"legend\">" + lines(ctx) + "</p>" : ""; }

  /* ---------- Stage 1: First move ---------- */
  // the choices are plain boxes, with no A–D or 1–4 labels (owner, 2026-11-29)
  function renderOne() {
    var q = state.cur.one;
    if (!q || q.done) { q = state.cur.one = nextOne(); q.done = false; }
    drill.innerHTML = focusBar("one") +
      "<div class=\"qmeta\">" + tagHtml(q.src) + timerHtml() + "</div>" +
      ctxHtml(q.ctx) +
      "<p class=\"sentence\">" + (q.part ? "<span class=\"plab\">" + C.PARTS[q.part] + "</span> " : "") + mh(q.line.s) + "</p>" +
      "<p class=\"prompt\">" + esc(q.prompt) + "</p>" +
      "<div class=\"opts moves\">" + C.MOVES.map(function (m, i) {
        return "<button type=\"button\" class=\"opt\" data-i=\"" + m[0] + "\"><span>" + esc(m[1]) + "</span></button>";
      }).join("") + "</div>" +
      "<div class=\"feed\" hidden></div>" +
      dfootHtml("one", "Skip");
    startTimer(0);
  }
  function moveName(k) { return C.MOVES.filter(function (m) { return m[0] === k; })[0][1]; }
  function answerOne(i) {
    var q = state.cur.one; if (q.done) return;
    q.done = true; var ms = stopTimer(), ok = i === q.right;
    record({ d: "one", ok: ok, ms: ms, tr: ok ? null : C.decideTrap(q.right, i, q.kind), sk: q.kind });
    markOptions(i, function (x) { return x === q.right; });
    var f = drill.querySelector(".feed"); f.hidden = false;
    var then = q.step
      ? "<p class=\"rule\">" + sl(C.stepHow(q.src, q.step)) + "</p>" + workHtml([[q.line.s, ""], [q.step.to.s, ""]], true)
      : "<p class=\"rule\">" + lines(["No bracket can be factorized further.", "This is the answer."]) + "</p>";
    f.innerHTML = (ok ? "<p class=\"verdict\">Right, in " + secs(ms) + " s.</p>" : "<p class=\"verdict bad\">Not this one: " + esc(moveName(q.right).toLowerCase()) + ".</p>") + then;
    finishFoot("one");
  }

  /* ---------- Shared by stages 2 and 3 ---------- */
  // the stem with some pieces highlighted: marks = { key: class }
  function stemHtml(it, marks) {
    var tpl = document.createElement("template"); tpl.innerHTML = it.stem;
    tpl.content.querySelectorAll(".pc").forEach(function (el) {
      var k = el.getAttribute("data-k");
      if (marks[k] === undefined) return;
      el.classList.add("hl"); if (marks[k]) el.classList.add(marks[k]);
    });
    var d = document.createElement("div"); d.appendChild(tpl.content); return d.innerHTML;
  }

  /* ---------- Stage 2: Step by step ---------- */
  function stepPrompt(it, n) { var st = it.steps[n]; return "Step " + (n + 1) + " of " + it.steps.length + ", part " + C.PARTS[st.part] + ": which line comes next?"; }
  function partWork(it, i, upto) {   // the lines of part i so far (steps before upto)
    var pt = it.parts[i], rows = [[pt.q.s, ""]];
    pt.steps.forEach(function (st, n) { if (n < upto) rows.push([st.to.s, C.NOTE[st.move]]); });
    return rows;
  }
  function soFarHtml(it, st) {
    var done = it.parts.slice(0, st.part).map(function (pt) { return "<p><span class=\"plab\">" + pt.label + "</span> " + mh(pt.q.s + " = " + pt.answer.s) + "</p>"; }).join("");
    return done ? "<div class=\"ranges\"><p class=\"setup-h\">So far</p>" + done + "</div>" : "";
  }
  function stepMarks(it, st) {
    var m = {}, pt = it.parts[st.part];
    if (st.move === "group") pt.chunks.forEach(function (ch, j) { m["C" + st.part + "." + j] = ch.col; });
    else m["P" + st.part] = "";
    return m;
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
      "<div class=\"stem\">" + stemHtml(it, stepMarks(it, st)) + "</div>" +
      soFarHtml(it, st) +
      "<p class=\"prompt\">" + esc(stepPrompt(it, it.n)) + "</p>" +
      workHtml(partWork(it, st.part, st.n), true) +
      "<div class=\"opts lines\">" + it.ord[it.n].map(function (o, i) {
        return "<button type=\"button\" class=\"opt\" data-i=\"" + o + "\"><span>" + mh("= " + st.opts[o].s) + "</span></button>";
      }).join("") + "</div>" +
      "<div class=\"feed\" hidden></div>" +
      dfootHtml("step", "Skip");
    runTimer(it, it.stepDone, it.ms);
    if (answered) showStepFeed(it, it.res[it.n].i);
  }
  function answerStep(i) {
    var it = state.cur.step, n = it.n, st = it.steps[n], o = st.opts[i];
    if (it.res[n] !== undefined || it.stepDone) return;
    it.res[n] = { i: i, ok: !!o.ok, trap: o.ok ? null : o.trap || null };
    if (n === it.steps.length - 1) {
      it.stepDone = true;
      var ms = stopTimer(), nok = it.res.filter(function (r) { return r.ok; }).length;
      var trs = it.res.filter(function (r) { return !r.ok && r.trap; }).map(function (r) { return r.trap; });
      record({ d: "step", ok: nok === it.steps.length, n: it.steps.length, nok: nok, ms: ms, trs: trs, k: it.kind, fm: it.form, r: it.real });
      it.ms = ms;
    }
    showStepFeed(it, i);
  }
  function showStepFeed(it, i) {
    var n = it.n, st = it.steps[n], o = st.opts[+i], last = n === it.steps.length - 1;
    markOptions(String(i), function (x) { return !!st.opts[+x].ok; });
    var f = drill.querySelector(".feed"); f.hidden = false;
    var v = o.ok ? "<p class=\"verdict\">Right.</p>" : "<p class=\"verdict bad\">Not this one.</p><p class=\"rule\">" + sl(C.stepHow(it, st)) + "</p>" +
      workHtml(partWork(it, st.part, st.n + 1), true);
    if (!last) {
      f.innerHTML = v + "<div class=\"actions\"><button type=\"button\" class=\"btn primary\" data-act=\"nextpart\">Next step</button></div>";
      var b = f.querySelector("[data-act=nextpart]"); if (b) b.focus({ preventScroll: true });
      return;
    }
    var nok = it.res.filter(function (r) { return r.ok; }).length;
    f.innerHTML = v +
      "<p class=\"verdict" + (nok === it.steps.length ? "" : " bad") + "\">" + nok + " of " + it.steps.length + " steps right" + (it.ms ? ", in " + secs(it.ms) + " s" : "") + ".</p>" +
      "<div class=\"ranges\"><p class=\"setup-h\">The answers</p>" + it.parts.map(function (pt) { return "<p><span class=\"plab\">" + pt.label + "</span> " + mh(pt.answer.s) + "</p>"; }).join("") + "</div>" +
      typeLine(it) + checkHtml(it) + fasterHtml(it) +
      "<div class=\"actions\"><button type=\"button\" class=\"btn\" data-act=\"carry\">Write out this question</button></div>";
    finishFoot("step");
  }

  /* ---------- Stage 3: Write it out ---------- */
  // One row per part, and in the last part one row before it for each group of terms that must be rewritten.
  // Tap a row's box, then the keys in the tray under the rows (owner: no dropdowns), or type on a keyboard.
  function rowsOf(it) {
    var out = [];
    it.parts.forEach(function (pt, i) {
      if (pt.chunks) pt.chunks.forEach(function (ch, j) {
        if (!ch.needs) return;
        out.push({ t: "chunk", part: i, ch: j, expr: C.printPoly(ch.p, it.vars), target: ch.p, count: ch.count, col: ch.col, ans: C.fStr(ch.f, it.vars) });
      });
      out.push({ t: "part", part: i, expr: pt.q.s, target: pt.q.p, count: pt.count, col: pt.col, ans: pt.answer.s });
    });
    return out;
  }
  function newFill(it) {
    it.rows3 = rowsOf(it);
    it.ins = it.rows3.map(function () { return ""; });
    it.st3 = it.rows3.map(function () { return null; });
    it.allOk = false; it.shown = false; it.fillDone = false; it.recorded = false;
    it.active = 0;
    it.t0 = Date.now();
    return it;
  }
  function fillMarks(it) {
    var m = {};
    it.parts.forEach(function (pt, i) {
      m["L" + i] = pt.col;
      if (pt.chunks) pt.chunks.forEach(function (ch, j) { m["C" + i + "." + j] = ch.col; });
      else m["P" + i] = pt.col;
    });
    return m;
  }
  function markHtml(ok) {
    return "<span class=\"mark\" role=\"img\" aria-label=\"" + (ok ? "Right" : "Wrong") + "\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\">" +
      (ok ? "<path d=\"M3.5 13.5 L9 19 L20.5 4.5\"/>" : "<path d=\"M5 5 L19 19 M19 5 L5 19\"/>") + "</svg></span>";
  }
  var COARSE = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  // what the student typed, with a space each side of + and − between terms, as on the papers
  function pretty(s) { return s.replace(/\s+/g, "").replace(/([0-9A-Za-zα)\]])([+−-])/g, "$1 $2 ").replace(/-/g, "−"); }
  function typedHtml(s, on) {
    var body = s ? mh(pretty(s)) : "";
    return body + (on ? "<span class=\"caret\" aria-hidden=\"true\"></span>" : "") + (!s && !on ? "<span class=\"ph3\">" + (COARSE ? "tap" : "click") + " to write</span>" : "");
  }
  function fillRowHtml(it, k) {
    var r = it.rows3[k], st = it.st3[k], on = !it.fillDone && it.active === k;
    var mark = st === "right" ? markHtml(true) : st === "wrong" || st === "empty" ? markHtml(false) : "";
    var lab = r.t === "part" ? "<span class=\"rlab\">" + C.PARTS[r.part] + "</span>" : "";
    var aria = (r.t === "part" ? "Answer to part " + C.PARTS[r.part] : "The terms " + C.plain(r.expr)) + ": " + (it.ins[k] ? C.plain(it.ins[k]) : "empty") + (on ? ", selected" : "");
    return "<div class=\"fillrow" + (st ? " " + st : "") + "\"><div class=\"frow " + r.col + "\">" +
      "<div class=\"tpl\">" + lab + "<span class=\"expr\">" + mh(r.expr) + " " + mh("=") + "</span>" +
      "<button type=\"button\" class=\"box ans" + (on ? " on" : "") + "\" data-act=\"row\" data-k=\"" + k + "\" aria-label=\"" + esc(aria) + "\"" + (it.fillDone ? " disabled" : "") + ">" + typedHtml(it.ins[k], on) + "</button>" +
      "</div>" + mark + "</div></div>";
  }
  function trayHtml(it) {
    if (it.fillDone) return "";
    var act = COARSE ? "Tap" : "Click";
    if (it.active === null) return "<div class=\"tray\"><span class=\"tray-h\">" + act + " a box to change it.</span></div>";
    var tip = act + " the keys to write the answer" + (COARSE ? "." : ", or type it.") + "<br>" + (COARSE ? "" : "Type ^ for a power." + (it.vars === "α" ? " Type a for α." : ""));
    function key(x) { return "<button type=\"button\" class=\"tl " + x[3] + "\" data-act=\"tray\" data-v=\"" + esc(x[0]) + "\" aria-label=\"" + esc(x[2]) + "\">" + x[1] + "</button>"; }
    // three rows: letters and brackets, the digits, then signs, delete and Next
    var r1 = it.vars.split("").map(function (v) { return ["key:" + v, "<i>" + esc(v) + "</i>", v, "var"]; })
      .concat([["key:(", "(", "open bracket", "op"], ["key:)", ")", "close bracket", "op"], ["key:^2", "²", "squared", "op sq"]]);
    var r2 = "1 2 3 4 5 6 7 8 9 0".split(" ").map(function (c) { return ["key:" + c, c, c, "dg"]; });
    var r3 = [["key:+", "+", "plus", "op"], ["key:−", "−", "minus", "op"], ["del", "⌫", "delete", "wd"], ["done", "Next", "next row", "wd nx"]];
    return "<div class=\"tray keys\" role=\"group\" aria-label=\"Keys\"><span class=\"tray-h\">" + tip.replace(/<br>$/, "") + "</span>" +
      [r1, r2, r3].map(function (r) { return "<div class=\"krow\">" + r.map(key).join("") + "</div>"; }).join("") + "</div>";
  }
  function renderFill() {
    var it = state.cur.fill;
    if (!it) it = state.cur.fill = newFill(nextItem());
    if (!it.rows3) newFill(it);
    var hasChunks = it.rows3.some(function (r) { return r.t === "chunk"; });
    drill.innerHTML = focusBar("fill") +
      "<div class=\"qmeta\">" + tagHtml(it) + timerHtml() + "</div>" +
      "<div class=\"stem\">" + stemHtml(it, fillMarks(it)) + "</div>" +
      "<p class=\"prompt\">Write each row fully factorized.</p>" + (hasChunks ? "<p class=\"legend\">In the last part, factorize the other terms first.<br>This reveals the common bracket.</p>" : "") +
      it.rows3.map(function (r, k) { return fillRowHtml(it, k); }).join("") + trayHtml(it) +
      (it.allOk ? "" : "<div class=\"actions\"><button type=\"button\" class=\"btn primary\" data-act=\"checkfill\">Check</button><button type=\"button\" class=\"btn\" data-act=\"showfill\">Show the answers</button></div>") +
      "<div class=\"feed\" id=\"fillmsg\"" + (it.allOk ? "" : " hidden") + ">" + (it.allOk ? doneFeed(it) : "") + "</div>" +
      dfootHtml("fill", it.allOk ? "Next question" : "Skip");
    runTimer(it, it.allOk, it.ms);
    if (it.allOk) { var n = drill.querySelector("[data-act=next]"); n.classList.add("primary"); }
  }
  function doneFeed(it) { return (it.shown ? "" : "<p class=\"verdict\">All correct" + (it.ms ? ", in " + secs(it.ms) + " s" : "") + ".</p>") + typeLine(it) + solutionHtml(it, it.shown) + checkHtml(it) + fasterHtml(it); }
  function nextRow(it, from) {
    for (var j = 1; j <= it.rows3.length; j++) { var k = (from + j) % it.rows3.length; if (it.st3[k] !== "right" && !it.ins[k]) return k; }
    for (j = 1; j <= it.rows3.length; j++) { k = (from + j) % it.rows3.length; if (it.st3[k] !== "right") return k; }
    return null;
  }
  function putKey(v) {
    var it = state.cur.fill; if (!it || it.fillDone || it.active === null) return;
    var k = it.active;
    if (v.indexOf("key:") === 0) { if (it.ins[k].length < 60) it.ins[k] += v.slice(4); it.st3[k] = null; }
    else if (v === "del") { it.ins[k] = /\^\d$/.test(it.ins[k]) ? it.ins[k].slice(0, -2) : it.ins[k].slice(0, -1); it.st3[k] = null; }
    else if (v === "done") {
      var nx = nextRow(it, k);
      if (nx === null || nx === k || (it.ins.every(function (s) { return s; }) && nx <= k)) { checkFill(); return; }
      it.active = nx;
    }
    renderFill(); focusFill();
  }
  function focusFill() {
    var t = drill.querySelector(".box.on") || drill.querySelector("[data-act=checkfill]");
    if (t) t.focus({ preventScroll: true });
  }
  // a wrong row: which wrong move it shows, if any
  function rowTrap(it, r, j) {
    if (j.why === "notProduct") return "notProduct";
    if (j.why === "hcfPart") return "hcfPart";
    if (j.why === "notFull") return "stopEarly";
    if (j.why !== "value") return null;
    var pt = it.parts[r.part], hit = null;
    pt.steps.forEach(function (st) {
      if (r.t === "chunk" && st.move !== "group") return;
      st.opts.forEach(function (o) { if (!o.ok && !hit && C.peq(o.p, j.poly)) hit = o.trap; });
    });
    return hit;
  }
  function checkFill() {
    var it = state.cur.fill; if (it.allOk) return;
    var res = it.rows3.map(function (r, k) {
      if (!it.ins[k].trim()) return { st: "empty" };
      var j = C.judge(it.ins[k], it.vars, r.target, r.count);
      return j.ok ? { st: "right" } : { st: "wrong", trap: rowTrap(it, r, j) };
    });
    res.forEach(function (r, k) { it.st3[k] = r.st; });
    var complete = res.every(function (r) { return r.st !== "empty"; }), allOk = res.every(function (r) { return r.st === "right"; });
    if (complete && !it.recorded) {
      it.recorded = true;
      record({ d: "fill", ok: allOk, n: res.length, nok: res.filter(function (r) { return r.st === "right"; }).length, ms: Date.now() - it.t0,
        trs: res.filter(function (r) { return r.trap; }).map(function (r) { return r.trap; }), k: it.kind, fm: it.form, r: it.real });
    }
    if (allOk) { it.allOk = true; it.fillDone = true; it.ms = stopTimer(); it.active = null; }
    else { var bad = 0; while (bad < res.length && res[bad].st === "right") bad++; it.active = bad < res.length ? bad : null; }
    renderFill();
    if (allOk) { var n = drill.querySelector("[data-act=next]"); if (n) n.focus({ preventScroll: true }); drill.querySelector(".dscore").textContent = sessionLine("fill"); }
    else focusFill();
  }
  function showFill() {
    var it = state.cur.fill;
    it.rows3.forEach(function (r, k) { if (it.st3[k] !== "right") { it.ins[k] = r.ans; it.st3[k] = "shown"; } });
    if (!it.recorded) {
      it.recorded = true;
      record({ d: "fill", ok: false, n: it.rows3.length, nok: 0, ms: Date.now() - it.t0, trs: [], k: it.kind, fm: it.form, r: it.real });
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
      : "<p class=\"empty\">No weak spots in your recent answers.<br>Keep going with Write it out, or try Real DSE questions.</p>";
  }
  function table(d) {
    var keys = d === "one" ? Object.keys(C.STEP_KINDS) : C.KIND_ORDER;
    var head = d === "one" ? "<th class=\"n\">Questions</th><th class=\"n\">Right first time</th><th class=\"n\">Median time</th>"
      : "<th class=\"n\">Questions</th><th class=\"n\">" + (d === "step" ? "Steps" : "Rows") + " right</th><th class=\"n\">All right</th><th class=\"n\">Median time</th>";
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
    if (!log.length) { drill.innerHTML = "<h2>My progress</h2><p class=\"empty\">No answers yet.<br>Start with <a href=\"#first-move\">1 First move</a>.</p>"; return; }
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
      "<h3 style=\"margin-top:1.2rem\">First move, by form</h3>" + table("one") +
      "<h3 style=\"margin-top:1.2rem\">Step by step, by type</h3>" + table("step") +
      "<h3 style=\"margin-top:1.2rem\">Write it out, by type</h3>" + table("fill") +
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
  function savePrefs() { store.prefs.src = state.src; store.prefs.sk = state.sk; save(); }

  filters.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.hasAttribute("data-src")) { state.src = b.getAttribute("data-src"); state.cur.step = null; state.cur.fill = null; state.realQueue = []; }
    if (b.hasAttribute("data-sk")) { state.sk = b.getAttribute("data-sk"); state.cur.one = null; }
    savePrefs(); render();
  });

  drill.addEventListener("click", function (e) {
    var opt = e.target.closest(".opt");
    if (opt && !opt.disabled) {
      var i = opt.getAttribute("data-i");
      if (state.tab === "one") answerOne(i); else if (state.tab === "step") answerStep(+i);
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
      location.hash = "#write-it-out";
    } else if (act === "row") {
      var itb = state.cur.fill; itb.active = +b.getAttribute("data-k");
      renderFill(); focusFill();
    } else if (act === "tray") putKey(b.getAttribute("data-v"));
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
    var tab = state.tab, fi = tab === "fill" && state.cur.fill;
    if (fi && !fi.fillDone && fi.active !== null && tag !== "summary" && tag !== "a") {
      var V = fi.vars, ch = e.key;
      if (V === "α" && (ch === "a" || ch === "A")) ch = "α";
      if (ch.length === 1 && (V.indexOf(ch) >= 0 || /^[0-9+()\^]$/.test(ch))) { e.preventDefault(); putKey("key:" + ch); return; }
      if (ch === "-" || ch === "−") { e.preventDefault(); putKey("key:−"); return; }
      if (ch === "[" || ch === "]") { e.preventDefault(); putKey("key:" + (ch === "[" ? "(" : ")")); return; }
      if (ch === "²") { e.preventDefault(); putKey("key:^2"); return; }
      if (ch === "Backspace" || ch === "Delete") { e.preventDefault(); putKey("del"); return; }
      if ((ch === "Enter" || (ch === "Tab" && !e.shiftKey)) && tag !== "button") { e.preventDefault(); putKey("done"); return; }
      if (ch === "Enter" && tag === "button" && e.target.classList.contains("ans")) { e.preventDefault(); putKey("done"); return; }
      if (ch === "Tab" && !e.shiftKey && e.target.classList.contains("ans")) { e.preventDefault(); putKey("done"); return; }
    }
    if (tab === "one" && /^[1-5]$/.test(e.key)) {
      var b1 = drill.querySelectorAll(".opt:not(:disabled)")[+e.key - 1];
      if (b1) { e.preventDefault(); b1.click(); }
    } else if (tab === "step" && /^[1-4]$/.test(e.key)) {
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
    var rail = document.querySelector(".starts"), TKEY = "fact-topics", shut = {};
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
