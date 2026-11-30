// A student's walk through the trainer: first visit, demo, stage 1-3 right and wrong, progress.
const { chromium, devices } = require('playwright');
const OUT = process.argv[2] || require('os').tmpdir(); const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html') + '';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const cfgs = [['mac', { viewport: { width: 1470, height: 830 } }], ['ipad', { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true }], ['ipadp', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }]];
  for (const [name, opt] of cfgs) {
    const ctx = await b.newContext(opt); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(name + ' console: ' + m.text()); });
    const shot = async (n, full) => { await p.waitForTimeout(150); await p.screenshot({ path: `${OUT}/${name}-${n}.png`, fullPage: !!full }); };
    const tap = async (sel) => { if (opt.hasTouch) await p.tap(sel); else await p.click(sel); };
    await p.goto(URL); await p.waitForTimeout(600); await shot('01-first');
    // demo: let it play
    await p.evaluate(() => document.querySelector('#s2e').scrollIntoView({ block: 'center' })); await p.waitForTimeout(6000); await shot('02-demo');
    // stage 1
    await p.goto(URL + '#spot-the-equation'); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#trainer-h').scrollIntoView()); await shot('03-s1');
    // pick a wrong one
    const wrongI = await p.evaluate(() => { const bs = [...document.querySelectorAll('#drill .opt')]; return bs.findIndex(b => b.getAttribute('data-i') !== '0'); });
    await tap(`#drill .opt >> nth=${wrongI}`); await shot('04-s1-wrong');
    await tap('#drill [data-act=next]'); await p.waitForTimeout(200);
    await tap('#drill .opt[data-i="0"]'); await shot('05-s1-right');
    // stage 2
    await p.goto(URL + '#step-by-step'); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('#trainer-h').scrollIntoView()); await shot('06-s2');
    let wrong = true;
    for (let k = 0; k < 6; k++) {
      const has = await p.$('#drill .opt:not(:disabled)'); if (!has) break;
      if (wrong) { await tap('#drill .opt:not([data-i="0"]):not(:disabled) >> nth=0'); await shot('07-s2-wrong'); wrong = false; }
      else { await tap('#drill .opt[data-i="0"]:not(:disabled)'); }
      await p.waitForTimeout(150);
      const nx = await p.$('#drill [data-act=nextsent]'); if (nx) { await nx.click(); await p.waitForTimeout(150); }
    }
    await shot('08-s2-done');
    // stage 3
    await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('#trainer-h').scrollIntoView()); await shot('09-s3');
    await ctx.close();
  }
  console.log('errors', errs); await b.close();
})();
