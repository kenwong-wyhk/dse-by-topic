// Stage 3 with keyboard only on DSE 2020 Q4 and DSE 2023 Q6:
// tests digits, : advancing within a row, / and . in value boxes, Backspace, Enter/Tab advancing and checking.
const { chromium } = require("playwright");
const URL = "file://" + require("path").resolve(__dirname, "../../site/index.html");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [], log = []; p.on("pageerror", e => errs.push(e.message));
  const ok = (what, cond) => log.push((cond ? "ok   " : "FAIL ") + what);
  await p.goto(URL + "#fill-and-solve"); await p.waitForTimeout(300);
  await p.click("[data-src=real]");

  // Find DSE 2020 Q4
  for (let i = 0; i < 15 && !/2020/.test(await p.textContent("#drill .tag")); i++) await p.click("[data-act=next]");
  ok("found DSE 2020", /2020/.test(await p.textContent("#drill .tag")));
  await p.keyboard.type("4:3");
  ok("first ratio row typed with : advancing", (await p.$$eval(".fillrow >> nth=0 >> .box", bs => bs.map(x => x.textContent.replace(/\s/g, "")))).join("|") === "4|3");
  await p.keyboard.press("Tab");
  await p.keyboard.type("12:14:90");
  await p.keyboard.press("Backspace");
  ok("3-term ratio row typed with : and Backspace", (await p.$$eval(".fillrow >> nth=1 >> .box", bs => bs.map(x => x.textContent.replace(/\s/g, "")))).join("|") === "12|14|9");
  await p.keyboard.press("Enter");
  await p.keyboard.type("4/5");
  ok("value row typed with /", (await p.textContent(".fillrow >> nth=2 >> .box")).replace(/\s/g, "") === "4/5");
  await p.keyboard.press("Enter");
  ok("last Enter checks: all correct", /All correct/.test(await p.textContent("#fillmsg")));

  // Next find DSE 2023 Q6 to test . in a value box (43/50 as 0.86)
  await p.click("[data-act=next]");
  for (let i = 0; i < 15 && !/2023/.test(await p.textContent("#drill .tag")); i++) await p.click("[data-act=next]");
  ok("found DSE 2023", /2023/.test(await p.textContent("#drill .tag")));
  await p.keyboard.type("6:7");
  await p.keyboard.press("Enter");
  await p.keyboard.type("6:7:17");
  await p.keyboard.press("Enter");
  await p.keyboard.type("0.86");
  ok("value row typed with .", (await p.textContent(".fillrow >> nth=2 >> .box")).replace(/\s/g, "") === "0.86");
  await p.keyboard.press("Enter");
  ok("2023 Enter checks: all correct", /All correct/.test(await p.textContent("#fillmsg")));

  console.log(log.join("\n")); console.log("errors", errs);
  await b.close();
  process.exit(log.some(l => l.startsWith("FAIL")) || errs.length ? 1 : 0);
})();
