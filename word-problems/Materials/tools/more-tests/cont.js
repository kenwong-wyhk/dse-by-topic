// Rail continuity: while the page scrolls in small steps, the rail either moves with the page or stays put; it never jumps.
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html') + '';
(async () => {
  const b = await chromium.launch(); const bad = [], errs = [];
  for (const [w, h] of [[1440, 790], [1180, 740]]) for (const hash of ['#spot-the-equation', '#fill-and-solve', '#progress']) for (const setup of ['open', 'examples']) {
    const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL + hash); await p.waitForTimeout(300); await p.mouse.move(w / 2, h / 2);
    if (setup === 'examples') for (const sel of ['details.topic[data-topic=total] details.demo > summary', 'details.topic[data-topic=change] details.demo > summary']) {
      await p.evaluate(sel => document.querySelector(sel).scrollIntoView({ block: 'center' }), sel); await p.waitForTimeout(50); await p.click(sel); }
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(100);
    const get = () => p.evaluate(() => ({ y: scrollY, r: document.querySelector('.starts').getBoundingClientRect().top, H: document.querySelector('.starts').offsetHeight, max: document.documentElement.scrollHeight - innerHeight }));
    let prev = await get(); let jumps = 0, sawBottom = false, sawTop = false, steps = 0;
    for (const dir of [1, -1]) for (let i = 0; i < 80; i++) {
      await p.mouse.wheel(0, dir * 60); await p.waitForTimeout(20);
      const cur = await get(); const dy = cur.y - prev.y; const dr = cur.r - prev.r;
      if (dy !== 0) { steps++; if (Math.abs(dr) > 1 && Math.abs(dr + dy) > 1 && Math.abs(dr) > Math.abs(dy) + 1) { jumps++; if (jumps < 4) bad.push(`${w} ${hash} ${setup} jump dy ${dy} dr ${dr.toFixed(0)} r ${cur.r.toFixed(0)}`); } }
      if (Math.abs(cur.r + cur.H - h) <= 2 || cur.r + cur.H <= h) sawBottom = true;
      if (dir < 0 && Math.abs(cur.r) <= 1 && cur.y > 0) sawTop = true;
      prev = cur;
    }
    console.log(w, hash, setup, 'rail h', prev.H, 'page max', prev.max, 'steps', steps, 'jumps', jumps, 'bottom seen', sawBottom, 'top seen on way up', sawTop);
    await p.close();
  }
  console.log('errors', errs, 'bad', bad); await b.close();
})();
