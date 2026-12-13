/* Dev only: Horde Havoc! with a set of zombie collections worn, in a round, pictures at a close and a far zoom (software drawing, one page).
   node tools/stress/shot-xgame.cjs <out prefix> '<json ids>' [horde size] [level] */
const { open, ev } = require('./lib.cjs');
(async () => { const out = process.argv[2], set = JSON.parse(process.argv[3]), n = +(process.argv[4] || 40), lv = +(process.argv[5] || 1);
  const owned = set.map((k) => 'horde:' + k), eq = { hhAll: 'pick', horde: owned };
  const init = `if (!sessionStorage.getItem('b')) { sessionStorage.setItem('b', 1); localStorage.setItem('oo_skins_owned', ${JSON.stringify(JSON.stringify(owned))}); localStorage.setItem('oo_skins_equip', ${JSON.stringify(JSON.stringify(eq))}); localStorage.setItem('hh_zoom', '1'); }`;
  const w = await open('horde', '', { gpu: false, w: 960, h: 600, init }); await w.page.waitForTimeout(8000);
  await ev(w.page, `(__hh.start(${lv}), 1)`); await w.page.waitForTimeout(3000); await ev(w.page, `__hh.pop(${n})`, 90000); await w.page.waitForTimeout(8000);
  const looks = await ev(w.page, `(() => { const c = {}; for (const Z of __hh.horde) c[Z.look + ':' + (Z.ck || '')] = (c[Z.look + ':' + (Z.ck || '')] || 0) + 1; return c; })()`);
  await w.page.screenshot({ path: out + '-far.png' }); await ev(w.page, `(__hh.zoom && __hh.zoom(0.3), 1)`).catch(() => {}); await w.page.waitForTimeout(4000); await w.page.screenshot({ path: out + '-near.png' });
  console.log(JSON.stringify({ horde: await ev(w.page, '__hh.horde.length'), looks, errs: w.errs.slice(0, 5) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
