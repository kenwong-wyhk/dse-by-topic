// Touch run-through at iPad size: every control used by tapping, no mouse.
// Run: node tools/tap.js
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
  // demo: an identity
  await p.tap('[data-ex="2022"]'); await p.tap('[data-s2e=play]');   // a tap on a question plays it; pause it
  ok('demo starts with the universal start', /divisor × quotient \+ remainder/.test(await p.textContent('.s2e-cap')));
  await p.tap('[data-s2e=step]');
  ok('demo shades the fact in the question', (await p.locator('.s2e-q .hp.on').count()) >= 1);
  ok('demo shows what the move found', (await p.locator('.s2e-lines .kv .new').count()) === 1);
  const bg = await p.evaluate(() => getComputedStyle(document.querySelector('[data-s2e=step]')).backgroundColor);
  ok('tapped button does not stay blue (' + bg + ')', bg === 'rgb(255, 255, 255)');
  // demo: compare the coefficients, to the end
  await p.tap('[data-ex="2013"]'); await p.tap('[data-s2e=play]');
  for (let i = 0; i < 16 && !(await p.locator('[data-s2e=step]').isDisabled()); i++) await p.tap('[data-s2e=step]');
  const nSo = await p.evaluate(() => window.PolyCore.real('2013').steps.filter(s => s.so).length);
  ok('the 2013 demo ends with every step under So far', (await p.locator('.s2e-lines .kv .kl').count()) === nSo);
  ok('the 2013 demo marks the part it works on', (await p.locator('.s2e-q .qpart.cur').count()) === 1);
  await p.tap('[data-s2e=hide]');
  ok('demo folds', await p.evaluate(() => document.querySelector('.s2e-body').hidden));
  await p.tap('[data-s2e=show]');
  ok('demo comes back', await p.evaluate(() => !document.querySelector('.s2e-body').hidden));
  // cards fold, worked example opens
  await p.tap('details.topic[data-topic=facts] > summary');
  ok('card folds by tap', await p.evaluate(() => !document.querySelector('details.topic[data-topic=facts]').open));
  await p.tap('details.topic[data-topic=facts] > summary');
  await p.tap('details.demo summary >> nth=0');
  ok('worked example opens by tap', await p.evaluate(() => document.querySelector('details.demo').open));
  ok('worked example has its working', (await p.locator('details.demo[open] .ieqs').count()) >= 1);
  // stage 1
  await p.tap('#drill .opt >> nth=0');
  ok('stage 1 answer by tap', (await p.locator('#drill .opt:disabled').count()) === 4);
  await p.tap('[data-act=next]');
  await p.tap('[data-sk=rem]');
  ok('step filter by tap', (await p.getAttribute('[data-sk=rem]', 'aria-pressed')) === 'true');
  const wrong = await p.evaluate(() => [...document.querySelectorAll('#drill .opt')].findIndex(b => b.dataset.i !== '0'));
  await p.tap(`#drill .opt >> nth=${wrong}`);
  ok('a wrong pick shows the move and the right line', (await p.locator('#drill .feed .startline').count()) === 1 && (await p.locator('#drill .feed .hlv').count()) >= 1);
  await p.tap('[data-sk=all]');
  // stage 2
  await p.tap('nav.tabs a[data-tab=step]'); await p.waitForTimeout(200);
  ok('tab by tap', (await p.evaluate(() => location.hash)) === '#step-by-step');
  await p.tap('[data-fam=quad]');
  ok('family filter by tap', (await p.getAttribute('[data-fam=quad]', 'aria-pressed')) === 'true');
  ok('stage 2 highlights the question', (await p.locator('#drill .stem .hp.on').count()) >= 1);
  await p.tap('#drill .opt >> nth=0');
  if (await p.locator('[data-act=nextpart]').count()) await p.tap('[data-act=nextpart]');
  ok('stage 2 moved to the next step', /Step 2 of \d+/.test(await p.textContent('#drill')));
  ok('stage 2 shows the working so far', (await p.locator('#drill .sofar .kl').count()) === 1);
  while (await p.locator('#drill .opt:not(:disabled)').count()) {
    await p.tap('#drill .opt:not(:disabled) >> nth=0');
    if (await p.locator('[data-act=nextpart]').count()) await p.tap('[data-act=nextpart]'); else break;
  }
  ok('stage 2 ends with the type and the universal start', /universal start/.test(await p.textContent('#drill .feed')));
  await p.tap('[data-act=carry]'); await p.waitForTimeout(200);
  ok('carry the question to Fill and solve', (await p.evaluate(() => location.hash)) === '#fill-and-solve');
  // stage 3: tray keys
  ok('first box starts active', (await p.locator('#drill .box.on').count()) === 1);
  ok('tray says Tap', /^Tap/.test(await p.textContent('.tray .tray-h')));
  await p.tap('.tray [data-v="key:5"]'); await p.tap('.tray [data-v="key:."]'); await p.tap('.tray [data-v="key:5"]');
  ok('keys write 5.5', (await p.textContent('.box.on')).trim() === '5.5');
  await p.tap('.tray [data-v=del]'); await p.tap('.tray [data-v=del]');
  ok('delete key', (await p.textContent('.box.on')).trim() === '5');
  await p.tap('.tray [data-v="key:-"]');
  ok('minus key makes it −5', (await p.textContent('.box.on')).trim() === '−5');
  await p.tap('.tray [data-v="key:-"]');
  ok('minus key again makes it 5', (await p.textContent('.box.on')).trim() === '5');
  await p.tap('.tray [data-v=done]');
  ok('Next moves to the next box', await p.evaluate(() => document.querySelector('.box.on').dataset.k === '1'));
  const rows = await p.locator('#drill .fillrow').count();
  await p.tap('[data-act=checkfill]');
  ok('check marks rows', (await p.locator('.fillrow .mark').count()) === rows);
  await p.tap('[data-act=showfill]');
  ok('answers shown', (await p.locator('.fillrow.shown, .fillrow.right').count()) === rows);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const nd = await p.locator('#drill details.more summary').count();
  for (let i = 1; i < nd; i++) await p.tap(`#drill details.more summary >> nth=${i}`);
  ok('the extra routes open by tap', (await p.evaluate(() => [...document.querySelectorAll('#drill details.more')].filter(d => d.open).length)) === nd);
  // stage 3: a fraction
  await p.tap('[data-fam=all]'); await p.tap('[data-src=real]'); await p.waitForTimeout(100);
  await p.tap('[data-act=next]');
  ok('the tray shows the fraction tip', /fraction/.test(await p.textContent('.tray .tray-h')));
  await p.tap('.tray [data-v="key:3"]'); await p.tap('.tray [data-v="key:/"]'); await p.tap('.tray [data-v="key:/"]'); await p.tap('.tray [data-v="key:4"]');
  ok('the fraction bar goes in once: 3/4', (await p.textContent('.box.on')).trim().replace(/\s/g, '') === '3/4');
  // stage 3: the conclusion buttons (an identity question)
  await p.tap('[data-fam=quad]'); await p.waitForTimeout(100);
  for (let i = 0; i < 20 && !(await p.locator('.vb').count()); i++) await p.tap('[data-act=next]');
  ok('a conclusion row', (await p.locator('.vb').count()) >= 2);
  await p.tap('.vb[data-v=yes] >> nth=0');
  ok('conclusion button by tap', (await p.getAttribute('.vb[data-v=yes] >> nth=0', 'aria-pressed')) === 'true');
  // a fraction in a shaded condition or a shaded right line is shaded over its whole height (owner, 2026-11-30)
  await p.tap('nav.tabs a[data-tab=step]'); await p.waitForTimeout(100);
  await p.tap('[data-fam=lin]'); await p.tap('[data-src=real]'); await p.waitForTimeout(100);
  for (let i = 0; i < 20 && !/Mock/.test(await p.textContent('#drill .tag')); i++) await p.tap('[data-act=next]');
  const shade = { n: 0, bad: [] };
  for (let i = 0; i < 12; i++) {
    await p.tap('#drill .opt:not(:disabled):not([data-i="0"]) >> nth=0');
  const unshaded = await p.evaluate(() => {
    const yellow = el => { for (let e = el; e && e.id !== 'drill'; e = e.parentElement) { const bg = getComputedStyle(e).backgroundColor; if (bg === 'rgb(255, 230, 128)') return e; } return null; };
    const bad = [];
    document.querySelectorAll('#drill .hp.on .fr, #drill .hlv .fr').forEach(fr => {
      const box = getComputedStyle(fr).backgroundColor === 'rgb(255, 230, 128)' ? fr : yellow(fr);
      const a = fr.getBoundingClientRect(), b = box ? box.getBoundingClientRect() : null;
      if (!b || a.top < b.top - 0.5 || a.bottom > b.bottom + 0.5) bad.push(fr.textContent);
    });
    return { n: document.querySelectorAll('#drill .hp.on .fr, #drill .hlv .fr').length, bad };
  });
    shade.n += unshaded.n; shade.bad = shade.bad.concat(unshaded.bad);
    if (await p.locator('[data-act=nextpart]').count()) await p.tap('[data-act=nextpart]'); else break;
  }
  const unshaded = shade;
  ok('fractions in highlights are shaded top to bottom (' + unshaded.n + ' checked' + (unshaded.bad.length ? ', not: ' + unshaded.bad.join(' | ') : '') + ')', unshaded.n >= 1 && !unshaded.bad.length);
  await p.tap('[data-fam=all]'); await p.tap('[data-src=both]');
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
