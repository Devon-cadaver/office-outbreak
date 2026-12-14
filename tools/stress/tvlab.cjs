/* Dev only (software drawing): pictures of tools/stress/tvlab.html, every sculpted Tornado Time! vehicle in every era.
   node tools/stress/tvlab.cjs [extra query, e.g. side or old] */
const { launch, deadline, BASE } = require('./pw.cjs'); const path = require('path');
deadline(120000, 'tvlab'); const q = process.argv[2] || '';
(async () => { const { browser, ctx } = await launch({ gpu: false, w: 1400, h: 900 }); const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500))); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await page.goto(BASE + 'tools/stress/tvlab.html?' + q, { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction('window.__ready', null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(__dirname, 'results', 'tvlab' + (q ? '-' + q : '') + '.png') }); console.log('errs', errs.length, errs.slice(0, 3).join(' | ')); await browser.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
