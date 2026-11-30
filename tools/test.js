// Tests the assembled site in Chromium and/or WebKit (Safari engine).
//   node tools/test.js [folder|.] [--webkit|--both]
// 1 hub: no errors, live rows link to trainers, Coming soon rows have no link;
// 2 every trainer opens, has "All topics", and one real answer in it shows on the hub (same storage key and record);
// 3 Practise next picks the right topic and reason; 4 save to a file, clear, load (merge, nothing lost, nothing twice);
// 5 offline: after one visit every page opens with the network off; a new version shows "A new version is ready";
// 6 no short sentence on two lines and no sideways scrolling at MacBook and iPad sizes; tap targets 44 px or more;
// 7 every highlight over a stacked fraction covers the whole fraction (tools/fraction-highlights.js, owner rule 2026-11-30).
const { chromium, webkit } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path"), vm = require("vm");
const args = process.argv.slice(2);
const pos = args.filter(a => !a.startsWith("--"));
const DIR = path.resolve(pos[0] || ".");
const RUN_BOTH = args.includes("--both");
const RUN_WEBKIT = args.includes("--webkit");
const BROWSERS = RUN_BOTH ? [["Chromium", chromium], ["WebKit", webkit]] : RUN_WEBKIT ? [["WebKit", webkit]] : [["Chromium", chromium]];
if (!fs.existsSync(path.join(DIR, "sw.js"))) { console.error("usage: node tools/test.js [assembled site folder|.] [--webkit|--both]"); process.exit(2); }
const probe = require("./wrapprobe.js");
const fracHl = require("./fraction-highlights.js");
const box = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(DIR, "hub", "topics.js"), "utf8"), box);
const HUB = box.window.HUB, live = HUB.topics.filter(t => t.dir);
const STAGE1 = { indices: "#one-step", "change-of-subject": "#one-step", "algebraic-fractions": "#one-step", factorisation: "#first-move", "word-problems": "#spot-the-equation", ratios: "#one-step", inequalities: "#one-step", percentages: "#spot-the-base", coordinates: "#one-step" };
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".woff2": "font/woff2" };

let fails = 0;
function ok(cond, what) { console.log((cond ? "  ok   " : "  FAIL ") + what); if (!cond) fails++; }

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(DIR, p);
  if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" });
  fs.createReadStream(f).pipe(res);
});

