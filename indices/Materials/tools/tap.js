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
  await p.tap('[data-ex="2013"]'); await p.tap('[data-s2e=play]');   // a tap on a new question plays it; pause it
  const n0 = await p.locator('.s2e-lines .ieqs .r').count();
  await p.tap('[data-s2e=step]'); await p.tap('[data-s2e=step]');
  ok('demo Next step by tap adds a line (' + n0 + ' then ' + await p.locator('.s2e-lines .ieqs .r').count() + ')', (await p.locator('.s2e-lines .ieqs .r').count()) > n0);
  ok('demo shades the part being worked on', (await p.locator('.s2e-lines .sv').count()) >= 1);
  const bg = await p.evaluate(() => getComputedStyle(document.querySelector('[data-s2e=step]')).backgroundColor);
  ok('tapped button does not stay blue (' + bg + ')', bg === 'rgb(255, 255, 255)');
  await p.tap('[data-ex="2021"]'); await p.waitForTimeout(200);
  ok('demo switch to a product', /β/.test(await p.textContent('.s2e-q')) && (await p.getAttribute('[data-ex="2021"]', 'aria-pressed')) === 'true');
  await p.tap('[data-s2e=hide]');
  ok('demo folds', await p.evaluate(() => document.querySelector('.s2e-body').hidden));
  await p.tap('[data-s2e=show]');
  ok('demo comes back', await p.evaluate(() => !document.querySelector('.s2e-body').hidden));
  // a card folds from its heading, and its worked example opens
  await p.tap('details.topic[data-topic=neg] > summary');
  ok('card folds by tap', await p.evaluate(() => !document.querySelector('details.topic[data-topic=neg]').open));
  await p.tap('details.topic[data-topic=neg] > summary');
  await p.tap('details.demo summary >> nth=0');
  ok('worked example opens by tap', await p.evaluate(() => document.querySelector('details.demo').open));
  ok('worked example has the paper working', (await p.locator('details.demo .ieqs .r').count()) >= 3);
  // stage 1
  await p.tap('#drill .opt >> nth=0');
  ok('stage 1 answer by tap', (await p.locator('#drill .opt:disabled').count()) === 4);
  await p.tap('[data-act=next]');
  ok('stage 1 next question', (await p.locator('#drill .opt:not(:disabled)').count()) === 4);
  await p.tap('[data-sk=positive]');
  ok('step filter by tap', (await p.getAttribute('[data-sk=positive]', 'aria-pressed')) === 'true');
  await p.tap('#drill .opt[data-i="1"]');
  ok('a wrong pick shows the move and the right line', (await p.locator('#drill .feed .startline').count()) === 1 && (await p.locator('#drill .feed .ieqs .last').count()) === 1);
  await p.tap('[data-sk=all]');
  // stage 2
  await p.tap('nav.tabs a[data-tab=step]');
  await p.waitForTimeout(200);
  ok('tab by tap', (await p.evaluate(() => location.hash)) === '#step-by-step');
  await p.tap('[data-fam=bot]');
  ok('family filter by tap', (await p.getAttribute('[data-fam=bot]', 'aria-pressed')) === 'true');
  const famOf = () => p.evaluate(() => { const t = document.querySelector('#drill .tag').textContent, k = /Mock/.test(t) ? 'Mock' : t.match(/20\d\d/)[0]; return window.IdxCore.real(k).family; });
  let fams = [];
  for (let i = 0; i < 4; i++) { fams.push(await famOf()); await p.tap('[data-act=next]'); }
  ok('only bracket-on-the-bottom questions (' + fams.join(' ') + ')', fams.every(f => f === 'bot'));
  await p.tap('#drill .opt >> nth=0');
  if (await p.locator('[data-act=nextpart]').count()) await p.tap('[data-act=nextpart]');
  ok('stage 2 moved to the next step', /Step 2 of/.test(await p.textContent('#drill')));
  ok('stage 2 shows the working so far', (await p.locator('#drill .sofar .ieqs .r').count()) === 1);
  while (await p.locator('#drill .opt:not(:disabled)').count()) {
    await p.tap('#drill .opt:not(:disabled) >> nth=0');
    if (await p.locator('[data-act=nextpart]').count()) await p.tap('[data-act=nextpart]'); else break;
  }
  ok('stage 2 ends with the type and the universal start', /Universal start/.test(await p.textContent('#drill .feed')));
  ok('stage 2 end has the calculator check', /Check your answer on the calculator/.test(await p.textContent('#drill .feed')));
  await p.tap('[data-act=carry]'); await p.waitForTimeout(200);
  ok('carry the question to Fill and solve', (await p.evaluate(() => location.hash)) === '#fill-and-solve');
  await p.tap('[data-fam=all]');
  // stage 3
  await p.tap('[data-src=real]');
  for (let i = 0; i < 16 && !(await p.locator('.fillrow[data-row=br]').count()); i++) await p.tap('[data-act=next]');
  await p.waitForTimeout(100);
  ok('first box starts active', (await p.locator('#drill .box.on[data-act=blank]').count()) === 1);
  ok('tray says Tap', /^Tap/.test(await p.textContent('.tray .tray-h')));
  ok('index tray has no letters', (await p.locator('.tray .tl.lt').count()) === 0);
  await p.tap('.tray [data-v="key:−"]'); await p.tap('.tray [data-v="key:1"]'); await p.tap('.tray [data-v="key:2"]');
  ok('minus and digit keys write −12', (await p.textContent('.box.on')).trim() === '−12');
  await p.tap('.tray [data-v=del]');
  ok('delete key', (await p.textContent('.box.on')).trim() === '−1');
  await p.tap('.tray [data-v=done]');
  ok('Next moves to the next index box', await p.evaluate(() => document.querySelector('.box.on').dataset.f === 'i1'));
  await p.tap('.fillrow[data-row=ans] .box >> nth=0');
  ok('tap the top of the answer', await p.evaluate(() => document.querySelector('.box.on').dataset.f === 't'));
  ok('answer tray has the letters', (await p.locator('.tray .tl.lt').count()) === 2);
  const L = await p.evaluate(() => document.querySelector('.tray .tl.lt').dataset.v);
  await p.tap(`.tray [data-v="${L}"]`); await p.tap('.tray [data-v="key:7"]');
  ok('a number after a letter shows as its index', (await p.locator('.box.on sup').count()) === 1);
  await p.tap('.tray [data-v=done]');
  ok('Next from the top goes to the bottom', await p.evaluate(() => document.querySelector('.box.on').dataset.f === 'b'));
  ok('the tray says the bottom may stay empty', /bottom empty/.test(await p.textContent('.tray .tray-h')));
  await p.tap('[data-act=checkfill]');
  ok('stage 3 check marks rows', (await p.locator('.fillrow .mark').count()) >= 1);
  await p.tap('[data-act=showfill]');
  ok('answers shown on the same question', (await p.locator('#drill .feed:not([hidden])').count()) === 1 && (await p.locator('.fillrow.shown, .fillrow.right').count()) === 3);
  await p.tap('#drill details.more summary >> nth=1');
  ok('calculator check opens by tap', await p.evaluate(() => [...document.querySelectorAll('#drill details.more')].some(d => d.open && /CALC/.test(d.textContent))));
  // progress
  await p.tap('nav.tabs a[data-tab=progress]');
  await p.waitForTimeout(300); ok('progress shows tiles (' + await p.locator('.tile').count() + ')', (await p.locator('.tile').count()) === 3);
  await p.tap('td.act [data-act=practise] >> nth=0'); await p.waitForTimeout(300);
  ok('practise by tap opens a set', (await p.locator('.focusbar').count()) === 1);
  console.log(log.join('\n'));
  console.log('errors', errs);
  await b.close();
  process.exit(log.some(l => l.startsWith('FAIL')) || errs.length ? 1 : 0);
})();
