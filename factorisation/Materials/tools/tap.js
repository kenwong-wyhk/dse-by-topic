// Touch run-through at iPad size: every control used by tapping, no mouse.
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../site/index.html');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = [], log = [];
  p.on('pageerror', e => errs.push(e.message));
  const ok = (what, cond) => log.push((cond ? 'ok   ' : 'FAIL ') + what);
  await p.goto(URL + '#first-move');
  ok('media: hover none, pointer coarse', await p.evaluate(() => matchMedia('(hover: none)').matches && matchMedia('(pointer: coarse)').matches));
  // demo
  await p.evaluate(() => { const b = document.querySelector('[data-s2e=play]'); if (b.textContent === 'Pause') b.click(); });
  const shown = () => p.locator('.s2e-work .e:not(.off)').count();
  const before = await shown();
  await p.tap('[data-s2e=step]'); await p.tap('[data-s2e=step]');
  ok('demo Next step by tap shows the grouped line', (await shown()) >= Math.max(1, before));
  const bg = await p.evaluate(() => getComputedStyle(document.querySelector('[data-s2e=step]')).backgroundColor);
  ok('tapped button does not stay blue (' + bg + ')', bg === 'rgb(255, 255, 255)');
  await p.tap('[data-ex="2026"]'); await p.waitForTimeout(200);
  ok('demo switch to the minus example', /5x/.test(await p.textContent('.s2e-ctx')));
  await p.evaluate(() => { const b = document.querySelector('[data-s2e=play]'); if (b.textContent === 'Pause') b.click(); });
  for (let i = 0; i < 6; i++) if (await p.isEnabled('[data-s2e=step]')) await p.tap('[data-s2e=step]');
  ok('demo ends on the answer', /\(5x − 3\)\(xy \+ 4y − 2\)/.test((await p.textContent('.s2e-cap')).replace(/\s+/g, ' ')));
  await p.tap('[data-s2e=hide]');
  ok('demo folds', await p.evaluate(() => document.querySelector('.s2e-body').hidden));
  await p.tap('[data-s2e=show]');
  ok('demo comes back', await p.evaluate(() => !document.querySelector('.s2e-body').hidden));
  // the universal start: a topic folds, a worked example opens
  await p.tap('details.topic[data-topic=dos] > summary');
  ok('topic folds by tap', await p.evaluate(() => !document.querySelector('details.topic[data-topic=dos]').open));
  await p.tap('details.topic[data-topic=dos] > summary');
  await p.tap('details.demo summary >> nth=0');
  ok('worked example opens by tap', await p.evaluate(() => document.querySelector('details.demo').open));
  // stage 1
  await p.tap('#drill .opt >> nth=0');
  ok('stage 1 answer by tap', (await p.locator('#drill .opt:disabled').count()) === 5);
  ok('stage 1 shows the next line or says it is done', (await p.locator('#drill .feed .wk, #drill .feed .rule').count()) >= 1);
  await p.tap('[data-act=next]');
  ok('stage 1 next question', (await p.locator('#drill .opt:not(:disabled)').count()) === 5);
  await p.tap('[data-sk=long]');
  ok('line filter by tap', (await p.getAttribute('[data-sk=long]', 'aria-pressed')) === 'true');
  ok('a last-part line', /\((b|c)\)/.test(await p.textContent('#drill .sentence')));
  // stage 2
  await p.tap('nav.tabs a[data-tab=step]'); await p.waitForTimeout(200);
  ok('tab by tap', (await p.evaluate(() => location.hash)) === '#step-by-step');
  await p.tap('[data-src=real]');
  ok('question filter by tap', (await p.getAttribute('[data-src=real]', 'aria-pressed')) === 'true');
  ok('a real question', /DSE/.test(await p.textContent('#drill .tag')));
  await p.tap('#drill .opt >> nth=0');
  if (await p.locator('[data-act=nextpart]').count()) await p.tap('[data-act=nextpart]');
  ok('stage 2 moved to the next step', /Step 2 of/.test(await p.textContent('#drill')));
  await p.tap('[data-src=both]');
  // stage 3
  await p.tap('nav.tabs a[data-tab=fill]'); await p.waitForTimeout(200);
  ok('first box starts active', (await p.locator('#drill .box.ans.on').count()) === 1);
  ok('tray says Tap', /^Tap/.test(await p.textContent('.tray .tray-h')));
  const v0 = await p.evaluate(() => document.querySelector('.tray .tl.var').dataset.v);
  await p.tap('.tray [data-v="key:2"]'); await p.tap(`.tray [data-v="${v0}"]`); await p.tap('.tray [data-v="key:+"]'); await p.tap('.tray [data-v="key:1"]');
  ok('keys write 2' + v0.slice(4) + ' + 1', (await p.textContent('.box.ans.on')).replace(/\s+/g, '') === '2' + v0.slice(4) + '+1');
  await p.tap('.tray [data-v=del]');
  ok('delete key', (await p.textContent('.box.ans.on')).replace(/\s+/g, '') === '2' + v0.slice(4) + '+');
  await p.tap('.tray [data-v=done]');
  ok('Next moves to the next row', await p.evaluate(() => document.querySelector('.box.ans.on') === document.querySelectorAll('.box.ans')[1]));
  await p.tap('.box.ans >> nth=0');
  ok('tap a filled box makes it active', await p.evaluate(() => document.querySelector('.box.ans.on') === document.querySelectorAll('.box.ans')[0]));
  await p.tap('[data-act=checkfill]');
  ok('stage 3 check marks rows', (await p.locator('.fillrow .mark').count()) >= 1);
  await p.tap('[data-act=showfill]');
  ok('answers shown on the same question', (await p.locator('#drill .feed:not([hidden])').count()) === 1 && (await p.locator('.fillrow.shown, .fillrow.right').count()) >= 2);
  // progress
  await p.tap('nav.tabs a[data-tab=progress]'); await p.waitForTimeout(300);
  ok('progress shows tiles (' + await p.locator('.tile').count() + ')', (await p.locator('.tile').count()) === 3);
  await p.tap('td.act [data-act=practise] >> nth=0'); await p.waitForTimeout(300);
  ok('practise by tap opens a set', (await p.locator('.focusbar').count()) === 1);
  console.log(log.join('\n'));
  console.log('errors', errs);
  await b.close();
})();
