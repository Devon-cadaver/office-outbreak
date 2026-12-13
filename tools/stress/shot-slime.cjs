/* one-off picture: the horde's slime splats, classic and in skins (software drawing, no load on the graphics card) */
const { open, ev } = require('./lib.cjs');
(async () => { const ids = process.argv[2] ? process.argv[2].split(',') : null;
  const init = "localStorage.setItem('hh_zoom', '" + (process.argv[4] || '0.7') + "');" + (ids ? `(() => { localStorage.setItem('oo_skins_owned', JSON.stringify(${JSON.stringify(ids.map((k) => 'horde:' + k))})); localStorage.setItem('oo_skins_equip', JSON.stringify({ horde: ${JSON.stringify(ids.map((k) => 'horde:' + k))} })); })();` : '');
  const w = await open('horde', '', { gpu: false, w: 1800, h: 1120, init }); await w.page.waitForTimeout(9000); await ev(w.page, '__hh.pop(45)', 30000); await w.page.waitForTimeout(6000);
  await w.page.screenshot({ path: process.argv[3] || 'tools/stress/results/slime.png', clip: { x: 560, y: 260, width: 760, height: 520 } }); console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
