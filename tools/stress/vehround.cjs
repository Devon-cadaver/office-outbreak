/* Dev only (software drawing): the sculpted Tornado vehicles in real rounds, era by era.
   node tools/stress/vehround.cjs [tornado|kaiju|beam|shield] [past|present|future]   (shield: Beam 'Em Up's Shield Tank mini boss)
   Tornado: brings in a seeding plane, a storm chaser, a horn-truck cannon and the gunships, then lists what each one is
   built from (sculpted or old) and takes a picture. Kaiju and Beam 'Em Up: the round's tanks / cannons, and errors. */
const path = require('path');
const { launch, deadline, BASE } = require('./pw.cjs');
const game = process.argv[2] || 'tornado', era = process.argv[3] || 'present';
deadline(150000, 'vehround');
const URL = { tornado: 'tornado.html?quick&nocoach', kaiju: 'kaiju.html?quick&nocoach', beam: 'beamup.html?nocoach&quick=1&level=1', shield: 'beamup.html?nocoach&quick=1&level=2' }[game];
const HOOK = { tornado: '__ta', kaiju: '__kj', beam: '__bu', shield: '__bu' }[game];
(async () => {
  const { browser, ctx } = await launch({ gpu: false, w: 800, h: 500, init: `try { localStorage.setItem('dc_era', ${JSON.stringify(era)}); } catch (e) {}` });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await page.goto(BASE + URL, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(`!!window.${HOOK}`, null, { timeout: 60000 });
  await page.waitForTimeout(4000);
  const kindOf = `(g) => g ? (g.userData.v3 ? 'sculpt:' + g.userData.v3.kind + (g.userData.v3.era ? '/' + g.userData.v3.era : '') : 'old') + (g.userData.hover ? '+hover' : '') + (g.userData.laser ? '+laser' : '') : 'none'`;
  let out;
  if (game === 'tornado') {
    await page.evaluate(() => { const T = window.__ta; T.spawnPlane(); T.spawnChaser(); T.foes.spawn('cannon'); T.foes.spawn('ship'); });
    await page.waitForTimeout(6000);
    out = await page.evaluate(`(() => { const K = ${kindOf}, T = window.__ta, s = T.foes.state;
      return { era: localStorage.getItem('dc_era'), tanks: T.tanks.map((t) => K(t.g || t)), planes: T.planes.map((p) => K(p.g || p)), chaser: T.chaser ? K(T.chaser.g) : 'none',
        cannons: s.cannons.map((c) => K(c.g)), ships: s.ships.map((c) => K(c.g)) }; })()`);
  } else if (game === 'kaiju') {
    await page.waitForTimeout(4000);
    out = await page.evaluate(`(() => ({ era: localStorage.getItem('dc_era') }))()`);
  } else if (game === 'shield') {
    await page.evaluate(() => window.__bu.startMini()); await page.waitForTimeout(5000);
    out = await page.evaluate(`(() => { const K = ${kindOf}, m = window.__bu.mini; return { era: localStorage.getItem('dc_era'), mini: m ? Object.keys(m).join(',') : 'none', tanks: (window.__bu.tanks || []).map((t) => K(t.g || t)) }; })()`);
  } else {
    await page.waitForTimeout(4000);
    out = await page.evaluate(`(() => { const K = ${kindOf}; return { era: localStorage.getItem('dc_era'), tanks: (window.__bu.tanks || []).map((t) => K(t.g || t)) }; })()`);
  }
  await page.screenshot({ path: path.join(__dirname, 'results', `vehround-${game}-${era}.png`) });
  console.log(JSON.stringify(out)); console.log('errs', errs.length, errs.slice(0, 3).join(' | '));
  await browser.close(); process.exit(0);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
