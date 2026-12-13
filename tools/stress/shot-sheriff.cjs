/* one-off pictures (dev only): Horde Havoc! level 1, the horde walks up to Sheriff Boomstick; a picture each second of the fight.
   Software drawing. node tools/stress/shot-sheriff.cjs */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 1200, h: 750, init: "localStorage.setItem('hh_zoom', '0.5');" }); await w.page.waitForTimeout(6000);
  await ev(w.page, `(__hh.start(1), __hh.pop(10), __hh.boss(1), 1)`); await w.page.waitForTimeout(1500);
  await ev(w.page, `(() => { const b = __hh.bossNow, H = __hh.horde, p = b.g.position, L = H[0].g.position, dx = L.x - p.x, dz = L.z - p.z, d = Math.hypot(dx, dz) || 1, cx = p.x + dx / d * 2.6, cz = p.z + dz / d * 2.6; for (const Z of H) { Z.g.position.x = cx + (Math.random() - 0.5) * 1.2; Z.g.position.z = cz + (Math.random() - 0.5) * 1.2; } return 1; })()`);
  for (let i = 0; i < 8; i++) { await w.page.waitForTimeout(1200); await w.page.screenshot({ path: 'tools/stress/results/sheriff-' + i + '.png' }); console.log(i, await ev(w.page, `__hh.veh()`)); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
