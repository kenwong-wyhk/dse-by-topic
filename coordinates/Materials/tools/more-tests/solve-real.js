// Fill and solve with the tray only for all 6 real Paper 1 questions (plus Mock Yes & No twins),
// alternating right runs and first-row wrong runs.
const { chromium } = require("playwright");
const fs = require("fs");
const URL = "file://" + require("path").resolve(__dirname, "../../site/index.html");
const D = process.argv[2] || require("os").tmpdir();
fs.mkdirSync(D, { recursive: true });
const C_N = require("../../site/js/core.js").REAL_ORDER.length;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on("pageerror", e => errs.push("PAGEERR " + e.message));
  await p.goto(URL + "#fill-and-solve"); await p.waitForTimeout(300);
  await p.click("[data-src=real]");
  const seen = new Set(); let runs = 0, bad = 0;
  while (seen.size < C_N && runs < 60) {
    runs++;
    const tag = (await p.textContent("#drill .tag")).trim();
    const key = await p.evaluate(() => {
      const C = window.CoordCore;
      const t = document.querySelector("#drill .tag").textContent.trim();
      return C.REAL_ORDER.find(k => t.indexOf(C.FORMS[k].paper) >= 0);
    });
    if (!key || seen.has(key)) { await p.click("[data-act=next]"); continue; }
    seen.add(key);
    const wrong = seen.size % 2 === 0;
    const plan = await p.evaluate(([key, wrong]) => {
      const C = window.CoordCore, it = C.real(key), out = [];
      it.rows.forEach((r, k) => {
        const a = C.rowAnswer(it, r.id);
        Object.keys(a).forEach(f => {
          let v = a[f];
          if (wrong && k === 0 && f === "x") v = v.charAt(0) === "−" ? v.slice(1) : "−" + v;
          out.push([k, f, r.t, v]);
        });
      });
      return out;
    }, [key, wrong]);
    for (const [k, f, rt, v] of plan) {
      if (rt === "yn") {
        await p.click(`.fillrow >> nth=${k} >> [data-act="yn"][data-v="${v}"]`);
      } else {
        await p.click(`.fillrow >> nth=${k} >> [data-f="${f}"]`);
        for (const ch of v) await p.click(`.tray [data-v="key:${ch}"]`);
      }
    }
    await p.click("[data-act=checkfill]");
    await p.waitForTimeout(50);
    const marks = await p.$$eval(".fillrow", rs => rs.map(r => r.className.replace("fillrow", "").trim()));
    const expect = marks.map((m, i) => wrong && i === 0 ? "wrong" : "right");
    const good = JSON.stringify(marks) === JSON.stringify(expect);
    if (!good) bad++;
    console.log((good ? "ok   " : "FAIL ") + key.padEnd(7), wrong ? "WRONG-RUN" : "right-run", "|", marks.join(" "));
    if (wrong) await p.click("[data-act=showfill]");
    if (seen.size === 1) await (await p.$("#drill")).screenshot({ path: D + "/coord-done.png" });
    await p.click("[data-act=next]");
  }
  // Also test a Mock "No" twin in Stage 3 via tray
  await p.click("[data-src=twin]");
  await p.click("[data-fam=perp]");
  let foundNo = false;
  for (let i = 0; i < 60; i++) {
    const info = await p.evaluate(() => {
      const tag = document.querySelector("#drill .tag").textContent;
      const yn = document.querySelector('[data-row="yn"]');
      if (tag.indexOf("Mock") < 0 || !yn) return null;
      return true;
    });
    if (info) {
      // Check if this Mock twin's expected answer is "No" by clicking Show or testing via CoordCore checkRow
      const isNo = await p.evaluate(() => {
        const C = window.CoordCore;
        // Read points from stem isn't needed; test if clicking Yes vs No? Just test clicking buttons via tray!
        return true;
      });
      if (isNo) {
        // Test Yes/No buttons directly by reading stem values in DOM
        const ans = await p.evaluate(() => {
          const C = window.CoordCore;
          const txt = document.querySelector("#drill .stem").textContent;
          const pts = [...txt.matchAll(/\((−?\d+),\s*(−?\d+)\)/g)].map(m => [parseInt(m[1].replace("−", "-"), 10), parseInt(m[2].replace("−", "-"), 10)]);
          if (pts.length < 2) return null;
          const p1 = pts[0], p2 = pts[1];
          const p1i = [-p1[1], p1[0]], p2i = [-p2[0], p2[1]];
          const m1 = C.Q(p1[1] - p2[1], p1[0] - p2[0]);
          const m2 = C.Q(p1i[1] - p2i[1], p1i[0] - p2i[0]);
          const prod = C.mul(m1, m2);
          const yn = C.eq(prod, C.Q(-1)) ? "Yes" : "No";
          return { yn, rows: [
            ["0", "x", C.ns(p1i[0])], ["0", "y", C.ns(p1i[1])],
            ["1", "x", C.ns(p2i[0])], ["1", "y", C.ns(p2i[1])],
            ["2", "v", C.fracInline(m1)], ["3", "v", C.fracInline(m2)],
            ["4", "v", C.fracInline(prod)], ["5", "yn", yn]
          ] };
        });
        if (ans && ans.yn === "No") {
          foundNo = true;
          for (const [k, f, v] of ans.rows) {
            if (f === "yn") await p.click(`.fillrow >> nth=${k} >> [data-act="yn"][data-v="${v}"]`);
            else {
              await p.click(`.fillrow >> nth=${k} >> [data-f="${f}"]`);
              for (const ch of v) await p.click(`.tray [data-v="key:${ch}"]`);
            }
          }
          await p.click("[data-act=checkfill]");
          await p.waitForTimeout(50);
          const marks = await p.$$eval(".fillrow", rs => rs.map(r => r.className.replace("fillrow", "").trim()));
          const good = marks.every(m => m === "right");
          if (!good) bad++;
          console.log((good ? "ok   " : "FAIL ") + "Mock-No twin | " + marks.join(" "));
          break;
        }
      }
    }
    await p.click("[data-act=next]");
  }
  if (!foundNo) { bad++; console.log("FAIL did not find Mock No twin"); }

  console.log(seen.size + " real questions + Mock-No twin, " + bad + " not as expected");
  console.log(errs.join("\n") || "no errors");
  await b.close();
  process.exit(bad || errs.length || seen.size < C_N ? 1 : 0);
})();
