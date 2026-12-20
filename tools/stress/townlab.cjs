/* Dev only (software drawing): pictures of tools/stress/townlab.html, a designed town (or today's maze town with old=1) as the games build it.
   node tools/stress/townlab.cjs "level=2&view=top" ["level=2&view=game&at=16,16" ...]   (up to 4 pictures, one page, one after another)
   -> tools/stress/results/townlab-<query>.png, and the counts for each town on the console */
const { launch, deadline, BASE } = require('./pw.cjs'); const path = require('path');
const qs = process.argv.slice(2).slice(0, 4); if (!qs.length) qs.push('level=0&view=top');
deadline(120000 + 90000 * qs.length, 'townlab');
(async () => { const { browser, ctx } = await launch({ gpu: false, w: 1100, h: 900, diag: false }); const page = await ctx.newPage(); let errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 600))); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  let bad = 0;
  for (const q of qs) { errs = [];
    await page.goto(BASE + 'tools/stress/townlab.html?' + q, { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction('window.__ready', null, { timeout: 170000 }).catch(() => errs.push('not ready'));
    await page.waitForTimeout(500); const file = path.join(__dirname, 'results', 'townlab-' + q.replace(/[^a-z0-9]+/gi, '-') + '.png'); await page.screenshot({ path: file });
    const info = await page.evaluate(() => window.__info).catch(() => null); console.log('\n== ' + q + '\n' + JSON.stringify(info) + '\nerrs ' + errs.length + ' ' + errs.slice(0, 3).join(' | ') + '\n-> ' + file); if (errs.length) bad++; }
  await browser.close(); process.exit(bad ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
