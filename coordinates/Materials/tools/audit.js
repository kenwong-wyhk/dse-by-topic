// Readability, contrast, font-size, overflow, and touch-target audit across MacBook and iPad sizes.
const { chromium } = require("playwright");
const fs = require("fs");
const URL = "file://" + require("path").resolve(__dirname, "../site/index.html");
const S = process.argv[2] || require("os").tmpdir();
fs.mkdirSync(S, { recursive: true });
const SIZES = [
  ["MacBook 1440x900", { viewport: { width: 1440, height: 900 } }],
  ["MacBook 1280x800", { viewport: { width: 1280, height: 800 } }],
  ["iPad portrait 820x1180", { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ["iPad landscape 1180x820", { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ["iPad mini portrait 744x1133", { viewport: { width: 744, height: 1133 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
];

function probe() {
  function rgb(s) { const m = s.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 1]; }
  function lum(c) { const a = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }
  function bgOf(el) {
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e), c = rgb(cs.backgroundColor);
      if ((c[3] === undefined || c[3] > 0.5) && cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent") return c;
    }
    return [255, 255, 255, 1];
  }
  function vis(el) { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && !el.closest("[hidden]") && !el.closest(".sr"); }
  function name(el) { return el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : "") + ' "' + (el.textContent || el.value || "").trim().slice(0, 30) + '"'; }
  const out = { contrast: [], small: {}, targets: [], measure: [] };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set(); let n;
  while ((n = walker.nextNode())) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement; if (!el || seen.has(el) || !vis(el)) continue; seen.add(el);
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), isSvg = el instanceof SVGElement;
    const fg = rgb(isSvg ? cs.fill : cs.color);
    let op = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
    const bg = bgOf(el), l1 = lum(fg), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const large = fs >= 24 || (fs >= 18.66 && parseInt(cs.fontWeight) >= 700);
    const disabled = el.closest(":disabled");
    if (!disabled && op > 0.9 && ratio < (large ? 3 : 4.5)) out.contrast.push(name(el) + " ratio " + ratio.toFixed(2) + " " + (isSvg ? cs.fill : cs.color) + " on rgb(" + bg.slice(0, 3) + ")");
    const k = Math.round(fs * 10) / 10; if (fs < 15.5) out.small[k + "px"] = (out.small[k + "px"] || []).concat([name(el)]).slice(0, 4);
  }
  document.querySelectorAll("a[href], button, select, input, summary, [role=button]").forEach(el => {
    if (!vis(el)) return;
    const r = el.getBoundingClientRect();
    if (r.height < 44 || r.width < 44) out.targets.push(name(el) + " " + Math.round(r.width) + "x" + Math.round(r.height));
  });
  document.querySelectorAll("p, li, .stem, .s2e-cap").forEach(el => {
    if (!vis(el) || el.closest(".opts")) return;
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), w = el.getBoundingClientRect().width;
    const cpl = w / (fs * 0.47);
    if (cpl > 85 && el.textContent.trim().length > 90) out.measure.push(name(el) + " ~" + Math.round(cpl) + " chars/line");
  });
  out.overflow = document.documentElement.scrollWidth > innerWidth;
  return out;
}

(async () => {
  const b = await chromium.launch();
  const report = {};
  for (const [label, opts] of SIZES) {
    const ctx = await b.newContext(opts);
    const p = await ctx.newPage();
    const errs = [];
    p.on("pageerror", e => errs.push(e.message));
    const R = report[label] = {};
    const take = async (where) => { R[where] = await p.evaluate(probe); };
    await p.goto(URL + "#one-step"); await p.waitForTimeout(300);
    await take("top + stage 1");
    await p.locator("#drill .opt").first().click(); await take("stage 1 answered");
    await p.goto(URL + "#step-by-step"); await p.waitForTimeout(200);
    await take("stage 2");
    await p.locator("#drill .opt").first().click(); await take("stage 2 answered");
    await p.goto(URL + "#fill-and-solve"); await p.waitForTimeout(200);
    await p.click("[data-act=checkfill]"); await take("stage 3 checked");
    await p.click("[data-act=showfill]");
    await p.evaluate(() => document.querySelectorAll("#drill details").forEach(d => d.open = true));
    await take("stage 3 solution");
    await p.goto(URL + "#progress"); await p.waitForTimeout(200); await take("progress");
    if (label.startsWith("iPad portrait") || label.startsWith("MacBook 1440")) {
      await p.goto(URL + "#fill-and-solve"); await p.waitForTimeout(200);
      await p.screenshot({ path: `${S}/COORD-${label.split(" ")[0]}-${label.includes("portrait") ? "p" : "l"}.png`, fullPage: true });
    }
    R.errors = errs;
    await ctx.close();
  }
  let bad = 0;
  for (const [label, R] of Object.entries(report)) {
    console.log("\n=== " + label + (R.errors.length ? " ERRORS " + R.errors : ""));
    if (R.errors.length) bad++;
    const agg = { contrast: new Set(), targets: new Set(), measure: new Set(), small: {}, overflow: [] };
    for (const [where, r] of Object.entries(R)) {
      if (where === "errors") continue;
      r.contrast.forEach(x => agg.contrast.add(x));
      r.targets.forEach(x => agg.targets.add(x.replace(/"[^"]*"/, m => m.slice(0, 22) + '"')));
      r.measure.forEach(x => agg.measure.add(where + ": " + x));
      for (const [k, v] of Object.entries(r.small)) agg.small[k] = (agg.small[k] || []).concat(v).slice(0, 5);
      if (r.overflow) agg.overflow.push(where);
    }
    if (agg.overflow.length || agg.contrast.size || (/iPad/.test(label) && agg.targets.size)) bad++;
    console.log("overflow:", agg.overflow.join(", ") || "none");
    console.log("low contrast (" + agg.contrast.size + "):"); [...agg.contrast].slice(0, 12).forEach(x => console.log("  " + x));
    console.log("text under 15.5px:"); for (const [k, v] of Object.entries(agg.small)) console.log("  " + k + ": " + [...new Set(v)].join(" | "));
    console.log("touch targets under 44px (" + agg.targets.size + "):"); [...agg.targets].slice(0, 40).forEach(x => console.log("  " + x));
    console.log("long lines (" + agg.measure.size + "):"); [...agg.measure].slice(0, 8).forEach(x => console.log("  " + x));
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
