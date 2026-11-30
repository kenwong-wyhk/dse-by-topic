const { chromium } = require('playwright');
const OUT = process.argv[2] || require('os').tmpdir();
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html') + '';
(async () => {
  const b = await chromium.launch(); const errs = [], bad = [];
  for (const [w, h, touch] of [[1470, 830, false], [1180, 820, true], [820, 1180, true], [390, 844, true]]) {
    for (const hash of ['', '#spot-the-equation', '#step-by-step', '#fill-and-solve', '#progress', '#fill-and-solve']) {
      const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }); p.on('pageerror', e => errs.push(e.message));
      await p.goto(URL + hash); await p.waitForTimeout(500);
      const r = await p.evaluate(() => ({ y: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight, h2: Math.round(document.querySelector('#trainer-h').getBoundingClientRect().top), drill: Math.round(document.querySelector('#drill').getBoundingClientRect().top) }));
      const ok = hash ? (r.h2 >= 0 && (r.h2 < 80 || Math.abs(r.y - r.max) <= 1)) : r.y === 0;
      if (!ok) bad.push(`${w} ${hash} ${JSON.stringify(r)}`);
      if (hash === '#fill-and-solve') { await p.reload(); await p.waitForTimeout(400); }
      if (w === 820 && hash === '#fill-and-solve') { await p.goto('about:blank'); await p.goto(URL + hash); await p.waitForTimeout(500); await p.screenshot({ path: OUT + '/jump-ipadp.png' }); }
      await p.close();
    }
    console.log(w + 'x' + h, 'done');
  }
  console.log('errors', errs, 'bad', bad); await b.close();
})();
