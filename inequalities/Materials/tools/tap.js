// Touch run-through at iPad size: every control used by tapping, no mouse.
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../site/index.html') + '';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = [], log = [];
  p.on('pageerror', e => errs.push(e.message));
  const ok = (what, cond) => log.push((cond ? 'ok   ' : 'FAIL ') + what);
  await p.goto(URL + '#one-step');
  ok('media: hover none, pointer coarse', await p.evaluate(() => matchMedia('(hover: none)').matches && matchMedia('(pointer: coarse)').matches));
  // demo
  await p.tap('[data-s2e=step]'); await p.tap('[data-s2e=step]');
  ok('demo Next step by tap colours both regions', (await p.locator('.s2e-nl .rgs.on').count()) === 6);
  const bg = await p.evaluate(() => getComputedStyle(document.querySelector('[data-s2e=step]')).backgroundColor);
  ok('tapped button does not stay blue (' + bg + ')', bg === 'rgb(255, 255, 255)');
  await p.tap('[data-conn=or]'); await p.waitForTimeout(200);
  ok('demo switch to or', (await p.locator('[data-w=conn]').textContent()) === 'or');
  await p.tap('[data-pair="1"]'); await p.waitForTimeout(200);
  ok('demo switch to the same way', (await p.locator('[data-w=r2]').textContent()).includes('4'));
  await p.tap('[data-s2e=hide]');
  ok('demo folds', await p.evaluate(() => document.querySelector('.s2e-body').hidden));
  await p.tap('[data-s2e=show]');
  ok('demo comes back', await p.evaluate(() => !document.querySelector('.s2e-body').hidden));
  // worked example on the card
  await p.tap('details.demo summary >> nth=0');
  ok('worked example opens by tap', await p.evaluate(() => document.querySelector('details.demo').open));
  // stage 1
  await p.tap('#drill .opt >> nth=0');
  ok('stage 1 answer by tap', (await p.locator('#drill .opt:disabled').count()) === 4);
  await p.tap('[data-act=next]');
  ok('stage 1 next question', (await p.locator('#drill .opt:not(:disabled)').count()) === 4);
  await p.tap('[data-sk=ints]');
  ok('step filter by tap', (await p.getAttribute('[data-sk=ints]', 'aria-pressed')) === 'true');
  // stage 2
  await p.tap('nav.tabs a[data-tab=step]');
  await p.waitForTimeout(200);
  ok('tab by tap', (await p.evaluate(() => location.hash)) === '#step-by-step');
  await p.tap('[data-fam=or]');
  ok('family filter by tap', (await p.getAttribute('[data-fam=or]', 'aria-pressed')) === 'true');
  ok('only "or" questions', /\bor\b/.test(await p.textContent('#drill .stem')));
  await p.tap('#drill .opt >> nth=0');
  if (await p.locator('[data-act=nextpart]').count()) await p.tap('[data-act=nextpart]');
  ok('stage 2 moved to the next step', /Step 2 of/.test(await p.textContent('#drill')));
  await p.tap('[data-fam=all]');
  // stage 3
  await p.tap('nav.tabs a[data-tab=fill]');
  await p.waitForTimeout(200);
  ok('first box starts active', (await p.locator('#drill .on[data-act=blank]').count()) === 1);
  ok('tray says Tap', /^Tap/.test(await p.textContent('.tray .tray-h')));
  await p.tap('.tray [data-v="sign:<"]');
  ok('sign by tap fills the box and moves to the number', await p.evaluate(() => document.querySelector('.on[data-act=blank]').dataset.f === 'n'));
  await p.tap('.tray [data-v="key:−"]'); await p.tap('.tray [data-v="key:3"]');
  ok('keypad writes −3', (await p.textContent('.on[data-act=blank]')).trim() === '−3');
  await p.tap('.tray [data-v=del]');
  ok('delete key', (await p.textContent('.on[data-act=blank]')).trim() === '−');
  await p.tap('[data-act=blank] >> nth=0');
  ok('tap a filled box makes it active', await p.evaluate(() => document.querySelector('.on[data-act=blank]') === document.querySelectorAll('[data-act=blank]')[0]));
  await p.tap('[data-act=checkfill]');
  ok('stage 3 check marks rows', (await p.locator('.fillrow .mark').count()) >= 1);
  await p.tap('[data-act=showfill]');
  ok('answers shown on the same question', (await p.locator('#drill .feed:not([hidden])').count()) === 1 && (await p.locator('.fillrow.shown, .fillrow.right').count()) >= 3);
  // progress
  await p.tap('nav.tabs a[data-tab=progress]');
  await p.waitForTimeout(300); ok('progress shows tiles (' + await p.locator('.tile').count() + ')', (await p.locator('.tile').count()) === 3);
  await p.tap('td.act [data-act=practise] >> nth=0'); await p.waitForTimeout(300);
  ok('practise by tap opens a set', (await p.locator('.focusbar').count()) === 1);
  console.log(log.join('\n'));
  console.log('errors', errs);
  await b.close();
})();
