/* Horde Havoc! zombie skins (dev only): the start page button, and how the horde's skins are shared out: MIX OF ALL, one picked, two picked.
   Fresh throwaway profile that owns three zombie skins. Software drawing, one page at a time. node tools/stress/hhset.cjs */
const { open, ev } = require('./lib.cjs'), { launch, BASE } = require('./pw.cjs');
const OWN = "localStorage.setItem('oo_skins_owned', JSON.stringify(['horde:vamp', 'horde:clown', 'horde:mummy']));";
const COUNT = `JSON.stringify(__hh.horde.reduce((a, Z) => (a[Z.look || 'classic'] = (a[Z.look || 'classic'] || 0) + 1, a), {}))`;
(async () => { const cases = [['mix of all', ''], ['one picked', "localStorage.setItem('oo_skins_equip', JSON.stringify({ hhAll: 'pick', horde: ['horde:vamp'] }));"], ['two picked', "localStorage.setItem('oo_skins_equip', JSON.stringify({ hhAll: 'pick', horde: ['horde:vamp', 'horde:clown'] }));"], ['none picked (classic)', "localStorage.setItem('oo_skins_equip', JSON.stringify({ hhAll: 'pick', horde: [] }));"]];
  let errs = 0;
  for (const [name, eq] of cases) { const w = await open('horde', '', { gpu: false, w: 800, h: 500, init: "if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); " + OWN + eq + " }" }); await w.page.waitForTimeout(7000);
    const btn = await ev(w.page, `(document.querySelector('.hhZBtn') || {}).textContent || 'no button'`);
    await ev(w.page, '(__hh.start(1), 1)'); await w.page.waitForTimeout(2500); await ev(w.page, '__hh.pop(31)', 60000); await w.page.waitForTimeout(1500);
    console.log(name, '| start button:', btn, '| horde of', await ev(w.page, '__hh.horde.length'), 'wears', await ev(w.page, COUNT));
    if (name === 'mix of all') { await ev(w.page, `(__hh.pause && 0, 1)`); }
    errs += w.errs.length; if (w.errs.length) console.log(' errs', w.errs[0]); await w.browser.close(); }
  /* the start page picture */
  { const { browser, ctx } = await launch({ w: 800, h: 560, init: OWN }); const p = await ctx.newPage(); p.on('pageerror', () => errs++); await p.goto(BASE + 'horde.html'); await p.waitForTimeout(8000); await p.screenshot({ path: 'tools/stress/results/hhset-start.png' }); await browser.close(); }
  console.log('errs', errs); })().catch((e) => { console.error(e); process.exit(1); });
