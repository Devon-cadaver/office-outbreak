/* Dev only: a close look at one spot of a fresh Havoc town. node tools/stress/lookat.cjs level x z zoom name [lead dx dz]. Software drawing, one page. */
const path = require('path');
const { open, ev } = require('./lib.cjs');
(async () => { const [lv, x, z, zm, name] = process.argv.slice(2); const spots = JSON.parse(process.argv[7] || '[[0,0]]');
  const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(8000);
  await ev(w.page, `(__hh.start(${lv}), 1)`); await w.page.waitForTimeout(1200);
  for (let i = 0; i < spots.length; i++) { await ev(w.page, `(__hh.horde[0].g.position.set(${+x + spots[i][0]}, 0, ${+z + spots[i][1]}), __hh.zoom(${zm}), 1)`); await w.page.waitForTimeout(1500);
    await w.page.screenshot({ path: path.join(__dirname, 'results', `${name}-${i}.png`) }); }
  console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
