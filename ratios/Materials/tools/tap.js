// Touch run-through at iPad size: every control used by tapping only, no mouse.
const { chromium } = require("playwright");
const URL = "file://" + require("path").resolve(__dirname, "../site/index.html");
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = [], log = [];
  p.on("pageerror", e => errs.push(e.message));
  const ok = (what, cond) => log.push((cond ? "ok   " : "FAIL ") + what);
  await p.goto(URL + "#one-step");
  ok("media: hover none, pointer coarse", await p.evaluate(() => matchMedia("(hover: none)").matches && matchMedia("(pointer: coarse)").matches));

  // Demo
  await p.tap('[data-ex="2020"]'); await p.tap("[data-s2e=play]");
  const n0 = await p.locator(".s2e-lines .ieqs .l").count();
  await p.tap("[data-s2e=step]"); await p.tap("[data-s2e=step]");
  ok("demo Next step by tap adds lines", (await p.locator(".s2e-lines .ieqs .l").count()) > n0);
  const bg = await p.evaluate(() => getComputedStyle(document.querySelector("[data-s2e=step]")).backgroundColor);
  ok("tapped button does not stay blue (" + bg + ")", bg === "rgb(255, 255, 255)");
  await p.tap('[data-ex="2023"]'); await p.waitForTimeout(200);
  ok("demo switch to all three letters", (await p.getAttribute('[data-ex="2023"]', "aria-pressed")) === "true");
  await p.tap("[data-s2e=hide]");
  ok("demo folds", await p.evaluate(() => document.querySelector(".s2e-body").hidden));
  await p.tap("[data-s2e=show]");
  ok("demo comes back", await p.evaluate(() => !document.querySelector(".s2e-body").hidden));

  // Universal start card
  await p.tap("details.topic[data-topic=start] > summary");
  ok("card folds by tap", await p.evaluate(() => !document.querySelector("details.topic[data-topic=start]").open));
  await p.tap("details.topic[data-topic=start] > summary");
  await p.tap("details.demo summary >> nth=0");
  ok("worked example opens by tap", await p.evaluate(() => document.querySelector("details.demo").open));

  // Stage 1
  await p.tap("#drill .opt >> nth=0");
  ok("stage 1 answer by tap", (await p.locator("#drill .opt:disabled").count()) === 4);
  await p.tap("[data-act=next]");
  ok("stage 1 next question", (await p.locator("#drill .opt:not(:disabled)").count()) === 4);
  await p.tap("[data-sk=lcm]");
  ok("step filter by tap", (await p.getAttribute("[data-sk=lcm]", "aria-pressed")) === "true");
  await p.tap('#drill .opt[data-i="1"]');
  ok("wrong pick shows move and working", (await p.locator("#drill .feed .startline").count()) === 1 && (await p.locator("#drill .feed .ieqs .last").count()) === 1);
  await p.tap("[data-sk=all]");

  // Stage 2
  await p.tap("nav.tabs a[data-tab=step]"); await p.waitForTimeout(200);
  ok("tab by tap", (await p.evaluate(() => location.hash)) === "#step-by-step");
  await p.tap("[data-fam=join]");
  ok("family filter by tap", (await p.getAttribute("[data-fam=join]", "aria-pressed")) === "true");
  while (await p.locator("#drill .opt:not(:disabled)").count()) {
    await p.tap("#drill .opt:not(:disabled) >> nth=0");
    if (await p.locator("[data-act=nextpart]").count()) await p.tap("[data-act=nextpart]"); else break;
  }
  ok("stage 2 ends with universal start", /Universal start/.test(await p.textContent("#drill .feed")));
  await p.tap("[data-act=carry]"); await p.waitForTimeout(200);
  ok("carry question to Fill and solve", (await p.evaluate(() => location.hash)) === "#fill-and-solve");
  await p.tap("[data-fam=all]");

  // Stage 3
  await p.waitForTimeout(200);
  ok("first box starts active", (await p.locator("#drill .box.on[data-act=blank]").count()) === 1);
  await p.tap('.tray [data-v="key:1"]'); await p.tap('.tray [data-v="key:2"]');
  ok("tray writes digits", (await p.textContent(".box.on")).replace(/\s/g, "") === "12");
  await p.tap(".tray [data-v=del]");
  ok("delete key", (await p.textContent(".box.on")).replace(/\s/g, "") === "1");
  await p.tap(".tray [data-v=done]");
  ok("Next moves to next box", (await p.textContent(".box.on")).replace(/\s/g, "") === "?");
  await p.tap("[data-act=checkfill]");
  ok("stage 3 check marks rows", (await p.locator(".fillrow .mark").count()) >= 1);
  const rowsCount = await p.locator(".fillrow").count();
  await p.tap("[data-act=showfill]");
  ok("answers shown", (await p.locator("#drill .feed:not([hidden])").count()) === 1 && (await p.locator(".fillrow.shown, .fillrow.right").count()) === rowsCount);

  // Progress
  await p.tap("nav.tabs a[data-tab=progress]"); await p.waitForTimeout(300);
  ok("progress shows tiles (" + await p.locator(".tile").count() + ")", (await p.locator(".tile").count()) === 3);
  await p.tap("td.act [data-act=practise] >> nth=0"); await p.waitForTimeout(300);
  ok("practise by tap opens a set", (await p.locator(".focusbar").count()) === 1);

  console.log(log.join("\n"));
  console.log("errors", errs);
  await b.close();
  process.exit(log.some(l => l.startsWith("FAIL")) || errs.length ? 1 : 0);
})();
