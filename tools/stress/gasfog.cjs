/* Horde Havoc! (dev only, software drawing, one page): the gas clouds as green fog. Pictures of an exploder-sized cloud as it goes,
   and of the 💨 ability's big one. node tools/stress/gasfog.cjs */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(7000);
  await ev(w.page, '(__hh.start(1), 1)'); await w.page.waitForTimeout(2000); await ev(w.page, '(__hh.pop(30), __hh.zoom(0.7), 1)'); await w.page.waitForTimeout(3000);
  await ev(w.page, '__hh.gasAt(2.4, 2.6)'); for (const [t, nm] of [[350, 'a'], [900, 'b'], [1300, 'c']]) { await w.page.waitForTimeout(t); await w.page.screenshot({ path: 'tools/stress/results/gasfog-boom-' + nm + '.png' }); }
  await w.page.waitForTimeout(5000); await ev(w.page, '(__hh.zoom(1.1), __hh.abil(2), 1)'); for (const [t, nm] of [[2600, 'a'], [1500, 'b']]) { await w.page.waitForTimeout(t); await w.page.screenshot({ path: 'tools/stress/results/gasfog-sbd-' + nm + '.png' }); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
