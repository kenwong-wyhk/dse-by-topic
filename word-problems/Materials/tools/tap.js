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
  await p.goto(URL + '#spot-the-equation');
  ok('media: hover none, pointer coarse', await p.evaluate(() => matchMedia('(hover: none)').matches && matchMedia('(pointer: coarse)').matches));
  // demo
  await p.tap('[data-s2e=step]'); await p.tap('[data-s2e=step]');
  ok('demo Next step by tap', (await p.locator('.s2e-eq .pc.shown').count()) === 2);
  const bg = await p.evaluate(() => getComputedStyle(document.querySelector('[data-s2e=step]')).backgroundColor);
  ok('tapped button does not stay blue (' + bg + ')', bg === 'rgb(255, 255, 255)');
  await p.tap('[data-mode=plain]'); await p.waitForTimeout(200);
  ok('demo switch to no change', await p.evaluate(() => document.querySelector('[data-w=chg]').hidden));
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
  ok('no filters on stage 1', await p.evaluate(() => getComputedStyle(document.getElementById('filters')).display === 'none'));
  // stage 2
  await p.tap('nav.tabs a[data-tab=step]');
  await p.waitForTimeout(200);
  ok('tab by tap', (await p.evaluate(() => location.hash)) === '#step-by-step');
  // filters (stages 2 and 3)
  await p.tap('[data-fam=change]');
  ok('filter by tap', (await p.getAttribute('[data-fam=change]', 'aria-pressed')) === 'true');
  await p.tap('#drill .opt >> nth=0');
  const ns = await p.locator('[data-act=nextsent]').count();
  if (ns) await p.tap('[data-act=nextsent]');
  ok('stage 2 sentence answered and moved on', (await p.locator('.setup').count()) === 1);
  // stage 3
  await p.tap('nav.tabs a[data-tab=fill]');
  await p.waitForTimeout(200);
  ok('first box starts active', (await p.locator('.box.on').count()) === 1);
  const before = await p.evaluate(() => document.querySelector('.box.on').dataset.k + document.querySelector('.box.on').dataset.f);
  await p.tap('.tray .tl >> nth=0');
  ok('letter by tap fills the box and moves on', (await p.locator('.box', { hasText: /./ }).count()) === 1 && (await p.evaluate(() => { const b = document.querySelector('.box.on'); return b ? b.dataset.k + b.dataset.f : 'none'; })) !== before);
  await p.tap('.box >> nth=0');
  ok('tap a filled box makes it active', await p.evaluate(() => document.querySelector('.box.on') === document.querySelectorAll('.box')[0]));
  if (await p.locator('.sign').count()) { await p.tap('.sign >> nth=0'); }
  await p.tap('[data-act=checkfill]');
  ok('stage 3 check marks rows', (await p.locator('.fillrow .mark').count()) >= 1);
  await p.tap('[data-act=showfill]');
  await p.tap('#ans');
  ok('answer box focused by tap', await p.evaluate(() => document.activeElement.id === 'ans'));
  await p.fill('#ans', '1');
  await p.tap('#ansform button[type=submit]');
  ok('final answer marked', (await p.locator('.ansmark .mark').count()) === 1);
  await p.tap('[data-act=reveal]');
  await p.tap('#drill details.more summary >> nth=0');
  ok('worked solution toggles by tap', await p.evaluate(() => document.querySelector('#drill details.more').open) === false);
  // progress
  await p.tap('nav.tabs a[data-tab=progress]');
  await p.waitForTimeout(300); ok('progress shows tiles (' + await p.evaluate(() => location.hash) + ', ' + await p.locator('.tile').count() + ')', (await p.locator('.tile').count()) === 3);
  await p.tap('td.act [data-act=practise] >> nth=0'); await p.waitForTimeout(300);
  ok('practise by tap opens a set', (await p.locator('.focusbar').count()) === 1);
  console.log(log.join('\n'));
  console.log('errors', errs);
  await b.close();
})();
