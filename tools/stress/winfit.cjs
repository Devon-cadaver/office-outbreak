/* Dev only (software drawing): does anything on a building float? Windows, doors, frames, shopfronts, porches, signs and
   decorations are the building's "extras". Each one (or each separate piece of a merged extras mesh) must touch the
   building (its body, or the house's roof) or a piece that does, or stand on the ground. Anything else floats.
   node tools/stress/winfit.cjs <tornado|kaiju|air|beam|blob|horde> [past|present|future] [play seconds] [level]
   Prints the floating pieces (where, how far off, what colour); with play seconds > 0 it checks again after playing. */
const path = require('path');
const { launch, deadline, BASE } = require('./pw.cjs');
const game = process.argv[2] || 'horde', era = process.argv[3] || 'present', play = +(process.argv[4] || 0), level = +(process.argv[5] || 1);
deadline(240000, 'winfit');
const G = {
  tornado: { url: `tornado.html?quick&nocoach&level=${level}`, list: '__ta.buildings' },
  kaiju: { url: `kaiju.html?quick&nocoach&level=${level}`, list: '__kj.buildings' },
  air: { url: `airraid.html?quick=1&level=${level}&craft=heli&nocoach`, list: '__ar.buildings' },
  beam: { url: `beamup.html?nocoach&quick=1&level=${level}`, list: '__bu.buildings' },
  blob: { url: `blob.html?quick&level=${level}&nocoach`, list: '__bl.T.buildings' },
  horde: { url: `horde.html?quick&level=${level}&nocoach`, list: '__hh.T.buildings' },
}[game];

const { CHECK } = require('./fitcheck.cjs');

(async () => {
  const { browser, ctx } = await launch({ gpu: false, w: 800, h: 500, init: `try { localStorage.setItem('dc_era', ${JSON.stringify(era)}); } catch (e) {}` });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await page.goto(BASE + G.url + (process.env.Q || ''), { /* Q: extra query, e.g. &season=july4 */ waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(`(() => { try { return (${G.list}).length > 0; } catch (e) { return false; } })()`, null, { timeout: 90000 });
  await page.waitForTimeout(3000);
  console.log(game, era, 'start', JSON.stringify(await page.evaluate(CHECK(G.list))));
  if (process.env.SELFTEST) { console.log('selftest: moved', await page.evaluate(`(() => { let n = 0; for (const x of ${G.list}) { const m = x.kind === 'house' && (x.b.userData.extras || []).find((m) => m.userData.merged && m.parent); if (m && n < 3) { m.position.x += 0.3; m.position.z += 0.3; m.updateMatrix(); n++; } } return n; })()`)); console.log('selftest', JSON.stringify(await page.evaluate(CHECK(G.list)))); }
  if (play > 0) { await page.waitForTimeout(play * 1000); console.log(game, era, 'after ' + play + 's', JSON.stringify(await page.evaluate(CHECK(G.list)))); }
  await page.screenshot({ path: path.join(__dirname, 'results', `winfit-${game}-${era}.png`) });
  console.log('errs', errs.length, errs.slice(0, 3).join(' | '));
  await browser.close(); process.exit(0);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
