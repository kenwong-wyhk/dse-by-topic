// Readability and touch audit of the trainer at MacBook and iPad sizes (Chromium; no WebKit in this container).
// Checks: no sideways scrolling, no formula sticking out of its box, contrast, text size, touch targets of 44 px,
// and the owner's rule that a sentence that is not really long never breaks onto two lines (WRAP_MAX characters).
// Run: node tools/audit.js [screenshot-folder]
const { chromium } = require('playwright');
const URL = 'file://' + require('path').resolve(__dirname, '../site/index.html');
const S = process.argv[2] || require('os').tmpdir();
const WRAP_MAX = 90;   // a sentence up to this many characters must fit on one line
const SIZES = [
  ['MacBook 1440x900', { viewport: { width: 1440, height: 900 } }],
  ['MacBook 1280x800', { viewport: { width: 1280, height: 800 } }],
  ['Narrow laptop 1100x800', { viewport: { width: 1100, height: 800 } }],
  ['iPad portrait 820x1180', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['iPad landscape 1180x820', { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['iPad mini portrait 744x1133', { viewport: { width: 744, height: 1133 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['iPad Pro portrait 1024x1366', { viewport: { width: 1024, height: 1366 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
];
const TRAPS = ['skipHcf', 'stopEarly', 'count', 'noCommon', 'noGroup', 'bracketNext', 'notDone', 'hcfPart', 'hcfDivide', 'sign', 'negOut',
  'groupSign', 'dosSq', 'dosRoot', 'cross', 'one', 'times', 'wrongBracket', 'expand', 'minusBracket', 'notProduct'];

function probe(WRAP_MAX) {
  function rgb(s) { const m = s.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 1]; }
  function lum(c) { const a = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }
  function bgOf(el) {
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e), c = rgb(cs.backgroundColor);
      if ((c[3] === undefined || c[3] > 0.5) && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') return c;
    }
    return [255, 255, 255, 1];
  }
  function vis(el) { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden]') && !el.closest('.sr') && !el.closest('details:not([open]) > :not(summary)'); }
  function name(el) { return el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '') + ' "' + (el.textContent || el.value || '').trim().slice(0, 30) + '"'; }
  const out = { contrast: [], small: {}, targets: [], wraps: [], longWraps: [], sticks: [] };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set(); let n;
  while ((n = walker.nextNode())) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement; if (!el || seen.has(el) || !vis(el)) continue; seen.add(el);
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), fg = rgb(cs.color);
    let op = 1; for (let e = el; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
    const bg = bgOf(el), l1 = lum(fg), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const large = fs >= 24 || (fs >= 18.66 && parseInt(cs.fontWeight) >= 700);
    const disabled = el.closest(':disabled');
    if (!disabled && op > 0.9 && ratio < (large ? 3 : 4.5)) out.contrast.push(name(el) + ' ratio ' + ratio.toFixed(2));
    const k = Math.round(fs * 10) / 10; if (fs < 13.5 && !el.closest('sup')) out.small[k + 'px'] = (out.small[k + 'px'] || []).concat([name(el)]).slice(0, 4);
  }
  document.querySelectorAll('a[href], button, select, input, summary, [role=button]').forEach(el => {
    if (!vis(el)) return;
    const r = el.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) out.targets.push(name(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  });
  // every <br>-separated line of text: how many screen lines does it take?
  document.querySelectorAll('p, li, h1, h2, h3, summary, .opt, .tray-h, .s2e-cap, .stem .qpart, .seg button, .btn, th, td, .tile .sub').forEach(el => {
    if (!vis(el) || el.closest('.wk')) return;
    const lh = parseFloat(getComputedStyle(el).fontSize) * 1.3;
    const segs = [[]];
    (function walk(node) {
      node.childNodes.forEach(c => {
        if (c.nodeName === 'BR') { segs.push([]); return; }
        if (c.nodeType === 1 && /^(P|LI|DIV|UL|OL|DETAILS|TABLE)$/.test(c.nodeName)) return;   // a block inside: measured on its own
        if (c.nodeType === 1 && getComputedStyle(c).display === 'block') return;
        segs[segs.length - 1].push(c);
      });
    })(el);
    segs.forEach(seg => {
      if (!seg.length) return;
      const text = seg.map(c => c.textContent).join('').replace(/\s+/g, ' ').trim();
      if (!text) return;
      const rg = document.createRange(); rg.setStartBefore(seg[0]); rg.setEndAfter(seg[seg.length - 1]);
      const mids = [...rg.getClientRects()].filter(r => r.width > 0.5 && r.height > 0).map(r => (r.top + r.bottom) / 2).sort((a, b) => a - b);
      let lines = mids.length ? 1 : 0;
      for (let i = 1; i < mids.length; i++) if (mids[i] - mids[i - 1] > lh * 0.6) lines++;
      if (lines >= 2) (text.length <= WRAP_MAX ? out.wraps : out.longWraps).push('[' + text.length + '] ' + text.slice(0, 100));
    });
  });
  // a formula never breaks, so it must not stick out of its box
  document.querySelectorAll('.m').forEach(el => {
    if (!vis(el)) return;
    const box = el.closest('.body, .s2e-box, #drill, .card, .opt, .frow, .tray'); if (!box) return;
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (r.right > b.right + 0.5 || r.left < b.left - 0.5) out.sticks.push(name(el) + ' by ' + Math.round(Math.max(r.right - b.right, b.left - r.left)) + 'px in ' + name(box));
  });
  out.overflow = document.documentElement.scrollWidth > innerWidth;
  return out;
}

(async () => {
  const b = await chromium.launch();
  const report = {};
  for (const [label, opts] of SIZES) {
    const ctx = await b.newContext(opts);
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    const R = report[label] = {};
    const take = async (where) => { R[where] = await p.evaluate(probe, WRAP_MAX); };
    const next = async () => { await p.click('#drill [data-act=next]'); };
    // the universal start with every worked example open, and the demo at every step for both examples
    await p.goto(URL + '#first-move'); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelectorAll('.starts details').forEach(d => d.open = true));
    await take('universal start');
    for (const ex of ['Mock', '2026']) {
      await p.click(`[data-ex="${ex}"]`); await p.click('[data-s2e=play]').catch(() => {});   // stop the auto play
      await p.evaluate(() => { const b = document.querySelector('[data-s2e=play]'); if (b.textContent === 'Pause') b.click(); });
      for (let i = 0; i < 6; i++) { await take('demo ' + ex + ' ' + i); if (await p.isEnabled('[data-s2e=step]')) await p.click('[data-s2e=step]'); }
    }
    // stage 1: many lines, each answered
    for (let i = 0; i < 30; i++) {
      await p.locator('#drill .opt').first().click(); await take('stage 1');
      await next();
    }
    // stage 2 and 3: every real question, a wrong pick at every step, then the answers and the worked solution
    await p.goto(URL + '#step-by-step'); await p.waitForTimeout(200);
    await p.click('[data-src=real]');
    for (let i = 0; i < 15; i++) {
      for (let s = 0; s < 8; s++) {
        await take('stage 2');
        const opts = p.locator('#drill .opt');
        // pick the last option: often wrong, so the working is shown
        await opts.nth(3).click();
        await p.evaluate(() => document.querySelectorAll('#drill details').forEach(d => d.open = true));
        await take('stage 2 answered');
        if (await p.locator('[data-act=nextpart]').count()) await p.click('[data-act=nextpart]'); else break;
      }
      await next();
    }
    await p.goto(URL + '#write-it-out'); await p.waitForTimeout(200);
    for (let i = 0; i < 15; i++) {
      await take('stage 3');
      await p.click('[data-act=checkfill]'); await take('stage 3 checked');
      await p.click('[data-act=showfill]');
      await p.evaluate(() => document.querySelectorAll('#drill details').forEach(d => d.open = true));
      await take('stage 3 solution');
      await next();
    }
    await p.click('[data-src=twin]');
    for (let i = 0; i < 20; i++) {
      await p.click('[data-act=showfill]');
      await p.evaluate(() => document.querySelectorAll('#drill details').forEach(d => d.open = true));
      await take('stage 3 new numbers');
      await next();
    }
    // My progress with every trap's tip, two at a time
    for (let i = 0; i < TRAPS.length; i += 2) {
      const log = [];
      [TRAPS[i], TRAPS[i + 1]].filter(Boolean).forEach(t => { for (let k = 0; k < 3; k++) log.push({ d: 'one', ok: false, ms: 5000, tr: t, sk: 'two', t: Date.now() }); });
      await p.evaluate(l => localStorage.setItem('fact-trainer-v1', JSON.stringify({ v: 1, log: l, prefs: {} })), log);
      await p.goto(URL + '#progress'); await p.reload(); await p.waitForTimeout(150);
      await take('progress');
    }
    // a practice set
    await p.click('[data-act=practise]'); await p.waitForTimeout(150); await take('practice set');
    if (label.startsWith('iPad portrait') || label.startsWith('MacBook 1440') || label.startsWith('Narrow')) {
      await p.evaluate(() => localStorage.clear());
      await p.goto(URL + '#write-it-out'); await p.reload(); await p.waitForTimeout(300);
      await p.screenshot({ path: `${S}/A-${label.split(' ')[0]}-${label.match(/\d+x\d+/)[0]}.png`, fullPage: true });
    }
    R.errors = errs;
    await ctx.close();
  }
  let bad = 0;
  for (const [label, R] of Object.entries(report)) {
    console.log('\n=== ' + label + (R.errors.length ? ' ERRORS ' + R.errors : ''));
    bad += R.errors.length;
    const agg = { contrast: new Set(), targets: new Set(), wraps: new Set(), longWraps: new Set(), sticks: new Set(), small: {}, overflow: new Set() };
    for (const [where, r] of Object.entries(R)) {
      if (where === 'errors') continue;
      r.contrast.forEach(x => agg.contrast.add(x)); r.targets.forEach(x => agg.targets.add(x.replace(/"[^"]*"/, m => m.slice(0, 22) + '"')));
      r.wraps.forEach(x => agg.wraps.add(where + ': ' + x)); r.longWraps.forEach(x => agg.longWraps.add(x));
      r.sticks.forEach(x => agg.sticks.add(where + ': ' + x));
      for (const [k, v] of Object.entries(r.small)) agg.small[k] = (agg.small[k] || []).concat(v).slice(0, 5);
      if (r.overflow) agg.overflow.add(where);
    }
    bad += agg.overflow.size + agg.contrast.size + agg.wraps.size + agg.sticks.size + (opts => opts)(0);
    console.log('sideways scrolling:', [...agg.overflow].join(', ') || 'none');
    console.log('formulas sticking out (' + agg.sticks.size + '):'); [...agg.sticks].slice(0, 12).forEach(x => console.log('  ' + x));
    console.log('short sentences on two lines (' + agg.wraps.size + '):'); [...agg.wraps].slice(0, 30).forEach(x => console.log('  ' + x));
    console.log('long sentences over ' + WRAP_MAX + ' characters that wrap (allowed) (' + agg.longWraps.size + '):'); [...agg.longWraps].slice(0, 6).forEach(x => console.log('  ' + x));
    console.log('low contrast (' + agg.contrast.size + '):'); [...agg.contrast].slice(0, 12).forEach(x => console.log('  ' + x));
    console.log('text under 13.5px:'); for (const [k, v] of Object.entries(agg.small)) console.log('  ' + k + ': ' + [...new Set(v)].join(' | '));
    const touch = label.startsWith('iPad');
    console.log('touch targets under 44px' + (touch ? '' : ' (mouse size, not counted)') + ' (' + agg.targets.size + '):'); [...agg.targets].slice(0, 20).forEach(x => console.log('  ' + x));
    if (touch) bad += agg.targets.size;
  }
  console.log('\n' + (bad ? bad + ' problems.' : 'No problems.'));
  await b.close();
})();
