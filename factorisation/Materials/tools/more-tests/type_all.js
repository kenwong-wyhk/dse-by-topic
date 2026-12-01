// Every real DSE question, end to end in the browser:
// stage 2 with the right line picked at every step (all steps right), stage 3 with every row typed with the tray keys
// on an iPad (tap) and on the keyboard of a MacBook, then some other ways of writing an answer and some wrong ones.
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html');
const log = [], ok = (what, cond) => log.push((cond ? 'ok   ' : 'FAIL ') + what);

async function keyOf(p) {   // which real question is on screen
  return p.evaluate(() => {
    const tag = document.querySelector('#drill .tag').textContent.replace(/^DSE /, '');
    return FactCore.REAL_ORDER.filter(k => FactCore.real(k).label === tag)[0];
  });
}
async function rowsOf(p, k) {
  return p.evaluate(k => {
    const it = FactCore.real(k), out = [];
    it.parts.forEach(pt => { if (pt.chunks) pt.chunks.forEach(ch => { if (ch.needs) out.push(FactCore.fStr(ch.f, it.vars)); }); out.push(pt.answer.s); });
    return out;
  }, k);
}
function keysFor(s) {   // "(3c − 1)^2" -> tray keys
  const out = []; s = s.replace(/\s+/g, '');
  for (let i = 0; i < s.length; i++) { if (s[i] === '^') { out.push('key:^' + s[i + 1]); i++; } else out.push('key:' + s[i]); }
  return out;
}

(async () => {
  const b = await chromium.launch();
  const errs = [];
  // iPad: stage 2 all right, then stage 3 typed by tapping the tray
  {
    const ctx = await b.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL + '#step-by-step'); await p.waitForTimeout(200);
    await p.tap('[data-src=real]');
    const seen2 = new Set();
    for (let q = 0; q < 15; q++) {
      const k = await keyOf(p); seen2.add(k);
      for (let s = 0; s < 8; s++) {
        const n = await p.evaluate(() => +document.querySelector('#drill .prompt').textContent.match(/Step (\d+)/)[1] - 1);
        const right = await p.evaluate(([k, n]) => [...document.querySelectorAll('#drill .opt')].findIndex(b => FactCore.real(k).steps[n].opts[+b.dataset.i].ok), [k, n]);
        await p.tap(`#drill .opt >> nth=${right}`);
        if (await p.locator('[data-act=nextpart]').count()) await p.tap('[data-act=nextpart]'); else break;
      }
      const v = (await p.textContent('#drill .feed')).replace(/\s+/g, ' ');
      ok('stage 2 ' + k + ': all steps right (' + (v.match(/\d+ of \d+ steps right/) || ['?'])[0] + ')', /(\d+) of \1 steps right/.test(v));
      await p.tap('#drill [data-act=next]');
    }
    ok('stage 2 went through all 15 real questions (' + seen2.size + ')', seen2.size === 15);
    await p.tap('nav.tabs a[data-tab=fill]'); await p.waitForTimeout(200);
    const seen3 = new Set();
    for (let q = 0; q < 40 && seen3.size < 15; q++) {
      const k = await keyOf(p);
      if (seen3.has(k)) { await p.tap('#drill [data-act=next]'); continue; }   // the shared queue of real questions started again
      seen3.add(k);
      const rows = await rowsOf(p, k);
      for (let r = 0; r < rows.length; r++) {
        await p.tap(`.box.ans >> nth=${r}`);
        for (const key of keysFor(rows[r])) await p.tap(`.tray [data-v="${key}"]`);
      }
      await p.tap('[data-act=checkfill]');
      const ticks = await p.locator('.mark[aria-label=Right]').count();
      ok('stage 3 by tap ' + k + ': ' + ticks + ' of ' + rows.length + ' rows right', ticks === rows.length && /All correct/.test(await p.textContent('#drill .feed')));
      await p.tap('#drill [data-act=next]');
    }
    ok('stage 3 went through all 15 real questions (' + seen3.size + ')', seen3.size === 15);
    await ctx.close();
  }
  // MacBook: stage 3 typed on the keyboard, ^ for a power, Enter for the next row
  {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL + '#write-it-out'); await p.waitForTimeout(200);
    await p.click('[data-src=real]');
    for (let q = 0; q < 15; q++) {
      const k = await keyOf(p);
      const rows = await rowsOf(p, k);
      for (let r = 0; r < rows.length; r++) {
        await p.keyboard.type(rows[r].replace(/−/g, '-').replace(/α/g, 'a').replace(/\s+/g, ''));
        await p.keyboard.press('Enter');
      }
      const ticks = await p.locator('.mark[aria-label=Right]').count();
      ok('stage 3 by keyboard ' + k + ': ' + ticks + ' of ' + rows.length + ' rows right', ticks === rows.length);
      await p.keyboard.press('Enter');   // next question
    }
    // other ways of writing an answer, and wrong ones: one row of 2018 Q5 at a time
    const cases = [
      ['(3r-s)(r-2s)(3r+s)', true, 'factors in another order'],
      ['[r-2s][3r+s][3r-s]', true, 'square brackets'],
      ['(r-2s)(9r^2-s^2)', false, 'not fully factorised'],
      ['(r-2s)(3r-s)^2', false, 'a square for a difference of two squares'],
      ['9r^2(r-2s)-s^2(r-2s)', false, 'not a product'],
      ['(2s-r)(s-3r)(3r+s)', true, 'two signs changed together'],
    ];
    for (const [typed, right, what] of cases) {
      await p.evaluate(() => { localStorage.clear(); });
      await p.goto(URL + '#write-it-out'); await p.reload(); await p.waitForTimeout(150);
      for (let n = 0; n < 40 && (await keyOf(p)) !== '2018'; n++) await p.click('#drill [data-act=next]');
      if ((await keyOf(p)) !== '2018') { ok('found 2018 Q5', false); continue; }
      await p.click('.box.ans >> nth=2');
      await p.keyboard.type(typed);
      await p.click('[data-act=checkfill]');
      const mark = await p.getAttribute('.fillrow >> nth=2 >> .mark', 'aria-label');
      ok('2018 Q5 (b) typed ' + typed + ' (' + what + '): ' + mark, mark === (right ? 'Right' : 'Wrong'));
    }
    await ctx.close();
  }
  console.log(log.join('\n'));
  console.log(log.filter(l => l.startsWith('FAIL')).length + ' failed; errors', errs);
  await b.close();
})();
