/* Dev only: how many buildings each Havoc level has (the Architects achievement needs every one down) - software drawing, one page */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 640, h: 400 }); await w.page.waitForTimeout(8000); const out = [];
  for (let lv = 1; lv <= 6; lv++) { await ev(w.page, `(__hh.start(${lv}), 1)`); await w.page.waitForTimeout(3000); out.push({ lv, ...(await ev(w.page, '(() => { const i = __hh.info(); return { heights: i.heights, people: i.people }; })()')) }); }
  console.log(JSON.stringify(out)); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
