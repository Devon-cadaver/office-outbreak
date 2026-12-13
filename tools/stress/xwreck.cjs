/* Dev only: how fast a full horde with the autopilot brings buildings down (for the Architects achievement), GPU page 800x500 30 fps, one page */
const { open, ev } = require('./lib.cjs');
(async () => { const lv = +(process.argv[2] || 1), secs = +(process.argv[3] || 90); const w = await open('horde', '', { gpu: true, w: 800, h: 500 }); await w.page.waitForTimeout(8000);
  await ev(w.page, `(__hh.start(${lv}), 1)`); await w.page.waitForTimeout(2000); await ev(w.page, '(__hh.pop(150), __hh.bot(true), 1)', 60000); const out = [];
  for (let t = 0; t < secs; t += 15) { await w.page.waitForTimeout(15000); out.push(await ev(w.page, `({ t: ${t + 15}, down: __hh.T.buildings.filter((b) => b.done).length, total: __hh.T.buildings.filter((b) => b.h > 0.2).length, n: __hh.horde.length, state: __hh.info().state })`)); }
  console.log(JSON.stringify(out)); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
