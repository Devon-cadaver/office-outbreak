/* Horde Havoc! boss balance (dev only): the autopilot plays a level until its boss is down or time runs out,
   and we log the horde size and the boss's health. Software drawing, one page. node tools/stress/bossbal.cjs [level] [runs] */
const { open, ev } = require('./lib.cjs');
/* as a player would: once the boss turns up, the horde is walked to just outside his reach (2.8 away, on its own side) and the autopilot takes it from there */
const WALK = `(() => { const b = __hh.bossNow, H = __hh.horde; if (!b || !H.length) return 0; const p = b.g.position, L = H[0].g.position, dx = L.x - p.x, dz = L.z - p.z, d = Math.hypot(dx, dz) || 1, cx = p.x + dx / d * 2.8, cz = p.z + dz / d * 2.8; for (const Z of H) { Z.g.position.x = cx + (Math.random() - 0.5) * 1.2; Z.g.position.z = cz + (Math.random() - 0.5) * 1.2; } return H.length; })()`;
(async () => { const lv = +(process.argv[2] || 1), runs = +(process.argv[3] || 3), out = [];
  const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(6000);
  for (let r = 0; r < runs; r++) {
    await ev(w.page, `(__hh.start(${lv}), __hh.bot(1), 1)`); let spawn = null, end = null, nAt = 0, low = 99, last = '', t0 = Date.now();
    while (Date.now() - t0 < 420000) { await w.page.waitForTimeout(1000);
      const s = JSON.parse(await ev(w.page, `JSON.stringify({ i: __hh.info(), v: JSON.parse(__hh.veh()) })`)); const b = s.v.boss, t = s.i.played, n = s.i.n;
      if (b !== 'none' && spawn == null) { spawn = t; nAt = n; await ev(w.page, WALK); } if (spawn != null) low = Math.min(low, n);
      if (b !== last) { last = b; } if (/down/.test(b) || (spawn == null && b === 'none' && t > 200)) { end = t; break; } if (s.i.state !== 'play') { end = 'state ' + s.i.state + ' t' + t; break; }
      if (spawn != null && t - spawn > 150) { end = 'timeout'; break; }
      if (t % 10 === 0 && spawn != null) console.log('  t', t, 'n', n, 'boss', b); }
    const res = { run: r + 1, spawnAt: spawn, hordeAtSpawn: nAt, lowest: low, boss: last, downAt: end, fight: typeof end === 'number' && spawn != null ? end - spawn : null };
    console.log(JSON.stringify(res)); out.push(res); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
