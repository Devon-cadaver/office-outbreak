/* Horde Havoc! cap 500 check (dev only, software drawing, one page): the camera at 150 / 250 / 500, then a real round standing still
   from 140 zombies to see the horde grow past the old cap of 150 by biting people (no setPop past the start) */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 800, h: 500, init: "localStorage.setItem('hh_zoom', '1');" }); await w.page.waitForTimeout(7000);
  await ev(w.page, '(__hh.start(3), 1)'); await w.page.waitForTimeout(2500);
  for (const n of [150, 250, 500]) { await ev(w.page, `__hh.pop(${n})`, 90000); await w.page.waitForTimeout(9000); console.log('horde', await ev(w.page, '__hh.horde.length')); await w.page.screenshot({ path: 'tools/stress/results/cap500-view-' + n + '.png' }); }
  await ev(w.page, '__hh.pop(140)', 90000); const seen = [];
  for (let t = 0; t < 12; t++) { await w.page.waitForTimeout(5000); seen.push(await ev(w.page, '__hh.horde.length')); }
  console.log('standing still from 140, every 5 s:', seen.join(' '), ' max', Math.max(...seen));
  await w.page.screenshot({ path: 'tools/stress/results/cap500-grown.png' });
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
