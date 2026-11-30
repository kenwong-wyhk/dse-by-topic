// Copied from the trainers' tools, with the hub's own text blocks added to BLOCKS.
// Runs inside the page: finds every sentence the page shows that breaks onto a second line (owner, 2026-11-29:
// "don't cut a sentence into 2 lines if the sentence is not really that long").
// A piece of text runs from one <br> or block edge to the next. Its lines are counted from the boxes the browser
// draws: a box that starts left of where the last one ended, and lower, starts a new line. A fraction counts as one box.
// Returns [{ text, chars, lines, where }] for each piece on two or more lines, and the boxes that overflow.
module.exports = function wrapProbe(SHORT) {
  SHORT = SHORT || 75;
  var BLOCKS = "p, li, .stem, .qpart, .qdisp, .s2e-cap, .s2e-q, .tray-h, .rlab, .how, .startline, .verdict, .prompt, summary, td, th, .setup-h, .sub, h1, h2, h3, .btn, .opt, .tag, .ph0, .dscore, .small, .empty, .tile h3, .confirm span, .focusbar p, .seg button, nav.tabs a, .nm, .way, .prog, .why, .lab, .msg, .tip, .kicker, .hub-back";
  function vis(el) {
    var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && !el.closest("[hidden]") && !el.closest(".sr") && !el.closest("details:not([open]) > :not(summary)");
  }
  function isBlock(el) {
    var d = getComputedStyle(el).display;
    return d === "block" || d === "flex" || d === "grid" || d === "list-item" || d === "table" || d === "table-row" || d === "table-cell";
  }
  function name(el) { return el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""); }
  var out = [], seen = new Set();
  function finish(seg, el) {
    if (!seg.rects.length) return;
    var text = seg.text.replace(/\s+/g, " ").trim();
    if (!text) return;
    var lines = 1, lastR = seg.rects[0];
    for (var i = 1; i < seg.rects.length; i++) {
      var r = seg.rects[i];
      if (r.left < lastR.right - 2 && r.top > lastR.top + 4) lines++;
      lastR = r;
    }
    if (lines > 1) out.push({ text: text.slice(0, 120), chars: text.length, lines: lines, where: name(el), short: text.length <= SHORT });
  }
  function walk(node, seg, el, segs) {
    for (var c = node.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) {
        if (!c.nodeValue.trim()) { seg.text += c.nodeValue; continue; }
        var rg = document.createRange(); rg.selectNodeContents(c);
        Array.prototype.forEach.call(rg.getClientRects(), function (r) { if (r.width > 0.5) seg.rects.push(r); });
        seg.text += c.nodeValue;
      } else if (c.nodeType === 1) {
        if (c.tagName === "BR") { finish(seg, el); seg = { text: "", rects: [] }; continue; }
        if (!vis(c)) continue;
        if (isBlock(c)) { finish(seg, el); seg = { text: "", rects: [] }; continue; }   // a block inside is checked on its own
        var d = getComputedStyle(c).display;
        if (d === "inline-flex" || d === "inline-block" || d === "inline-grid" || c.classList.contains("fr")) {
          seg.rects.push(c.getBoundingClientRect()); seg.text += c.textContent; continue;
        }
        seg = walk(c, seg, el, segs);
      }
    }
    return seg;
  }
  document.querySelectorAll(BLOCKS).forEach(function (el) {
    if (seen.has(el) || !vis(el) || el.closest("details.demo .wq")) return;
    seen.add(el);
    var seg = walk(el, { text: "", rects: [] }, el);
    finish(seg, el);
  });
  // boxes whose content spills out sideways (maths is kept on one line, so a long line could overflow its box)
  var spill = [];
  document.querySelectorAll(".ieqs, .opt, .frow, .tray, .stem, .card, .wq, .s2e-box, .sofar, .feed, .answers, .startline, #drill, .body").forEach(function (el) {
    if (!vis(el)) return;
    if (el.scrollWidth > el.clientWidth + 1) spill.push(name(el) + " " + el.scrollWidth + ">" + el.clientWidth + ' "' + el.textContent.trim().slice(0, 40) + '"');
  });
  return { wraps: out, spill: spill, overflow: document.documentElement.scrollWidth > innerWidth };
};
