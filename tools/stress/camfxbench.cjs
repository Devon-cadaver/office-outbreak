/* Dev only: what the camera effects cost. One GPU page (800x500, 30 fps cap), Havoc with a big horde walking about, each preset in turn:
   fps, frame cost, draw calls. node tools/stress/camfxbench.cjs [horde size] [presets json] */
const { open, ev, sample } = require('./lib.cjs');
(async () => { const n = +(process.argv[2] || 250), presets = JSON.parse(process.argv[3] || '["classic","miniature","cinematic","horror","arcade"]');
  const w = await open('horde', '', { gpu: true, w: 800, h: 500 }); await w.page.waitForTimeout(9000); await ev(w.page, `__hh.pop(${n})`, 90000);
  for (const p of presets) { await w.page.evaluate((p) => import('/src/camfx/settings.js').then((m) => { if (p.startsWith('{')) { const o = JSON.parse(p); for (const k in o) m.setCam(k, o[k]); } else m.usePreset(p); }), p);
    for (let k = 0; k < 3; k++) { await ev(w.page, `__hh.go(${(Math.random() - 0.5) * 24}, ${(Math.random() - 0.5) * 24})`); await w.page.waitForTimeout(1500); }
    const s = await sample(w, 6, 'cfx-' + p), f = s.frames; console.log(JSON.stringify({ preset: p, n: await ev(w.page, '__hh.horde.length'), fps: f.fps, low1: f.low1, costMed: f.cost.med, costP95: f.cost.p95, calls: f.calls, heapMB: s.res.heapMB })); }
  console.log(JSON.stringify({ errs: w.errs.slice(0, 5) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
