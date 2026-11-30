// From point to image: the animated demo above the three stages.
// Plays the universal start one move at a time on real questions: 2022 Q7, 2025 Q4 and 2024 P2 Q24.
(function () {
  "use strict";
  var C = window.CoordCore, root = document.getElementById("s2e");
  if (!root || !C) return;
  var section = root.closest(".s2e"), body = section.querySelector(".s2e-body"), again = section.querySelector(".s2e-again");
  var KEY = "coord-demo-hidden";
  var qEl = root.querySelector(".s2e-q"), svgEl = root.querySelector(".s2e-svg"), linesEl = root.querySelector(".s2e-lines"), cap = root.querySelector(".s2e-cap");
  var playBtn = root.querySelector("[data-s2e=play]"), stepBtn = root.querySelector("[data-s2e=step]");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ex = "2022", it = null, frames = [], k = 0, timer = null;

  function moveHtml(move) { return move.split("<br>").map(C.mt).join("<br>"); }
  function render() {
    var f = frames[k];
    svgEl.querySelectorAll(".rgs").forEach(function (g) {
      g.classList.toggle("on", +g.getAttribute("data-s") <= (f.on || 0));
    });
    linesEl.innerHTML = f.rows && f.rows.length
      ? "<div class=\"ieqs\">" + f.rows.map(function (r) {
          return "<span class=\"l\">" + C.mh(r[0]) + "</span><span>" + C.mh(r[1]) + "</span><span class=\"r\">" + C.mh(r[2]) + "</span>";
        }).join("") + "</div>"
      : "";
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
    timer = setTimeout(tick, 1700 + 22 * cap.textContent.length);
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
    svgEl.innerHTML = C.demoSvg(it);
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
  if (!hidden && !reduce && "IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { seen.disconnect(); if (!timer && k === 0 && !body.hidden) play(); }
    }, { threshold: 0.6 });
    seen.observe(root);
  }
})();
