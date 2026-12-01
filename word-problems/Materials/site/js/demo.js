// From a sentence to an equation: the animated demo above the three stages (owner, 2026-11-29).
// The sentence "If the boy gives 20 stickers to the girl, then the girl's number is 2 times the boy's number" is read one
// part at a time, left to right, and each part writes its piece of G + 20 = 2(B − 20), in the order of the words.
// The change comes first: it says what each number becomes (B − 20 and G + 20), so the rest of the sentence uses those.
// "No change" shows the same sentence without the gift: G = 2B. The letters are the original numbers.
// "I understand now" folds it away and "Show demo again" brings it back; the choice is kept on this device.
(function () {
  "use strict";
  var root = document.getElementById("s2e");
  if (!root) return;
  var section = root.closest(".s2e"), body = section.querySelector(".s2e-body"), again = section.querySelector(".s2e-again");
  var KEY = "wp-demo-hidden";
  var eq = root.querySelector(".s2e-eq"), cap = root.querySelector(".s2e-cap"), letLine = root.querySelector(".s2e-let");
  var playBtn = root.querySelector("[data-s2e=play]"), stepBtn = root.querySelector("[data-s2e=step]");
  var chgWord = root.querySelector("[data-w=chg]"), brk = root.querySelector(".s2e-sent .brk");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mode = "change", k = 0, timer = null;

  function v(t) { return "<span class=\"m\"><i>" + t + "</i></span>"; }
  function m(t) { return "<span class=\"m\">" + t + "</span>"; }
  var G = v("G"), B = v("B");
  function steps() {
    if (mode === "plain") return [
      { cap: "Read the sentence one part at a time, and write as you go." },
      { w: "G", show: ["G"], cap: "The sentence starts with the girl’s number, so the equation starts with " + G + "." },
      { w: "is", show: ["eq"], cap: "“is” means “equals”: write " + m("=") + "." },
      { w: "k", show: ["k"], cap: "“2 times” multiplies what comes next: write " + m("2") + "." },
      { w: "B", show: ["B"], cap: "Then the boy’s number: " + B + ".<br>It is the one multiplied by 2, so " + m("2<i>B</i>") + "." },
      { done: true, cap: "So the sentence gives " + m("<i>G</i> = 2<i>B</i>") + ", in the order of the words.<br>Not " + m("2<i>G</i> = <i>B</i>") + ": the girl has more." }
    ];
    return [
      { cap: "Read the sentence one part at a time, and write as you go." },
      { w: "chg", show: [], cap: "First the change.<br>The boy gives 20 away, so he now has " + m("<i>B</i> − 20") + ".<br>The girl gets 20, so she now has " + m("<i>G</i> + 20") + "." },
      { w: "G", show: ["G", "ga"], cap: "The sentence starts with the girl’s number after the change: " + m("<i>G</i> + 20") + "." },
      { w: "is", show: ["eq"], cap: "“is” means “equals”: write " + m("=") + "." },
      { w: "k", show: ["k", "open"], cap: "“2 times” multiplies what comes next: write " + m("2") + " and open a bracket." },
      { w: "B", show: ["B", "bo", "close"], cap: "The boy’s number after the change is " + m("<i>B</i> − 20") + ".<br>All of it is multiplied by 2, so it goes inside the bracket." },
      { done: true, cap: "So the sentence gives " + m("<i>G</i> + 20 = 2(<i>B</i> − 20)") + ".<br>The letters stay the original numbers." }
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
  function setMode(d) {
    mode = d; stop(); k = 0;
    chgWord.hidden = d === "plain"; if (brk) brk.hidden = d === "plain";   // the change clause sits on its own row
    letLine.innerHTML = "Let " + B + " and " + G + " be the boy’s and girl’s" + (d === "plain" ? "" : " original") + " numbers of stickers.";   // one line; "original", not "before the change" (owner)
    root.querySelectorAll("[data-mode]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === d)); });
    render();
  }

  playBtn.addEventListener("click", function () { if (timer) { stop(); render(); } else play(); });
  stepBtn.addEventListener("click", function () { stop(); if (k < steps().length - 1) { k++; render(); } });
  root.querySelectorAll("[data-mode]").forEach(function (b) {
    b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); if (!reduce) play(); });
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
    fold(false); setMode(mode); if (!reduce) play(); else playBtn.focus({ preventScroll: true });
  });

  setMode("change");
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
