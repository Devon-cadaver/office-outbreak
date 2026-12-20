/* How smoothly the traffic drives round corners (dev only, software drawing, one small page).
   node tools/stress/driveshot.cjs <tornado|kaiju|beam|blob|horde> [secs=8] [tag]
   Starts a quick round, waits for the traffic to get going, then records every moving car (window.__traffic list, m === 1) each
   frame for `secs` seconds: position and heading. Reports, over all the cars:
     - maxYawFrame: the largest heading change in one frame (degrees)
     - maxYaw025: the largest heading change inside any 0.25 s window (old code: about 90 at a corner)
     - maxSide: the largest sideways jump in one frame (movement across the car's heading, world units)
   and saves a top-down plot of the traces as tools/stress/results/driveshot-<game>[-tag].png (each car its own colour, a dot per frame). */
const { open, ev } = require('./lib.cjs'); const { deadline } = require('./pw.cjs'); const path = require('path');
const game = process.argv[2] || 'tornado', secs = +(process.argv[3] || 8), tag = process.argv[4] || ''; deadline(150000, 'driveshot');
const INIT = "try { localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); } catch (e) {}";
const REC = (secs) => `(async () => { const T = (window.__traffic || [])[0]; if (!T) return { err: 'no __traffic' }; const tr = new Map(); const t0 = performance.now();
  while (performance.now() - t0 < ${secs * 1000}) { await new Promise((r) => requestAnimationFrame(r)); const now = (performance.now() - t0) / 1000;
    for (const e of T.list) { if (e.m !== 1 || !e.o || !e.o.g) continue; let r = tr.get(e.o); if (!r) tr.set(e.o, r = []); const g = e.o.g; r.push([+now.toFixed(3), +g.position.x.toFixed(3), +g.position.z.toFixed(3), +g.rotation.y.toFixed(4), e.wreck ? 1 : 0]); } }
  return { cars: [...tr.values()] }; })()`;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), DEG = 180 / Math.PI;
(async () => { const w = await open(game, '', { gpu: false, w: 800, h: 600, init: INIT, diag: false }), page = w.page; let code = 0;
  try { await page.waitForTimeout(7000); const R = await ev(page, REC(secs), (secs + 20) * 1000); if (R.err) throw new Error(R.err);
    let maxF = 0, max25 = 0, maxSide = 0, frames = 0, moving = 0, where = null; const cars = R.cars.filter((c) => c.length > 10 && !c.some((f) => f[4]));
    for (const c of cars) { let moved = 0;
      for (let i = 1; i < c.length; i++) { const [t, x, z, y] = c[i], [, px, pz, py] = c[i - 1], dy = Math.abs(wrap(y - py)) * DEG, dx = x - px, dz = z - pz, step = Math.hypot(dx, dz); frames++; moved += step;
        if (step > 2) continue; /* (picked up, thrown or swept: not driving) */
        if (dy > maxF) { maxF = dy; where = { t, x, z }; } const side = Math.abs(dx * Math.cos(py) - dz * Math.sin(py)); if (side > maxSide) maxSide = side;
        let j = i; while (j > 0 && t - c[j - 1][0] <= 0.25) j--; const d25 = Math.abs(wrap(y - c[j][3])) * DEG; if (d25 > max25) max25 = d25; }
      if (moved > 1) moving++; }
    const out = { game, tag, cars: cars.length, moving, frames, maxYawFrame: +maxF.toFixed(1), maxYaw025: +max25.toFixed(1), maxSide: +maxSide.toFixed(3), worstAt: where, errs: w.errs.length };
    /* a top-down plot: draw the traces on a canvas over the page and take its picture */
    await page.evaluate((cars) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const c of cars) for (const f of c) { x0 = Math.min(x0, f[1]); x1 = Math.max(x1, f[1]); z0 = Math.min(z0, f[2]); z1 = Math.max(z1, f[2]); }
      const W = 800, H = 600, k = Math.min((W - 40) / Math.max(1, x1 - x0), (H - 40) / Math.max(1, z1 - z0)), cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.id = '__dshot'; Object.assign(cv.style, { position: 'fixed', left: '0', top: '0', zIndex: 2147483647, background: '#fff' }); document.body.appendChild(cv);
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); const P = (x, z) => [20 + (x - x0) * k, 20 + (z - z0) * k];
      g.strokeStyle = '#e4e4e4'; g.lineWidth = 1; for (let x = Math.ceil((x0 - 1.5) / 3) * 3 + 1.5; x < x1; x += 3) { const [a] = P(x, 0); g.beginPath(); g.moveTo(a, 0); g.lineTo(a, H); g.stroke(); } for (let z = Math.ceil((z0 - 1.5) / 3) * 3 + 1.5; z < z1; z += 3) { const [, b] = P(0, z); g.beginPath(); g.moveTo(0, b); g.lineTo(W, b); g.stroke(); }
      cars.forEach((c, i) => { g.fillStyle = g.strokeStyle = 'hsl(' + (i * 67 % 360) + ',75%,42%)'; g.lineWidth = 1.5; g.beginPath(); c.forEach((f, j) => { const [a, b] = P(f[1], f[2]); if (j) g.lineTo(a, b); else g.moveTo(a, b); }); g.stroke(); for (const f of c) { const [a, b] = P(f[1], f[2]); g.fillRect(a - 1, b - 1, 2, 2); } });
      g.fillStyle = '#000'; g.font = '14px sans-serif'; g.fillText('grid lines: cell edges (3 units)', 10, H - 8); }, cars);
    await page.waitForTimeout(200); await page.screenshot({ path: path.join(__dirname, 'results', 'driveshot-' + game + (tag ? '-' + tag : '') + '.png') });
    console.log(JSON.stringify(out)); if (w.errs.length) { console.log('page errors:', w.errs.slice(0, 3).join(' | ')); code = 1; } }
  catch (e) { console.log('FAIL', e.message, w.errs.slice(0, 3).join(' | ')); code = 1; } finally { await w.browser.close(); } process.exit(code); })();
