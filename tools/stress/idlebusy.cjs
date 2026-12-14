/* Horde Havoc! (dev only, software drawing, one page): with the leader standing still, how busy is the horde? Every ~4 s of game time:
   share of zombies standing still (not moving and not pounding), pounding a building or car, hunting, plus bites and buildings down.
   node tools/stress/idlebusy.cjs [level] [horde] [game secs] [shot name] */
const path = require('path');
const { open, ev } = require('./lib.cjs');
const LOOK = `(() => { const h = __hh.horde, lp = h[0].g.position, i = __hh.info(); let still = 0, pound = 0, hunt = 0, far = 0; for (const Z of h.slice(1)) { if (Z.pound) pound++; else if ((Z.sp || 0) < 0.1) still++; if (Z.st === 'hunt') hunt++; far += Math.hypot(Z.g.position.x - lp.x, Z.g.position.z - lp.z); }
  const m = h.length - 1 || 1; return { played: +(+i.played).toFixed(1), n: h.length, still: Math.round(still / m * 100), pound: Math.round(pound / m * 100), hunt: Math.round(hunt / m * 100), avgD: +(far / m).toFixed(1), st: JSON.parse(__hh.states()).c, stats: i.stats && { infected: i.stats.infected, house: i.stats.house, shop: i.stats.shop, big: i.stats.big, cars: i.stats.cars } }; })()`;
(async () => { const lv = +(process.argv[2] || 2), n = +(process.argv[3] || 100), secs = +(process.argv[4] || 40), shot = process.argv[5];
  const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(8000);
  await ev(w.page, `(__hh.start(${lv}), 1)`); await w.page.waitForTimeout(1500); await ev(w.page, `(__hh.pop(${n}), __hh.zoom(1.2), 1)`);
  const t0 = +(await ev(w.page, '__hh.info().played')); let last = -9; const rows = [];
  for (let k = 0; k < 600; k++) { await w.page.waitForTimeout(700); const r = await ev(w.page, LOOK); r.idle = +(r.played - t0).toFixed(1); if (r.idle >= 3) rows.push(r); if (r.played - last >= 4) { last = r.played; console.log(JSON.stringify(r)); } if (r.played - t0 >= secs) break; }
  const avg = (f) => Math.round(rows.reduce((s, r) => s + r[f], 0) / (rows.length || 1)); console.log('AVERAGE after 3 s idle: still', avg('still') + '%', 'pound', avg('pound') + '%', 'hunt', avg('hunt') + '%', 'avg distance', (rows.reduce((s, r) => s + r.avgD, 0) / (rows.length || 1)).toFixed(1));
  if (shot) await w.page.screenshot({ path: path.join(__dirname, 'results', shot + '.png') });
  console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
