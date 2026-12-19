/* Dev only (software drawing): a picture of tools/stress/turnlab.html, Horde Havoc!'s turning animation as a film strip.
   node tools/stress/turnlab.cjs [query, e.g. view=game or view=back or run=1]   -> tools/stress/results/turnlab[-query].png */
const { launch, deadline, BASE } = require('./pw.cjs'); const path = require('path');
deadline(120000, 'turnlab'); const q = process.argv[2] || '';
(async () => { const { browser, ctx } = await launch({ gpu: false, w: 1700, h: 760, diag: false }); const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500))); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await page.goto(BASE + 'tools/stress/turnlab.html?' + q, { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction('window.__ready', null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(__dirname, 'results', 'turnlab' + (q ? '-' + q.replace(/[^a-z0-9]+/gi, '-') : '') + '.png') }); console.log('errs', errs.length, errs.slice(0, 3).join(' | ')); await browser.close(); process.exit(errs.length ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
