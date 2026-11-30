// No short sentence on two lines (owner, 2026-11-29). Walks the page at MacBook and iPad sizes through the cards
// (every worked example open), every frame of the demo, and many questions in each stage (wrong picks, so the feedback
// shows too), and lists each piece of text that breaks onto a second line, and each box whose maths spills out.
// A wrapped piece of 75 characters or fewer is a failure; longer ones are listed for a look.
// Run: node tools/wraps.js [questions per stage, default 10]
const { chromium } = require("playwright");
const probe = require("./wrapprobe.js");
const URL = "file://" + require("path").resolve(__dirname, "../site/index.html");
const N = +(process.argv[2] || 10);
const SIZES = [
  ["MacBook 1440x900", { viewport: { width: 1440, height: 900 } }],
  ["MacBook 1280x800", { viewport: { width: 1280, height: 800 } }],
  ["iPad landscape 1180x820", { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true }],
  ["iPad portrait 820x1180", { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }],
  ["iPad mini portrait 744x1133", { viewport: { width: 744, height: 1133 }, hasTouch: true, isMobile: true }],
];

(async () => {
  const b = await chromium.launch();
  let shortFails = 0, spills = 0;
  for (const [label, opts] of SIZES) {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => { try { localStorage.clear(); } catch (e) { } });
    const p = await ctx.newPage();
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    const found = new Map(), spill = new Set();
    const take = async (where) => {
      const r = await p.evaluate(probe, 75);
      r.wraps.forEach(w => { const k = w.text; if (!found.has(k)) found.set(k, Object.assign({ at: where }, w)); });
      r.spill.forEach(s => spill.add(where + ": " + s));
      if (r.overflow) spill.add(where + ": the page scrolls sideways");
    };
    await p.goto(URL + "#spot-the-equation"); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelectorAll(".starts details").forEach(d => d.open = true));
    await take("cards");
    for (const mode of ["change", "plain"]) {
      await p.click(`[data-mode="${mode}"]`);
      const play = p.locator("[data-s2e=play]");
      if ((await play.innerText()).trim() === "Pause") await play.click();
      for (let i = 0; i < 8; i++) {
        await take("demo " + mode);
        if (await p.locator("[data-s2e=step]").isDisabled()) break;
        await p.click("[data-s2e=step]");
      }
      await take("demo " + mode + " end");
    }
    for (let i = 0; i < N; i++) {
      await take("stage 1");
      await p.click('#drill .opt[data-i="1"]'); await take("stage 1 wrong");
      await p.click("#drill [data-act=next]");
    }
    for (const src of ["real", "twin"]) {
      await p.goto(URL + "#step-by-step"); await p.waitForTimeout(100);
      await p.click(`[data-src="${src}"]`);
      for (let i = 0; i < (src === "real" ? 10 : N); i++) {
        for (let s = 0; s < 8; s++) {
          await take("stage 2 " + src);
          await p.click('#drill .opt[data-i="1"]'); await take("stage 2 " + src + " wrong");
          if (await p.locator("#drill [data-act=nextsent]").count()) await p.click("#drill [data-act=nextsent]"); else break;
        }
        await p.click("#drill [data-act=next]");
      }
      await p.goto(URL + "#fill-and-solve"); await p.waitForTimeout(100);
      for (let i = 0; i < (src === "real" ? 10 : N); i++) {
        await take("stage 3 " + src);
        await p.click("#drill [data-act=checkfill]"); await take("stage 3 " + src + " checked");
        await p.click("#drill [data-act=showfill]");
        if (await p.locator("#ans").count()) {
          await p.fill("#ans", "1").catch(() => {});
          await p.click("#ansform button[type=submit]").catch(() => {});
          if (await p.locator("[data-act=reveal]").count()) await p.click("[data-act=reveal]");
        }
        await p.evaluate(() => document.querySelectorAll("#drill details").forEach(d => d.open = true));
        await take("stage 3 " + src + " answers");
        await p.click("#drill [data-act=next]");
      }
    }
    await p.goto(URL + "#progress"); await p.waitForTimeout(100); await take("progress");
    const list = [...found.values()], bad = list.filter(w => w.short), long = list.filter(w => !w.short);
    shortFails += bad.length; spills += spill.size;
    console.log("\n=== " + label + (errs.length ? "  ERRORS: " + errs.join(" | ") : ""));
    console.log("short sentences on two lines (" + bad.length + "):");
    bad.slice(0, 40).forEach(w => console.log("  [" + w.at + "] " + w.where + " (" + w.chars + " chars, " + w.lines + " lines): " + w.text));
    console.log("long sentences on two lines (" + long.length + "):");
    long.slice(0, 12).forEach(w => console.log("  [" + w.at + "] " + w.where + " (" + w.chars + " chars): " + w.text));
    console.log("spills (" + spill.size + "):"); [...spill].slice(0, 15).forEach(s => console.log("  " + s));
    await ctx.close();
  }
  await b.close();
  console.log("\n" + (shortFails ? shortFails + " short sentences break onto two lines" : "no short sentence breaks onto two lines") + "; " + spills + " spills");
  process.exit(shortFails || spills ? 1 : 0);
})();
