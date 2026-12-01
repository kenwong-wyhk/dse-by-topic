// Move by move: the demo above the three stages (owner's percentages pattern, 2026-11-29).
// Rounding (DSE 2020 Q3): for each part the last digit kept is boxed and the number is cut after it, then the word
// (up, down or off) changes that digit or not, then the cut places fill with zeros or drop away.
// Measured (DSE 2017 Q9): the measurement becomes a range on a number line, then the least possible total and the
// claim's range are drawn on one line, so the student sees whether they meet.
// The condition each move uses is highlighted in the question. "I understand now" folds the demo away and
// "Show demo again" brings it back; the choice is kept on this device.
(function () {
  "use strict";
  var C = window.RndCore, root = document.getElementById("s2e");
  if (!root || !C) return;
  var section = root.closest(".s2e"), body = section.querySelector(".s2e-body"), again = section.querySelector(".s2e-again");
  var KEY = "rnd-demo-hidden";
  var qEl = root.querySelector(".s2e-q"), linesEl = root.querySelector(".s2e-lines"), cap = root.querySelector(".s2e-cap");
  var playBtn = root.querySelector("[data-s2e=play]"), stepBtn = root.querySelector("[data-s2e=step]");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ex = "2020", it = null, frames = [], k = 0, timer = null;
  var mt = C.mt, mh = C.mh, esc = C.esc;

  /* ---------- Rounding frames ---------- */
  // the number as digits: the boxed digit, the bar after it, the cut digits in grey, a changed or filled digit shaded
  function digitsHtml(s, opts) {
    var out = "", j = -1;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i], cls = [];
      if (ch !== ".") j++;
      if (opts.idx !== undefined && ch !== "." && j === opts.idx) { cls.push("kd"); if (opts.bar) cls.push("bar"); }
      if (opts.idx !== undefined && opts.bar && (j > opts.idx || (ch === "." && j >= opts.idx))) cls.push("cutd");
      if (opts.shade !== undefined && ch !== "." && opts.shade.indexOf(j) >= 0) cls.push("chg");
      out += "<span" + (cls.length ? " class=\"" + cls.join(" ") + "\"" : "") + ">" + esc(ch) + "</span>";
    }
    return "<div class=\"bign m\">" + out + "</div>";
  }
  // the kept digits after rounding: the answer's digits up to the last digit kept, then the cut part of x unchanged
  function roundedKept(x, pt) {
    var a = pt.ans, keep = "", j = -1;
    for (var i = 0; i < a.length && j < pt.idx; i++) { keep += a[i]; if (a[i] !== ".") j++; }
    return keep + C.cutParts(x, pt.idx).cut;
  }
  function roundFrames(item) {
    var x = item.x, f = [{ hl: [], part: null, show: digitsHtml(x.s, {}), cap: ["Round the number in three moves for each part.", "Watch the last digit you keep."] }];
    item.parts.forEach(function (pt, i) {
      var L = "(" + "abc"[i] + ") ";
      f.push({ hl: ["p" + i], part: i, show: digitsHtml(x.s, { idx: pt.idx, bar: true }), cap: (L + pt.cutMove).split("<br>").concat(["Cut after it."]) });
      var changed = pt.changed;
      f.push({ hl: ["d" + i], part: i, show: digitsHtml(roundedKept(x, pt), { idx: pt.idx, bar: true, shade: changed ? [pt.idx] : [] }), cap: pt.roundMove.split("<br>") });
      var zeros = [];
      if (pt.p < 0) for (var z = pt.idx + 1; z < x.nint; z++) zeros.push(z);
      f.push({ hl: ["p" + i, "d" + i], part: i, show: digitsHtml(pt.ans, { shade: zeros }), cap: [pt.fill, "So the answer is `" + pt.ans + "`."], done: i });
    });
    return f;
  }

  /* ---------- Measured frames: number lines ---------- */
  // one axis with its ticks; each band a thick bar above it, a filled circle at an end it includes, an open one
  // at an end it does not, and an arrow when it runs on past the edge
  function lineSvg(o) {
    var W = 360, Lx = 20, Rx = 340, AX = o.rows > 1 ? 96 : 66, H = AX + 30;
    function X(v) { return Lx + (v - o.min) / (o.max - o.min) * (Rx - Lx); }
    var g = "<line class=\"nla\" x1=\"" + (Lx - 8) + "\" y1=\"" + AX + "\" x2=\"" + (Rx + 8) + "\" y2=\"" + AX + "\"/>";
    o.ticks.forEach(function (t) {
      var bold = o.bold && o.bold.indexOf(t) >= 0;
      g += "<line class=\"nlt\" x1=\"" + X(t) + "\" y1=\"" + (AX - 5) + "\" x2=\"" + X(t) + "\" y2=\"" + (AX + 5) + "\"/>" +
        "<text class=\"nln" + (bold ? " b" : "") + "\" x=\"" + X(t) + "\" y=\"" + (AX + 22) + "\" text-anchor=\"middle\">" + esc(String(t)) + "</text>";
    });
    o.bands.forEach(function (b, i) {
      var y = AX - 22 - i * 30, x1 = X(b.lo), x2 = b.arrow ? Rx + 6 : X(b.hi);
      g += "<g class=\"band " + b.cls + (b.dim ? " dim" : "") + "\"><line class=\"bb\" x1=\"" + x1 + "\" y1=\"" + y + "\" x2=\"" + x2 + "\" y2=\"" + y + "\"/>" +
        "<line class=\"bg\" x1=\"" + x1 + "\" y1=\"" + y + "\" x2=\"" + x1 + "\" y2=\"" + AX + "\"/>" +
        (b.arrow ? "<path class=\"ba\" d=\"M" + (x2 - 2) + " " + (y - 6) + " L" + (x2 + 8) + " " + y + " L" + (x2 - 2) + " " + (y + 6) + "\"/>"
          : "<line class=\"bg\" x1=\"" + x2 + "\" y1=\"" + y + "\" x2=\"" + x2 + "\" y2=\"" + AX + "\"/><circle class=\"out\" cx=\"" + x2 + "\" cy=\"" + y + "\" r=\"5\"/>") +
        "<circle class=\"" + (b.loIn ? "in" : "out") + "\" cx=\"" + x1 + "\" cy=\"" + y + "\" r=\"5\"/>" +
        (b.label ? "<text class=\"bl\" x=\"" + (b.labelX !== undefined ? X(b.labelX) : (x1 + x2) / 2) + "\" y=\"" + (y - 10) + "\" text-anchor=\"middle\">" + esc(b.label) + "</text>" : "") + "</g>";
    });
    if (o.mark !== undefined) g += "<circle class=\"mk\" cx=\"" + X(o.mark) + "\" cy=\"" + AX + "\" r=\"4\"/>";
    return "<svg class=\"rl\" viewBox=\"0 0 " + W + " " + H + "\" role=\"img\" aria-label=\"" + esc(o.aria) + "\">" + g + "</svg>";
  }
  function measuredFrames(item) {
    var M = item.M, u = item.u, U = item.U, B = item.B, e = u / 2, v = +item.v, T = +item.T, tl = +item.vals.totB, lim = +item.vals.lim;
    function one(band) {
      return lineSvg({ min: M - 1.5 * u, max: M + 1.5 * u, ticks: [M - u, M - e, M, M + e, M + u], bold: band ? [M - e, M + e] : [M], mark: M,
        bands: band ? [{ lo: M - e, hi: M + e, loIn: true, cls: "b1", label: "rounds to " + M + " " + U }] : [],
        aria: band ? "From " + (M - e) + " " + U + " to just under " + (M + e) + " " + U : M + " " + U });
    }
    var lo = Math.min(T - v, tl - v), hi = Math.max(tl + v, lim + v);
    function r3(t) { return Math.round(t * 1000) / 1000; }
    function two(claim, dimTotal) {
      var grid = [];
      for (var t = Math.ceil(lo / v - 1e-9) * v; t <= hi + 1e-9; t += v) grid.push(r3(t));
      var bands = [{ lo: tl, hi: hi, loIn: true, arrow: true, cls: "b1", label: "possible totals", labelX: Math.min(tl + v, hi - v / 2), dim: dimTotal }];
      if (claim) bands.push({ lo: T - v / 2, hi: lim, loIn: true, cls: "b2", label: "rounds to " + item.T + " " + B });
      var ticks = claim ? [r3(T - v / 2), T, lim, tl] : grid.concat(grid.indexOf(tl) < 0 ? [tl] : []);
      return lineSvg({ min: lo, max: hi, rows: 2, ticks: ticks, bold: claim ? [lim, tl] : [tl], bands: bands, aria: "possible totals from " + tl + " " + B + (claim ? "; the claim from " + r3(T - v / 2) + " to just under " + lim + " " + B : "") });
    }
    var A = item.f.a ? "(a) " : "", Bp = item.f.a ? "(b) " : "";
    return [
      { hl: ["m"], part: 0, show: one(false), cap: [A + "The " + item.f.qty + " is measured as `" + M + "` " + U + " to the nearest `" + u + "` " + U + "."] },
      { hl: ["m"], part: 0, show: one(true), cap: ["Values from `" + (M - e) + "` " + U + " to just under `" + (M + e) + "` " + U + " round to `" + M + "` " + U + ".", "Maximum absolute error = half of `" + u + "` " + U + ": `" + e + "` " + U + "."] },
      { hl: ["m", "a"], part: 0, show: one(true), cap: ["The least possible " + item.f.qty + " is `" + M + " − " + e + " = " + item.vals.least + "` " + U + "."], done: 0 },
      { hl: ["n"], part: 1, show: two(false), cap: [Bp + "Every item can be at its least: `" + item.N + " × " + item.vals.least + "` " + U + ".", "The least possible total is `" + item.vals.totB + "` " + B + "."] },
      { hl: ["t"], part: 1, show: two(true, true), cap: ["The claim covers `" + r3(T - v / 2) + "` " + B + " to just under `" + item.vals.lim + "` " + B + ".", "Its upper limit is `" + item.vals.lim + "` " + B + "."] },
      { hl: ["k"], part: 1, show: two(true), cap: ["`" + item.vals.totB + "` " + B + " `" + (item.yes ? "<" : ">") + "` `" + item.vals.lim + "` " + B + ": the ranges " + (item.yes ? "overlap." : "do not overlap."), "So " + (item.yes ? C.ASK[item.f.ask].yes : C.ASK[item.f.ask].no) + "."], done: 1 }
    ];
  }

  /* ---------- Playing ---------- */
  function render() {
    var fr = frames[k];
    qEl.querySelectorAll("[data-h]").forEach(function (el) { el.classList.toggle("on", fr.hl.indexOf(el.getAttribute("data-h")) >= 0); });
    qEl.querySelectorAll("[data-part]").forEach(function (el) { el.classList.toggle("cur", fr.part !== null && +el.getAttribute("data-part") === fr.part); });
    var done = "";
    if (it.family === "round") {
      var n = 0; for (var i = 0; i <= k; i++) if (frames[i].done !== undefined) n = frames[i].done + 1;
      done = it.parts.slice(0, n).map(function (pt, i) { return "(" + "abc"[i] + ") " + mh(pt.ans); }).join("<span class=\"gap\"></span>");
    }
    linesEl.innerHTML = fr.show + (done ? "<p class=\"s2e-done\">" + done + "</p>" : "");
    cap.innerHTML = fr.cap.map(mt).join("<br>");
    var last = k === frames.length - 1;
    stepBtn.disabled = last;
    playBtn.textContent = timer ? "Pause" : last ? "Play again" : k ? "Continue" : "Play";
  }
  function stop() { if (timer) { clearTimeout(timer); timer = null; } }
  function tick() {
    if (k >= frames.length - 1) { stop(); render(); return; }
    k++; render();
    if (k >= frames.length - 1) { stop(); render(); return; }
    // longer captions stay up longer
    timer = setTimeout(tick, 1700 + 24 * cap.textContent.length);
  }
  function play() {
    stop();
    if (k >= frames.length - 1) k = 0;
    timer = setTimeout(tick, k ? 300 : 1200);
    render();
  }
  function reset() {
    stop(); k = 0; it = C.real(ex);
    qEl.innerHTML = "<span class=\"stem\">" + it.stem + "</span>";
    frames = it.family === "round" ? roundFrames(it) : measuredFrames(it);
    root.querySelectorAll("[data-ex]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-ex") === ex)); });
    render();
  }

  playBtn.addEventListener("click", function () { if (timer) { stop(); render(); } else play(); });
  stepBtn.addEventListener("click", function () { stop(); if (k < frames.length - 1) { k++; render(); } });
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
