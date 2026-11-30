const { chromium } = require('playwright');
const OUT = process.argv[2] || require('os').tmpdir(); const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html') + '';
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [name, opt] of [['mac', { viewport: { width: 1470, height: 830 } }], ['ipadp', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }]]) {
    const ctx = await b.newContext(opt); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    const tap = async (sel) => { if (opt.hasTouch) await p.tap(sel); else await p.click(sel); await p.waitForTimeout(80); };
    const dshot = async (n) => { await p.waitForTimeout(150); const el = await p.$('#drill'); await el.screenshot({ path: `${OUT}/${name}-${n}.png` }); };
    await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(400);
    // fill every box with the first tray choice (mostly wrong)
    for (let i = 0; i < 12; i++) { const t = await p.$('#drill .tray button'); if (!t) break; const act = await p.$('#drill .box.on, #drill .sign.on'); if (!act) break; await t.click(); await p.waitForTimeout(60); }
    await dshot('10-s3-filled');
    await tap('#drill [data-act=checkfill]'); await dshot('11-s3-checked');
    await tap('#drill [data-act=showfill]'); await dshot('12-s3-shown');
    await p.fill('#ans', '123'); await tap('#ansform button[type=submit]'); await dshot('13-s3-wrongans');
    await tap('#drill [data-act=reveal]'); await dshot('14-s3-solution');
    // progress after a few answers
    await p.goto(URL + '#progress'); await p.waitForTimeout(300); await dshot('15-progress');
    await ctx.close();
  }
  console.log('errors', errs); await b.close();
})();
