// Stage 3 with keyboard only on DSE 2019 Q2: tests uppercase letter, (), ^2, / to bottom, Backspace, Enter advancing and checking.
const { chromium } = require("playwright");
const URL = "file://" + require("path").resolve(__dirname, "../../site/index.html");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [], log = []; p.on("pageerror", e => errs.push(e.message));
  const ok = (what, cond) => log.push((cond ? "ok   " : "FAIL ") + what);
  await p.goto(URL + "#fill-and-solve"); await p.waitForTimeout(300);
  await p.click("[data-src=real]");
  for (let i = 0; i < 15 && !/2019/.test(await p.textContent("#drill .tag")); i++) await p.click("[data-act=next]");
  ok("found DSE 2019", /2019/.test(await p.textContent("#drill .tag")));
  await p.keyboard.type("3(5X-4)-2(7x-6)/(7x-6)(5x-4)");
  ok("first row typed with / moving to bottom", (await p.$$eval(".fillrow >> nth=0 >> .box", bs => bs.map(x => x.textContent.replace(/\s/g, "")))).join("|") === "3(5x−4)−2(7x−6)|(7x−6)(5x−4)");
  await p.keyboard.press("Enter");
  await p.keyboard.type("15x-12-14x+12");
  ok("second row typed", (await p.textContent(".fillrow >> nth=1 >> .box")).replace(/\s/g, "") === "15x−12−14x+12");
  await p.keyboard.press("Enter");
  await p.keyboard.type("x/35x^2-58x+240");
  await p.keyboard.press("Backspace");
  ok("^2 types ² and / moves to bottom", (await p.$$eval(".fillrow >> nth=2 >> .box", bs => bs.map(x => x.textContent.replace(/\s/g, "")))).join("|") === "x|35x²−58x+24");
  await p.keyboard.press("Enter");
  ok("last Enter checks: all correct", /All correct/.test(await p.textContent("#fillmsg")));
  console.log(log.join("\n")); console.log("errors", errs);
  await b.close();
  process.exit(log.some(l => l.startsWith("FAIL")) || errs.length ? 1 : 0);
})();
