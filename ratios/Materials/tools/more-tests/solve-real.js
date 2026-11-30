// Fill and solve with the tray only for all 3 real HKDSE Paper 1 questions, alternating right runs and first-row wrong runs.
// Also verifies decimal equivalents (0.8 for 2020 and 0.86 for 2023) and zero tips under Stage 3 red crosses.
const { chromium } = require("playwright");
const fs = require("fs");
const URL = "file://" + require("path").resolve(__dirname, "../../site/index.html");
const C_N = require("../../site/js/core.js").REAL_ORDER.length;
const D = process.argv[2] || require("os").tmpdir();
fs.mkdirSync(D, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on("pageerror", e => errs.push("PAGEERR " + e.message));
  await p.goto(URL + "#fill-and-solve"); await p.waitForTimeout(300);
  await p.click("[data-src=real]");
  const seen = new Set(); let runs = 0, bad = 0;
  while (seen.size < C_N && runs < 40) {
    runs++;
    const tag = (await p.textContent("#drill .tag")).trim();
    const key = tag.match(/20\d\d/)[0];
    if (seen.has(key)) { await p.click("[data-act=next]"); continue; }
    seen.add(key);
    const wrong = seen.size % 2 === 0;
    const plan = await p.evaluate(([key, wrong]) => {
      const C = window.RatCore, it = C.real(key), out = [];
      it.rows.forEach((r, k) => {
        const a = C.rowAnswer(it, k);
        Object.keys(a).forEach(f => {
          let v = a[f];
          if (!wrong && r.t === "val" && (key === "2020" || key === "2023")) {
            const dec = C.terminatingDec(r.ans);
            if (dec) v = dec;
          }
          if (wrong && k === 0 && f === "a") v = String(Number(v) + 1);
          out.push([k, f, v]);
        });
      });
      return out;
    }, [key, wrong]);
    for (const [k, f, v] of plan) {
      await p.click(`.fillrow >> nth=${k} >> [data-f="${f}"]`);
      for (const ch of v) await p.click(`.tray [data-v="key:${ch}"]`);
    }
    await p.click("[data-act=checkfill]");
    await p.waitForTimeout(50);
    const marks = await p.$$eval(".fillrow", rs => rs.map(r => r.className.replace("fillrow", "").trim()));
    const expect = marks.map((m, i) => wrong && i === 0 ? "wrong" : "right");
    const hasTip = (await p.locator("#drill .fillrow .trapline, #drill .fillrow .startline").count()) > 0;
    const good = JSON.stringify(marks) === JSON.stringify(expect) && !hasTip;
    if (!good) bad++;
    console.log((good ? "ok   " : "FAIL ") + key.padEnd(5), wrong ? "WRONG-RUN" : "right-run", "|", marks.join(" "));
    if (wrong) await p.click("[data-act=showfill]");
    if (seen.size === 1) await (await p.$("#drill")).screenshot({ path: D + "/rat-done.png" });
    await p.click("[data-act=next]");
  }
  console.log(seen.size + " questions, " + bad + " not as expected");
  console.log(errs.join("\n") || "no errors");
  await b.close();
  process.exit(bad || errs.length || seen.size < C_N ? 1 : 0);
})();
