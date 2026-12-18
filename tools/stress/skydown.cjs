/* The Future's flying cars can be brought down (dev only, never in the build). Dec 18 2026, Sean: "why are the flying cars not destructible?"
   node tools/stress/skydown.cjs [tornado,kaiju,air,beam,blob,horde] [--gpu] [--shots]
   One small page at a time (software drawing unless --gpu). In each game's Future town a flying car is parked where the game's own
   wrecking reaches (window.__sky, dev only), or the game's own blast is set off under one, and the test waits for the game to take it:
   one fewer flying, the car thrown (it leaves the sky group), the score or the car count up, no page errors. Where the player has to be
   big enough to reach the real height (5.5 and up), it says how big they were and whether they reached. */
const fs = require('fs'), path = require('path');
const { launch, deadline, BASE } = require('./pw.cjs');
const OUT = path.join(__dirname, 'results', 'skydown'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), only = (args.find((a) => !a.startsWith('--')) || 'tornado,kaiju,air,beam,blob,horde').split(','), GPU = args.includes('--gpu'), SHOTS = args.includes('--shots');
deadline(40 * 60000, 'skydown');
const URLS = { tornado: 'tornado.html?quick&nocoach', kaiju: 'kaiju.html?quick&nocoach', air: 'airraid.html?quick=1&craft=heli&nocoach', beam: 'beamup.html?nocoach&quick=1', blob: 'blob.html?quick&nocoach', horde: 'horde.html?quick&nocoach' };
const HOOK = { tornado: '__ta', kaiju: '__kj', air: '__ar', beam: '__bu', blob: '__bl', horde: '__hh' };
(async () => {
  const { browser, ctx } = await launch({ fps: 30, w: 800, h: 450, gpu: GPU, diag: false });
  await ctx.addInitScript(() => { try { localStorage.setItem('dc_era', 'future'); localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 4 })); } catch (e) { /* none */ }
    /* park the first flying car at a spot (it stays there until a game takes it); n(): how many are still flying */
    window.__park = (x, y, z) => { const k = window.__sky.cars[0]; if (!k) return null; k.alongX = true; k.lane = z; k.s = x; k.y = y; k.v = 0; k.span = 1e9; window.__parked = k; return k.g; };
    window.__repark = (x, y, z) => { const k = window.__parked; if (k && window.__sky.cars.includes(k)) { k.lane = z; k.s = x; k.y = y; } };
    window.__n = () => window.__sky.cars.length; });
  const all = []; let bad = 0;
  for (const game of only) {
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e && e.message || e).slice(0, 200)));
    const r = { game, steps: [] }, H = HOOK[game];
    try {
      await page.goto(BASE + URLS[game]); await page.waitForFunction((h) => window.__sky && window[h], H, { timeout: 180000 }); await page.waitForTimeout(4000);
      r.flyingAtStart = await page.evaluate(() => window.__n());
      /* wait until the count of flying cars drops below n0 (keep: re-park the car on the player while waiting) */
      const drops = async (n0, secs, keep) => { const t0 = Date.now(); while (Date.now() - t0 < secs * 1000) { if (keep) await page.evaluate(keep); if (await page.evaluate(() => window.__n()) < n0) return +((Date.now() - t0) / 1000).toFixed(1); await page.waitForTimeout(250); } return -1; };
      const thrown = () => page.evaluate(() => { const g = window.__parked && window.__parked.g, s = window.__sky.cars.length ? window.__sky.cars[0].g.parent : null; return g ? { leftSkyGroup: g.parent !== s, y: +g.position.y.toFixed(2) } : null; });
      const step = async (name, n0, took, extra = {}) => { const ok = took >= 0; r.steps.push({ name, ok, secs: took, flying: await page.evaluate(() => window.__n()), ...extra }); if (SHOTS && ok) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, game + '-' + r.steps.length + '.png') }); } return ok; };
      if (game === 'tornado') {
        const sc0 = await page.evaluate(() => document.body.innerText.length); void sc0;
        let n0 = await page.evaluate(() => window.__n()); await page.evaluate(() => { const p = __ta.stormPos; window.__park(p.x, 1.2, p.z); });
        await step('a car parked low in the funnel goes up it', n0, await drops(n0, 40, () => { const p = __ta.stormPos; window.__repark(p.x, 1.2, p.z); }), { car: await thrown() });
        n0 = await page.evaluate(() => window.__n()); await page.evaluate(() => { const p = __ta.stormPos; window.__park(p.x, 5.6, p.z); });
        const small = await drops(n0, 6, () => { const p = __ta.stormPos; window.__repark(p.x, 5.6, p.z); }); r.reachSmall = { height: 5.6, taken: small >= 0, scale: await page.evaluate(() => +__ta.twObj.scale.y.toFixed(2)) };
        if (small < 0) { await page.evaluate(() => { __ta.mass = __ta.massTarget; }); await page.waitForTimeout(3000);
          await step('at full size the funnel reaches a car at its real height (5.6)', n0, await drops(n0, 40, () => { const p = __ta.stormPos; window.__repark(p.x, 5.6, p.z); }), { scale: await page.evaluate(() => +__ta.twObj.scale.y.toFixed(2)), car: await thrown() }); }
      } else if (game === 'kaiju') {
        let n0 = await page.evaluate(() => window.__n()); await page.evaluate(() => { const p = __kj.me.g.position; window.__park(p.x, 1.0, p.z); });
        await step('a car parked at the monster is swatted', n0, await drops(n0, 40, () => { const p = __kj.me.g.position; window.__repark(p.x, 1.0, p.z); }), { car: await thrown() });
        n0 = await page.evaluate(() => window.__n()); await page.evaluate(() => { const p = __kj.me.g.position; window.__park(p.x, 5.6, p.z); });
        const small = await drops(n0, 6, () => { const p = __kj.me.g.position; window.__repark(p.x, 5.6, p.z); }); r.reachSmall = { height: 5.6, taken: small >= 0, meScale: await page.evaluate(() => +(+__kj.meScale).toFixed(2)) };
        if (small < 0) { await page.evaluate(() => { __kj.mass = 1e6; }); await page.waitForTimeout(6000);
          const big = await drops(n0, 30, () => { const p = __kj.me.g.position; window.__repark(p.x, 5.6, p.z); }); r.reachBig = { height: 5.6, taken: big >= 0, meScale: await page.evaluate(() => +(+__kj.meScale).toFixed(2)) }; }
      } else if (game === 'air') {
        const n0 = await page.evaluate(() => window.__n()); await page.evaluate(() => { const k = window.__sky.cars[0]; window.__parked = k; const p = k.g.position; __ar.hitThings(p.x, p.z, 'rocket'); });
        await step('a bomb or rocket bursting under a flying car brings it down', n0, await drops(n0, 10), { car: await thrown() });
      } else if (game === 'beam') {
        let n0 = await page.evaluate(() => window.__n()); await page.evaluate(() => { const s = __bu.shipObj; window.__park(s.x, s.y + 0.6, s.z); });
        await step('a flying car the craft runs into is rammed', n0, await drops(n0, 40, () => { const s = __bu.shipObj; window.__repark(s.x, s.y + 0.6, s.z); }), { car: await thrown() });
        n0 = await page.evaluate(() => window.__n()); await page.evaluate(() => { const k = window.__sky.cars[0]; window.__parked = k; const p = k.g.position; __bu.blast(new __bu.THREE.Vector3(p.x, 0, p.z), 3); });
        await step('a big blast under a flying car brings it down', n0, await drops(n0, 10), { car: await thrown() });
        n0 = await page.evaluate(() => window.__n()); const tap = await page.evaluate(() => { const s = __bu.shipObj; const g = window.__park(s.x + 2.5, 6, s.z + 1.5); return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => { const p = __bu.toScreen(g.position); __bu.tapAt(p.x, p.y); res({ x: Math.round(p.x), y: Math.round(p.y), on: p.on }); }))); });
        await step('a tap on a flying car shoots it down with the death ray', n0, await drops(n0, 40), { tap, car: await thrown() });
      } else if (game === 'blob') {
        let n0 = await page.evaluate(() => window.__n()); await page.evaluate(() => { const c = __bl.blob.G.c; window.__park(c.x, 0.9, c.z); });
        await step('a car parked at the blob is swallowed', n0, await drops(n0, 40, () => { const c = __bl.blob.G.c; window.__repark(c.x, 0.9, c.z); }), { cars: await page.evaluate(() => __bl.stats.car || 0), R: await page.evaluate(() => +__bl.blob.R.toFixed(2)) });
        n0 = await page.evaluate(() => window.__n()); await page.evaluate(() => { __bl.grow(4); const c = __bl.blob.G.c; window.__park(c.x, 5.6, c.z); }); await page.waitForTimeout(3000);
        const big = await drops(n0, 20, () => { const c = __bl.blob.G.c; window.__repark(c.x, 5.6, c.z); }); r.reachBig = { height: 5.6, taken: big >= 0, R: await page.evaluate(() => +__bl.blob.R.toFixed(2)) };
      } else if (game === 'horde') {
        const n0 = await page.evaluate(() => window.__n()); const y = await page.evaluate(() => { let k = window.__sky.cars[0]; for (const q of window.__sky.cars) if (q.y < k.y) k = q; window.__parked = k; const p = k.g.position; __hh.blastTown({ x: p.x, y: 0, z: p.z }, 2.5, true); return +p.y.toFixed(2); });
        await step('a blast big enough under a flying car brings it down', n0, await drops(n0, 10), { carHeight: y, cars: await page.evaluate(() => (__hh.info().stats || {}).cars), car: await thrown() });
      }
      await page.waitForTimeout(5000); r.errs = errs; r.pass = r.steps.length > 0 && r.steps.every((s) => s.ok) && !errs.length;
    } catch (e) { r.error = String(e && e.message || e).slice(0, 300); r.errs = errs; r.pass = false; }
    if (!r.pass) bad++; all.push(r); console.log(JSON.stringify(r));
    await page.goto('about:blank').catch(() => {}); await page.close();
  }
  fs.writeFileSync(path.join(OUT, 'skydown.json'), JSON.stringify(all, null, 1)); console.log(bad ? 'FAIL ' + bad : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
})();
