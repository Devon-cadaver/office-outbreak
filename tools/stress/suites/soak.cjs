/* Soak test (dev only): one game page left playing for a long time, on the graphics card at 30 fps in a small window.
   Light seeded input keeps it moving; when a round ends it starts the next one (so this covers many rounds in a row,
   not one endless round). Every minute it records frame times, memory, live objects, GPU buffers, timers and
   listeners; every 5 minutes it forces a garbage collection first, so a real leak shows as a rising floor.
   node tools/stress/run.cjs soak '{"game":"air","min":15}'   (run.cjs MAX_MIN must be above min) */
const { open, ev, watchdog, gc, save, rng } = require('../lib.cjs');
const KEYS = ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', ' '];
module.exports = async function soak({ game = 'air', min = 15, seed = 7, extra = '' } = {}) {
  const w = await open(game, extra, { gpu: true, w: 800, h: 500 }), fr = [], R = rng(seed), rows = []; const wd = watchdog(w, { onFreeze: (i) => fr.push(i) });
  const t0 = Date.now(), end = t0 + min * 60000; let held = null, rounds = 0, nextRow = t0 + 60000, nextGc = t0 + 5 * 60000;
  try { await w.page.waitForTimeout(6000);
    while (Date.now() < end) {
      /* a round over: start the next */
      const again = await ev(w.page, `(() => { for (const id of ['taAgain', 'taPlay', 'taStart']) { const b = document.getElementById(id); if (b && b.offsetParent && getComputedStyle(b).visibility !== 'hidden') { b.click(); return id; } } return null; })()`).catch(() => null);
      if (again) { rounds++; await w.page.waitForTimeout(3000); }
      if (held) await w.page.keyboard.up(held); held = KEYS[(R() * KEYS.length) | 0]; await w.page.keyboard.down(held);
      if (R() < 0.3) { const x = 200 + R() * 400, y = 150 + R() * 250; await w.page.mouse.move(x, y); await w.page.mouse.down(); await w.page.mouse.move(x + (R() - 0.5) * 200, y + (R() - 0.5) * 150, { steps: 5 }); await w.page.mouse.up(); }
      await w.page.waitForTimeout(1500);
      if (Date.now() >= nextGc) { await gc(w); nextGc += 5 * 60000; }
      if (Date.now() >= nextRow) { nextRow += 60000; const f = await ev(w.page, '__diag.frames(60000)'), r = await ev(w.page, '__diag.res()'), c = await ev(w.page, w.G.count).catch((e) => ({ err: e.message }));
        const heap = await ev(w.page, 'performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null');
        const row = { min: +((Date.now() - t0) / 60000).toFixed(1), rounds, fps: f.fps, cost: f.cost, gap: f.gap, calls: f.calls, tris: f.tris, heapMB: heap, res: r, count: c, errs: w.errs.length, freezes: fr.length }; rows.push(row);
        console.log('min', row.min, 'rounds', rounds, 'fps', f.fps, 'cost med/p99/max', f.cost.med, f.cost.p99, f.cost.max, 'heap MB', heap, 'buf/tex/prog', [r.gl.buf, r.gl.tex, r.gl.prog].join('/'), 'timers', r.timers, 'intervals', r.intervals, 'listeners', r.listeners, 'audio live', r.audioLive, 'errs', w.errs.length); } } }
  finally { if (held) await w.page.keyboard.up(held).catch(() => {}); wd.stop(); await w.browser.close().catch(() => {}); }
  return save('soak-' + game + '-' + min + 'm', { game, min, seed, rows, freezes: fr, errs: w.errs.slice(0, 20) }); };
