/* Dev only: where a Havoc frame's time goes (__hh.prof) for one skin set at one horde size, GPU page 800x500 30 fps, one page.
   node tools/stress/xprof.cjs '<json ids or "classic">' [pop] [secs] */
const { open, ev } = require('./lib.cjs');
(async () => { const set = JSON.parse(process.argv[2] || '"classic"'), pop = +(process.argv[3] || 250), secs = +(process.argv[4] || 8);
  const owned = set === 'classic' ? [] : set.map((k) => 'horde:' + k), eq = { hhAll: 'pick', horde: owned };
  const init = `if (!sessionStorage.getItem('b')) { sessionStorage.setItem('b', 1); localStorage.setItem('oo_skins_owned', ${JSON.stringify(JSON.stringify(owned))}); localStorage.setItem('oo_skins_equip', ${JSON.stringify(JSON.stringify(eq))}); localStorage.setItem('hh_zoom', '1'); }`;
  const w = await open('horde', '', { gpu: true, w: 800, h: 500, init }); await w.page.waitForTimeout(8000);
  await ev(w.page, `__hh.pop(${pop})`, 90000); await w.page.waitForTimeout(4000); const out = [];
  for (let r = 0; r < 3; r++) { await ev(w.page, '__hh.prof()'); await ev(w.page, `__hh.go(${(r - 1) * 8}, ${(1 - r) * 6})`); await w.page.waitForTimeout(secs * 1000); out.push(await ev(w.page, '__hh.prof()')); }
  console.log(JSON.stringify({ set: set === 'classic' ? 'classic' : set.length + ' skins', pop, out, errs: w.errs.slice(0, 3) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
