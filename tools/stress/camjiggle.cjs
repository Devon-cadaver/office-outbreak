/* Dev only: does the camera jiggle? Havoc with a horde, the army and blasts going off, the leader standing still: every frame the
   camera's place is recorded and the quick back-and-forth (the change of its step from one frame to the next) is measured, in
   screen heights. Software drawing, one page.  node tools/stress/camjiggle.cjs [secs] */
const { open, ev } = require('./lib.cjs');
(async () => { const secs = +(process.argv[2] || 6); const w = await open('horde', '', { gpu: false, w: 640, h: 400 }); await w.page.waitForTimeout(8000);
  await ev(w.page, '(__hh.pop(80), __hh.army && __hh.army(), 1)').catch(() => {}); await w.page.waitForTimeout(2000);
  const r = await w.page.evaluate((secs) => new Promise((res) => { const fx = __hh.xfx; const pts = []; const end = performance.now() + secs * 1000; let booms = 0;
    const T = setInterval(() => { const p = __hh.horde[0].g.position; import('/src/camfx/bus.js').then((m) => { m.camEvent('boom', { x: p.x + 3, y: 0, z: p.z + 2 }, 2); booms++; }); }, 700);
    const f = () => { const C = __hh.cam; pts.push([C.position.x, C.position.y, C.position.z, C.top - C.bottom]); if (performance.now() < end) requestAnimationFrame(f); else { clearInterval(T); let j = 0, n = 0; for (let i = 2; i < pts.length; i++) { const a = pts[i - 2], b = pts[i - 1], c = pts[i]; j += Math.hypot(c[0] - 2 * b[0] + a[0], c[1] - 2 * b[1] + a[1], c[2] - 2 * b[2] + a[2]) / c[3]; n++; } res({ frames: pts.length, booms, jiggle: n ? +(j / n * 1000).toFixed(3) : null }); } };
    requestAnimationFrame(f); }), secs);
  console.log(JSON.stringify(r)); console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
