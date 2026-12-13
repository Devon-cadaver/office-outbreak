/* Dev only: puts two Havoc town cars on the same spot, crossed, and watches whether they push apart (software drawing, one page) */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 640, h: 400 }); await w.page.waitForTimeout(8000); await ev(w.page, '(__hh.start(1), 1)'); await w.page.waitForTimeout(1500);
  const r0 = await ev(w.page, `(() => { const [a, b] = __hh.cars; b.at = a.at.slice(); b.to = a.to.slice(); b.k = a.k; b.sx = b.sz = 0; b.g.position.copy(a.g.position); b.g.rotation.y = a.g.rotation.y + Math.PI / 2; window.__ab = [a, b]; return Math.hypot(a.g.position.x - b.g.position.x, a.g.position.z - b.g.position.z); })()`);
  const d = []; for (let i = 0; i < 8; i++) { await w.page.waitForTimeout(700); d.push(await ev(w.page, `(() => { const [a, b] = window.__ab; return +Math.hypot(a.g.position.x - b.g.position.x, a.g.position.z - b.g.position.z).toFixed(2); })()`)); }
  console.log(JSON.stringify({ startGap: r0, gapsOver5s: d, errs: w.errs.slice(0, 3) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
