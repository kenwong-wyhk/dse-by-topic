// Topics fold; no inner scroll; a short rail stays in view; a tall rail can be read top to bottom by scrolling the page,
// both directions; tapping a heading never moves it; no page overflow.
const { chromium } = require('playwright');
const S = process.argv[2];
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html') + '';
(async () => {
  const b = await chromium.launch();
  const errs = [], bad = [];
  for (const [w, h] of [[1440, 790], [1440, 900], [1280, 700], [1180, 740], [1366, 950], [1100, 800], [820, 1180], [360, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(w + ': ' + e.message));
    await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(400); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(100);
    const wide = w >= 1100;
    const st = () => p.evaluate(() => { const s = document.querySelector('.starts'); const c = getComputedStyle(s); const r = s.getBoundingClientRect();
      return { h: s.offsetHeight, inner: s.scrollHeight > s.clientHeight + 1 || c.overflowY !== 'visible', top: Math.round(r.top), bot: Math.round(r.bottom),
        open: [...document.querySelectorAll('details.topic')].map(d => d.open), ovf: document.documentElement.scrollWidth > innerWidth, y: scrollY }; });
    const top = (sel) => p.evaluate(sel => Math.round(document.querySelector(sel).getBoundingClientRect().top), sel);
    // wheel scrolling in small steps, as a student would
    async function wheel(total, step = 120) { const n = Math.ceil(Math.abs(total) / step); for (let i = 0; i < n; i++) { await p.mouse.wheel(0, Math.sign(total) * step); await p.waitForTimeout(16); } await p.waitForTimeout(80); }
    await p.mouse.move(w / 2, h / 2);
    const a = await st();
    // 1. short rail (price folded) stays at the top while scrolling down
    const P = 'details.topic[data-topic=total] > summary', C = 'details.topic[data-topic=change] details.demo > summary';
    let t0 = await top(P); await p.click(P); let t1 = await top(P); if (Math.abs(t1 - t0) > 1) bad.push(w + ' fold moved heading ' + (t1 - t0));
    const folded = await st();
    await wheel(1500); const sDown = await st();
    if (wide && folded.h <= h && sDown.top !== 0) bad.push(w + ' short rail not in view, top ' + sDown.top);
    // 2. open the Comparison worked example while scrolled down: heading stays, right column stays
    const wt = await top('#trainer-h');
    t0 = await top(C);
    const vis = t0 >= 0 && t0 < h - 30;
    let after = null;
    if (vis) {
      await p.click(C); await p.waitForTimeout(60);
      t1 = await top(C); after = await st();
      if (Math.abs(t1 - t0) > 1) bad.push(w + ' example heading moved ' + (t1 - t0));
      if (Math.abs((await top('#trainer-h')) - wt) > 1) bad.push(w + ' right column moved');
      // 3. scroll down: the whole example becomes readable, then the rail bottom stays in view
      await wheel(2500); const s3 = await st();
      if (wide && after.h > h && Math.abs(s3.bot - h) > 2 && s3.bot > h) bad.push(w + ' rail bottom unreachable, bottom ' + s3.bot);
      if (w === 1280 && S) await p.screenshot({ path: S + '/FOLD2-1280-down.png' });
      // 4. scroll up a little: the rail moves down with the page until its top is in view, then stays
      await wheel(-900); const s4 = await st();
      await wheel(-1500); const s5 = await st();
      if (wide && s5.y > 300 && s5.top !== 0) bad.push(w + ' rail top not back in view, top ' + s5.top + ' y ' + s5.y);
      if (w === 1280 && S) await p.screenshot({ path: S + '/FOLD2-1280-up.png' });
      console.log(w + 'x' + h, '| open h', a.h, '| folded h', folded.h, 'top after scroll', sDown.top, '| example open h', after.h, '| down: bottom', s3.bot, '| up 900: top', s4.top, '| up more: top', s5.top, 'y', s5.y);
      // 5. close the example: heading stays
      t0 = await top(C); if (t0 >= 0 && t0 < h - 35) { await p.click(C); await p.waitForTimeout(60); t1 = await top(C); if (Math.abs(t1 - t0) > 1) bad.push(w + ' close moved ' + (t1 - t0)); }
    } else console.log(w + 'x' + h, '| open h', a.h, '| folded h', folded.h, 'top after scroll', sDown.top, '| example heading off screen at', t0);
    // 6. remembered after reload
    await p.reload(); await p.waitForTimeout(300); const c = await st();
    if (!(c.open[0] === false && c.open[1] === true)) bad.push(w + ' fold not remembered');
    for (const s of [a, folded, sDown, after, c].filter(Boolean)) { if (s.inner) bad.push(w + ' inner scroll'); if (s.ovf) bad.push(w + ' page overflow'); }
    // 7. narrow screens: rail is ordinary flow
    if (!wide) { const pos = await p.evaluate(() => getComputedStyle(document.querySelector('.starts')).position); if (pos !== 'static') bad.push(w + ' position ' + pos); }
    if (w === 1440 && h === 790 && S) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(100); await p.screenshot({ path: S + '/FOLD2-1440-folded.png' }); }
    await ctx.close();
  }
  console.log('errors', errs); console.log('bad', bad);
  await b.close();
})();
