/* Where the time goes (dev only): each game in turn on the graphics card at 30 fps in a small window, a 10 s frame
   sample, then a 10 s CPU profile (Chrome's own sampling profiler) ranked by self time per function and per source
   file, so the biggest costs show first. node tools/stress/run.cjs profile '{"games":["air"],"extra":{"air":"&z=900"}}' */
const { GAMES, open, ev, sample, save } = require('../lib.cjs');
module.exports = async function profile({ games = Object.keys(GAMES), secs = 10, extra = {} } = {}) { const res = [];
  for (const g of games) { const w = await open(g, extra[g] || '', { gpu: true, w: 800, h: 500 }); const r = { game: g, extra: extra[g] || '' };
    try { await w.page.waitForTimeout(8000); const s = await sample(w, secs, g); r.frames = s.frames; r.res = s.res; r.count = s.count;
      await w.cdp.send('Profiler.enable'); await w.cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await w.cdp.send('Profiler.start'); await w.page.waitForTimeout(secs * 1000); const { profile: P } = await w.cdp.send('Profiler.stop');
      const byId = new Map(P.nodes.map((n) => [n.id, n])), self = new Map(), dt = P.timeDeltas; let total = 0;
      P.samples.forEach((id, i) => { const n = byId.get(id), d = (dt[i] || 0) / 1000; total += d; self.set(id, (self.get(id) || 0) + d); });
      const fn = new Map(), file = new Map(); for (const [id, ms] of self) { const c = byId.get(id).callFrame, f = (c.url || '').split('/').pop().split('?')[0] || '(' + (c.functionName || 'native') + ')', k = (c.functionName || '(anon)') + ' @ ' + f + ':' + (c.lineNumber + 1);
        fn.set(k, (fn.get(k) || 0) + ms); file.set(f, (file.get(f) || 0) + ms); }
      const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, ms]) => [k, +ms.toFixed(0), +(100 * ms / total).toFixed(1) + '%']);
      r.profileMs = +total.toFixed(0); r.topFunctions = top(fn, 15); r.topFiles = top(file, 10);
      const f = s.frames; console.log('\n' + g, r.extra, '| fps', f.fps, '1% low', f.low1, '| frame cost avg/med/p95/p99/max', f.cost.avg, f.cost.med, f.cost.p95, f.cost.p99, f.cost.max, '| gaps >50/100/250/1000 ms', f.gap.o50, f.gap.o100, f.gap.o250, f.gap.o1000, '| draw calls', f.calls, 'tris', f.tris, '| heap MB', s.res.heapMB);
      console.log('  files:', r.topFiles.map((x) => x.join(' ')).join(' | ')); console.log('  functions:', r.topFunctions.slice(0, 8).map((x) => x.join(' ')).join(' | ')); }
    catch (e) { r.fail = e.message; console.log(g, 'FAIL', e.message); } finally { r.errs = w.errs.slice(0, 4); await w.browser.close().catch(() => {}); } res.push(r); }
  return save('profile', res); };
