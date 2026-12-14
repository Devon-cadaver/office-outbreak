/* Dev only (software drawing): close-ups of Horde Havoc! houses, to look at what sits on them (doors, windows, trim and the
   season's decorations), in any era and season.  node tools/stress/houseshots.cjs [era] [season] [shots] [level] */
const path = require('path');
const { launch, deadline, BASE } = require('./pw.cjs');
const era = process.argv[2] || 'present', season = process.argv[3] || 'christmas', shots = +(process.argv[4] || 3), level = +(process.argv[5] || 1);
deadline(200000, 'houseshots');
(async () => {
  const { browser, ctx } = await launch({ gpu: false, w: 800, h: 500, init: `try { localStorage.setItem('dc_era', ${JSON.stringify(era)}); } catch (e) {}` });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500)));
  await page.goto(BASE + `horde.html?quick&level=${level}&nocoach&season=${season}`, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction('(() => { try { return __hh.T.buildings.length > 0; } catch (e) { return false; } })()', null, { timeout: 90000 });
  await page.waitForTimeout(3000);
  for (let i = 0; i < shots; i++) { console.log(await page.evaluate((i) => __hh.houseAt(i * 3 + 1, 2.6, 0.8), i)); await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(__dirname, 'results', `houseshot-${era}-${season}-${i}.png`) }); }
  console.log('errs', errs.length, errs.slice(0, 3).join(' | '));
  await browser.close(); process.exit(0);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
