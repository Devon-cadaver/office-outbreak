/* Dev only (software drawing, one page): Zombie Air Raid wears Horde Havoc!'s zombie choice. A fresh profile owning a few of Havoc's
   collections and one original skin (MIX OF ALL), then a round: which looks the horde wears and which batches draw them. Picture at the end.
   node tools/stress/arzombies.cjs [mode: all | pick] */
const { open, ev } = require('./lib.cjs');
const mode = process.argv[2] || 'all';
const OWN = ['horde:bones', 'horde:stitch', 'horde:plague', 'horde:scare'];
(async () => { const init = `if (!sessionStorage.getItem('z')) { sessionStorage.setItem('z', 1); localStorage.setItem('oo_skins_owned', ${JSON.stringify(JSON.stringify(OWN))}); localStorage.setItem('oo_skins_equip', ${JSON.stringify(JSON.stringify(mode === 'pick' ? { hhAll: 'pick', horde: ['horde:plague'] } : { hhAll: 'all', horde: [] }))}); }`;
  const w = await open('air', '', { gpu: false, w: 800, h: 500, init }); await w.page.waitForTimeout(16000);
  const btn = await ev(w.page, `(() => { const b = document.querySelector('#arZombies button'); return b ? b.textContent : 'none'; })()`);
  const r = await ev(w.page, `(() => { const Z = __ar.hordeSys.Z, c = {}; for (const o of Z) { const k = o.userData.hs || 'classic'; c[k] = (c[k] || 0) + 1; } return { state: __ar.state, n: Z.length, looks: c }; })()`);
  console.log('button:', btn); console.log(JSON.stringify(r)); await w.page.screenshot({ path: 'tools/stress/results/arzombies-' + mode + '.png' });
  console.log('errs', w.errs.length, w.errs.slice(0, 3).join(' | ')); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
