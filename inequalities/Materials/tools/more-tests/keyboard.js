const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html');
const D = process.argv[2] || require('os').tmpdir();
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  const shot = async (n) => { const el = await p.$('#drill'); await el.screenshot({ path: D + '/' + n + '.png' }); };
  await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(300);
  await p.click('[data-act=showfill]'); await p.waitForTimeout(200); await shot('f1');
  await p.click('[data-act=next]').catch(()=>{}); await shot('f1b');
  await p.waitForTimeout(200);
  // type a sign, then number via keyboard
  await p.keyboard.type('<='); await shot('f2');
  await p.keyboard.type('-3.5'); await shot('f3');
  await p.keyboard.press('Enter'); await shot('f4');
  await p.keyboard.type('>'); await p.keyboard.type('2'); await p.keyboard.press('Enter'); await shot('f5');
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
