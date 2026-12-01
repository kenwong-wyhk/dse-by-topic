// From a long expression to its factors: the demo above the three stages (owner's percentages pattern, 2026-11-29).
// The last part of Mock 1 Q3 (other terms start with +) or DSE 2026 Q4 (other terms start with −), one move at a time:
// the terms of (a) become its answer, the other terms give the same bracket, the common bracket comes out.
// Each group keeps its colour from the question to the line it becomes.
// "I understand now" folds it away and "Show demo again" brings it back; the choice is kept on this device.
(function () {
  "use strict";
  var C = window.FactCore, root = document.getElementById("s2e");
  if (!root || !C) return;
  var section = root.closest(".s2e"), body = section.querySelector(".s2e-body"), again = section.querySelector(".s2e-again");
  var KEY = "fact-demo-hidden";
  var ctx = root.querySelector(".s2e-ctx"), work = root.querySelector(".s2e-work"), cap = root.querySelector(".s2e-cap");
  var playBtn = root.querySelector("[data-s2e=play]"), stepBtn = root.querySelector("[data-s2e=step]");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ex = "Mock", k = 0, timer = null;

  var m = C.mh, mt = C.mt;
  function data() {
    var it = C.real(ex), V = it.vars, last = it.parts.length - 1, pt = it.parts[last];
    var src = pt.chunks.filter(function (ch) { return ch.src >= 0; })[0], other = pt.chunks.filter(function (ch) { return ch.src < 0; })[0];
    var prev = it.parts[src.src], br = pt.steps.filter(function (st) { return st.move === "bracket"; })[0];
    var B = "(" + C.printPoly(br.spec.B, V) + ")";
    var hcf = C.fStr(C.F(other.f.c, other.f.e, []), V);
    return { it: it, V: V, pt: pt, src: src, other: other, prev: prev, br: br, B: B, hcf: hcf, nTerms: C.pterms(pt.q.p), nSrc: C.pterms(src.p) };
  }
  // a formula with the common bracket underlined (from step 3)
  function mB(s, B, on) {
    if (!on) return m(s);
    return s.split(B).map(function (x) { return x ? m(x) : ""; }).join("<span class=\"cb\">" + m(B) + "</span>");
  }
  function piece(ch, h, on) { return "<span class=\"pc" + (on ? " hl " + ch.col : "") + "\">" + h + "</span>"; }
  // the expression, group by group; a + in front of a group stays outside its colour, a − belongs to the group
  function exprHtml(d, on) {
    return d.pt.chunks.map(function (ch, j) {
      var t = ch.text, lead = "";
      if (j && t.indexOf("+ ") === 0) { lead = m("+") + " "; t = t.slice(2); }
      return (j ? " " : "") + lead + piece(ch, m(t), on[j]);
    }).join("");
  }
  // the grouped line: each group written as a product, in its colour
  function groupHtml(d, upto, cb) {
    return d.pt.chunks.map(function (ch, j) {
      if (j > upto) return "";
      var s = C.fStr(ch.f, d.V), lead = "";
      if (j) { if (ch.f.c < 0) s = "− " + s.slice(1); else lead = m("+") + " "; }
      return (j ? " " : "") + lead + piece(ch, mB(s, d.B, cb), true);
    }).join("");
  }
  function steps(d) {
    var srcName = d.prev.label, ans = d.pt.answer.s;
    var iSrc = d.pt.chunks.indexOf(d.src), iOther = d.pt.chunks.indexOf(d.other);
    function on(list) { var o = {}; list.forEach(function (j) { o[j] = true; }); return o; }
    return [
      { on: on([]), rows: 0, cap: ["Part " + d.pt.label + " has " + d.nTerms + " terms, so group them."] },
      { on: on([iSrc]), rows: 1, upto: 0, cap: ["These " + d.nSrc + " terms match part " + srcName + ".", "Replace them with the answer from " + srcName + "."] },
      { on: on([iSrc, iOther]), rows: 1, upto: 1, cap: ["Take out `" + d.hcf + "` from the other terms.", "`" + C.printPoly(d.other.p, d.V) + " = " + C.fStr(d.other.f, d.V) + "`"] },
      { on: on([iSrc, iOther]), rows: 2, upto: 1, cb: true, cap: ["Both groups have the bracket `" + d.B + "`.", "Take out this common bracket."] },
      { on: on([iSrc, iOther]), rows: 3, upto: 1, cb: true, cap: ["Simplify the square bracket."] },
      { on: on([iSrc, iOther]), rows: 3, upto: 1, cb: true, done: true, cap: ["No bracket can be factorized further.", "So the answer is `" + ans + "`."] }
    ];
  }

  function render() {
    var d = data(), list = steps(d), st = list[k];
    ctx.innerHTML = mt("From " + d.prev.label + ": `" + d.prev.q.s + " = " + d.prev.answer.s + "`.");
    // the working: the expression, then each "= line" as it appears
    var mid = d.br.spec.mid || d.br.to.s;
    var g = st.upto === undefined ? "" : groupHtml(d, st.upto, st.cb);
    var rows = [
      "<span class=\"l\"><span class=\"plab\">" + d.pt.label + "</span> " + exprHtml(d, st.on) + "</span>",
      "<span class=\"e" + (st.rows >= 1 ? "" : " off") + "\">" + m("=") + "</span><span class=\"r" + (st.rows >= 1 ? "" : " off") + "\"><span class=\"rl\">" + (g || "&#8203;") + "</span></span>",
      "<span class=\"e" + (st.rows >= 2 ? "" : " off") + "\">" + m("=") + "</span><span class=\"r" + (st.rows >= 2 ? "" : " off") + "\"><span class=\"rl\">" + mB(mid, d.B, true) + "</span></span>",
      "<span class=\"e" + (st.rows >= 3 ? "" : " off") + "\">" + m("=") + "</span><span class=\"r" + (st.rows >= 3 ? "" : " off") + "\"><span class=\"rl" + (st.done ? " last" : "") + "\">" + m(d.br.to.s) + "</span></span>"
    ];
    work.innerHTML = "<div class=\"wk\">" + rows.join("") + "</div>";
    cap.innerHTML = st.cap.map(mt).join("<br>");
    var lastK = k === list.length - 1;
    stepBtn.disabled = lastK;
    playBtn.textContent = timer ? "Pause" : lastK ? "Play again" : k ? "Continue" : "Play";
  }
  function stop() { if (timer) { clearTimeout(timer); timer = null; } }
  function count() { return steps(data()).length; }
  function tick() {
    if (k >= count() - 1) { stop(); render(); return; }
    k++; render();
    if (k >= count() - 1) { stop(); render(); return; }
    // longer captions stay up longer
    timer = setTimeout(tick, 1800 + 22 * cap.textContent.length);
  }
  function play() {
    stop();
    if (k >= count() - 1) k = 0;
    timer = setTimeout(tick, k ? 300 : 1200);
    render();
  }
  function reset() {
    stop(); k = 0;
    root.querySelectorAll("[data-ex]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-ex") === ex)); });
    render();
  }

  playBtn.addEventListener("click", function () { if (timer) { stop(); render(); } else play(); });
  stepBtn.addEventListener("click", function () { stop(); if (k < count() - 1) { k++; render(); } });
  root.querySelectorAll("[data-ex]").forEach(function (b) {
    b.addEventListener("click", function () { ex = b.getAttribute("data-ex"); reset(); if (!reduce) play(); });
  });

  function fold(hide) {
    stop();
    body.hidden = hide; again.hidden = !hide;
    try { if (hide) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch (e) { }
  }
  section.querySelector("[data-s2e=hide]").addEventListener("click", function () {
    fold(true); again.querySelector("button").focus({ preventScroll: true });
  });
  again.querySelector("button").addEventListener("click", function () {
    fold(false); reset(); if (!reduce) play(); else playBtn.focus({ preventScroll: true });
  });

  reset();
  var hidden = false;
  try { hidden = localStorage.getItem(KEY) === "1"; } catch (e) { }
  fold(hidden);
  // play once by itself the first time the demo comes into view (not when it is folded away, nor when the reader asked for less motion)
  if (!hidden && !reduce && "IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { seen.disconnect(); if (!timer && k === 0 && !body.hidden) play(); }
    }, { threshold: 0.6 });
    seen.observe(root);
  }
})();
