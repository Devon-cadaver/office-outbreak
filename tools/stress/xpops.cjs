/* Dev only: Havoc with all 62 zombie collections worn, the horde set to 25/50/100/250/500/1000 in turn (software drawing, one page):
   errors, zombies alive, looks in the horde, frames still coming, distinct new-collection shapes built (cap 36) */
const { open, ev } = require('./lib.cjs');
(async () => { const ids = (await import('../../src/hordeX/data.js')).HX_IDS, old = ['bones', 'vamp', 'orc', 'mummy', 'gourd', 'wolf', 'frost', 'clown', 'gummy', 'bot', 'sea', 'haunt'], owned = [...old, ...ids].map((k) => 'horde:' + k);
  const init = `if (!sessionStorage.getItem('b')) { sessionStorage.setItem('b', 1); localStorage.setItem('oo_skins_owned', ${JSON.stringify(JSON.stringify(owned))}); localStorage.setItem('oo_skins_equip', ${JSON.stringify(JSON.stringify({ hhAll: 'all', horde: [] }))}); }`;
  const w = await open('horde', '', { gpu: false, w: 800, h: 500, init }); await w.page.waitForTimeout(9000); const rows = [];
  for (const n of [25, 50, 100, 250, 500, 1000]) { const t0 = Date.now(); await ev(w.page, `__hh.pop(${n})`, 240000); const built = Date.now() - t0; await w.page.waitForTimeout(5000);
    const f0 = await ev(w.page, '__diag.frames(4000).n').catch(() => -1);
    rows.push({ n, buildMs: built, ...(await ev(w.page, `(() => { const s = new Set(), v = new Set(); for (const Z of __hh.horde) { s.add(Z.look); if (Z.ck) v.add(Z.ck); } return { live: __hh.horde.length, looks: s.size, crowdKeys: v.size, heap: __diag.res().heapMB }; })()`)), frames4s: f0 }); console.log(JSON.stringify(rows[rows.length - 1])); }
  console.log(JSON.stringify({ errs: w.errs.slice(0, 6) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
