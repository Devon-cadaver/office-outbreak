/* Dev only: the other five games with every new Havoc collection owned and in the worn zombie list: they must start and run
   without errors and ignore the new ids (software drawing, one page at a time) */
const { open, ev } = require('./lib.cjs');
(async () => { const ids = (await import('../../src/hordeX/data.js')).HX_IDS, owned = ['horde:bones', ...ids.map((k) => 'horde:' + k)];
  const init = `if (!sessionStorage.getItem('b')) { sessionStorage.setItem('b', 1); localStorage.setItem('oo_skins_owned', ${JSON.stringify(JSON.stringify(owned))}); localStorage.setItem('oo_skins_equip', ${JSON.stringify(JSON.stringify({ hhAll: 'pick', horde: owned.slice(0, 40) }))}); }`;
  for (const g of ['air', 'beam', 'tornado', 'blob', 'kaiju']) { const w = await open(g, '', { gpu: false, w: 800, h: 500, init }); await w.page.waitForTimeout(14000);
    const c = await ev(w.page, w.G.count).catch((e) => 'count failed: ' + e.message); const owned2 = await ev(w.page, `JSON.parse(localStorage.getItem('oo_skins_owned')).length`);
    console.log(JSON.stringify({ g, count: c, ownedKept: owned2 === owned.length, errs: w.errs.slice(0, 4) })); await w.browser.close(); } })().catch((e) => { console.error(e); process.exit(1); });
