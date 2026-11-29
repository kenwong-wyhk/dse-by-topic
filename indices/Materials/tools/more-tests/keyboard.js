// Types DSE 2021 Q1 (α and β) and DSE 2025 Q1 in Stage 3 with the keyboard only: digits and - for each index,
// letters then numbers for the answer (a and b type α and β), / for the bottom, Enter to move on and check.
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [], log = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (what, cond) => log.push((cond ? 'ok   ' : 'FAIL ') + what);
  await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(200);
  await p.click('[data-src=real]');
  for (const [paper, keys] of [['2021', ['-10', '20', '-9', '23', 'b23/a9']], ['2025', ['12', '-15', '11', '-17', 'x11/y17']]]) {
    for (let i = 0; i < 40 && !(await p.textContent('#drill .tag')).includes(paper); i++) await p.click('[data-act=next]');
    for (const k of keys) {
      for (const ch of k) await p.keyboard.press(ch === '/' ? 'Slash' : ch === '-' ? 'Minus' : ch);
      if (!k.includes('/')) await p.keyboard.press('Enter');
    }
    await p.keyboard.press('Enter');   // from the bottom of the answer: every box is full, so it checks
    await p.waitForTimeout(100);
    const right = await p.locator('.fillrow.right').count();
    ok('DSE ' + paper + ' typed with the keyboard: ' + right + ' rows right', right === 3);
    await p.click('[data-act=next]');
  }
  console.log(log.join('\n')); console.log('errors', errs);
  await b.close();
  process.exit(log.some(l => l.startsWith('FAIL')) || errs.length ? 1 : 0);
})();
