// Fill and solve with the tray only, for every real DSE question. Each row is typed key by key from the right answer;
// on alternate questions the first row is typed with one sign swapped. Every row should come out right on the right runs,
// and only the first row wrong on the wrong runs. Then it screenshots a finished question and My progress.
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html');
const D = process.argv[2] || require('os').tmpdir();
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(300);
  await p.click('[data-src=real]');
  const seen = new Set(); let runs = 0, bad = 0, wrongRuns = 0;
  while (seen.size < 13 && runs < 40) {
    runs++;
    const tag = (await p.textContent('#drill .tag')).trim();
    const key = tag.match(/Mock/) ? 'Mock' : tag.match(/20\d\d/)[0];
    if (seen.has(key)) { await p.click('[data-act=next]'); continue; }
    seen.add(key);
    const wrong = seen.size % 2 === 0;
    const plan = await p.evaluate(([key, wrong]) => {
      const C = window.CosCore, it = C.real(key), out = [];
      it.rows.forEach((r, k) => {
        const a = C.rowAnswer(it, r.t);
        Object.keys(a).forEach(f => {
          let v = a[f];
          // one slip on the left side: the first + or − after the first character swaps, or else the side changes sign
          if (wrong && k === 0 && f === 'l') {
            const m = v.slice(1).match(/[+−]/);
            v = m ? v[0] + v.slice(1).replace(m[0], m[0] === '+' ? '−' : '+') : v[0] === '−' ? v.slice(1) : '−' + v;
          }
          out.push([k, f, v]);
        });
      });
      return out;
    }, [key, wrong]);
    for (const [k, f, v] of plan) {
      await p.click(`.fillrow >> nth=${k} >> [data-f="${f}"]`);
      for (const ch of v) await p.click(`.tray [data-v="key:${ch}"]`);
    }
    await p.click('[data-act=checkfill]');
    await p.waitForTimeout(50);
    const marks = await p.$$eval('.fillrow', rs => rs.map(r => r.className.replace('fillrow', '').trim()));
    const expect = marks.map((m, i) => wrong && i === 0 ? 'wrong' : 'right');
    const good = JSON.stringify(marks) === JSON.stringify(expect);
    if (!good) bad++;
    if (wrong) wrongRuns++;
    const verdict = await p.$eval('#fillmsg', e => e.hidden ? '' : e.innerText.split('\n')[0]).catch(() => '');
    console.log((good ? 'ok   ' : 'FAIL ') + key.padEnd(5), wrong ? 'WRONG-RUN' : 'right-run', '|', marks.join(' '), '|', verdict);
    if (wrong) { if (wrongRuns === 1) await (await p.$('#drill')).screenshot({ path: D + '/s-wrong-' + key + '.png' }); await p.click('[data-act=showfill]'); }
    else if (seen.size === 1) await (await p.$('#drill')).screenshot({ path: D + '/s-done.png' });
    await p.click('[data-act=next]');
  }
  await p.goto(URL + '#progress'); await p.waitForTimeout(300);
  await (await p.$('#drill')).screenshot({ path: D + '/s-prog.png' });
  console.log(seen.size + ' questions, ' + bad + ' not as expected');
  console.log(errs.join('\n') || 'no errors');
  await b.close();
  process.exit(bad || errs.length ? 1 : 0);
})();
