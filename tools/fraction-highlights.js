// Highlights over stacked fractions (owner rule, 2026-11-30).
//   node tools/fraction-highlights.js [hub folder|trainer folder|site folder ...]
// With no folder it checks every live trainer in hub/topics.js. A trainer folder that is not on the hub yet works too
// (e.g. node tools/fraction-highlights.js ../statistics), so a new trainer can be checked before review.
//
// Why this keeps breaking: a shaded inline span (.sv, .hp.on, .hlv, mark, ...) paints only its own line box.
// A stacked fraction (.fr, inline-flex) is taller than that line, so its top and bottom stick out unshaded.
// The fix is in AGENTS.md ("Highlights over fractions"): each highlight class sets --hlc to its colour and .fr paints
// itself with var(--hlc), which still lets long highlights wrap; short maths-only highlights may also become one box
// with :has(.fr) { display: inline-block }. This test walks the universal start cards, the demo (every example,
// every frame) and the stages (several questions each, every step, Show the answer), and fails when
//   1 a fraction inside a shaded inline span sticks out of the shading (top or bottom);
//   2 a fraction is broken: .fr is not exactly a top (.fn) and a bottom (.fd), e.g. a highlight that opens
//     outside a fraction and closes inside it;
//   3 a highlight marker (‹ « ⟪ ⟬ ›) or a [[ ]] fraction marker shows as text.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), vm = require("vm");

// Runs in the page. Returns the problems it can see now.
function probe() {
  const out = [];
  let checked = 0;
  const alpha = c => { const m = /rgba?\(([^)]*)\)/.exec(c || ""); if (!m) return 0; const p = m[1].split(/[\s,\/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
  const white = c => /^rgba?\(255,\s*255,\s*255/.test(c);
  const spread = sh => {   // largest outset box-shadow spread, in px
    let s = 0;
    if (sh && sh !== "none") sh.split(/,(?![^(]*\))/).forEach(x => {
      if (/inset/.test(x)) return;
      const n = x.replace(/rgba?\([^)]*\)/g, "").match(/-?[\d.]+px/g) || [];
      if (n.length >= 4) s = Math.max(s, parseFloat(n[3]));
    });
    return s;
  };
  const shown = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest("[hidden]") && getComputedStyle(el).visibility !== "hidden"; };
  const label = el => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
  document.querySelectorAll(".fr").forEach(fr => {
    if (!shown(fr)) return;
    const kids = [...fr.children];
    if (kids.length !== 2 || !kids[0].classList.contains("fn") || !kids[1].classList.contains("fd")) {
      out.push({ kind: "broken fraction", text: label(fr.parentElement || fr) });
      return;
    }
    // the nearest shaded box at or above the fraction
    let el = fr, cs;
    while (el && el !== document.body) {
      cs = getComputedStyle(el);
      if ((alpha(cs.backgroundColor) > 0 && !white(cs.backgroundColor)) || cs.backgroundImage !== "none") break;
      el = el.parentElement;
    }
    if (!el || el === document.body || el === fr) return;            // not shaded, or the fraction shades itself
    if (/^inline/.test(cs.display)) checked++;                       // a highlight, not a row or a box
    if (cs.display !== "inline") return;                             // a box (inline-block, block, flex) holds all of its content
    const f = fr.getBoundingClientRect(), s = spread(cs.boxShadow);
    const rects = [...el.getClientRects()].filter(r => r.right > f.left + 1 && r.left < f.right - 1);
    if (!rects.length) return;
    const top = Math.min(...rects.map(r => r.top)) - s, bottom = Math.max(...rects.map(r => r.bottom)) + s;
    const up = top - f.top, down = f.bottom - bottom;
    if (up > 1.5 || down > 1.5) out.push({ kind: "fraction sticks out of its highlight", text: label(el), px: Math.round(Math.max(up, down)) });
  });
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
  let n;
  while ((n = w.nextNode())) {
    if (!/[‹«⟪⟬›]|\[\[|\]\]/.test(n.nodeValue)) continue;
    const p = n.parentElement;
    if (!p || /^(SCRIPT|STYLE)$/.test(p.tagName) || !shown(p)) continue;
    out.push({ kind: "marker shows as text", text: n.nodeValue.trim().slice(0, 60) });
  }
  return { bad: out, checked: checked };
}

// a seeded Math.random, so a failure can be run again
const SEED = "(function(){var s=20261130;Math.random=function(){s=(s*1103515245+12345)%2147483648;return s/2147483648;};})();";

async function checkPage(ctx, url, opts) {
  opts = opts || {};
  const QUESTIONS = opts.questions || 6;
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  const seen = new Map();   // kind + text -> { where, ... }
  let looks = 0, checked = 0;
  async function look(where) {
    looks++;
    const r = await p.evaluate(probe);
    checked += r.checked;
    for (const x of r.bad) {
      const k = x.kind + "|" + x.text;
      if (!seen.has(k)) seen.set(k, Object.assign({ where: where }, x));
    }
  }
  const click = async el => { try { await el.evaluate(e => { e.scrollIntoView({ block: "center" }); e.click(); }); await p.waitForTimeout(40); return true; } catch (e) { return false; } };
  const openDetails = () => p.evaluate(() => document.querySelectorAll("details").forEach(d => { d.open = true; }));

  await p.goto(url); await p.waitForLoadState("load"); await p.waitForTimeout(200);
  await p.evaluate(() => { try { localStorage.clear(); } catch (e) { } });
  await p.reload(); await p.waitForTimeout(200);
  await openDetails(); await look("universal start");

  // the demo: every example, every frame
  const demo = p.locator("#s2e");
  if (await demo.count()) {
    const again = p.locator(".s2e-again button");
    if (await again.count() && await again.isVisible()) await click(again);
    const exs = await p.locator("#s2e [data-ex]").count();
    for (let i = 0; i < Math.max(1, exs); i++) {
      if (exs) await click(p.locator("#s2e [data-ex]").nth(i));
      const play = p.locator("#s2e [data-s2e=play]");
      if (await play.count() && /Pause/.test(await play.innerText())) await click(play);
      const step = p.locator("#s2e [data-s2e=step]");
      for (let k = 0; k < 60; k++) {
        await look("demo " + (i + 1) + ", frame " + (k + 1));
        if (!(await step.count()) || await step.isDisabled()) break;
        await click(step);
      }
    }
  }

  // the stages
  const tabs = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute("href")))]
    .filter(h => h.length > 1 && h !== "#progress" && document.getElementById("drill")));
  const SKIP = /^(focus-|reset|practise|tray|blank|box|letter|carry|retry|checkfill|del|done)/;
  for (const tab of tabs) {
    await p.goto(url.split("#")[0] + tab); await p.waitForTimeout(250);
    let q = 0;
    for (let k = 0; k < 40 * QUESTIONS && q < QUESTIONS; k++) {
      await openDetails(); await look(tab + ", question " + (q + 1));
      const opt = p.locator("#drill .opt:not([disabled])");
      if (await opt.count()) { await click(opt.first()); continue; }
      let acted = false;
      for (const act of ["nextpart", "nextsent", "showfill", "reveal", "yn", "verdict", "cut", "row"]) {
        const b = p.locator("#drill button[data-act=" + act + "]:not([disabled])");
        if (await b.count() && await b.first().isVisible()) { await click(b.first()); acted = true; break; }
      }
      if (acted) continue;
      const next = p.locator("#drill button[data-act=next]:not([disabled])");
      if (await next.count()) { await openDetails(); await look(tab + ", question " + (q + 1) + " end"); await click(next.first()); q++; continue; }
      const other = await p.locator("#drill button[data-act]:not([disabled])").all();
      let any = false;
      for (const b of other) { if (!SKIP.test(await b.getAttribute("data-act")) && await b.isVisible()) { await click(b); any = true; break; } }
      if (!any) break;
    }
  }
  await p.close();
  return { problems: [...seen.values()], looks: looks, checked: checked, errors: errs };
}

