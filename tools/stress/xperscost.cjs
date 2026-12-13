/* Dev only: how long the collections' personality layer (fx.js pers/tick/conv) takes per frame, all 50 worn, GPU page, one page */
const { open, ev } = require('./lib.cjs');
(async () => { const ids = (await import('../../src/hordeX/data.js')).HX_IDS, owned = ids.map((k) => 'horde:' + k), pop = +(process.argv[2] || 250);
  const init = `if (!sessionStorage.getItem('b')) { sessionStorage.setItem('b', 1); localStorage.setItem('oo_skins_owned', ${JSON.stringify(JSON.stringify(owned))}); localStorage.setItem('oo_skins_equip', ${JSON.stringify(JSON.stringify({ hhAll: 'pick', horde: owned }))}); localStorage.setItem('hh_zoom', '1'); }`;
  const w = await open('horde', '', { gpu: true, w: 800, h: 500, init }); await w.page.waitForTimeout(8000); await ev(w.page, `__hh.pop(${pop})`, 90000); await w.page.waitForTimeout(3000);
  await ev(w.page, `(() => { const X = __hh.xfx; window.__pc = { t: 0, n: 0, f: 0 }; for (const k of ['pers', 'tick']) { const f = X[k]; X[k] = (...a) => { const t = performance.now(); const r = f(...a); __pc.t += performance.now() - t; if (k === 'pers') __pc.n++; else __pc.f++; return r; }; } return 1; })()`);
  await w.page.waitForTimeout(10000); const r = await ev(w.page, `({ msPerFrame: +(__pc.t / __pc.f).toFixed(3), persCallsPerFrame: +(__pc.n / __pc.f).toFixed(1), frames: __pc.f, shapes: null })`);
  console.log(JSON.stringify({ pop, ...r, errs: w.errs.slice(0, 3) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
