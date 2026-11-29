// Finds "lines" (text between <br>s in a block) that wrap onto more than one line on screen.
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../../site/index.html');
const SIZES = [['Mac1440', 1440, 900, false], ['Mac1280', 1280, 800, false], ['iPadL', 1180, 820, true], ['iPadP', 820, 1180, true], ['mini', 744, 1133, true]];
function probe(where) {
  const out = [];
  const blocks = document.querySelectorAll('p, li, .prompt, .tray-h, .s2e-cap, .verdict, td, th, .fwork, .how, .legend, h2, h3, h4, summary, .opt, .tile *, .focusbar, .dscore');
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest('[hidden]') && getComputedStyle(el).display !== 'none'; };
  blocks.forEach(el => {
    if (!vis(el)) return;
    if (el.querySelector('p, li, div.ieqs, svg')) { /* has block children: still check its own inline runs */ }
    const groups = []; let cur = [];
    el.childNodes.forEach(n => {
      if (n.nodeName === 'BR' || (n.nodeType === 1 && /^(P|DIV|UL|OL|LI|TABLE|SVG|svg|DETAILS)$/.test(n.nodeName) && getComputedStyle(n).display !== 'inline' && getComputedStyle(n).display !== 'inline-block' && getComputedStyle(n).display !== 'inline-flex')) { if (cur.length) groups.push(cur); cur = []; }
      else cur.push(n);
    });
    if (cur.length) groups.push(cur);
    groups.forEach(g => {
      const txt = g.map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
      if (!txt) return;
      // line boxes from the text itself, leaving out the parts of a fraction (they sit above and below the line)
      const ys = [];
      g.forEach(n => {
        const tw = document.createTreeWalker(n.nodeType === 3 ? n.parentNode : n, NodeFilter.SHOW_TEXT);
        const nodes = n.nodeType === 3 ? [n] : (() => { const a = []; let t; while ((t = tw.nextNode())) a.push(t); return a; })();
        nodes.forEach(t => {
          if (!t.nodeValue.trim() || (t.parentElement && t.parentElement.closest('.fr'))) return;
          const r = document.createRange(); r.selectNodeContents(t);
          [...r.getClientRects()].forEach(c => { if (c.width > 1 && c.height > 6) ys.push(c.top + c.height / 2); });
        });
      });
      const lines = []; ys.sort((a, b) => a - b).forEach(y => { if (!lines.length || y - lines[lines.length - 1] > 12) lines.push(y); });
      if (lines.length > 1) out.push(where + ' | ' + (el.className || el.tagName) + ' | ' + lines.length + ' lines | ' + Math.round(el.getBoundingClientRect().width) + 'px | ' + txt.length + 'ch | ' + txt.slice(0, 150));
    });
  });
  return out;
}
(async () => {
  const b = await chromium.launch();
  const all = {};
  for (const [lab, w, h, touch] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage();
    const take = async (where) => { (await p.evaluate(probe, where)).forEach(x => { const k = x.split(' | ').slice(1).join(' | ').replace(/\d+ lines \| \d+px \| /, '').replace(/−?\d+(\.\d+)?/g, 'N'); (all[k] = all[k] || new Set()).add(lab + ':' + x.split(' | ')[0]); }); };
    await p.goto(URL + '#one-step'); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
    await p.click('[data-s2e=step]'); await p.click('[data-s2e=step]');
    await take('top');
    for (const sk of ['solve', 'join', 'ints']) {
      await p.click(`[data-sk=${sk}]`);
      for (let i = 0; i < 6; i++) { await p.locator('#drill .opt').nth(i % 4).click(); await take('one-' + sk); await p.click('[data-act=next]'); }
    }
    await p.goto(URL + '#step-by-step'); await p.waitForTimeout(200);
    for (let q = 0; q < 5; q++) {
      for (let n = 0; n < 5; n++) {
        const c = await p.locator('#drill .opt:not(:disabled)').count(); if (!c) break;
        await p.locator('#drill .opt:not(:disabled)').nth((n + q) % c).click(); await take('step');
        if (await p.locator('[data-act=nextpart]').count()) await p.click('[data-act=nextpart]'); else break;
      }
      await p.click('[data-act=next]');
    }
    await p.goto(URL + '#fill-and-solve'); await p.waitForTimeout(200);
    for (let q = 0; q < 8; q++) {
      await take('fill');
      await p.click('[data-act=checkfill]'); await take('fill-checked');
      await p.click('[data-act=showfill]');
      await p.evaluate(() => document.querySelectorAll('#drill details').forEach(d => d.open = true));
      await take('fill-shown');
      await p.click('[data-act=next]');
    }
    await p.goto(URL + '#progress'); await p.waitForTimeout(300); await take('progress');
    await ctx.close();
  }
  for (const [k, v] of Object.entries(all)) console.log([...v].slice(0, 6).join(',') + '\n    ' + k);
  await b.close();
})();
