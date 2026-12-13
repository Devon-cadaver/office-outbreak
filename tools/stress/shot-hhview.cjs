/* one-off: Horde Havoc! how much of the town the camera shows as the horde grows (zoom left at 1). Software drawing, one page */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 800, h: 500, init: "localStorage.setItem('hh_zoom', '1');" }); await w.page.waitForTimeout(7000);
  await ev(w.page, '(__hh.start(1), 1)'); await w.page.waitForTimeout(2500);
  for (const n of [1, 10, 40, 150]) { await ev(w.page, `__hh.pop(${n})`, 60000); await w.page.waitForTimeout(9000); console.log('horde', await ev(w.page, '__hh.horde.length')); await w.page.screenshot({ path: 'tools/stress/results/hhview-' + n + '.png' }); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
