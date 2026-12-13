/* Dev only: are house doors sitting on their walls? Starts a few Havoc levels, measures every building's extras (doors, frames,
   windows, porches) against the wall they belong to, then takes close-ups of a few houses near the start.
   Software drawing, one page.  node tools/stress/housedoors.cjs [levels json] [shots] */
const path = require('path');
const { open, ev } = require('./lib.cjs');
(async () => { const levels = JSON.parse(process.argv[2] || '[1,2,3]'), shots = +(process.argv[3] || 4);
  const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(8000);
  for (const lv of levels) { await ev(w.page, `(__hh.start(${lv}), 1)`); await w.page.waitForTimeout(1500);
    console.log('level', lv, await ev(w.page, '__hh.fit()'));
    for (let i = 0; i < shots; i++) { const r = await ev(w.page, `__hh.houseAt ? __hh.houseAt(${i * 5 + 1}, 3, 0.85) : 'no houseAt'`); console.log(' shot', i, r); await w.page.waitForTimeout(1200);
      await w.page.screenshot({ path: path.join(__dirname, 'results', `house-l${lv}-${i}.png`) }); } }
  console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