async function runBrowser(name, browserType, BASE) {
  if (BROWSERS.length > 1) console.log("\n=== Browser: " + name + " ===");
  const b = await browserType.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  let mouseBroken = false;
  if (name === "WebKit") {
    await p.setContent("<script>window._mc=null;addEventListener('click',e=>window._mc=[e.clientX,e.clientY],true)</script>");
    await p.mouse.click(50, 50);
    const mc = await p.evaluate(() => window._mc);
    mouseBroken = !mc || Math.hypot(mc[0] - 50, mc[1] - 50) > 20;
    if (mouseBroken) console.log("  note WebKit macOS display is asleep (mouse offset " + JSON.stringify(mc) + "); using hit-verified click");
  }
  async function clickEl(target) {
    const loc = typeof target === "string" ? p.locator(target) : target;
    if (!mouseBroken) return loc.click();
    await loc.waitFor({ state: "visible" });
    await loc.evaluate(el => {
      el.scrollIntoView({ block: "center", inline: "nearest" });
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) throw new Error("zero-size element");
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const hit = document.elementFromPoint(cx, cy);
      if (!hit || (!el.contains(hit) && !hit.contains(el))) throw new Error((hit ? hit.tagName : "null") + " intercepts pointer events");
      el.click();
    });
  }
  const hubText = sel => p.locator(sel).innerText();

  console.log("1 hub");
  await p.goto(BASE + "index.html"); await p.waitForTimeout(300);
  ok(await p.locator("a.topic").count() === live.length, live.length + " live rows link to trainers");
  ok(await p.locator(".topic.soon").count() === HUB.topics.length - live.length, (HUB.topics.length - live.length) + " Coming soon rows, no links");
  ok(/Start here/.test(await hubText("#next")), "Practise next says Start here before any practice");

  console.log("2 trainers");
  for (const t of live) {
    await p.goto(BASE + "index.html"); await p.waitForTimeout(150);
    await Promise.all([p.waitForURL(new RegExp(t.dir + "/")), clickEl(`a.topic[href^="${t.dir}/"]`)]); await p.waitForLoadState("load");
    ok(await p.locator("a.hub-back").count() === 1, t.dir + ": opens, with an All topics link");
    const firstTab = await p.evaluate(() => { const a = document.querySelector('a[href^="#"]:not([href="#"])'); return a ? a.getAttribute("href") : ""; });
    await p.goto(p.url().split("#")[0] + (STAGE1[t.dir] || firstTab)); await p.waitForTimeout(400);
    await clickEl(p.locator("#drill .opt").first()); await p.waitForTimeout(150);
    await Promise.all([p.waitForURL(/\/index\.html$/), clickEl("a.hub-back")]); await p.waitForLoadState("load"); await p.waitForTimeout(150);
    const line = await p.locator(`a.topic[href^="${t.dir}/"] .prog`).innerText();
    ok(/^1 answered · (0|100)% right first time · today$/.test(line), t.dir + ": one answer shows on the hub (" + line + ")");
  }

  console.log("3 Practise next");
  const now = Date.now(), D = 864e5;
  const seed = async (recs) => {
    await p.evaluate(recs => { localStorage.clear(); Object.keys(recs).forEach(k => localStorage.setItem(k, JSON.stringify(recs[k]))); }, recs);
    await p.reload(); await p.waitForTimeout(150);
    return { text: (await hubText("#next")).replace(/\s+/g, " "), href: await p.getAttribute("#next", "href") };
  };
  const rec = (v, entries) => ({ v: v, log: entries, prefs: {} });
  const e = (ok, t, extra) => Object.assign({ d: "one", ok: ok, ms: 9000, t: t }, extra || {});
  let r = await seed({ "pct-trainer-v2": rec(2, [e(false, now - 3e5, { tr: "base" }), e(false, now - 2e5, { tr: "base" }), e(true, now - 1e5)]),
    "fact-trainer-v1": rec(1, [e(false, now - 5e5, { d: "fill", trs: ["sign"] })]) });
  ok(/Percentages 1 wrong move made more than once/.test(r.text) && /percentages\/.*#progress$/.test(r.href),
    "repeated wrong moves first: " + r.text);
  r = await seed({ "cos-trainer-v1": rec(1, [0, 1, 2, 3, 4, 5].map(i => e(i < 2, now - i * 1e4))), "wp-trainer-v1": rec(1, [0, 1, 2, 3, 4].map(i => e(true, now - i * 1e4))) });
  ok(/Change of subject Right first time: 33% of your last 6/.test(r.text), "then the lowest score under 80%: " + r.text);
  r = await seed({ "cos-trainer-v1": rec(1, [e(true, now - 9 * D)]), "wp-trainer-v1": rec(1, [e(true, now - D)]) });
  ok(/Change of subject Not practised for 9 days/.test(r.text), "then 7 days or more without practice: " + r.text);
  r = await seed({ "cos-trainer-v1": rec(1, [e(true, now - D)]) });
  const firstNew = live.find(t => t.key !== "cos-trainer-v1").name;
  ok(new RegExp(firstNew + " Not started yet").test(r.text) && !/#/.test(r.href), "then the first topic not started: " + r.text);

  console.log("4 save and load");
  const full = {};
  live.forEach((t, i) => { full[t.key] = rec(t.key === "pct-trainer-v2" ? 2 : 1, [0, 1, 2].map(j => e(j > 0, now - (i * 10 + j) * 6e4))); });
  full["pct-topics"] = { price: false };
  await seed(full);
  const [dl] = await Promise.all([p.waitForEvent("download"), clickEl("#save")]);
  const file = path.join(require("os").tmpdir(), "dse-progress-test.json");
  await dl.saveAs(file);
  const saved = JSON.parse(fs.readFileSync(file, "utf8"));
  ok(saved.app === "dse-by-topic" && Object.keys(saved.items).length === live.length + 1, "the file holds every topic's record and settings (" + Object.keys(saved.items).length + " keys)");
  ok(/^dse-progress-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), "file name " + dl.suggestedFilename());
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem("cos-trainer-v1", JSON.stringify({ v: 1, log: [{ d: "one", ok: true, t: 1, ms: 1 }], prefs: {} })); });
  await p.reload(); await p.waitForTimeout(150);
  await p.setInputFiles("#loadfile", file); await p.waitForTimeout(300);
  ok(await hubText("#msg") === "Loaded " + 3 * live.length + " answers into " + live.length + " topics.", "load merges: " + await hubText("#msg"));
  const cos = await p.evaluate(() => JSON.parse(localStorage.getItem("cos-trainer-v1")).log.length);
  ok(cos === 4, "the answer already on this device is kept (change of subject has " + cos + " answers)");
  ok(await p.evaluate(() => localStorage.getItem("pct-topics")) === JSON.stringify({ price: false }), "settings come back too");
  await p.setInputFiles("#loadfile", file); await p.waitForTimeout(300);
  ok(/Nothing new/.test(await hubText("#msg")), "loading the same file again adds nothing: " + await hubText("#msg"));
  fs.writeFileSync(file, '{"hello": 1}');
  await p.setInputFiles("#loadfile", file); await p.waitForTimeout(300);
  ok(/not a progress file/.test(await hubText("#msg")), "a wrong file is refused: " + await hubText("#msg"));

  console.log("5 offline");
  await p.goto(BASE + "index.html");
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500);
  await ctx.setOffline(true);
  await p.reload(); await p.waitForTimeout(200);
  ok(await p.locator("a.topic").count() === live.length, "the hub opens offline");
  for (const t of live) {
    await p.goto(BASE + t.dir + "/Materials/site/index.html"); await p.waitForTimeout(300);
    ok(await p.locator("#drill").count() === 1 && (await p.title()).length > 0, t.dir + " opens offline");
  }
  await p.goto(BASE + live[0].dir + "/"); await p.waitForTimeout(300);
  ok(/Materials\/site\/index\.html/.test(p.url()), "a topic folder link opens offline (redirect page)");
  await ctx.setOffline(false);
  const swPath = path.join(DIR, "sw.js"), swText = fs.readFileSync(swPath, "utf8");
  fs.writeFileSync(swPath, swText.replace(/var VERSION = "([^"]+)"/, 'var VERSION = "$1-test"'));
  try {
    await p.goto(BASE + "index.html"); await p.waitForTimeout(300);
    await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update())); await p.waitForTimeout(1500);
    ok(await p.locator("#update").isVisible(), "a new version shows the Reload line");
    await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => null), clickEl("#reload")]); await p.waitForTimeout(500);
    const ver = await p.evaluate(() => caches.keys());
    ok(ver.length === 1 && /-test$/.test(ver[0]), "Reload moves to the new version and drops the old copy (" + ver.join(", ") + ")");
  } finally { fs.writeFileSync(swPath, swText); }
  await ctx.close();

  console.log("6 layout at MacBook and iPad sizes");
  const SIZES = [["MacBook 1440x900", { viewport: { width: 1440, height: 900 } }], ["MacBook 1280x800", { viewport: { width: 1280, height: 800 } }],
    ["iPad landscape 1180x820", { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true }],
    ["iPad portrait 820x1180", { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }],
    ["iPad mini portrait 744x1133", { viewport: { width: 744, height: 1133 }, hasTouch: true, isMobile: true }]];
  const long = {};   // the longest progress lines
  live.forEach(t => { long[t.key] = rec(t.key === "pct-trainer-v2" ? 2 : 1, Array.from({ length: 2999 }, (_, j) => e(j % 7 !== 0, now - 13 * D + j, j % 3 ? {} : { tr: "w" + (j % 9) }))); });
  long["pct-trainer-v2"].log.forEach(x => { x.ok = true; delete x.tr; });
  for (const [label, opts] of SIZES) {
    const c = await b.newContext(opts), q = await c.newPage();
    await q.goto(BASE + "index.html");
    await q.evaluate(recs => { Object.keys(recs).forEach(k => localStorage.setItem(k, JSON.stringify(recs[k]))); }, long);
    await q.reload(); await q.waitForTimeout(250);
    await q.evaluate(() => { const m = document.getElementById("msg"); m.textContent = "Loaded 2999 answers into 12 topics."; m.hidden = false; document.getElementById("update").hidden = false; const t = document.getElementById("tip"); t.innerHTML = "Safari can delete your progress after 7 days away.<br>To keep it, tap Share, then Add to Home Screen."; t.hidden = false; });
    const w = await q.evaluate(probe, 100);
    const small = await q.evaluate(() => [...document.querySelectorAll("a, button, label.btn")].filter(el => { const r = el.getBoundingClientRect(); return r.width && r.height < 44; }).map(el => el.textContent.trim().slice(0, 30)));
    ok(!w.wraps.length && !w.spill.length && !w.overflow, label + ": hub, no wrapped sentence or sideways scroll" + (w.wraps.length ? " (" + w.wraps.map(x => x.text).join(" | ") + ")" : ""));
    ok(!small.length, label + ": every link and button is 44 px tall or more" + (small.length ? " (" + small.join(", ") + ")" : ""));
    await q.goto(BASE + live[0].dir + "/Materials/site/index.html"); await q.waitForTimeout(300);
    const band = await q.evaluate(() => { const a = document.querySelector(".hub-back"), h = document.querySelector("header.hero h1"); const ra = a.getBoundingClientRect(), rh = h.getBoundingClientRect(); return { h: ra.height, gap: rh.top - ra.bottom }; });
    ok(band.h >= 44 && band.gap > -2, label + ": All topics link is " + Math.round(band.h) + " px tall and clear of the heading");
    await c.close();
  }

  ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""));
  await b.close();

  console.log("7 highlights over fractions");
  for (const r of await fracHl.run(fracHl.targetsFrom([DIR]), { browserType: browserType, questions: 6 })) {
    ok(!r.problems.length && !r.errors.length, r.name + ": every highlight covers its fractions (" + r.checked + " shaded fractions on " + r.looks + " screens)" +
      (r.problems.length ? ": " + r.problems.slice(0, 3).map(x => x.kind + " \"" + x.text + "\" (" + x.where + ")").join(" | ") : "") +
      (r.errors.length ? "; page error: " + r.errors[0] : ""));
  }
}

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const BASE = "http://127.0.0.1:" + server.address().port + "/";
  for (const [name, browserType] of BROWSERS) {
    await runBrowser(name, browserType, BASE);
  }
  server.close();
  console.log(fails ? "\n" + fails + " FAILED" : "\nall passed");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
