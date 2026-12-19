/* Dev only (software drawing, one page): Horde Havoc!, everyone in town bitten at once.
   The new turning animation (src/horde/turnFx.js) has two forms: joint by joint for people drawn as themselves, and a whole-body jerk for
   far-off people drawn by the crowd stand-in. This bites every townsperson at once, wherever they are, and checks that all of them turn
   (or go to the reserve past the cap), that the game keeps running, that no zombie is left bent or lying down, and that nothing throws.
   node tools/stress/turnmass.cjs */
const { GAMES, ev } = require('./lib.cjs'); const { launch, deadline, BASE } = require('./pw.cjs'); deadline(6 * 60000, 'turnmass');
(async () => { const { browser, ctx } = await launch({ gpu: false, w: 800, h: 500, fps: 30, init: "try { localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); } catch (e) {}" });
  const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
  let bad = 0; const say = (what, ok, more) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + what + (more !== undefined ? ' -> ' + JSON.stringify(more) : '')); };
  await page.goto(BASE + GAMES.horde.url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction("window.__hh && __hh.info().state === 'play' && __hh.leader", null, { timeout: 120000, polling: 500 }); await page.waitForTimeout(2500);
  const b = await ev(page, `(() => { const ps = __hh.people.filter((p) => !p.userData.cop && !(p.userData.riot)); window.__n0 = __hh.horde.length; window.__r0 = __hh.reserve; let far = 0; for (const p of ps) { if (p.userData.far) far++; __hh.bite(p); } window.__bit = ps; return { bitten: ps.filter((p) => p.userData.mode === 'down').length, far }; })()`);
  say('everyone bitten, near and far', b.bitten > 20 && b.far > 0, b);
  const gone = await page.waitForFunction("window.__bit.every((p) => !p.parent)", null, { timeout: 150000, polling: 500 }).then(() => true, () => false);
  const mid = await ev(page, `({ left: window.__bit.filter((p) => p.parent).length, horde: __hh.horde.length, reserve: __hh.reserve, state: __hh.info().state })`);
  say('all of them turned', gone, mid);
  say('each became a zombie or went to the reserve', mid.horde - 0 + mid.reserve >= b.bitten, mid);
  await page.waitForFunction("__hh.horde.every((Z) => Z.mode !== 'rise')", null, { timeout: 60000, polling: 300 }).catch(() => {}); await page.waitForTimeout(1500);
  const z = await ev(page, `(() => { const zs = __hh.horde.slice(window.__n0); return { made: zs.length, rise: zs.filter((Z) => Z.mode === 'rise').length, bent: zs.filter((Z) => { const u = Z.g.userData; return u.knL && (Math.abs(u.elL.rotation.z) > 1e-6 || Math.abs(u.legR.rotation.y) > 1e-6 || Math.abs(u.body.position.x) > 1e-6 || u.knL.rotation.x < 0 || u.knR.rotation.x < 0); }).length, flat: zs.filter((Z) => Math.abs(Z.g.rotation.x) > 0.5).length, state: __hh.info().state }; })()`);
  say('no zombie left bent, lying down or still getting up', z.made > 0 && !z.rise && !z.bent && !z.flat, z);
  say('no page errors', !errs.length, errs.slice(0, 3));
  await browser.close(); console.log(bad ? 'FAILED: ' + bad : 'PASS'); process.exit(bad ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
