/* Horde Havoc: the horde follows a leader that is walked round town (like a player dragging it), at rising horde sizes.
   Measures real frames, the game's own stuck counters (stats.unstuck / stats.rescued), zombies stuck right now (stuckT > 2.6 s
   while they want to move), NaN / lost positions; then spikes: +500 at once, -500 at once, every zombie mutated at once. */
const { open, sample, save, ev, watchdog, rng } = require('../lib.cjs');
const LOOK = `(() => { const H = __hh.horde, s = __hh.info().stats || {}; let stuck = 0, nan = 0, far = 0, by = {}; for (const Z of H) { const p = Z.g.position; if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) nan++; if (Math.abs(p.x) > 120 || Math.abs(p.z) > 120) far++; if ((Z.stuckT || 0) > 2.6) { stuck++; by[Z.st] = (by[Z.st] || 0) + 1; } }
  return { n: H.length, stuck, stuckBy: by, nan, far, unstuck: s.unstuck || 0, rescued: s.rescued || 0, people: __hh.info().people, state: __hh.info().state }; })()`;
/* walk the leader to a new random street spot every few seconds (seeded) */
async function roam(w, secs, seed, log) { const R = rng(seed); const t1 = Date.now() + secs * 1000; while (Date.now() < t1) { const x = (R() - 0.5) * 40, z = (R() - 0.5) * 40; log.push(['go', +x.toFixed(1), +z.toFixed(1)]); await ev(w.page, `__hh.go(${x}, ${z}); __diag.mark('go ${x.toFixed(1)},${z.toFixed(1)}')`); await w.page.waitForTimeout(3000); } }
module.exports = async function hordehh({ pops = [50, 100, 250, 500, 1000, 2000], seed = 7, roamS = 20, level = 3 } = {}) { const res = { seed, pops: [], spikes: null };
  const w = await open('horde', '&level=' + level, { gpu: true, w: 800, h: 500 }), fr = []; const wd = watchdog(w, { onFreeze: (i) => { fr.push(i); console.log('FREEZE', JSON.stringify(i)); } });
  try { await w.page.waitForTimeout(9000); await ev(w.page, '__hh.T && (window.__hhT = 1)');
    for (const n of pops) { const log = []; const t0 = Date.now(); await ev(w.page, `__hh.pop(${n})`, 60000); const made = Date.now() - t0; await w.page.waitForTimeout(3000);
      await roam(w, roamS, seed + n, log); const s = await sample(w, 6, 'pop' + n), look = await ev(w.page, LOOK);
      const r = { n, makeMs: made, frames: s.frames, res: s.res, look, freezes: fr.length, route: log }; res.pops.push(r);
      console.log('pop', n, 'live', look.n, 'make', made + 'ms', '| cost med', s.frames.cost.med, 'p95', s.frames.cost.p95, 'max', s.frames.cost.max, 'fps', s.frames.fps, 'calls', s.frames.calls, 'tris', s.frames.tris, '| stuck now', look.stuck, JSON.stringify(look.stuckBy), 'unstuck', look.unstuck, 'rescued', look.rescued, 'nan', look.nan, 'far', look.far, 'heap', s.res.heapMB, 'gl', JSON.stringify(s.res.gl), 'people', look.people, look.state);
      if (s.frames.cost.med > 150 || look.state !== 'play') { console.log('stop: breaking point or round over'); break; } }
    /* spikes, from 100 */
    await ev(w.page, '__hh.pop(100)', 60000); await w.page.waitForTimeout(4000); const sp = {}; sp.before = (await sample(w, 4, 'before')).frames;
    let t0 = Date.now(); await ev(w.page, '__hh.pop(600)', 60000); sp.add500ms = Date.now() - t0; sp.after_add = (await sample(w, 4, 'after add')).frames;
    t0 = Date.now(); const left = await ev(w.page, '__hh.pop(100)', 60000); sp.remove500ms = Date.now() - t0; sp.leftAfterRemove = left; sp.after_remove = (await sample(w, 4, 'after remove')).frames;
    t0 = Date.now(); await ev(w.page, '__hh.mut(200)', 60000); sp.mutAllMs = Date.now() - t0; sp.after_mut = (await sample(w, 5, 'after mut')).frames; await w.page.waitForTimeout(6000); sp.settled = (await sample(w, 5, 'settled')).frames; sp.look = await ev(w.page, LOOK); sp.res = await ev(w.page, '__diag.res()');
    res.spikes = sp; console.log('spikes', JSON.stringify({ add500ms: sp.add500ms, remove500ms: sp.remove500ms, leftAfterRemove: sp.leftAfterRemove, mutAllMs: sp.mutAllMs, med: [sp.before.cost.med, sp.after_add.cost.med, sp.after_remove.cost.med, sp.after_mut.cost.med, sp.settled.cost.med], max: [sp.before.cost.max, sp.after_add.cost.max, sp.after_remove.cost.max, sp.after_mut.cost.max, sp.settled.cost.max] }));
  } catch (e) { res.fail = String(e.message); console.log('FAIL', e.message); }
  finally { res.freezes = fr; res.errs = w.errs.slice(0, 10); res.diagErr = await ev(w.page, '__diag.errors.slice(0, 10)').catch(() => null); wd.stop(); await w.browser.close(); }
  console.log('errors', res.errs.length, JSON.stringify(res.errs).slice(0, 600)); return save('hordehh', res); };
