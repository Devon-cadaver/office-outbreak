/* one-off: the Ice Twister fight (Metro, software drawing). A simple bot plays it: when the twister winds up, it steps aside
   just before the charge (half the time it stays put, to be caught); when the twister is dizzy, it strikes. Logs each phase,
   catches, dizzies and strikes, whether the fight was won and how long it took, and takes pictures of the frost line and of a
   bounce. Usage: node tools/stress/shot-ice.cjs [seconds] */
const { open, ev } = require('./lib.cjs');
const SECS = +(process.argv[2] || 90);
(async () => { const w = await open('tornado', '', { gpu: false, w: 900, h: 600, init: "localStorage.setItem('ta_level', '5'); localStorage.setItem('ta_last', '4');" }); await w.page.waitForTimeout(9000);
  console.log('start', await ev(w.page, `(() => { __ta.startMB(); const r = __ta.foes.rival; return { mb: __ta.mb && __ta.mb.k, ph: r && r.ph, ratio: r && +(r.shown / 1).toFixed(2) }; })()`));
  const st = { phases: {}, caught: 0, dizzy: 0, strikes: 0, shatter: 0, dodges: 0 }; let last = '', shotWind = false, shotBump = false, t0 = Date.now(), won = null, k = 0;
  while ((Date.now() - t0) / 1000 < SECS) { k++;
    const s = await ev(w.page, `(() => { const r = __ta.foes.rival, mb = __ta.mb; if (!r) return { gone: true, mb: mb ? { k: mb.k, dead: mb.dead } : null, state: __ta.state };
      return { ph: r.ph, phT: +r.phT.toFixed(2), immune: r.immune, hitMe: r.hitMe, out: r.out, frac: +__ta.foes.iceFrac().toFixed(2), mb: mb ? { k: mb.k, dead: mb.dead, t: +mb.t.toFixed(1) } : null, ax: r.ax, az: r.az, wob: r.wob, bump: r.bumpT }; })()`);
    if (s.gone || s.out != null) { won = s.mb ? s.mb.dead : null; console.log('twister gone', JSON.stringify(s)); break; }
    if (s.ph !== last) { st.phases[s.ph] = (st.phases[s.ph] || 0) + 1; if (last === 'dash') { if (s.ph === 'dizzy') st.dizzy++; else st.caught++; } console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', last, '->', s.ph, 'ice left', s.frac, 'clock', s.mb && s.mb.t); last = s.ph; }
    if (s.ph === 'wind' && s.phT < 0.6 && !s.dodging) { const dodge = (st.phases.wind || 0) % 2 === 1; if (!shotWind) { shotWind = true; await w.page.screenshot({ path: 'tools/stress/results/ice-windup.png' }); }
      if (dodge) { st.dodges++; await ev(w.page, `(() => { const P = __ta.twObj.position, r = __ta.foes.rival; P.x += -r.az * 7; P.z += r.ax * 7; })()`); await w.page.waitForTimeout(700); continue; } }
    if (s.ph === 'dash' && s.hitMe && !shotBump) { shotBump = true; await w.page.waitForTimeout(120); await w.page.screenshot({ path: 'tools/stress/results/ice-bump.png' }); }
    if (s.ph === 'dizzy' && s.immune <= 0) { st.strikes++; st.shatter++; if (st.shatter === 1) await w.page.screenshot({ path: 'tools/stress/results/ice-dizzy.png' }); await ev(w.page, '__ta.foes.zapRival()'); }
    await w.page.waitForTimeout(150); }
  const fin = await ev(w.page, `({ state: __ta.state, mb: __ta.mb ? { k: __ta.mb.k, dead: __ta.mb.dead } : null, bossBeat: __ta.bossBeat })`);
  console.log('RESULT', JSON.stringify({ ...st, won, secs: +((Date.now() - t0) / 1000).toFixed(1), fin }), '| errs', w.errs.length, w.errs[0] || '');
  await w.page.screenshot({ path: 'tools/stress/results/ice-end.png' }); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
