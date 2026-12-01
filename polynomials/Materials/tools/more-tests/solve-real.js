// Stage 3 for every real question (2012–2026 and Mock 1), on a MacBook size with the keyboard only (digits, the minus sign, the
// point, / for a fraction, Enter for the next box) and a click on the conclusion. Each question must end "All correct".
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL + '#fill-and-solve'); await p.click('[data-src=real]');
  const all = await p.evaluate(() => window.PolyCore.REAL_ORDER);
  const done = new Set(); let fails = 0;
  for (let n = 0; n < 120 && done.size < all.length; n++) {
    const tag = (await p.textContent('#drill .tag')).trim();
    const key = await p.evaluate(t => { const F = window.PolyCore.FORMS; return Object.keys(F).filter(k => t.indexOf(F[k].paper) >= 0)[0]; }, tag);
    if (!done.has(key)) {
      const ans = await p.evaluate(k => { const C = window.PolyCore, it = C.real(k); return it.rows.map((r, i) => ({ t: r.t, a: C.rowAnswer(it, i) })); }, key);
      for (let i = 0; i < ans.length; i++) {
        const r = ans[i];
        if (r.t === 'num') { await p.click(`.fillrow >> nth=${i} >> .box`); await p.keyboard.type(r.a.n); await p.keyboard.press('Enter'); }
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
  process.exit(fails || errs.length || done.size < all.length ? 1 : 0);
})();
