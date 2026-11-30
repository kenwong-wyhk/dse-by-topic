// Touch run-through at iPad size: every control used by tapping, no mouse.
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../site/index.html') + '';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { try { localStorage.clear(); } catch (e) { } });
  const p = await ctx.newPage();
  const errs = [], log = [];
  p.on('pageerror', e => errs.push(e.message));
  const ok = (what, cond) => log.push((cond ? 'ok   ' : 'FAIL ') + what);
  await p.goto(URL + '#one-step');
  ok('media: hover none, pointer coarse', await p.evaluate(() => matchMedia('(hover: none)').matches && matchMedia('(pointer: coarse)').matches));
  // demo: rounding
  await p.tap('[data-ex="2020"]'); await p.tap('[data-s2e=play]');   // a tap on a question plays it; pause it
  await p.tap('[data-s2e=step]');
  ok('demo boxes the last digit kept', (await p.locator('.s2e-lines .bign .kd').count()) === 1);
  ok('demo highlights the place in the question', (await p.locator('.s2e-q .hp.on').count()) >= 1);
  await p.tap('[data-s2e=step]');
  ok('demo shades the changed digit', (await p.locator('.s2e-lines .bign .chg').count()) === 1);
  const bg = await p.evaluate(() => getComputedStyle(document.querySelector('[data-s2e=step]')).backgroundColor);
  ok('tapped button does not stay blue (' + bg + ')', bg === 'rgb(255, 255, 255)');
  // demo: measured
  await p.tap('[data-ex="2017"]'); await p.tap('[data-s2e=play]');
  for (let i = 0; i < 5; i++) await p.tap('[data-s2e=step]');
  ok('measured demo ends with two ranges on one line', (await p.locator('.s2e-lines svg.rl .band').count()) === 2);
  ok('measured demo says the conclusion', /disagree/.test(await p.textContent('.s2e-cap')));
  await p.tap('[data-s2e=hide]');
  ok('demo folds', await p.evaluate(() => document.querySelector('.s2e-body').hidden));
  await p.tap('[data-s2e=show]');
  ok('demo comes back', await p.evaluate(() => !document.querySelector('.s2e-body').hidden));
  // cards fold, worked example opens
  await p.tap('details.topic[data-topic=place] > summary');
  ok('card folds by tap', await p.evaluate(() => !document.querySelector('details.topic[data-topic=place]').open));
  await p.tap('details.topic[data-topic=place] > summary');
  await p.tap('details.demo summary >> nth=0');
  ok('worked example opens by tap', await p.evaluate(() => document.querySelector('details.demo').open));
  // stage 1
  await p.tap('#drill .opt >> nth=0');
  ok('stage 1 answer by tap', (await p.locator('#drill .opt:disabled').count()) === 4);
  await p.tap('[data-act=next]');
  await p.tap('[data-sk=decide]');
  ok('step filter by tap', (await p.getAttribute('[data-sk=decide]', 'aria-pressed')) === 'true');
  const wrongDecide = await p.evaluate(() => [...document.querySelectorAll('#drill .opt')].findIndex(b => b.dataset.i !== '0'));
  await p.tap(`#drill .opt >> nth=${wrongDecide}`);
  ok('a wrong pick shows the move and the right line', (await p.locator('#drill .feed .startline').count()) === 1 && (await p.locator('#drill .feed .hlv').count()) === 1);
  await p.tap('[data-sk=all]');
  // stage 2
  await p.tap('nav.tabs a[data-tab=step]'); await p.waitForTimeout(200);
  ok('tab by tap', (await p.evaluate(() => location.hash)) === '#step-by-step');
  await p.tap('[data-fam=err]');
  ok('family filter by tap', (await p.getAttribute('[data-fam=err]', 'aria-pressed')) === 'true');
  ok('stage 2 highlights the measurement', (await p.locator('#drill .stem .hp.on').count()) === 1);
  await p.tap('#drill .opt >> nth=0');
  if (await p.locator('[data-act=nextpart]').count()) await p.tap('[data-act=nextpart]');
  ok('stage 2 moved to the next step', /Step 2 of 5/.test(await p.textContent('#drill')));
  ok('stage 2 shows the working so far', (await p.locator('#drill .sofar .kl').count()) === 1);
  while (await p.locator('#drill .opt:not(:disabled)').count()) {
    await p.tap('#drill .opt:not(:disabled) >> nth=0');
    if (await p.locator('[data-act=nextpart]').count()) await p.tap('[data-act=nextpart]'); else break;
  }
  ok('stage 2 ends with the type and the universal start', /universal start/.test(await p.textContent('#drill .feed')));
  await p.tap('[data-act=carry]'); await p.waitForTimeout(200);
  ok('carry the question to Fill and solve', (await p.evaluate(() => location.hash)) === '#fill-and-solve');
  // stage 3, measured: tray keys, then the conclusion
  ok('first box starts active', (await p.locator('#drill .box.on').count()) === 1);
  ok('tray says Tap', /^Tap/.test(await p.textContent('.tray .tray-h')));
  const it = await p.evaluate(() => { const s = document.querySelector('#drill'); return null; });
  await p.tap('.tray [data-v="key:5"]'); await p.tap('.tray [data-v="key:."]'); await p.tap('.tray [data-v="key:5"]');
  ok('keys write 5.5', (await p.textContent('.box.on')).trim() === '5.5');
  await p.tap('.tray [data-v=del]'); await p.tap('.tray [data-v=del]');
  ok('delete key', (await p.textContent('.box.on')).trim() === '5');
  await p.tap('.tray [data-v=done]');
  ok('Next moves to the next box', await p.evaluate(() => document.querySelector('.box.on').dataset.k === '1'));
  await p.tap('.vb[data-v=no]');
  ok('conclusion button by tap', (await p.getAttribute('.vb[data-v=no]', 'aria-pressed')) === 'true');
  await p.tap('[data-act=checkfill]');
  ok('check marks rows', (await p.locator('.fillrow .mark').count()) === 5);
  await p.tap('[data-act=showfill]');
  ok('answers shown', (await p.locator('.fillrow.shown, .fillrow.right').count()) === 5);
  await p.tap('#drill details.more summary >> nth=1');
  await p.tap('#drill details.more summary >> nth=2');
  ok('another route and the check open by tap', (await p.evaluate(() => [...document.querySelectorAll('#drill details.more')].filter(d => d.open).length)) >= 2);
  // stage 3, rounding: tap the last digit, then the answer
  await p.tap('[data-fam=round]'); await p.waitForTimeout(100);
  ok('rounding rows have digit strips', (await p.locator('.fillrow .strip').count()) === 3);
  ok('the strip starts active', (await p.locator('.strip.on').count()) === 1);
  await p.tap('.fillrow >> nth=0 >> .dg >> nth=1');
  ok('a tapped digit becomes the last one kept', (await p.locator('.fillrow >> nth=0 >> .dg.last').count()) === 1 && (await p.locator('.fillrow >> nth=0 >> .dg.cutd').count()) >= 2);
  ok('then the answer box is active', (await p.locator('.fillrow >> nth=0 >> .box.on').count()) === 1);
  // solve every row the right way through the page's own answers
  await p.evaluate(() => {
    const C = window.RndCore;
  });
  await p.tap('[data-act=showfill]');
  ok('rounding answers shown', (await p.locator('.fillrow.shown, .fillrow.right').count()) === 3);
  // progress
  await p.tap('nav.tabs a[data-tab=progress]'); await p.waitForTimeout(300);
  ok('progress shows tiles (' + await p.locator('.tile').count() + ')', (await p.locator('.tile').count()) === 3);
  await p.tap('td.act [data-act=practise] >> nth=0'); await p.waitForTimeout(300);
  ok('practise by tap opens a set', (await p.locator('.focusbar').count()) === 1);
  console.log(log.join('\n'));
  console.log('errors', errs);
  await b.close();
  process.exit(log.some(l => l.startsWith('FAIL')) || errs.length ? 1 : 0);
})();