function siteOf(dir) {
  if (fs.existsSync(path.join(dir, "Materials", "site", "index.html"))) return path.join(dir, "Materials", "site");
  if (fs.existsSync(path.join(dir, "index.html")) && fs.existsSync(path.join(dir, "js"))) return dir;
  return null;
}

async function run(targets, opts) {
  opts = opts || {};
  // serve "/" from a common root, so a hub and outside trainer folders can be checked in one go
  const root = path.parse(path.resolve(targets[0].site)).root;
  const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
  const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split("?")[0]));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const b = await (opts.browserType || chromium).launch();
  const results = [];
  for (const t of targets) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce", serviceWorkers: "block" });
    await ctx.addInitScript(SEED);
    const url = base + "/" + path.relative(root, path.join(t.site, "index.html")).split(path.sep).map(encodeURIComponent).join("/");
    const r = await checkPage(ctx, url, opts);
    await ctx.close();
    results.push(Object.assign({ name: t.name }, r));
  }
  await b.close(); server.close();
  return results;
}

function targetsFrom(args) {
  const dirs = args.length ? args : [path.join(__dirname, "..")];
  const out = [];
  dirs.forEach(d => {
    d = path.resolve(d);
    if (fs.existsSync(path.join(d, "hub", "topics.js"))) {
      const box = { window: {} };
      vm.runInNewContext(fs.readFileSync(path.join(d, "hub", "topics.js"), "utf8"), box);
      box.window.HUB.topics.filter(t => t.dir).forEach(t => out.push({ name: t.dir, site: path.join(d, t.dir, "Materials", "site") }));
    } else {
      const s = siteOf(d);
      if (!s) throw new Error(d + ": not a hub, trainer or site folder");
      out.push({ name: path.basename(d), site: s });
    }
  });
  return out;
}

module.exports = { probe: probe, run: run, targetsFrom: targetsFrom };

if (require.main === module) {
  (async () => {
    const args = process.argv.slice(2);
    const results = await run(targetsFrom(args.filter(a => !a.startsWith("--"))), { questions: 6 });
    let fails = 0;
    for (const r of results) {
      const good = !r.problems.length && !r.errors.length;
      if (!good) fails++;
      console.log((good ? "  ok   " : "  FAIL ") + r.name + ": highlights over fractions (" + r.checked + " shaded fractions on " + r.looks + " screens)");
      r.problems.slice(0, 8).forEach(x => console.log("         " + x.kind + (x.px ? " by " + x.px + " px" : "") + ": \"" + x.text + "\" (" + x.where + ")"));
      if (r.problems.length > 8) console.log("         ... and " + (r.problems.length - 8) + " more");
      r.errors.slice(0, 3).forEach(e => console.log("         page error: " + e));
    }
    console.log(fails ? "\n" + fails + " FAILED" : "\nall passed");
    process.exit(fails ? 1 : 0);
  })().catch(e => { console.error(e); process.exit(1); });
}
