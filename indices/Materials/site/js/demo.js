// From a question to positive indices: the demo above the three stages (owner's percentages pattern, 2026-11-29).
// The universal start plays one move at a time on a real question: each move adds to the working, the part being
// worked on is shaded (the brackets, then one letter at a time, then the letters that move), and the caption says the
// move in words. "I understand now" folds it away and "Show demo again" brings it back; the choice is kept on this device.
(function () {
  "use strict";
  var C = window.IdxCore, root = document.getElementById("s2e");
  if (!root || !C) return;
  var section = root.closest(".s2e"), body = section.querySelector(".s2e-body"), again = section.querySelector(".s2e-again");
  var KEY = "idx-demo-hidden";
  var qEl = root.querySelector(".s2e-q"), linesEl = root.querySelector(".s2e-lines"), cap = root.querySelector(".s2e-cap");
  var playBtn = root.querySelector("[data-s2e=play]"), stepBtn = root.querySelector("[data-s2e=step]");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ex = "2025", it = null, frames = [], k = 0, timer = null;

  function moveHtml(move) { return move.split("<br>").map(C.mt).join("<br>"); }
  function render() {
    var f = frames[k];
    linesEl.innerHTML = "<div class=\"ieqs\">" + f.rows.map(function (r, i) {
      var now = i === f.rows.length - 1 && k > 0 && k < frames.length - 1;
      return "<span class=\"l\">" + C.mh(r[0]) + "</span><span>" + C.mh(r[1]) + "</span><span class=\"r\">" + C.mh(r[2]) + "</span><span class=\"nt" + (now ? " now" : "") + "\"></span>";
    }).join("") + "</div>";
    cap.innerHTML = moveHtml(f.cap);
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
    timer = setTimeout(tick, 1600 + 22 * cap.textContent.length);
  }
  function play() {
    stop();
    if (k >= frames.length - 1) k = 0;
    timer = setTimeout(tick, k ? 300 : 1200);
    render();
  }
  function reset() {
    stop(); k = 0; it = C.real(ex); frames = C.demoFrames(it);
    qEl.innerHTML = it.stem;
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
