// Move by move: the demo above the three stages (owner's percentages pattern, 2026-11-29).
// A real question is played one step at a time: the data the step uses is shaded in the question (a table column,
// a bar, a pie sector, a row of a cumulative table), the move is the caption, and what each step found builds up
// under "So far", the newest line shaded. The first frame says the family's universal start.
// "I understand now" folds the demo away and "Show demo again" brings it back; the choice is kept on this device.
(function () {
  "use strict";
  var C = window.StatCore, root = document.getElementById("s2e");
  if (!root || !C) return;
  var section = root.closest(".s2e"), body = section.querySelector(".s2e-body"), again = section.querySelector(".s2e-again");
  var KEY = "stat2-demo-hidden";
  var qEl = root.querySelector(".s2e-q"), linesEl = root.querySelector(".s2e-lines"), cap = root.querySelector(".s2e-cap");
  var playBtn = root.querySelector("[data-s2e=play]"), stepBtn = root.querySelector("[data-s2e=step]");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ex = "2018a", it = null, frames = [], k = 0, timer = null;
  var mt = C.mt;

  // a caption line: maths between backticks, or HTML as it is (the shaded right line of a move)
  function capLine(l) { return /^</.test(l) ? l : mt(l); }
  function framesOf(item) {
    var f = [{ hl: [], part: null, n: 0, cap: C.START[item.family] }];
    item.steps.forEach(function (st, i) {
      f.push({ hl: st.hl, part: st.part, n: i + 1, cap: st.move.split("<br>") });
    });
    return f;
  }
  function soFar(n) {
    var rows = [];
    it.steps.forEach(function (st, i) {
      if (i < n && st.so) rows.push("<span class=\"kl\">" + mt(st.so.l) + "</span><span class=\"kr\"><span" + (i === n - 1 ? " class=\"new\"" : "") + ">" + st.so.r + "</span></span>");
    });
    return rows.length ? "<div class=\"sofar\"><p class=\"setup-h\">So far</p><div class=\"kv\">" + rows.join("") + "</div></div>" : "";
  }

  /* ---------- Playing ---------- */
  function render() {
    var fr = frames[k];
    qEl.querySelectorAll("[data-h]").forEach(function (el) { el.classList.toggle("on", fr.hl.indexOf(el.getAttribute("data-h")) >= 0); });
    qEl.querySelectorAll("[data-part]").forEach(function (el) { el.classList.toggle("cur", fr.part !== null && +el.getAttribute("data-part") === fr.part); });
    linesEl.innerHTML = soFar(fr.n);
    cap.innerHTML = fr.cap.map(capLine).join("<br>");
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
    timer = setTimeout(tick, 1900 + 26 * cap.textContent.length);
  }
  function play() {
    stop();
    if (k >= frames.length - 1) k = 0;
    timer = setTimeout(tick, k ? 300 : 2200);
    render();
  }
  function reset() {
    stop(); k = 0; it = C.real(ex);
    qEl.innerHTML = "<div class=\"stem\">" + it.stem + "</div>";
    frames = framesOf(it);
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
    }, { threshold: 0.4 });
    seen.observe(root);
  }
})();
