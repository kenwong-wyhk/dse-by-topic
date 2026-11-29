// Stage 3 for all 14 real DSE questions, typed key by key with the tap tray only. On odd runs the first index is typed
// with its sign changed: that row only should come out wrong. Then screenshots of a finished question and My progress.
// Run: node tools/more-tests/solve-real.js [screenshot folder]
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../site/index.html');
const OUT = process.argv[2] || require('os').tmpdir();
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { try { localStorage.clear(); } catch (e) { } });
  const p = await ctx.newPage();
  const errs = [], log = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (what, cond) => log.push((cond ? 'ok   ' : 'FAIL ') + what);
  await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(200);
  await p.tap('[data-src=real]');
  const seen = new Set();
  for (let run = 0; run < 40 && seen.size < 14; run++) {
    const tag = (await p.textContent('#drill .tag')).trim();
    if (seen.has(tag)) { await p.tap('[data-act=next]'); continue; }
    const slip = seen.size % 2 === 1; seen.add(tag);
    const ans = await p.evaluate(() => { const C = window.IdxCore, t = document.querySelector('#drill .tag').textContent, k = /Mock/.test(t) ? 'Mock' : t.match(/20\d\d/)[0], it = C.real(k); return it.rows.map(r => ({ t: r.t, a: C.rowAnswer(it, r.t), f: r.fields })); });
    for (let r = 0; r < ans.length; r++) {
      for (const f of ans[r].f) {
        let v = ans[r].a[f] || '';
        if (slip && r === 0 && f === ans[0].f[0]) v = v.startsWith('−') ? v.slice(1) : '−' + v;
        await p.tap(`.fillrow >> nth=${r} >> [data-f="${f}"]`);
        for (const ch of v) await p.tap(`.tray [data-v="key:${ch}"]`);
      }
    }
    await p.tap('[data-act=checkfill]'); await p.waitForTimeout(50);
    const st = await p.evaluate(() => [...document.querySelectorAll('.fillrow')].map(r => r.classList.contains('right') ? 'R' : r.classList.contains('wrong') ? 'W' : '?').join(''));
    const want = slip ? 'W' + 'R'.repeat(ans.length - 1) : 'R'.repeat(ans.length);
    ok(tag + (slip ? ' with a sign slip' : '') + ': ' + st, st === want);
    if (!slip && seen.size === 3) await p.screenshot({ path: path.join(OUT, 'solved.png'), fullPage: true });
    if (slip) { await p.tap('[data-act=showfill]'); }
    await p.tap('[data-act=next]');
  }
  ok('all 14 real questions seen (' + seen.size + ')', seen.size === 14);
  await p.goto(URL + '#progress'); await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(OUT, 'progress.png'), fullPage: true });
  console.log(log.join('\n')); console.log('errors', errs);
  await b.close();
  process.exit(log.some(l => l.startsWith('FAIL')) || errs.length ? 1 : 0);
})();
