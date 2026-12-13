/* Dev only: a close-up of a few zombies with each preset, to see that the characters stay sharp. Software drawing, one page.
   node tools/stress/camclose.cjs [presets json] [zoom] [name] */
const path = require('path');
const { open, ev } = require('./lib.cjs');
(async () => { const presets = JSON.parse(process.argv[2] || '["classic","miniature"]'), zoom = +(process.argv[3] || 0.35), name = process.argv[4] || 'close';
  const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(8000); await ev(w.page, `(__hh.start(1), 1)`); await w.page.waitForTimeout(1500); await ev(w.page, `(__hh.pop(8), __hh.zoom(${zoom}), 1)`); await w.page.waitForTimeout(3000);
  for (const p of presets) { await w.page.evaluate((p) => import('/src/camfx/settings.js').then((m) => m.usePreset(p)), p); await w.page.waitForTimeout(2000);
    await w.page.screenshot({ path: path.join(__dirname, 'results', `${name}-${p}.png`) }); }
  console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
