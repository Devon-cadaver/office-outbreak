/* Dev only (software drawing): Tornado Time!'s "TOO BIG - GROW!" wobble. The twister is parked against the tallest
   buildings (too tall to wreck at the start), then taken away. Afterwards every building must stand straight again with
   its door, shopfront and rooftop parts still on it (fitcheck.cjs).
   node tools/stress/toobig.cjs [past|present|future] [how many buildings] */
const path = require('path');
const { launch, deadline, BASE } = require('./pw.cjs');
const { CHECK } = require('./fitcheck.cjs');
const era = process.argv[2] || 'present', N = +(process.argv[3] || 6);
deadline(200000, 'toobig');
(async () => {
  const { browser, ctx } = await launch({ gpu: false, w: 800, h: 500, init: `try { localStorage.setItem('dc_era', ${JSON.stringify(era)}); } catch (e) {}` });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await page.goto(BASE + 'tornado.html?quick&nocoach&level=1', { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction('(() => { try { return __ta.buildings.length > 0 && !!__ta.twObj; } catch (e) { return false; } })()', null, { timeout: 90000 });
  await page.waitForTimeout(3000);
  console.log('before', JSON.stringify(await page.evaluate(CHECK('__ta.buildings'))));
  const tall = await page.evaluate((n) => __ta.buildings.map((x, i) => ({ i, h: x.h, ex: (x.b.userData.extras || []).length, own: x.obj === x.b })).filter((x) => x.own && x.ex).sort((a, b) => b.h - a.h).slice(0, n).map((x) => x.i), N);
  for (const i of tall) {
    await page.evaluate((i) => { const x = __ta.buildings[i], T = __ta.twObj; T.position.set(x.pos.x + 1.6, 0, x.pos.z); if (__ta.moveTo) __ta.moveTo.set(x.pos.x + 1.6, 0, x.pos.z); }, i);
    await page.waitForTimeout(1500); }
  const tilt = await page.evaluate((l) => l.map((i) => { const x = __ta.buildings[i]; return { done: x.done, rz: +x.obj.rotation.z.toFixed(4) }; }), tall);
  await page.evaluate(() => { const T = __ta.twObj; T.position.set(0, 0, 0); if (__ta.moveTo) __ta.moveTo.set(0, 0, 0); });
  await page.waitForTimeout(2500);
  const after = await page.evaluate((l) => l.map((i) => { const x = __ta.buildings[i]; return { done: x.done, rz: +x.obj.rotation.z.toFixed(4) }; }), tall);
  console.log('touched', JSON.stringify(tilt)); console.log('left', JSON.stringify(after));
  console.log('after', JSON.stringify(await page.evaluate(CHECK('__ta.buildings'))));
  await page.screenshot({ path: path.join(__dirname, 'results', `toobig-${era}.png`) });
  console.log('errs', errs.length, errs.slice(0, 3).join(' | '));
  await browser.close(); process.exit(0);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
