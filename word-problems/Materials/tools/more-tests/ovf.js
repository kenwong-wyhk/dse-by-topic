const { chromium } = require('playwright');
const S = process.argv[2] || require('os').tmpdir();
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 360, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0, n = 0;
  for (const tab of ['spot-the-equation', 'step-by-step']) {
    await p.goto('file://' + require('path').resolve(__dirname, '../../site/index.html') + '#' + tab);
    await p.waitForTimeout(500);
    for (let i = 0; i < 40; i++) {
      const r = await p.evaluate(() => ({
        page: document.documentElement.scrollWidth > innerWidth,
        opts: [...document.querySelectorAll('#drill .opt')].filter(o => o.scrollWidth > o.clientWidth + 1).map(o => o.textContent)
      }));
      n++;
      if (r.page || r.opts.length) { bad++; console.log(tab, JSON.stringify(r)); }
      if (i === 0) await p.locator('#drill').screenshot({ path: S + '/phone-' + tab + '.png' });
      const skip = p.locator('#drill button', { hasText: /Skip|Next/ }).first();
      if (await skip.count() === 0) break;
      await skip.click(); await p.waitForTimeout(60);
    }
  }
  await p.goto('file://' + require('path').resolve(__dirname, '../../site/index.html') + '');
  await p.waitForTimeout(500);
  await p.locator('.starts .card').nth(1).screenshot({ path: S + '/card-compare.png' });
  console.log('screens', n, 'bad', bad, 'errors', errs);
  await b.close();
})();
