/* The dev-only ?era=<id> option (src/progress.js) in a real game page (dev only, never in the build). Software drawing, one small page.
   node tools/stress/eraurl.cjs <tornado|kaiju|air|beam|blob|horde> <era[,era...]> [level]
     each era in turn in the same page (none = no ?era= at all): the round started with ?era=<id>&level=n, played ~5 s with nobody at the
     controls, then: the era the page reads, its kit (family, look, chain), the saved era (must be untouched), page errors, and a start picture
     tools/stress/results/eraurl-<game>-<era>.png. Exit code 1 on a page error or a round that does not start. */
const path = require('path');
const { GAMES, open, ev } = require('./lib.cjs'); const { deadline, BASE } = require('./pw.cjs');
const [game = 'tornado', erasArg = 'stone', lvArg = '1'] = process.argv.slice(2), eras = erasArg.split(','), level = +lvArg || 1; deadline(170000, 'eraurl');
const H = GAMES[game].hook, STATE = game === 'horde' ? '__hh.info().state' : H + '.state';
const INIT = "try { localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); } catch (e) {}";
const url = (era) => GAMES[game].url.replace(/([?&])level=\d+/, '$1') + '&level=' + level + (era === 'none' ? '' : '&era=' + era);
(async () => { const w = await open(game, '', { gpu: false, w: 960, h: 600, init: INIT }), page = w.page; let code = 0;
  try {
    for (const era of eras) { w.errs.length = 0; await page.goto(BASE + url(era), { waitUntil: 'load', timeout: 60000 });
      const ok = await page.waitForFunction(`window.${H} && ${STATE} === 'play'`, null, { timeout: 60000, polling: 250 }).then(() => true, () => false);
      if (!ok) { console.log(JSON.stringify({ game, era, started: false, errs: w.errs.slice(0, 3) })); code = 1; continue; }
      await page.waitForTimeout(5000);
      const info = await ev(page, `Promise.all([import('/src/progress.js'), import('/src/eras/kits.js')]).then(([p, k]) => { const kit = k.eraKit(); return { getEra: p.getEra(), family: kit.family, look: kit.look, chain: kit.chain.join('>'), menuEras: p.ERAS.map((e) => e[0]).join(','), saved: localStorage.getItem('dc_era') }; })`, 15000).catch((e) => ({ err: String(e).slice(0, 200) }));
      const out = path.join(__dirname, 'results', 'eraurl-' + game + '-' + era + '.png'); await page.screenshot({ path: out });
      console.log(JSON.stringify({ game, era, level, started: true, ...info, errs: w.errs.length, picture: out }));
      if (w.errs.length) { console.log('ERR', w.errs.slice(0, 3).join(' | ')); code = 1; } }
  } catch (e) { console.log('FAIL', String(e).slice(0, 300)); code = 1; }
  await w.browser.close(); process.exit(code); })();
