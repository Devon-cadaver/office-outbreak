/* Memory and resource leaks: every game, N restarts through the real pause menu (pause, RESTART LEVEL twice: it asks to
   confirm), then N pause/resume cycles. After a garbage collection every 10 cycles it records heap, WebGL buffers / textures /
   programs, live listeners, timers, intervals, playing sounds, game loops per frame and scene children. A real leak climbs
   cycle after cycle; a cache climbs and then levels off. */
const { open, save, ev, gc, watchdog } = require('../lib.cjs');
const SNAP = (hook) => `(() => { const r = __diag.res(), h = window.${hook}; let scene = null; try { scene = h.sceneN ?? (h.T && h.T.scene ? h.T.scene.children.length : null); } catch (e) {} return { ...r, scene }; })()`;
const click = (id) => `(() => { const b = document.getElementById('${id}'); if (!b) return 'missing'; b.click(); return 'ok'; })()`;
module.exports = async function leak({ games = ['horde', 'air', 'beam', 'blob', 'tornado', 'kaiju'], restarts = 40, pauses = 40 } = {}) { const res = {};
  for (const g of games) { const w = await open(g, '', { gpu: true, w: 800, h: 500 }), fr = [], wd = watchdog(w, { onFreeze: (i) => { fr.push(i); console.log('FREEZE', g, JSON.stringify(i)); } }), hook = w.G.hook, snaps = [];
    try { await w.page.waitForTimeout(9000); await gc(w); snaps.push({ c: 0, ...(await ev(w.page, SNAP(hook))) });
      for (let c = 1; c <= restarts; c++) { await ev(w.page, click('taPause')); await w.page.waitForTimeout(250); await ev(w.page, click('taRestart')); await w.page.waitForTimeout(150); await ev(w.page, click('taRestart')); await w.page.waitForTimeout(3200);
        if (c % 10 === 0) { await gc(w); const s = { c, ...(await ev(w.page, SNAP(hook))) }; snaps.push(s); console.log(g, 'restart', c, JSON.stringify(s)); } }
      const pz = []; for (let c = 1; c <= pauses; c++) { await ev(w.page, click('taPause')); await w.page.waitForTimeout(120); await ev(w.page, click('taResume')); await w.page.waitForTimeout(180); if (c % 20 === 0) { await gc(w); pz.push({ c, ...(await ev(w.page, SNAP(hook))) }); } }
      const fin = await ev(w.page, `__diag.frames(4000)`); res[g] = { snaps, pauses: pz, frames: fin, errs: w.errs.slice(0, 8), diagErr: await ev(w.page, '__diag.errors.slice(0, 8)'), freezes: fr };
      const a = snaps[1] || snaps[0], b = snaps[snaps.length - 1]; console.log(g, 'DONE heap', snaps[0].heapMB, '->', a.heapMB, '->', b.heapMB, 'buf', snaps[0].gl.buf, '->', b.gl.buf, 'tex', snaps[0].gl.tex, '->', b.gl.tex, 'prog', snaps[0].gl.prog, '->', b.gl.prog, 'listeners', snaps[0].listeners, '->', b.listeners, 'timers', b.timers, 'intervals', snaps[0].intervals, '->', b.intervals, 'loopsMax', b.loopsMax, 'dup', b.dupLoop, 'scene', snaps[0].scene, '->', b.scene, 'errs', w.errs.length); }
    catch (e) { res[g] = { fail: String(e.message), snaps, errs: w.errs }; console.log(g, 'FAIL', e.message); }
    finally { wd.stop(); await w.browser.close(); } }
  return save('leak', res); };
