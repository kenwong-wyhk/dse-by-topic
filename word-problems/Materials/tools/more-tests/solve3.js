// Find the right filling of every row by trying combinations through the UI, to prove a full right fill unlocks the answer box.
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html') + '';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); p.setDefaultTimeout(4000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let solved = 0;
  for (let q = 0; q < 6; q++) {
    await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(150);
    if (q) { for (let s = 0; s < q; s++) { await p.click('[data-act=next]'); } }
    const vars = await p.locator('.tray .tl').allTextContents();
    const rows = await p.locator('.fillrow').count();
    const combos = [];
    for (const a of vars) for (const bb of vars) for (const sg of [1, -1]) for (const tg of [1, -1]) combos.push([a, bb, sg, tg]);
    let ci = 0, done = false;
    while (ci < combos.length && !done) {
      for (let r = 0; r < rows; r++) {
        const row = p.locator('.fillrow').nth(r);
        if (await row.evaluate(e => e.classList.contains('right'))) continue;
        const [a, bb, sg, tg] = combos[ci];
        const boxes = row.locator('.box'); const nb = await boxes.count();
        for (let i = 0; i < nb; i++) { await p.locator('.fillrow').nth(r).locator('.box').nth(i).click(); await p.locator('.tray .tl', { hasText: i ? bb : a }).click(); }
        const signs = p.locator('.fillrow').nth(r).locator('.sign'), ns = await signs.count();
        for (let i = 0; i < ns; i++) { await p.locator('.fillrow').nth(r).locator('.sign').nth(i).click(); await p.locator('.tray .tl', { hasText: (i ? tg : sg) > 0 ? '+' : '−' }).click(); }
      }
      await p.click('[data-act=checkfill]');
      done = (await p.locator('#ans').count()) === 1;
      ci++;
    }
    console.log('question', q, done ? 'all rows right after ' + ci + ' tries: answer box shown' : 'NOT solved');
    if (done) solved++;
  }
  console.log('solved', solved, 'errors', errs);
  await b.close();
})();
