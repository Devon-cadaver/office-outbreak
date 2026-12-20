/* Dev only (plain 2D canvas, no WebGL): a picture of tools/stress/drivelab.html, the traffic's lines through the street cells,
   the old way (red) and drive.js (green).   node tools/stress/drivelab.cjs   -> tools/stress/results/drivelab.png */
const { launch, deadline, BASE } = require('./pw.cjs'); const path = require('path');
deadline(90000, 'drivelab');
(async () => { const { browser, ctx } = await launch({ gpu: false, w: 980, h: 660, diag: false }); const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500))); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await page.goto(BASE + 'tools/stress/drivelab.html', { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction('window.__ready', null, { timeout: 30000 }).catch(() => errs.push('never ready')); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(__dirname, 'results', 'drivelab.png') }); console.log(JSON.stringify(await page.evaluate('window.__stats || null')));
  console.log('errs', errs.length, errs.slice(0, 3).join(' | ')); await browser.close(); process.exit(errs.length ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
