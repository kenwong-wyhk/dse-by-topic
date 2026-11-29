/* The hub page. Needs hub/topics.js (window.HUB).
   Every trainer on this site saves its record in this browser's localStorage under its own key, as
   { v, log: [{ d: stage, ok: right first time, t: time, tr or trs: wrong moves, ... }], prefs }.
   The hub only reads those records: a progress line per topic, and one "Practise next" row.
   It also saves every topic's keys to a file and loads such a file back (merging, never deleting),
   registers the offline copy (sw.js), and asks the browser to keep the data. */
(function () {
  "use strict";
  var H = window.HUB, ARTIFACT = !!window.HUB_ARTIFACT;
  var DAY = 864e5, MAXLOG = 3000, APP = "dse-by-topic";
  var live = H.topics.filter(function (t) { return t.dir; });

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function href(t) { return t.dir + "/Materials/site/index.html"; }
  function get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function keys() { var out = []; try { for (var i = 0; i < localStorage.length; i++) out.push(localStorage.key(i)); } catch (e) { } return out; }

  /* ---------- One topic's progress, from its own record ---------- */
  function readLog(t) {
    try { var s = JSON.parse(get(t.key) || "null"); return s && Array.isArray(s.log) ? s.log : []; } catch (e) { return []; }
  }
  function stats(t) {
    var log = readLog(t), n = log.length;
    if (!n) return { n: 0 };
    var last = 0; log.forEach(function (e) { if (e.t > last) last = e.t; });
    var r20 = log.slice(-20), ok = r20.filter(function (e) { return e.ok; }).length;
    var traps = {};   // wrong moves in the last 50 answers, as each trainer's My progress counts them
    log.slice(-50).forEach(function (e) {
      if (e.tr) traps[e.tr] = (traps[e.tr] || 0) + 1;
      if (Array.isArray(e.trs)) e.trs.forEach(function (x) { if (x) traps[x] = (traps[x] || 0) + 1; });
    });
    var rep = Object.keys(traps).filter(function (k) { return traps[k] >= 2; }).length;
    return { n: n, last: last, pct: Math.round(100 * ok / r20.length), m: r20.length, rep: rep };
  }
  function ago(ms) {
    var d = Math.floor(daysSince(ms));
    return d <= 0 ? "today" : d === 1 ? "yesterday" : d + " days ago";
  }
  function daysSince(ms) {
    var a = new Date(ms), b = new Date();
    a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0);
    return Math.round((b - a) / DAY);
  }
  function progLine(s) {
    if (!s.n) return "Not started";
    return s.n + " answered · " + s.pct + "% right first time · " + ago(s.last);
  }

  /* ---------- Practise next: one topic, and why ---------- */
  // 1 the most wrong moves made more than once; 2 the lowest score under 80% (5 answers or more);
  // 3 not practised for 7 days or more; 4 the first topic not started; 5 the one practised longest ago.
  function pickNext(all) {
    var started = all.filter(function (x) { return x.s.n; });
    var best = null;
    started.forEach(function (x) { if (x.s.rep && (!best || x.s.rep > best.s.rep)) best = x; });
    if (best) return { x: best, why: best.s.rep === 1 ? "1 wrong move made more than once" : best.s.rep + " wrong moves made more than once", hash: "#progress" };
    started.forEach(function (x) { if (x.s.m >= 5 && x.s.pct < 80 && (!best || x.s.pct < best.s.pct)) best = x; });
    if (best) return { x: best, why: "Right first time: " + best.s.pct + "% of your last " + best.s.m, hash: "#progress" };
    started.forEach(function (x) { if (daysSince(x.s.last) >= 7 && (!best || x.s.last < best.s.last)) best = x; });
    if (best) return { x: best, why: "Not practised for " + daysSince(best.s.last) + " days", hash: "#progress" };
    for (var i = 0; i < all.length; i++) if (!all[i].s.n) return { x: all[i], why: started.length ? "Not started yet" : "Start here", hash: "" };
    started.forEach(function (x) { if (!best || x.s.last < best.s.last) best = x; });
    return best ? { x: best, why: "Last practised " + ago(best.s.last), hash: "#progress" } : null;
  }

  /* ---------- Draw the page ---------- */
  function render() {
    var all = live.map(function (t) { return { t: t, s: stats(t) }; });
    var byDir = {}; all.forEach(function (x) { byDir[x.t.dir] = x; });
    var nx = pickNext(all), next = $("next");
    if (nx) {
      next.href = href(nx.x.t) + nx.hash;
      next.innerHTML = '<p class="lab">Practise next</p><p class="nm">' + esc(nx.x.t.name) + '</p><p class="why">' + esc(nx.why) + "</p>";
      next.hidden = false;
    } else next.hidden = true;
    var html = "";
    H.sections.forEach(function (sec) {
      var ts = H.topics.filter(function (t) { return t.sec === sec.id; });
      html += '<section aria-labelledby="h-' + sec.id + '"><h2 id="h-' + sec.id + '">' + esc(sec.name) + "</h2>";
      if (!ts.length) { html += '<p class="empty">Coming soon</p></section>'; return; }
      html += '<ul class="topics">';
      ts.forEach(function (t) {
        if (!t.dir) {
          html += '<li><div class="topic soon"><p class="nm">' + esc(t.name) + '</p><p class="prog">Coming soon</p></div></li>';
          return;
        }
        var s = byDir[t.dir].s;
        html += '<li><a class="topic" href="' + esc(href(t)) + '"><span class="txt"><span class="nm">' + esc(t.name) + '</span><span class="way">' +
          esc(t.way || "") + '</span></span><span class="prog' + (s.n ? " on" : "") + '">' + esc(progLine(s)) + "</span></a></li>";
      });
      html += "</ul></section>";
    });
    $("sections").innerHTML = html;
  }

  /* ---------- Save progress to a file, load it back ---------- */
  function mine(k) { return live.some(function (t) { return k === t.key || (t.prefix && k.indexOf(t.prefix) === 0); }); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function msg(text) { var m = $("msg"); m.textContent = text; m.hidden = !text; }
  function isIOS() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }

  function saveFile() {
    // the private claude.ai preview cannot hand the viewer a file; the public site can
    if (ARTIFACT) { msg("Saving a file works on the public site, not in this preview."); return; }
    var items = {};
    keys().forEach(function (k) { if (k && mine(k)) items[k] = get(k); });
    var n = live.filter(function (t) { return items[t.key]; }).length;
    var text = JSON.stringify({ app: APP, v: 1, saved: new Date().toISOString(), items: items });
    var name = "dse-progress-" + today() + ".json";
    var blob = new Blob([text], { type: "application/json" });
    // iPad and iPhone: the share sheet (Save to Files) works in Safari and in the Home Screen app
    if (isIOS() && window.File && navigator.canShare) {
      try {
        var file = new File([blob], name, { type: "application/json" });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file] }).then(function () { msg("Saved progress for " + n + (n === 1 ? " topic." : " topics.")); },
            function (e) { msg(e && e.name === "AbortError" ? "Not saved." : "Could not save the file."); });
          return;
        }
      } catch (e) { /* fall back to a download */ }
    }
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    msg("Saved " + name + ", progress for " + n + (n === 1 ? " topic." : " topics."));
  }

  // A trainer's record: the answers from both are kept (the same answer once), in time order.
  // Anything else (a folded heading, a hidden demo): this device's choice wins, the file fills gaps.
  function mergeRecord(here, there) {
    var a, b;
    try { a = JSON.parse(here); } catch (e) { a = null; }
    try { b = JSON.parse(there); } catch (e) { b = null; }
    if (!b || !Array.isArray(b.log)) return { value: here, added: 0 };            // nothing usable in the file
    if (!a || !Array.isArray(a.log)) return { value: there, added: b.log.length };  // nothing usable here
    if (a.v !== b.v) return { value: here, added: 0 };                              // saved by another version of the trainer
    var seen = {}, log = [];
    function id(e) { return [e.t, e.d, e.ok ? 1 : 0, e.fm || "", e.ms || ""].join("|"); }
    a.log.concat(b.log).forEach(function (e) { var k = id(e); if (!seen[k]) { seen[k] = 1; log.push(e); } });
    log.sort(function (x, y) { return (x.t || 0) - (y.t || 0); });
    if (log.length > MAXLOG) log = log.slice(-MAXLOG);
    var added = log.length - a.log.length;
    if (added <= 0) return { value: here, added: 0 };
    a.log = log;
    return { value: JSON.stringify(a), added: added };
  }
  function loadFile(file) {
    var r = new FileReader();
    r.onload = function () {
      var data;
      try { data = JSON.parse(r.result); } catch (e) { data = null; }
      if (!data || data.app !== APP || !data.items || typeof data.items !== "object") { msg("That file is not a progress file from this site."); return; }
      var topics = 0, answers = 0, failed = false;
      Object.keys(data.items).forEach(function (k) {
        var v = data.items[k];
        if (typeof v !== "string" || !mine(k)) return;
        var here = get(k), isRecord = live.some(function (t) { return t.key === k; });
        if (isRecord) {
          var m = mergeRecord(here, v);
          if (m.added > 0) { if (set(k, m.value)) { topics++; answers += m.added; } else failed = true; }
        } else if (here === null) set(k, v);
      });
      render();
      if (failed) msg("This browser would not save the progress.");
      else msg(topics ? "Loaded " + answers + (answers === 1 ? " answer" : " answers") + " into " + topics + (topics === 1 ? " topic." : " topics.") : "Nothing new: this device already has that progress.");
    };
    r.onerror = function () { msg("Could not read that file."); };
    r.readAsText(file);
  }

  /* ---------- Home Screen tip (Safari tabs only), offline copy, keeping the data ---------- */
  function standalone() { return navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches); }
  function safari() { var ua = navigator.userAgent; return /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\/|OPR\//.test(ua); }
  function tip() {
    var el = $("tip");
    if (ARTIFACT || standalone() || !safari()) { el.hidden = true; return; }
    el.innerHTML = "Safari can delete your progress after 7 days away.<br>" +
      (isIOS() ? "To keep it, tap Share, then Add to Home Screen." : "To keep it, choose File, then Add to Dock.");
    el.hidden = false;
  }
  function offline() {
    if (ARTIFACT || !("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
    var bar = $("update"), reloading = false;
    function waiting(reg) {
      bar.hidden = false;
      $("reload").onclick = function () { if (reg.waiting) reg.waiting.postMessage("skip"); else location.reload(); };
    }
    navigator.serviceWorker.register("sw.js").then(function (reg) {
      if (reg.waiting && navigator.serviceWorker.controller) waiting(reg);
      reg.addEventListener("updatefound", function () {
        var w = reg.installing;
        if (w) w.addEventListener("statechange", function () { if (w.state === "installed" && navigator.serviceWorker.controller) waiting(reg); });
      });
    }).catch(function () { });
    navigator.serviceWorker.addEventListener("controllerchange", function () { if (!reloading && !bar.hidden) { reloading = true; location.reload(); } });
  }
  function keep() {
    if (ARTIFACT) return;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { }); } catch (e) { }
  }

  /* ---------- Start ---------- */
  render();
  $("save").addEventListener("click", saveFile);
  $("loadfile").addEventListener("change", function () { if (this.files && this.files[0]) loadFile(this.files[0]); this.value = ""; });
  // back from a trainer (the page may come from the back-forward cache), or a trainer open in another tab
  window.addEventListener("pageshow", function (e) { if (e.persisted) render(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) render(); });
  window.addEventListener("storage", function () { render(); });
  tip(); offline(); keep();
})();
