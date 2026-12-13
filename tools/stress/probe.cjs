/* probe: open every game in turn, let it play, report state, frame cost, resources and errors */
const { GAMES, open, sample, save, deadline, ev } = require('./lib.cjs');
(async () => { const t = deadline(15 * 60000, 'probe'), out = {}, only = process.argv[2];
  for (const g of Object.keys(GAMES)) { if (only && !only.split(',').includes(g)) continue; const w = await open(g); try { await w.page.waitForTimeout(9000);
      const hook = await ev(w.page, `typeof window.${GAMES[g].hook}`); const s = await sample(w, 8, g);
      out[g] = { hook, ...s, errs: w.errs.slice(0, 5), diagErr: await ev(w.page, '__diag.errors.slice(0, 5)') }; console.log(g, JSON.stringify(out[g]).slice(0, 900)); }
    catch (e) { out[g] = { fail: String(e.message), errs: w.errs }; console.log(g, 'FAIL', e.message); } finally { await w.browser.close(); } }
  console.log('saved', save('probe', out)); clearTimeout(t); })().catch((e) => { console.error(e); process.exit(1); });
