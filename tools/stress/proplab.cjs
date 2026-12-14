/* Dev only (software drawing): pictures of tools/stress/proplab.html, two frames apart. node tools/stress/proplab.cjs */
const { launch, deadline, BASE } = require('./pw.cjs'); const path = require('path');
deadline(90000, 'proplab');
(async () => { const { browser, ctx } = await launch({ gpu: false, w: 1200, h: 700 }); const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  await page.goto(BASE + 'tools/stress/proplab.html', { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction('window.__ready', null, { timeout: 30000 }); await page.waitForTimeout(2500);
  for (let i = 0; i < 2; i++) { await page.screenshot({ path: path.join(__dirname, 'results', 'proplab-' + i + '.png') }); await page.waitForTimeout(70); }
  console.log('errs', errs.length, errs[0] || ''); await browser.close(); process.exit(0); })();
