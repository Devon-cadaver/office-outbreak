/* Frame-rate consistency (dev only): the same Air Raid horde run with the game stepped at 30, 60 and 120 frames a
   second, without drawing (no load on the graphics card). A game that is frame-rate independent gives the same zombie
   walking speed and about the same outcome at every rate. Each run is a fresh random town, so outcomes vary a little;
   the walking speed should not. node tools/stress/run.cjs fpscons '{"trials":2,"secs":30}' */
const { open, ev, save } = require('../lib.cjs');
const RUN = `((HZ, SECS) => { const S = __ar.hordeSys; __ar.tLeft = 99999; const civ0 = S.civs, last = new Map(); let walkD = 0, walkN = 0; const cost = [];
  for (let s = 0; s < SECS; s++) { if (__ar.state !== 'play') break; const a = performance.now(); __ar.fast(1, 99, HZ); cost.push(performance.now() - a);
    for (const o of S.Z) { const u = o.userData, p = o.position, l = last.get(o); if (l && u.st === 'walk' && !u.fx && !l.fx && l.st === 'walk') { walkD += Math.hypot(p.x - l.x, p.z - l.z); walkN++; } last.set(o, { x: p.x, z: p.z, st: u.st, fx: !!u.fx }); } }
  const c = cost.sort((a, b) => a - b); return { hz: HZ, zombies: S.Z.length, civsLeft: S.civs, civs0: civ0, walkSpeed: +(walkD / Math.max(1, walkN)).toFixed(3), msPerSimSec: +c[c.length >> 1].toFixed(1), nan: S.Z.concat(S.C).filter((o) => !Number.isFinite(o.position.x)).length }; })`;
module.exports = async function fpscons({ rates = [30, 60, 120], trials = 2, secs = 30, z = 470 } = {}) { const res = [];
  for (let t = 0; t < trials; t++) for (const hz of rates) { const w = await open('air', '&z=' + z, { gpu: false, w: 480, h: 300 });
    try { await w.page.waitForTimeout(6000); const r = await ev(w.page, RUN + '(' + hz + ',' + secs + ')', 300000); r.trial = t; r.errs = w.errs.slice(0, 3); res.push(r);
      console.log('trial', t, 'hz', hz, '| zombie walk speed m/s', r.walkSpeed, '| people left', r.civsLeft + '/' + r.civs0, '| ms per sim second', r.msPerSimSec, '| nan', r.nan, '| errs', w.errs.length); }
    catch (e) { res.push({ hz, trial: t, fail: e.message }); console.log('hz', hz, 'FAIL', e.message); } finally { await w.browser.close().catch(() => {}); } }
  return save('fpscons', res); };
