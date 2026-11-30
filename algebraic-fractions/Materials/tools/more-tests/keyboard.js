// Stage 3 with keyboard only on DSE 2020 P2 Q3: tests uppercase letter, (), ^2, / to bottom, Backspace, Enter advancing and checking.
const { chromium } = require("playwright");
const URL = "file://" + require("path").resolve(__dirname, "../../site/index.html");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [], log = []; p.on("pageerror", e => errs.push(e.message));
  const ok = (what, cond) => log.push((cond ? "ok   " : "FAIL ") + what);
  await p.goto(URL + "#fill-and-solve"); await p.waitForTimeout(300);
  await p.click("[data-src=real]");
  for (let i = 0; i < 15 && !/2020/.test(await p.textContent("#drill .tag")); i++) await p.click("[data-act=next]");
  ok("found DSE 2020", /2020/.test(await p.textContent("#drill .tag")));
  await p.keyboard.type("5(4K-3)-2(4k+3)/(4k+3)(4k-3)");
  ok("first row typed with / moving to bottom", (await p.$$eval(".fillrow >> nth=0 >> .box", bs => bs.map(x => x.textContent.replace(/\s/g, "")))).join("|") === "5(4k−3)−2(4k+3)|(4k+3)(4k−3)");
  await p.keyboard.press("Enter");
  await p.keyboard.type("20k-15-8k-6");
  ok("second row typed", (await p.textContent(".fillrow >> nth=1 >> .box")).replace(/\s/g, "") === "20k−15−8k−6");
  await p.keyboard.press("Enter");
  await p.keyboard.type("12k-21/16k^2-90");
  await p.keyboard.press("Backspace");
  ok("^2 types ² and / moves to bottom", (await p.$$eval(".fillrow >> nth=2 >> .box", bs => bs.map(x => x.textContent.replace(/\s/g, "")))).join("|") === "12k−21|16k²−9");
  await p.keyboard.press("Enter");
  ok("last Enter checks: all right", /All right/.test(await p.textContent("#fillmsg")));
  console.log(log.join("\n")); console.log("errors", errs);
  await b.close();
  process.exit(log.some(l => l.startsWith("FAIL")) || errs.length ? 1 : 0);
})();
