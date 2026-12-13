/* Dev only: the Skin Shop's Zombies tab with a set of zombie collections owned (software drawing, one page).
   node tools/stress/shot-shop.cjs <out.png> '<json owned keys>' [filter] [scroll px] [w] [h] */
const { launch, BASE } = require('./pw.cjs');
(async () => { const out = process.argv[2], own = JSON.parse(process.argv[3] || '[]'), f = process.argv[4] || 'All', sc = +(process.argv[5] || 0), w = +(process.argv[6] || 800), h = +(process.argv[7] || 900);
  const { browser, ctx } = await launch({ gpu: false, w, h }); const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  await page.addInitScript(`if (!sessionStorage.getItem('b')) { sessionStorage.setItem('b', 1); localStorage.setItem('oo_skins_owned', ${JSON.stringify(JSON.stringify(own.map((k) => 'horde:' + k)))}); sessionStorage.setItem('shop_hf', ${JSON.stringify(f)}); localStorage.setItem('hh_fav', '["horde:duck"]'); }`);
  await page.goto(BASE + 'store.html?from=horde', { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(9000);
  if (sc) { await page.evaluate((y) => { document.getElementById('wrap').scrollTop = y; }, sc); await page.waitForTimeout(6000); }
  await page.screenshot({ path: out }); const info = await page.evaluate(() => ({ cards: document.querySelectorAll('#grid .skin').length, qm: document.querySelectorAll('#grid .qm').length, count: (document.querySelector('.hfCount') || {}).textContent, tab: (document.querySelector('#tabs .on') || {}).textContent }));
  console.log(JSON.stringify({ info, errs: errs.slice(0, 6) })); await browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
