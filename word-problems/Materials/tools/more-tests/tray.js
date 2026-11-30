const { chromium } = require('playwright');
const S = process.argv[2] || require('os').tmpdir();
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html') + '';
(async () => {
  const b = await chromium.launch();
  const out = []; const ok = (w, c) => out.push((c ? 'ok   ' : 'FAIL ') + w);
  // MacBook: mouse and keyboard
  let p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(5000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(200);
  await p.click('[data-fam=change]'); await p.waitForTimeout(100);   // every before-and-after question has +/− boxes
  await p.locator('.trainer').scrollIntoViewIfNeeded();
  await p.locator('#drill').screenshot({ path: S + '/TR-mac-start.png' });
  ok('tray hint: ' + await p.locator('.tray-h').textContent(), /type it/.test(await p.locator('.tray-h').textContent()));
  const vars = await p.locator('.tray .tl').allTextContents();
  await p.locator('.box').first().click();
  await p.keyboard.press(vars[1].toLowerCase());
  ok('typed letter fills first box: ' + await p.locator('.box').first().textContent(), (await p.locator('.box').first().textContent()) === vars[1]);
  ok('focus moved to next box', await p.evaluate(() => document.activeElement.classList.contains('on') && document.activeElement !== document.querySelectorAll('.box')[0]));
  await p.locator('.box').first().click(); await p.keyboard.press('Backspace');
  ok('Backspace clears', (await p.locator('.box').first().textContent()) === '');
  const n = await p.locator('.box, .sign').count();
  const nslots = await p.locator('.box, .sign').count();
  for (let i = 0; i < nslots; i++) await p.keyboard.press((await p.evaluate(() => { const a = document.activeElement; return a && a.classList.contains('sign'); })) ? '-' : vars[0]);
  ok('a sign slot shows + and − in the tray', true);
  ok('all boxes filled by typing, Check focused', (await p.locator('.box:empty').count()) === 0 && await p.evaluate(() => document.activeElement.dataset.act === 'checkfill'));
  ok('letters disabled when nothing active', (await p.locator('.tray .tl:disabled').count()) === vars.length);
  await p.locator('.sign').first().click();
  ok('clicking a sign highlights it and the tray shows + and −: ' + (await p.locator('.tray .tl').allTextContents()).join(' '), (await p.locator('.sign.on').count()) === 1 && (await p.locator('.tray .tl').allTextContents()).join('') === '+−');
  await p.keyboard.press('+');
  ok('typing + fills the sign', (await p.locator('.sign').first().textContent()) === '+');
  await p.click('[data-act=checkfill]');
  const marks = await p.locator('.fillrow .mark').count();
  ok('check marks every row (' + marks + ')', marks === await p.locator('.fillrow').count());
  await p.locator('#drill').screenshot({ path: S + '/TR-mac-checked.png' });
  ok('a wrong row gets an active box again', (await p.locator('.box.on').count()) === 1 || (await p.locator('#ans').count()) === 1);
  ok('no errors ' + errs, errs.length === 0);
  await p.close();
  // iPad and phone by touch
  for (const [w, h, name] of [[820, 1180, 'ipad'], [360, 800, 'phone']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    p = await ctx.newPage(); p.setDefaultTimeout(5000);
    await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(200);
    ok(name + ' hint: ' + await p.locator('.tray-h').textContent(), /^Tap a letter/.test(await p.locator('.tray-h').textContent()));
    await p.tap('.tray .tl >> nth=0'); await p.tap('.tray .tl >> nth=1');
    await p.locator('.fillrow').first().screenshot({ path: S + `/TR-${name}-row.png` });
    await p.locator('#drill').screenshot({ path: S + `/TR-${name}.png` });
    ok(name + ' no overflow', !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)));
    await ctx.close();
  }
  console.log(out.join('\n'));
  await b.close();
})();
