// Stage 3 with keyboard only on DSE 2026 Q3 and DSE 2022 Q7:
// tests comma moving x->y, unknown letter, / moving top->bottom, Backspace, decimal acceptance, Enter advancing and checking.
const { chromium } = require("playwright");
const URL = "file://" + require("path").resolve(__dirname, "../../site/index.html");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [], log = []; p.on("pageerror", e => errs.push(e.message));
  const ok = (what, cond) => log.push((cond ? "ok   " : "FAIL ") + what);
  await p.goto(URL + "#fill-and-solve"); await p.waitForTimeout(300);
  await p.click("[data-src=real]");

  // Find DSE 2026 Q3
  for (let i = 0; i < 15 && !/2026 Q3/.test(await p.textContent("#drill .tag")); i++) await p.click("[data-act=next]");
  ok("found DSE 2026 Q3", /2026 Q3/.test(await p.textContent("#drill .tag")));
  await p.keyboard.type("-6,5-R");
  ok("comma moved x->y and R mapped to r", (await p.$$eval(".fillrow >> nth=0 >> .box", bs => bs.map(x => x.textContent.replace(/\s/g, "")))).join("|") === "−6|5−r");
  await p.keyboard.press("Enter");
  await p.keyboard.type("-0.5");
  await p.keyboard.press("Enter");
  await p.keyboard.type("4-r/-80");
  await p.keyboard.press("Backspace");
  ok("/ moved top->bottom and Backspace worked", (await p.$$eval(".fillrow >> nth=2 >> .box", bs => bs.map(x => x.textContent.replace(/\s/g, "")))).join("|") === "4−r|−8");
  await p.keyboard.press("Enter");
  await p.keyboard.type("20");
  await p.keyboard.press("Enter");
  ok("2026 Q3 Enter checks: all correct", /All correct/.test(await p.textContent("#fillmsg")));

  // Find DSE 2022 Q7 (tests decimal 0.625)
  for (let i = 0; i < 15 && !/2022 Q7/.test(await p.textContent("#drill .tag")); i++) await p.click("[data-act=next]");
  ok("found DSE 2022 Q7", /2022 Q7/.test(await p.textContent("#drill .tag")));
  await p.keyboard.type("5,12");
  await p.keyboard.press("Enter");
  await p.keyboard.type("-3,7");
  await p.keyboard.press("Enter");
  await p.keyboard.type("0.625");
  await p.keyboard.press("Enter");
  ok("2022 Q7 accepts decimal 0.625", /All correct/.test(await p.textContent("#fillmsg")));

  console.log(log.join("\n")); console.log("errors", errs);
  await b.close();
  process.exit(log.some(l => l.startsWith("FAIL")) || errs.length ? 1 : 0);
})();
