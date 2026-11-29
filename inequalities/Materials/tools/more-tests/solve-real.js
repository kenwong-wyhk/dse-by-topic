// Fill-and-solve with the tray only, for every real DSE question: correct answers (one row wrong on odd runs).
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html');
const D = process.argv[2] || require('os').tmpdir();
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(300);
  await p.click('[data-src=real]');
  const seen = new Set(); let runs = 0;
  while (seen.size < 15 && runs < 40) {
    runs++;
    const tag = (await p.textContent('#drill .tag')).trim();
    const key = tag.match(/Mock/) ? 'Mock' : tag.match(/20\d\d/)[0];
    const wrong = !seen.has(key) && runs % 2 === 0;
    seen.add(key);
    const plan = await p.evaluate(([key, wrong]) => {
      const C = window.IneqCore, it = C.real(key), out = [];
      const nm = v => C.dec(v);
      it.pieces.forEach((pc, k) => {
        const r = pc.right;
        if (pc.t === 'ineq') { if (!pc.given) out.push(['s', 'sign:' + (wrong && k === 0 ? C.FLIP[r.op] : r.op)], ['n', nm(r.v)]); }
        else if (pc.t === 'ask') out.push(['n', Array.isArray(r) ? r.map(C.ns).join(',') : C.ns(r)]);
        else {
          const f = (r.t === 'lt' || r.t === 'gt') ? 'one' : r.t; out.push(['f', 'form:' + f]);
          if (f === 'one') out.push(['s', 'sign:' + C.rayOp(r)], ['n', nm(r.v)]);
          if (f === 'btw') out.push(['n', nm(r.lo)], ['s', 'sign:' + (r.loInc ? '≤' : '<')], ['s', 'sign:' + (r.hiInc ? '≤' : '<')], ['n', nm(r.hi)]);
          if (f === 'except') out.push(['n', nm(r.v)]);
        }
      });
      return out;
    }, [key, wrong]);
    for (const [t, v] of plan) {
      if (t === 'n') {
        for (const ch of v.replace(/-/g, '−')) await p.click(`.tray [data-v="key:${ch}"]`);
        await p.click('.tray [data-v=done]');
      } else await p.click(`.tray [data-v="${v}"]`);
    }
    // after the last Next the check runs by itself
    await p.waitForTimeout(50);
    const marks = await p.$$eval('.fillrow', rs => rs.map(r => r.className.replace('fillrow', '').trim()).join(' '));
    const verdict = await p.$eval('#fillmsg', e => e.hidden ? '' : e.innerText.split('\n')[0]).catch(() => '');
    console.log(key.padEnd(5), wrong ? 'WRONG-RUN' : 'right-run', '|', marks, '|', verdict);
    if (wrong) { await p.screenshot({ path: D + '/s-wrong-' + key + '.png', fullPage: false }); await p.click('[data-act=showfill]'); }
    if (runs === 1) await (await p.$('#drill')).screenshot({ path: D + '/s-done.png' });
    await p.click('[data-act=next]');
  }
  await p.goto(URL + '#progress'); await p.waitForTimeout(300);
  await (await p.$('#drill')).screenshot({ path: D + '/s-prog.png' });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
