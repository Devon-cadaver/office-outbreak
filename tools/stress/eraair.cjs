/* Zombie Air Raid's aircraft in the given eras (dev only, software drawing, one small page). Each case <era>:<craft>: the round started with
   ?era=<id>&craft=<bomber|heli>, the nose gun fired a few rounds ahead and (bomber) a drop let go, a picture; then, with ?swap, the pause
   menu's skin swap: a skin chosen (it must keep the usual aircraft under it), a picture of the hand-over, then back to Default (the era's own
   aircraft again), a last picture. tools/stress/results/eraair-<era>-<craft>-<a|b|c>.png. Exit code 1 on a page error or a wrong aircraft.
     node tools/stress/eraair.cjs <era:craft[,era:craft...]> [swap] */
const path = require('path');
const { open, ev } = require('./lib.cjs'); const { deadline, BASE } = require('./pw.cjs');
const cases = (process.argv[2] || 'stone:bomber').split(','), swap = process.argv[3] === 'swap'; deadline(120000 * cases.length + 60000, 'eraair');
const INIT = "try { localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); const o = JSON.parse(localStorage.getItem('oo_skins_owned') || '[]'); for (const id of ['craft:bomber:shark', 'craft:heli:shark']) if (!o.includes(id)) o.push(id); localStorage.setItem('oo_skins_owned', JSON.stringify(o)); } catch (e) {}";
const WHO = "(() => { const c = __ar.craft; return c ? { kind: c.kind, era: c.g.userData.eraCraft || null, skin: c.g.userData.skinKey || null, uuid: c.g.uuid.slice(0, 8) } : null; })()";
const FIRE = "(() => { const c = __ar.craft; for (let i = 0; i < 6; i++) setTimeout(() => { const at = c.pos.clone(); at.x += Math.sin(c.head) * 5 + (Math.random() - 0.5); at.z += Math.cos(c.head) * 5 + (Math.random() - 0.5); at.y = 0.3; __ar.gunFire(at); }, i * 70); if (c.kind === 'bomber') __ar.dropCanister(0); return true; })()";
const pick = (want) => `(() => { document.getElementById('taPause').click(); return new Promise((r) => setTimeout(() => { const b = document.querySelector('#taPaused .psBtn'); if (!b) return r('no button'); b.click();
  setTimeout(() => { const os = [...document.querySelectorAll('.psMenu .psOpt')], o = os.find((x) => x.textContent.replace('✓', '').trim() === ${JSON.stringify(want)}) || (${JSON.stringify(want)} === 'Default' ? null : os.find((x) => !/Default/.test(x.textContent))); if (!o) return r('none of ' + os.map((x) => x.textContent).join('|')); o.click(); r(o.textContent); }, 300); }, 400)); })()`;
(async () => { const w = await open('air', '', { gpu: false, w: 960, h: 600, init: INIT }), page = w.page; let code = 0;
  const shot = async (era, k, s) => { const out = path.join(__dirname, 'results', 'eraair-' + era + '-' + k + '-' + s + '.png'); await page.screenshot({ path: out }); return out; };
  try {
    for (const cs of cases) { const [era, k] = cs.split(':'); w.errs.length = 0;
      await page.goto(BASE + 'airraid.html?quick=1&level=1&nocoach&craft=' + k + (era === 'none' ? '' : '&era=' + era), { waitUntil: 'load', timeout: 60000 });
      const ok = await page.waitForFunction("window.__ar && __ar.state === 'play'", null, { timeout: 60000, polling: 250 }).then(() => true, () => false);
      if (!ok) { console.log(JSON.stringify({ era, k, started: false, errs: w.errs.slice(0, 3) })); code = 1; continue; }
      await page.waitForTimeout(600); const pic0 = await shot(era, k, 'z'); /* (z: the airfield, as the round starts) */ await page.waitForTimeout(2900); const who0 = await ev(page, WHO); await ev(page, FIRE); await page.waitForTimeout(260); const pics = [pic0, await shot(era, k, 'a')];
      const want = era === 'stone' || era === 'mars' ? era : null; if (!who0 || who0.era !== want) code = 1; const res = { era, k, start: who0 };
      if (swap && want) { res.picked = await ev(page, pick(k === 'heli' ? 'Chompcopter' : 'Chomp Bomber'), 10000).catch((e) => String(e).slice(0, 120)); await page.waitForTimeout(900); pics.push(await shot(era, k, 'b'));
        await page.waitForTimeout(3000); res.skinned = await ev(page, WHO); if (!res.skinned || res.skinned.era) code = 1;
        res.back = await ev(page, pick('Default'), 10000).catch((e) => String(e).slice(0, 120)); await page.waitForTimeout(3000); res.after = await ev(page, WHO); if (!res.after || res.after.era !== want) code = 1; pics.push(await shot(era, k, 'c')); }
      console.log(JSON.stringify({ ...res, errs: w.errs.length, pics }));
      if (w.errs.length) { console.log('ERR', w.errs.slice(0, 3).join(' | ')); code = 1; } }
  } catch (e) { console.log('FAIL', String(e).slice(0, 300)); code = 1; }
  await w.browser.close(); process.exit(code); })();
