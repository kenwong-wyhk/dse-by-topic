// Stage 3 for every real question, on a MacBook size with the keyboard only (digits, the point, Enter for the next
// box) and clicks on the digit strip and the conclusion. Each question must end "All correct".
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL + '#fill-and-solve'); await p.click('[data-src=real]');
  const done = new Set(); let fails = 0;
  for (let n = 0; n < 30 && done.size < 6; n++) {
    const tag = (await p.textContent('#drill .tag')).trim();
    const key = /2013|2014|2017|2018|2020|2023/.exec(tag)[0];
    if (!done.has(key)) {
      const ans = await p.evaluate(k => { const C = window.RndCore, it = C.real(k); return it.rows.map((r, i) => ({ t: r.t, a: C.rowAnswer(it, i) })); }, key);
      for (let i = 0; i < ans.length; i++) {
        const r = ans[i];
        if (r.t === 'rnd') { await p.click(`.fillrow >> nth=${i} >> .dg[data-j="${r.a.c}"]`); await p.keyboard.type(r.a.n); await p.keyboard.press('Enter'); }
        else if (r.t === 'num') { await p.click(`.fillrow >> nth=${i} >> .box`); await p.keyboard.type(r.a.n); await p.keyboard.press('Enter'); }
        else await p.click(`.fillrow >> nth=${i} >> .vb[data-v="${r.a.v}"]`);
      }
      if (await p.locator('[data-act=checkfill]').count()) await p.click('[data-act=checkfill]');
      const v = await p.locator('#drill .verdict').first().textContent().catch(() => '');
      const good = /All correct/.test(v);
      console.log((good ? 'ok   ' : 'FAIL ') + tag + ' ' + v);
      if (!good) fails++;
      done.add(key);
    }
    await p.click('[data-act=next]');
  }
  console.log('errors', errs);
  await b.close();
  process.exit(fails || errs.length || done.size < 6 ? 1 : 0);
})();
