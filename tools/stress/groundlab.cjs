/* Dev only (software drawing): pictures of tools/stress/groundlab.html, the painted ground of a plan town (src/town/ground.js).
   node tools/stress/groundlab.cjs "level=3&P=16" ["level=3&crop=10,10,8,6" ...]   -> tools/stress/results/ground-<options>.png each
   One browser, one page at a time; prints the paint time and any errors. */
const { launch, deadline, BASE } = require('./pw.cjs'); const path = require('path');
const qs = process.argv.slice(2).length ? process.argv.slice(2) : ['level=0'];
deadline(60000 + qs.length * 30000, 'groundlab');
(async () => { const { browser, ctx } = await launch({ gpu: false, w: 1400, h: 1100, diag: false }); let bad = 0;
  for (const q of qs) { const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500))); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
    await page.goto(BASE + 'tools/stress/groundlab.html?' + q, { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction('window.__ready', null, { timeout: 40000 }).catch(() => errs.push('not ready'));
    const info = await page.evaluate(() => window.__info).catch(() => '?'); const file = path.join(__dirname, 'results', 'ground-' + q.replace(/[^a-z0-9]+/gi, '-') + '.png');
    const bb = await page.evaluate(() => { const r = document.getElementById('out').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }); await page.screenshot({ path: file, clip: bb }).catch((e) => errs.push('shot: ' + e.message));
    console.log(q, '|', info, '| errs', errs.length, errs.slice(0, 3).join(' | ')); if (errs.length || /^ERROR/.test(info || '')) bad++; await page.close(); }
  await browser.close(); process.exit(bad ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
