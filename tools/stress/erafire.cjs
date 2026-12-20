/* Soldiers firing in Tornado Time! in the given eras (dev only, software drawing, one small page). Each era: the round started with
   ?era=<id>, the soldiers stood in a ring round the storm (in range, out of its reach) with the camera zoomed in, then three pictures a
   moment apart: tools/stress/results/erafire-<era>-<n>.png. Prints the shots in the air and any page error. Exit code 1 on an error.
     node tools/stress/erafire.cjs <era[,era...]|none> */
const path = require('path');
const { GAMES, open, ev } = require('./lib.cjs'); const { deadline, BASE } = require('./pw.cjs');
const eras = (process.argv[2] || 'stone,mars').split(','); deadline(90000 * eras.length + 60000, 'erafire');
const INIT = "try { localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); } catch (e) {}";
const url = (era) => GAMES.tornado.url + '&level=1' + (era === 'none' ? '' : '&era=' + era);
const RING = `(() => { const t = __ta, P = t.twObj.position, n = t.soldiers.length; t.cam.zoom = 1.7; t.cam.updateProjectionMatrix();
  t.soldiers.forEach((s, i) => { const a = (i / n) * Math.PI * 2; s.position.set(P.x + Math.cos(a) * 7, 0, P.z + Math.sin(a) * 7); s.userData.cd = Math.random() * 0.4; });
  return { soldiers: n }; })()`;
(async () => { const w = await open('tornado', '', { gpu: false, w: 960, h: 600, init: INIT }), page = w.page; let code = 0;
  try {
    for (const era of eras) { w.errs.length = 0; await page.goto(BASE + url(era), { waitUntil: 'load', timeout: 60000 });
      const ok = await page.waitForFunction("window.__ta && __ta.state === 'play'", null, { timeout: 60000, polling: 250 }).then(() => true, () => false);
      if (!ok) { console.log(JSON.stringify({ era, started: false, errs: w.errs.slice(0, 3) })); code = 1; continue; }
      await page.waitForTimeout(2500); const info = await ev(page, RING, 15000).catch((e) => ({ err: String(e).slice(0, 300) }));
      await page.waitForTimeout(1500); const pics = [];
      for (let n = 0; n < 3; n++) { const out = path.join(__dirname, 'results', 'erafire-' + era + '-' + n + '.png'); await page.screenshot({ path: out }); pics.push(out); await page.waitForTimeout(140); }
      console.log(JSON.stringify({ era, info, errs: w.errs.length, pics }));
      if (w.errs.length) { console.log('ERR', w.errs.slice(0, 3).join(' | ')); code = 1; } }
  } catch (e) { console.log('FAIL', String(e).slice(0, 300)); code = 1; }
  await w.browser.close(); process.exit(code); })();
