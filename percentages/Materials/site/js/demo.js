// From a sentence to an equation: the animated demo above the three stages (owner, 2026-11-29).
// The sentence "A is r% more (or less) than B" is read one part at a time, left to right, and each part writes
// its piece of A = (1 ± r%)B, in the order of the words. [r%] writes only r% (it could still be "r% of B");
// "more than" or "less than" then turns it into (1 ± r%).
// "I understand now" folds it away and "Show demo again" brings it back; the choice is kept on this device.
(function () {
  "use strict";
  var root = document.getElementById("s2e");
  if (!root) return;
  var section = root.closest(".s2e"), body = section.querySelector(".s2e-body"), again = section.querySelector(".s2e-again");
  var KEY = "pct-demo-hidden";
  var eq = root.querySelector(".s2e-eq"), cap = root.querySelector(".s2e-cap");
  var playBtn = root.querySelector("[data-s2e=play]"), stepBtn = root.querySelector("[data-s2e=step]");
  var dirWord = root.querySelector("[data-w=dir]"), signVal = eq.querySelector("[data-p=sign]");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dir = "more", k = 0, timer = null;

  function v(t) { return "<span class=\"m\"><i>" + t + "</i></span>"; }
  function m(t) { return "<span class=\"m\">" + t + "</span>"; }
  function steps() {
    var s = dir === "more" ? "+" : "−", R = m("<i>r</i>%");
    return [
      { cap: "Read the sentence one part at a time, and write as you go." },
      { w: "A", show: ["A"], cap: "The sentence starts with " + v("A") + ", so the equation starts with " + v("A") + "." },
      { w: "is", show: ["eq"], cap: "“is” means “equals”: write " + m("=") + "." },
      { w: "r", show: ["r"], cap: "Write " + R + " for now.<br>The next words decide what it becomes: in “" + R + " of " + v("B") + "” it stays " + R + "." },
      { w: "dir", show: ["open", "sign", "close"], cap: "“" + dir + " than” " + (dir === "more" ? "adds" : "takes") + " " + R + " " + (dir === "more" ? "to" : "from") + " the whole (1, the 100%), so " + R + " becomes " + m("(1 " + s + " <i>r</i>%)") + "." },
      { w: "B", show: ["B"], cap: v("B") + " comes after “than”.<br>It is the base (the 100%), so write it after the bracket." },
      { done: true, cap: "So “" + v("A") + " is " + R + " " + dir + " than " + v("B") + "” gives " + m("<i>A</i> = (1 " + s + " <i>r</i>%)<i>B</i>") + "." }
    ];
  }

  function render() {
    var list = steps(), st = list[k], shown = {}, fresh = {};
    for (var i = 0; i <= k; i++) (list[i].show || []).forEach(function (p) { shown[p] = 1; if (i === k) fresh[p] = 1; });
    root.querySelectorAll(".s2e-sent .w").forEach(function (w) { w.classList.toggle("on", w.getAttribute("data-w") === st.w); });
    eq.querySelectorAll(".pc").forEach(function (pc) {
      var p = pc.getAttribute("data-p");
      pc.classList.toggle("shown", !!shown[p]);
      pc.classList.toggle("new", !!fresh[p]);
    });
    eq.classList.toggle("done", !!st.done);
    cap.innerHTML = st.cap;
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
    timer = setTimeout(tick, 1300 + 20 * cap.textContent.length);
  }
  function play() {
    stop();
    if (k >= steps().length - 1) k = 0;
    timer = setTimeout(tick, k ? 300 : 900);
    render();
  }
  function setDir(d) {
    dir = d; stop(); k = 0;
    dirWord.textContent = d + " than";
    signVal.textContent = d === "more" ? "+" : "−";
    root.querySelectorAll("[data-dir]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-dir") === d)); });
    render();
  }

  playBtn.addEventListener("click", function () { if (timer) { stop(); render(); } else play(); });
  stepBtn.addEventListener("click", function () { stop(); if (k < steps().length - 1) { k++; render(); } });
  root.querySelectorAll("[data-dir]").forEach(function (b) {
    b.addEventListener("click", function () { setDir(b.getAttribute("data-dir")); if (!reduce) play(); });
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
    fold(false); setDir(dir); if (!reduce) play(); else playBtn.focus({ preventScroll: true });
  });

  setDir("more");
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
