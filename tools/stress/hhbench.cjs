/* Horde Havoc! skin benchmark (dev only): one GPU page (800x500, 30 fps cap), a set of zombie skins worn, the horde grown in steps
   and walked about, frame cost / fps / draw calls / triangles / memory sampled at each size. Startup = page load to first frame.
   node tools/stress/hhbench.cjs <label> '<json list of skin ids, or "classic">' [pops]   e.g.  hhbench base '"classic"'  */
const { open, ev, sample, save } = require('./lib.cjs');
(async () => { const label = process.argv[2] || 'run', set = JSON.parse(process.argv[3] || '"classic"'), pops = JSON.parse(process.argv[4] || '[25,50,100,150,250,500]');
  const owned = set === 'classic' ? [] : set.map((k) => 'horde:' + k), eq = set === 'classic' ? { hhAll: 'pick', horde: [] } : { hhAll: 'pick', horde: owned };
  const init = `if (!sessionStorage.getItem('b')) { sessionStorage.setItem('b', 1); localStorage.setItem('oo_skins_owned', ${JSON.stringify(JSON.stringify(owned))}); localStorage.setItem('oo_skins_equip', ${JSON.stringify(JSON.stringify(eq))}); localStorage.setItem('hh_zoom', '1'); }`;
  const t0 = Date.now(); const w = await open('horde', '', { gpu: true, w: 800, h: 500, init }); let up = null; for (let i = 0; i < 120 && up == null; i++) { await w.page.waitForTimeout(250); if (await ev(w.page, `!!(window.__hh && __hh.T && __diag.frames(1000).n > 0)`).catch(() => false)) up = Date.now() - t0; }
  await w.page.waitForTimeout(3000); const rows = [];
  for (const n of pops) { await ev(w.page, `__hh.pop(${n})`, 90000); for (let k = 0; k < 4; k++) { await ev(w.page, `__hh.go(${(Math.random() - 0.5) * 24}, ${(Math.random() - 0.5) * 24})`); await w.page.waitForTimeout(2000); }
    const s = await sample(w, 6, 'pop' + n), f = s.frames, r = { n, live: await ev(w.page, '__hh.horde.length'), fps: f.fps, low1: f.low1, costMed: f.cost.med, costP95: f.cost.p95, costP99: f.cost.p99, costMax: f.cost.max, calls: f.calls, tris: f.tris, heapMB: s.res.heapMB, gl: s.res.gl };
    rows.push(r); console.log(JSON.stringify(r)); }
  const out = { label, set, startupMs: up, rows, errs: w.errs.slice(0, 5) }; console.log('startup', up, 'ms  errs', w.errs.length, w.errs[0] || ''); console.log('saved', save('hhbench-' + label, out)); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
