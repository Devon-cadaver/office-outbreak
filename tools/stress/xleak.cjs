/* Dev only: Havoc with all 50 newer zombie collections worn, a 150-zombie horde each round, RESTART LEVEL again and again:
   does memory (heap, GL buffers and textures) stay level? (software drawing, one page)
   node tools/stress/xleak.cjs [restarts] [pop] */
const { open, ev, gc } = require('./lib.cjs');
const N = +(process.argv[2] || 6), POP = +(process.argv[3] || 150);
const click = (id) => `(() => { const b = document.getElementById('${id}'); if (!b) return 'missing'; b.click(); return 'ok'; })()`;
const snap = `(() => { const r = __diag.res(); return { heap: r.heapMB, gl: r.gl, crowds: __hh.horde.length }; })()`;
(async () => { const ids = (await import('../../src/hordeX/data.js')).HX_IDS, owned = ids.map((k) => 'horde:' + k);
  const init = `if (!sessionStorage.getItem('b')) { sessionStorage.setItem('b', 1); localStorage.setItem('oo_skins_owned', ${JSON.stringify(JSON.stringify(owned))}); localStorage.setItem('oo_skins_equip', ${JSON.stringify(JSON.stringify({ hhAll: 'all', horde: [] }))}); }`;
  const w = await open('horde', '', { gpu: false, w: 800, h: 500, init }); await w.page.waitForTimeout(9000);
  const restart = async () => { await ev(w.page, click('taPause')); await w.page.waitForTimeout(250); await ev(w.page, click('taRestart')); await w.page.waitForTimeout(150); await ev(w.page, click('taRestart')); await w.page.waitForTimeout(3000); await ev(w.page, `__hh.pop(${POP})`, 120000); await w.page.waitForTimeout(3000); };
  const rows = []; await restart(); await gc(w); rows.push(await ev(w.page, snap));
  for (let i = 0; i < N; i++) { await restart(); if (i % 2 === 1) { await gc(w); rows.push(await ev(w.page, snap)); } }
  await gc(w); const looks = await ev(w.page, `(() => { const s = new Set(); for (const Z of __hh.horde) s.add(Z.look); return s.size; })()`);
  console.log(JSON.stringify({ restarts: N, pop: POP, looksInLastHorde: looks, rows: rows.map((r) => ({ heap: r.heap, buf: r.gl.buf, tex: r.gl.tex, live: r.crowds })), errs: w.errs.slice(0, 5) }));
  await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
