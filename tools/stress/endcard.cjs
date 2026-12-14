/* Dev only: pictures of the end card words in different fonts, old and new (software drawing, 2D only) */
const { launch, deadline } = require('./pw.cjs');
(async () => { deadline(120000, 'endcard'); const { browser, ctx } = await launch({ w: 800, h: 500, diag: false, engine: process.argv[2] || 'chromium' }); const E = process.argv[2] ? '-' + process.argv[2] : ''; const page = await ctx.newPage();
  for (const [font, tag] of [['system-ui', 'sys'], ['Arial, sans-serif', 'arial'], ['-apple-system, "Segoe UI Variable Display", system-ui', 'segv']]) for (const old of [0]) for (const lost of [0, 1]) {
    await page.goto('http://localhost:5173/tools/stress/endcard.html?font=' + encodeURIComponent(font) + (old ? '&old=1' : '') + (lost ? '&lost=1' : '')); await page.waitForFunction(() => document.title === 'ready');
    await page.screenshot({ path: 'tools/stress/results/endcard' + E + '-' + tag + (old ? '-old' : '-new') + (lost ? '-lost' : '') + '.png' }); }
  await browser.close(); process.exit(0); })();
