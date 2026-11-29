const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html') + '';
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const hash of ['#spot-the-equation', '#step-by-step', '#fill-and-solve']) {
    const p = await b.newPage({ viewport: { width: 1470, height: 830 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL + hash); await p.waitForTimeout(4200);
    const before = await p.textContent('#drill .tnum');
    await p.evaluate(() => document.querySelector('#trainer-h').scrollIntoView()); await p.waitForTimeout(1300);
    const after = await p.textContent('#drill .tnum');
    let shown = '';
    if (hash === '#spot-the-equation') { await p.click('#drill .opt[data-i="0"]'); shown = await p.textContent('#drill .verdict'); }
    if (hash === '#step-by-step') { for (let i = 0; i < 4; i++) { const o = await p.$('#drill .opt[data-i="0"]:not(:disabled)'); if (!o) break; await o.click(); await p.waitForTimeout(100); const n = await p.$('#drill [data-act=nextsent]'); if (n) await n.click(); await p.waitForTimeout(100); } shown = await p.textContent('#drill .feed'); }
    if (hash === '#fill-and-solve') { await p.click('#drill [data-act=showfill]'); await p.click('#drill [data-act=reveal]').catch(() => {}); shown = (await p.$('#ans')) ? 'answer box shown' : ''; }
    console.log(hash, '| clock while reading the top:', before, '| 1.3 s after scrolling to it:', after, '|', shown.replace(/\s+/g, ' ').slice(0, 70));
    await p.close();
  }
  console.log('errors', errs); await b.close();
})();
