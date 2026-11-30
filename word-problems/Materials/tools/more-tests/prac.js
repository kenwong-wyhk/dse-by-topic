// Practise next: seeded progress, buttons start 5-question sets, the bar, the done screen, back to progress.
const { chromium } = require('playwright');
const S = process.argv[2] || require('os').tmpdir();
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html') + '';
const now = Date.now();
const log = [];
const add = (e, n) => { for (let i = 0; i < n; i++) log.push(Object.assign({ t: now - 1000 * (200 - log.length), ms: 30000 }, e)); };
add({ d: 'ofwhat', ok: false, tr: 'rev' }, 4);
add({ d: 'ofwhat', ok: true, tr: null }, 6);
add({ d: 'step', ok: false, n: 2, nok: 1, trs: ['bracket'], k: 'gives', f: 'change', fm: 'GIVE_TIMES', r: false }, 3);
add({ d: 'step', ok: true, n: 2, nok: 2, trs: [], k: 'multiple', f: 'total', fm: 'MORE_EACH', r: false }, 3);
add({ d: 'fill', ok: false, so: false, tr: 'which', k: 'rates', f: 'total', fm: 'TWO_PRICE', r: false }, 3);
add({ d: 'fill', ok: true, so: true, tr: null, k: 'ratio', f: 'total', fm: 'SUM_RATIO', r: false }, 2);
(async () => {
  const b = await chromium.launch();
  b.newContextOrig = b.newContext;
  const out = [];
  const ok = (w, c) => out.push((c ? 'ok   ' : 'FAIL ') + w);
  for (const [w, h, name] of [[1440, 900, 'mac'], [820, 1180, 'ipad'], [360, 800, 'phone']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', hasTouch: name !== 'mac', isMobile: name !== 'mac' });
    await ctx.addInitScript(l => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('wp-trainer-v1', JSON.stringify({ v: 2, log: l, prefs: {} })); localStorage.setItem('wp-demo-hidden', '1'); sessionStorage.setItem('seeded', '1'); } }, log);
    const p = await ctx.newPage(); p.setDefaultTimeout(5000);
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL + '#progress'); await p.waitForTimeout(300);
    const items = await p.locator('.todo li').allTextContents();
    out.push(name + ' practise next: ' + items.map(t => t.slice(0, 60)).join(' || '));
    await p.locator('#drill').screenshot({ path: `${S}/P-${name}.png` });
    if (name !== 'mac') { const ovf = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth); ok(name + ' no page overflow', !ovf); await ctx.close(); continue; }
    // wrong move "Percentage of the wrong base" practised in Spot the base
    await p.locator('.todo li.trap [data-act=practise]').first().click(); await p.waitForTimeout(300);
    ok('trap set opens ' + await p.evaluate(() => location.hash), (await p.locator('.focusbar').count()) === 1);
    ok('bar: ' + (await p.locator('.focusbar p').textContent()), /Question 1 of 5/.test(await p.locator('.focusbar p').textContent()));
    let trapSeen = 0;
    for (let i = 0; i < 5; i++) {
      await p.locator('#drill .opt').first().click();
      const whys = await p.evaluate(() => [...document.querySelectorAll('#drill .opt')].map(o => o.textContent).join(' | '));
      const opts = await p.evaluate(() => document.querySelector('#drill .sentence').textContent);
      trapSeen++;
      await p.click('[data-act=next]'); await p.waitForTimeout(100);
    }
    ok('done screen after 5', (await p.locator('#drill h2').textContent()) === 'Practice done');
    await p.screenshot({ path: `${S}/P-done.png` });
    await p.click('[data-act=focus-more]');
    ok('5 more restarts at 1', /Question 1 of 5/.test(await p.locator('.focusbar p').textContent()));
    await p.click('.focusbar [data-act=focus-stop]'); await p.waitForTimeout(300);
    ok('stop goes back to progress', (await p.evaluate(() => location.hash)) === '#progress');
    // weak type in Fill and solve
    await p.locator('.todo li:not(.trap) [data-act=practise]').first().click(); await p.waitForTimeout(300);
    ok('type set in ' + await p.evaluate(() => location.hash) + ', filters hidden', await p.evaluate(() => document.getElementById('filters').hidden));
    const kinds = [];
    for (let i = 0; i < 5; i++) {
      await p.click('[data-act=showfill]'); await p.fill('#ans', '1'); await p.click('#ansform button[type=submit]');
      if (await p.locator('[data-act=reveal]').count()) await p.click('[data-act=reveal]');
      kinds.push((await p.locator('.startline').first().textContent()).match(/\(([^)]*)\)/)[1]);
      if (i === 4) ok('last button says See how you did', (await p.locator('[data-act=next]').textContent()) === 'See how you did');
      await p.click('[data-act=next]'); await p.waitForTimeout(100);
    }
    ok('every question of the type: ' + [...new Set(kinds)].join(', '), new Set(kinds).size === 1);
    ok('done: ' + await p.locator('.verdict').textContent(), /of 5 right first time/.test(await p.locator('.verdict').textContent()));
    // table button, then leaving the stage ends the set
    await p.goto(URL + '#progress'); await p.waitForTimeout(300);
    await p.locator('td.act [data-act=practise]').nth(2).click(); await p.waitForTimeout(300);
    ok('table Practise opens ' + await p.evaluate(() => location.hash) + ': ' + (await p.locator('.focusbar p').textContent()), (await p.locator('.focusbar').count()) === 1);
    await p.click('nav.tabs a[data-tab=ofwhat]'); await p.waitForTimeout(300);
    ok('other tab ends the set', (await p.locator('.focusbar').count()) === 0);
    await p.click('nav.tabs a[data-tab=step]'); await p.waitForTimeout(300);
    ok('filters back on normal stage 2', !(await p.evaluate(() => document.getElementById('filters').hidden)));
    ok('no errors ' + errs, errs.length === 0);
    await ctx.close();
  }
  // empty progress
  const p = await b.newPage(); await p.goto(URL + '#progress'); await p.waitForTimeout(200);
  out.push('empty: ' + await p.locator('#drill').textContent());
  console.log(out.join('\n'));
  await b.close();
})();
