/* Dev only (software drawing, one page): Horde Havoc!'s turning animation in the game itself, in slow motion.
   Dec 19 2026, Sean: bitten people should break joint by joint on their feet ("all their limbs going like the wrong directions") and
   then carry on as zombies, instead of falling over and jittering.
   node tools/stress/turnshot.cjs [zoom, 0.25 closest .. 1 ordinary]   -> tools/stress/results/turn/turn-*.png, and checks:
   the bitten people stay on their feet (never laid flat), their joints are driven (the head tilted over, an elbow and a knee the wrong
   way), each is replaced by a zombie after about 1.3 s of game time, the zombie starts bent and ends in its ordinary shamble with every
   borrowed joint back at rest, and nothing throws. The page runs at 5 frames a second, which the game plays as slow motion. */
const fs = require('fs'), path = require('path');
const { GAMES, ev } = require('./lib.cjs'); const { launch, deadline, BASE } = require('./pw.cjs'); deadline(6 * 60000, 'turnshot');
const OUT = path.join(__dirname, 'results', 'turn' + (process.argv[2] ? '-zoom' + process.argv[2] : '')); fs.mkdirSync(OUT, { recursive: true });
(async () => { const { browser, ctx } = await launch({ gpu: false, w: 800, h: 500, fps: 5, init: "try { localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); } catch (e) {}" });
  const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
  let bad = 0; const say = (what, ok, more) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + what + (more !== undefined ? ' -> ' + JSON.stringify(more) : '')); };
  await page.goto(BASE + GAMES.horde.url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction("window.__hh && __hh.info().state === 'play' && __hh.leader", null, { timeout: 120000, polling: 500 }); await ev(page, '(__hh.zoom(+(process_zoom)), 1)'.replace('process_zoom', process.argv[2] || '0.3')); /* (close in by default; pass 1 for the ordinary view) */ await page.waitForTimeout(3500);
  /* six people are stood in a ring round the leader, facing different ways, and bitten at once */
  const n = await ev(page, `(() => { const L = __hh.leader.g.position, ps = __hh.people.filter((p) => !p.userData.cop).sort((a, b) => Math.hypot(a.position.x - L.x, a.position.z - L.z) - Math.hypot(b.position.x - L.x, b.position.z - L.z)).slice(0, 6);
    ps.forEach((p, i) => { const a = i / ps.length * 6.283; p.position.set(L.x + Math.cos(a) * 1.5, 0, L.z + Math.sin(a) * 1.1); p.rotation.y = i * 1.3; __hh.bite(p); }); window.__bit = ps; window.__n0 = __hh.horde.length; return ps.length; })()`);
  say('six people bitten', n === 6, n);
  const read = () => ev(page, `(() => { const ps = window.__bit.filter((p) => p.parent), p = ps[0]; const u = p && p.userData; return { left: ps.length, t: u ? +u.t.toFixed(2) : null, flat: ps.some((q) => Math.abs(q.rotation.x) > 0.8), far: u ? !!u.far : null,
    head: u && u.head ? +u.head.rotation.z.toFixed(2) : null, elbow: u && u.elR ? +u.elR.rotation.z.toFixed(2) : null, knee: u && u.knL && u.knR ? +Math.min(u.knL.rotation.x, u.knR.rotation.x).toFixed(2) : null, horde: __hh.horde.length,
    rise: __hh.horde.filter((Z) => Z.mode === 'rise').length }; })()`);
  const marks = [0.12, 0.36, 0.56, 0.78, 1.0, 1.22]; let mi = 0, flat = false, peak = { head: 0, elbow: 0, knee: 0 }, tTurn = null, last = 0;
  for (let i = 0; i < 200; i++) { const r = await read(); if (r.flat) flat = true; if (r.t != null) { last = r.t; peak.head = Math.max(peak.head, r.head || 0); peak.elbow = Math.max(peak.elbow, Math.abs(r.elbow || 0)); peak.knee = Math.min(peak.knee, r.knee || 0);
      if (mi < marks.length && r.t >= marks[mi]) { await page.screenshot({ path: path.join(OUT, 'turn-' + String(mi + 1) + '-' + r.t.toFixed(2) + 's.png') }); mi++; } }
    if (!r.left) { tTurn = last; await page.screenshot({ path: path.join(OUT, 'turn-7-zombie-start.png') }); break; } await page.waitForTimeout(90); }
  say('pictures taken through the turn', mi >= 5, mi);
  say('nobody is laid flat on the ground', !flat);
  say('the head goes over to the side (about 1 radian)', peak.head > 0.8, peak.head);
  say('an elbow snaps sideways', peak.elbow > 1.2, peak.elbow);
  say('a knee bends the wrong way', peak.knee < -0.6, peak.knee);
  say('they turn after about 1.3 s of game time', tTurn != null && tTurn >= 1.2 && tTurn <= 1.6, tTurn);
  await page.waitForTimeout(450); await page.screenshot({ path: path.join(OUT, 'turn-8-zombie-mid.png') });
  const done = await page.waitForFunction("__hh.horde.every((Z) => Z.mode !== 'rise')", null, { timeout: 30000, polling: 200 }).then(() => true, () => false); await page.waitForTimeout(700); await page.screenshot({ path: path.join(OUT, 'turn-9-zombie-walking.png') });
  const z = await ev(page, `(() => { const zs = __hh.horde.slice(window.__n0); return { made: zs.length, go: zs.every((Z) => Z.mode === 'go'), rest: zs.every((Z) => { const u = Z.g.userData; return Math.abs(u.elL.rotation.z) < 1e-6 && Math.abs(u.elR.rotation.z) < 1e-6 && Math.abs(u.legL.rotation.y) < 1e-6 && Math.abs(u.legR.rotation.y) < 1e-6 && Math.abs(u.body.position.x) < 1e-6 && Math.abs(u.body.position.z) < 1e-6 && Math.abs(Z.g.rotation.x) < 1e-6; }), kneeOk: zs.every((Z) => Z.g.userData.knL.rotation.x >= 0 && Z.g.userData.knR.rotation.x >= 0) }; })()`);
  say('six new zombies, all up and going', done && z.made === 6 && z.go, z);
  say('every borrowed joint is back at rest, knees the right way', z.rest && z.kneeOk, z);
  say('no page errors', !errs.length, errs.slice(0, 3));
  await browser.close(); console.log(bad ? 'FAILED: ' + bad : 'PASS'); process.exit(bad ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
