// From two ranges to one: the number line demo above the three stages (owner's percentages pattern, 2026-11-29).
// Each inequality shades its own region above one number line (/ and \\ hatching) (owner, 2026-11-29); then the joining word decides
// what is kept: "and" keeps the overlap (shaded both ways), "or" keeps every number coloured at least once.
// "I understand now" folds it away and "Show demo again" brings it back; the choice is kept on this device.
(function () {
  "use strict";
  var C = window.IneqCore, root = document.getElementById("s2e");
  if (!root || !C) return;
  var section = root.closest(".s2e"), body = section.querySelector(".s2e-body"), again = section.querySelector(".s2e-again");
  var KEY = "ineq-demo-hidden";
  var nl = root.querySelector(".s2e-nl"), cap = root.querySelector(".s2e-cap"), res = root.querySelector(".s2e-res");
  var playBtn = root.querySelector("[data-s2e=play]"), stepBtn = root.querySelector("[data-s2e=step]");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // pair 0 is Mock 1 Q4 (the ranges point opposite ways), pair 1 is 2026 Q6 (the same way)
  var PAIRS = [[C.ray(">", -2), C.ray("≤", 3)], [C.ray("<", 3), C.ray("≤", -4)]];
  var conn = "and", pair = 0, k = 0, timer = null;

  function m(t) { return C.mh(t); }
  function rt(r) { return C.rayText(C.rayOp(r), r.v); }
  function circle(r) {
    var v = C.num(r.v);
    return r.inc ? "a filled circle at " + m(v) + " (" + m(v) + " is included)" : "an open circle at " + m(v) + " (" + m(v) + " is not included)";
  }
  function side(r) { return r.t === "lt" ? "to the left of " + m(C.num(r.v)) : "to the right of " + m(C.num(r.v)); }
  function steps() {
    var p = PAIRS[pair], r = C.join(conn, p[0], p[1]);
    return [
      { cap: "Each inequality shades its own region of the number line." },
      { w: "r1", on: 1, cap: m(rt(p[0])) + ": shade every number " + side(p[0]) + " with / lines.<br>Draw " + circle(p[0]) + "." },
      { w: "r2", on: 2, cap: m(rt(p[1])) + ": shade every number " + side(p[1]) + " with \\ lines.<br>Draw " + circle(p[1]) + "." },
      { w: "conn", on: 3, cap: conn === "and"
          ? "“and” keeps only the overlap: the numbers shaded both ways."
          : "“or” keeps every number that is shaded at least once." },
      { on: 4, done: true, cap: "So " + m(rt(p[0])) + " " + conn + " " + m(rt(p[1])) + " gives the answer above." }
    ];
  }

  function draw() {
    var p = PAIRS[pair], r = C.join(conn, p[0], p[1]);
    nl.innerHTML = C.joinLine(p[0], p[1], r, conn);
    root.querySelector("[data-w=r1]").innerHTML = m(rt(p[0]));
    root.querySelector("[data-w=conn]").textContent = conn;
    root.querySelector("[data-w=r2]").innerHTML = m(rt(p[1]));
  }
  function render() {
    var list = steps(), st = list[k];
    root.querySelectorAll(".s2e-sent .w").forEach(function (w) { w.classList.toggle("on", w.getAttribute("data-w") === st.w); });
    nl.querySelectorAll(".rgs").forEach(function (g) { g.classList.toggle("on", +g.getAttribute("data-s") <= (st.on || 0)); });
    cap.innerHTML = st.cap;
    var p = PAIRS[pair];
    res.querySelector(".v").innerHTML = C.mt(C.rangeText(C.join(conn, p[0], p[1])));
    res.classList.toggle("on", !!st.done);
    var last = k === list.length - 1;
    stepBtn.disabled = last;
    playBtn.textContent = timer ? "Pause" : last ? "Play again" : k ? "Continue" : "Play";
  }
  function stop() { if (timer) { clearTimeout(timer); timer = null; } }
  function tick() {
    var list = steps();
    if (k >= list.length - 1) { stop(); render(); return; }
    k++; render();
    if (k >= list.length - 1) { stop(); render(); return; }
    // longer captions stay up longer
    timer = setTimeout(tick, 1500 + 20 * cap.textContent.length);
  }
  function play() {
    stop();
    if (k >= steps().length - 1) k = 0;
    timer = setTimeout(tick, k ? 300 : 900);
    render();
  }
  function reset() {
    stop(); k = 0; draw();
    root.querySelectorAll("[data-conn]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-conn") === conn)); });
    root.querySelectorAll("[data-pair]").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-pair") === pair)); });
    render();
  }

  playBtn.addEventListener("click", function () { if (timer) { stop(); render(); } else play(); });
  stepBtn.addEventListener("click", function () { stop(); if (k < steps().length - 1) { k++; render(); } });
  root.querySelectorAll("[data-conn]").forEach(function (b) {
    b.addEventListener("click", function () { conn = b.getAttribute("data-conn"); reset(); if (!reduce) play(); });
  });
  root.querySelectorAll("[data-pair]").forEach(function (b) {
    b.addEventListener("click", function () { pair = +b.getAttribute("data-pair"); reset(); if (!reduce) play(); });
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
