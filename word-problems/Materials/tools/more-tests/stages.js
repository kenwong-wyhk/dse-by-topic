const { chromium } = require('playwright');
const S = process.argv[2] || require('os').tmpdir();
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html') + '';
(async () => {
  const b = await chromium.launch();
  for (const [w, name] of [[360, 'phone'], [1200, 'desk']]) {
    const p = await b.newPage({ viewport: { width: w, height: 1100 } });
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const over = async (where) => {
      const o = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      if (o) errs.push('overflow at ' + where);
    };
    await p.goto(URL + '#step-by-step');
    await p.waitForTimeout(400);
    await p.locator('nav.tabs').screenshot({ path: S + '/tabs-' + name + '.png' });
    // stage 2: answer 12 whole questions, sentence by sentence
    for (let q = 0; q < 12; q++) {
      for (let k = 0; k < 4; k++) {
        if (q === 0 && k === 0) await p.locator('#drill').screenshot({ path: S + '/step1-' + name + '.png' });
        await p.locator('#drill .opt:not(:disabled)').nth(k % 2).click();
        await over('step q' + q + ' s' + k);
        const nextSent = p.locator('[data-act=nextsent]');
        if (await nextSent.count()) {
          if (q === 0 && k === 0) await p.locator('#drill').screenshot({ path: S + '/step1-fed-' + name + '.png' });
          await nextSent.click();
        } else break;
      }
      if (q === 0) await p.locator('#drill').screenshot({ path: S + '/step-done-' + name + '.png' });
      if (q === 11) break;
      await p.locator('[data-act=next]').click();
    }
    // carry the last one to stage 3
    await p.click('[data-act=carry]');
    await p.waitForTimeout(300);
    await p.locator('#drill').screenshot({ path: S + '/fill-' + name + '.png' });
    // check with nothing filled, then fill the first option everywhere and toggle signs once
    await p.click('[data-act=checkfill]');
    await p.waitForTimeout(100);
    // after a check the first box is active: click letters in turn (each fills the active box and moves on)
    const nb = await p.locator('.box, .sign').count();
    for (let i = 0; i < nb; i++) { if (!(await p.locator('.box.on').count())) break; await p.locator('.tray .tl').nth(i % 2).click(); }
    await p.click('[data-act=checkfill]');
    await p.waitForTimeout(100);
    await p.locator('#drill').screenshot({ path: S + '/fill-checked-' + name + '.png' });
    await over('fill checked');
    if (await p.locator('[data-act=showfill]').count()) await p.click('[data-act=showfill]');
    if (await p.locator('#ans:not(:disabled)').count()) await p.fill('#ans', '1');
    if (await p.locator('#ansform button[type=submit]:not(:disabled)').count()) await p.click('#ansform button[type=submit]');
    if (await p.locator('[data-act=reveal]').count()) await p.click('[data-act=reveal]');
    await p.waitForTimeout(100);
    await p.locator('#drill').screenshot({ path: S + '/fill-done-' + name + '.png' });
    await over('fill done');
    // stage 3 on 15 fresh questions: show equations and reveal
    for (let q = 0; q < 15; q++) {
      await p.click('[data-act=next]');
      await over('fill q' + q);
      if (await p.locator('[data-act=showfill]').count()) await p.click('[data-act=showfill]');
      if (await p.locator('#ansform button[type=submit]:not(:disabled)').count()) await p.click('#ansform button[type=submit]');
      if (await p.locator('#ans:not(:disabled)').count()) await p.fill('#ans', '2');
      if (await p.locator('#ansform button[type=submit]:not(:disabled)').count()) await p.click('#ansform button[type=submit]');
      if (await p.locator('[data-act=reveal]').count()) await p.click('[data-act=reveal]');
    }
    // progress
    await p.goto(URL + '#progress');
    await p.waitForTimeout(200);
    await p.locator('#drill').screenshot({ path: S + '/progress-' + name + '.png' });
    await over('progress');
    // old links still land on the new stages
    await p.goto(URL + '#step-by-step');
    const cur = await p.evaluate(() => document.querySelector('nav.tabs a[aria-current]').textContent);
    console.log(name, 'old #step-by-step opens:', cur, 'errors:', errs);
  }
  await b.close();
})();
