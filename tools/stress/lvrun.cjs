/* Horde Havoc! whole-level run (dev only): the autopilot plays a level start to finish at real speed, the horde is walked up to the
   boss when he turns up (as a player would), and every 15 s we log horde size, police, big targets done and time left.
   Software drawing, one page. node tools/stress/lvrun.cjs [level] [runs] */
const { open, ev } = require('./lib.cjs');
const WALK = `(() => { const b = __hh.bossNow, H = __hh.horde; if (!b || b.done || !H.length) return 0; const p = b.g.position, L = H[0].g.position, dx = L.x - p.x, dz = L.z - p.z, d = Math.hypot(dx, dz) || 1, cx = p.x + dx / d * 2.8, cz = p.z + dz / d * 2.8; for (const Z of H) { Z.g.position.x = cx + (Math.random() - 0.5) * 1.2; Z.g.position.z = cz + (Math.random() - 0.5) * 1.2; } return H.length; })()`;
(async () => { const lv = +(process.argv[2] || 2), runs = +(process.argv[3] || 2), out = [];
  const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(6000);
  for (let r = 0; r < runs; r++) {
    await ev(w.page, `(__hh.start(${lv}), __hh.bot(1), 1)`); const t0 = Date.now(), trace = []; let bossAt = null, bossDown = null, peak = 0, last = null;
    while (Date.now() - t0 < 1000 * (60 * 16)) { await w.page.waitForTimeout(5000);
      const s = JSON.parse(await ev(w.page, `JSON.stringify({ i: __hh.info(), v: JSON.parse(__hh.veh()) })`)); const i = s.i, b = s.v.boss; last = i; peak = Math.max(peak, i.n);
      if (b !== 'none' && bossAt == null) { bossAt = i.played; await ev(w.page, WALK); } if (bossAt != null && bossDown == null && /down/.test(b)) bossDown = i.played;
      if (i.played % 15 < 5) { const row = { t: i.played, n: i.n, cops: i.cops, people: i.people, pois: i.pois, boss: b, tanks: s.v.tanks }; trace.push(row); console.log(' ', JSON.stringify(row)); }
      if (i.state !== 'play') break; }
    const st = last.stats || {}; const res = { run: r + 1, level: lv, end: last.state, played: last.played, tLeft: last.t, pois: last.pois, n: last.n, peak, bossAt, bossDown, lost: st.lost || 0, leaders: st.leaders || 0, bitten: st.infected || 0, cops: st.cops || 0, pows: st.pows || 0 };
    const endT = await ev(w.page, `(document.getElementById('taEndTitle') || {}).textContent || ''`).catch(() => ''); res.endTitle = endT;
    console.log('RESULT', JSON.stringify(res)); out.push(res); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
