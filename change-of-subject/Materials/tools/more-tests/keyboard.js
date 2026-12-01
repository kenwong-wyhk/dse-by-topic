// Stage 3 with the keyboard only: letters, digits, + - ( ) and ^2 type into the boxes; = moves to the right side,
// / moves to the bottom of the answer, Enter goes to the next box, and the last Enter checks.
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [], log = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (what, cond) => log.push((cond ? 'ok   ' : 'FAIL ') + what);
  await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(300);
  await p.click('[data-src=real]');
  // go to 2023: h = (k² + 15)/(5 − k), with a square, brackets and a letter in front
  for (let i = 0; i < 14 && !/2023/.test(await p.textContent('#drill .tag')); i++) await p.click('[data-act=next]');
  ok('found DSE 2023', /2023/.test(await p.textContent('#drill .tag')));
  await p.keyboard.type('5(h-3)=k(h+k)');
  ok('first row typed with = moving across', (await p.$$eval('.fillrow >> nth=0 >> .box', bs => bs.map(x => x.textContent.replace(/\s/g, '')))).join('|') === '5(h−3)|k(h+k)');
  await p.keyboard.press('Enter');
  await p.keyboard.type('5h-hk=K^2+15');
  ok('a capital K types the question\'s k, and ^2 types a square', (await p.$$eval('.fillrow >> nth=1 >> .box', bs => bs.map(x => x.textContent.replace(/\s/g, '')))).join('|') === '5h−hk|k²+15');
  await p.keyboard.press('Enter');
  await p.keyboard.type('h(5-k)=k^2+15');
  ok('the line after taking h out', (await p.$$eval('.fillrow >> nth=2 >> .box', bs => bs.map(x => x.textContent.replace(/\s/g, '')))).join('|') === 'h(5−k)|k²+15');
  await p.keyboard.press('Enter');
  await p.keyboard.type('k^2+15/5-k');
  ok('/ moves to the bottom', (await p.$$eval('.fillrow >> nth=3 >> .box', bs => bs.map(x => x.textContent.replace(/\s/g, '')))).join('|') === 'k²+15|5−k');
  await p.keyboard.press('Backspace'); await p.keyboard.type('k');
  await p.keyboard.press('Enter');
  ok('the last Enter checks: all correct', /All correct/.test(await p.textContent('#fillmsg')));
  console.log(log.join('\n')); console.log('errors', errs);
  await b.close();
  process.exit(log.some(l => l.startsWith('FAIL')) || errs.length ? 1 : 0);
})();
