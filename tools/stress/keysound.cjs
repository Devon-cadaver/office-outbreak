/* dev only: sound that starts with a key press (Dec 20 2026: playing with a controller, which reaches the games as keys, the sound stayed
   off until a tap). The game loads inside the title screen's frame, as on the real site, with no tap or click. The test browser lets sound
   start with no tap, so the test puts the game's sound to sleep itself (as a phone or a fresh page would), presses a key and reads it again.
   Software drawing, one page.  node tools/stress/keysound.cjs [game]   (NOKEY=1: no key press, to show the sound stays asleep without one) */
const { launch, BASE } = require('./pw.cjs');
const PAGES = { horde: ['horde.html?quick&level=3&nocoach&era=present', '__hh.start(1)'], air: ['airraid.html?quick=1&level=3&craft=heli&nocoach&era=present'], beam: ['beamup.html?nocoach&quick=1&level=1&era=present'], blob: ['blob.html?quick&level=1&nocoach&era=present'], tornado: ['tornado.html?quick&nocoach&era=present'], kaiju: ['kaiju.html?quick&nocoach&era=present'] };
(async () => { const g = process.argv[2] || 'horde', P = PAGES[g]; const { browser, ctx } = await launch({ w: 800, h: 500 }); const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  await page.goto(BASE + 'index.html', { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(3000);
  await page.evaluate((src) => { document.getElementById('app').src = src; }, P[0]); await page.waitForTimeout(9000);
  const fr = page.frames().find((f) => f.url().includes(P[0].split('?')[0])); if (!fr) throw new Error('game frame not found');
  if (P[1]) await fr.evaluate(P[1]); await page.waitForTimeout(2500);
  const read = () => fr.evaluate(() => (window.__sfx && __sfx.ctx() ? __sfx.ctx().state : 'none'));
  const inFrame = await fr.evaluate(() => { try { return !!(window.parent !== window && window.parent.__radio); } catch { return false; } });
  if (await read() === 'running') await fr.evaluate(() => __sfx.ctx().suspend().then(() => 1));
  const before = await read(); if (!process.env.NOKEY) { await fr.evaluate(() => window.focus()); await page.keyboard.press('KeyW'); } await page.waitForTimeout(600); const after = await read();
  console.log(JSON.stringify({ game: g, inFrame, beforeKey: before, afterKey: after, errs: errs.length, err0: errs[0] || '' }));
  console.log(!inFrame ? 'NOT TESTED: the game did not load inside the frame' : before === 'running' ? 'NOT TESTED: the sound was already running before the key' : after === 'running' ? 'PASS: a key press started the sound' : 'FAIL: the sound is still off after a key press');
  await browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
