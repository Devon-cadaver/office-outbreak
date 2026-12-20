/* Dev only (software drawing): a picture of tools/stress/waterlab.html, the town water (src/town/water.js) and the storm crossing it.
   node tools/stress/waterlab.cjs [query, e.g. strip=1 or t=4.4&era=future or frozen=1&t=5]   -> tools/stress/results/waterlab[-query].png
   With no t and no strip it holds t=4.4 (the storm over the river). Prints the draw calls of the last frame. */
const { launch, deadline, BASE } = require('./pw.cjs'); const path = require('path'), fs = require('fs');
deadline(90000, 'waterlab'); let q = process.argv[2] || ''; const strip = /(^|&)strip=1/.test(q);
if (!strip && !/(^|&)t=/.test(q)) q = (q ? q + '&' : '') + 't=4.4';
(async () => { const { browser, ctx } = await launch({ gpu: false, w: strip ? 1500 : 1100, h: strip ? 860 : 700, diag: false }); const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500))); page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
  await page.goto(BASE + 'tools/stress/waterlab.html?' + q, { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction('window.__ready', null, { timeout: 45000 }).catch(() => errs.push('never ready')); await page.waitForTimeout(800); await page.evaluate(() => document.querySelectorAll('vite-error-overlay').forEach((e) => e.remove())).catch(() => {});
  const info = await page.evaluate(() => window.__info && window.__info()).catch(() => null);
  fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
  const out = path.join(__dirname, 'results', 'waterlab' + (q ? '-' + q.replace(/[^a-z0-9.]+/gi, '-') : '') + '.png');
  await page.screenshot({ path: out }); console.log(out); console.log('draw', JSON.stringify(info)); console.log('errs', errs.length, errs.slice(0, 4).join(' | ')); await browser.close(); process.exit(errs.length ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
