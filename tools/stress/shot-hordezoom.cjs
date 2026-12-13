/* one-off: Horde Havoc! zoomed right in on your zombie (software drawing): the closest zoom, and the puddle under it */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 900, h: 600, init: "localStorage.setItem('hh_zoom', '1');" }); await w.page.waitForTimeout(7000);
  for (let i = 0; i < 12; i++) { await ev(w.page, "document.getElementById('taZoomIn').click()"); await w.page.waitForTimeout(60); }
  await w.page.waitForTimeout(7000); console.log('zoom saved', await ev(w.page, "localStorage.getItem('hh_zoom')"));
  await w.page.screenshot({ path: 'tools/stress/results/horde-zoom.png' }); console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
