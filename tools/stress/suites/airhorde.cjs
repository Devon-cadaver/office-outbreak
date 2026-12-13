/* Zombie Air Raid horde: real-time frames at rising populations, then 60 simulated seconds of the horde AI without
   drawing (fast-forward), timing each simulated second and flagging zombies that stop while they have somewhere to go. */
const { open, sample, save, ev, watchdog } = require('../lib.cjs');
const SIM = `((SECS) => { const S = __ar.hordeSys, out = { cost: [], stuck: [], ended: null }; __ar.tLeft = 99999; const track = new Map();
  for (let s = 0; s < SECS; s++) { if (__ar.state !== 'play') { out.ended = __ar.state + ' at ' + s + 's'; break; }
    const a = performance.now(); __ar.fast(1, 99); out.cost.push(+(performance.now() - a).toFixed(1));
    for (const o of S.Z) { const u = o.userData, P = o.position; let r = track.get(o); if (!r) { track.set(o, { x: P.x, z: P.z, still: 0 }); continue; }
      const moved = Math.hypot(P.x - r.x, P.z - r.z); r.x = P.x; r.z = P.z; const g = u.prey ? u.prey.position : { x: u.tx, z: u.tz }, far = Math.hypot(g.x - P.x, g.z - P.z);
      if (u.st === 'walk' && !u.fx && far > 0.6 && moved < 0.05) r.still++; else r.still = 0;
      if (r.still === 5 && out.stuck.length < 40) out.stuck.push({ s, x: +P.x.toFixed(2), z: +P.z.toFixed(2), prey: !!u.prey, preySt: u.prey ? u.prey.userData.st : null, lazy: !!u.lazy, far: +far.toFixed(2), h: u.h, ci: u.ci, tx: +g.x.toFixed(2), tz: +g.z.toFixed(2), spit: !!u.spit, charge: +(u.charge || 0).toFixed(2), detT: +(u.detT || 0).toFixed(2), v: +(u.v || 0).toFixed(2), sp: +(u.sp || 0).toFixed(2), touching: __ar.obstaclesNear ? __ar.obstaclesNear(P.x, P.z).filter((b) => Math.abs(P.x - b.x) < b.hw + 0.2 && Math.abs(P.z - b.z) < b.hd + 0.2).map((b) => [b.x, b.z, b.hw, b.hd].map((v) => +v.toFixed(2))) : null }); } }
  const all = S.Z.concat(S.C), st = {}; for (const o of S.Z) st[o.userData.st] = (st[o.userData.st] || 0) + 1;
  out.nan = all.filter((o) => !Number.isFinite(o.position.x) || !Number.isFinite(o.position.z)).length; out.far = all.filter((o) => Math.abs(o.position.x) > 150 || Math.abs(o.position.z) > 150).length;
  out.states = st; out.zombies = S.Z.length; out.civs = S.C.length; out.dead = S.D.length; out.burning = S.B.length; const c = out.cost.slice().sort((a, b) => a - b);
  out.costPerSimSec = { med: c[c.length >> 1], max: c[c.length - 1] }; out.msPerUpdate = +(c[c.length >> 1] / 30).toFixed(3); out.unstuck = S.unstuck ?? null; return out; })`;
module.exports = async function airhorde({ pops = [100, 300, 470, 700, 900, 2000], level = 3, sim = 60, gpu = true } = {}) { /* gpu:false: software drawing, for a run beside another test page */ const res = [];
  for (const z of pops) { const w = await open('air', '&z=' + z + '&level=' + level, { gpu, w: 800, h: 500 }), fr = []; const wd = watchdog(w, { onFreeze: (i) => fr.push(i) });
    try { await w.page.waitForTimeout(9000); const real = await sample(w, 6, 'z' + z); const ai = await ev(w.page, SIM + '(' + sim + ')', 240000);
      const r = { z, real: { frames: real.frames, count: real.count, res: real.res }, ai, freezes: fr, errs: w.errs.slice(0, 5) }; res.push(r);
      console.log('z=' + z, 'live', real.count.zombies, 'civ', real.count.civs, '| frame cost med', real.frames.cost.med, 'p99', real.frames.cost.p99, 'max', real.frames.cost.max, 'calls', real.frames.calls, 'tris', real.frames.tris,
        '| AI ms/update', ai.msPerUpdate, 'stuck', ai.stuck.length, 'stepped-round', ai.unstuck, 'nan', ai.nan, 'far', ai.far, ai.ended || '', 'errs', w.errs.length, 'freezes', fr.length); }
    catch (e) { res.push({ z, fail: String(e.message), freezes: fr, errs: w.errs }); console.log('z=' + z, 'FAIL', e.message); }
    finally { wd.stop(); await w.browser.close(); } }
  return save('airhorde', res); };
