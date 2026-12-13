/* Dev only: when you stop moving, does the horde fan out and go after buildings and people on its own, instead of standing about?
   Starts a round with a horde, never moves the leader, and reports every few seconds of game time: what the zombies are doing,
   how far out they are, what is under siege and how many buildings are down. Optional picture at the end.
   Software drawing, one page.  node tools/stress/idlefan.cjs [level] [horde] [game secs] [shot name] */
const path = require('path');
const { open, ev } = require('./lib.cjs');
const LOOK = `(() => { const h = __hh.horde, lp = h[0].g.position, d = h.slice(1).map((Z) => Math.hypot(Z.g.position.x - lp.x, Z.g.position.z - lp.z)).sort((a, b) => a - b), i = __hh.info();
  return { played: +(+i.played).toFixed(1), n: h.length, st: JSON.parse(__hh.states()).c, medD: +(d[d.length >> 1] || 0).toFixed(1), p90D: +(d[(d.length * 0.9) | 0] || 0).toFixed(1), siege: i.siege, down: i.stats && JSON.stringify(i.stats).slice(0, 90) }; })()`;
(async () => { const lv = +(process.argv[2] || 1), n = +(process.argv[3] || 60), secs = +(process.argv[4] || 40), shot = process.argv[5];
  const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(8000);
  await ev(w.page, `(__hh.start(${lv}), 1)`); await w.page.waitForTimeout(1500); await ev(w.page, `(__hh.pop(${n}), __hh.zoom(1.2), 1)`);
  const t0 = +(await ev(w.page, '__hh.info().played')); let last = -9;
  for (let k = 0; k < 400; k++) { await w.page.waitForTimeout(1000); const r = await ev(w.page, LOOK); if (r.played - last >= 4) { last = r.played; console.log(JSON.stringify({ ...r, idle: +(r.played - t0).toFixed(1) })); } if (r.played - t0 >= secs) break; }
  if (shot) await w.page.screenshot({ path: path.join(__dirname, 'results', shot + '.png') });
  console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
