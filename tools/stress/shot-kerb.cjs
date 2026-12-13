/* one-off: Horde Havoc! your zombie's puddle at a sidewalk (software drawing). Close zoom; the zombie in the road right by the curb
   (puddle half over the sidewalk), then up on the sidewalk, then out in the middle of the road */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 900, h: 600, init: "localStorage.setItem('hh_zoom', '0.3');" }); await w.page.waitForTimeout(8000);
  /* a street cell with a building block on its east side, near the middle of town */
  const spot = JSON.parse(await ev(w.page, `(() => { const T = __hh.T, m = T.maze; let best = null; for (let y = 2; y < T.rows - 2; y++) for (let x = 2; x < T.cols - 2; x++) { if (m[y][x] !== false || m[y][x - 1] === false || (m.park && m.park(x, y))) continue; if (m[y - 1][x] !== false || m[y + 1][x] !== false) continue; const wx = (x - (T.cols - 1) / 2) * 3, wz = (y - (T.rows - 1) / 2) * 3, d = Math.hypot(wx, wz); if (!best || d < best.d) best = { wx, wz, d }; } return JSON.stringify(best); })()`));
  console.log('spot', JSON.stringify(spot));
  const H = [['road-by-curb', -0.8], ['curb-edge', -0.95], ['mid-road', 0.4]];
  for (const [name, off] of H) { await ev(w.page, `(() => { for (const Z of __hh.horde) { if (Z === __hh.leader) continue; Z.g.position.set(${spot.wx} - 4 + Math.random(), 0, ${spot.wz} + 6 + Math.random()); } const L = __hh.leader; L.g.position.set(${spot.wx + 0} + ${off}, 0, ${spot.wz}); L.vx = 0; L.vz = 0; return 1; })()`);
    await w.page.waitForTimeout(3500); await ev(w.page, `(() => { const L = __hh.leader; L.g.position.set(${spot.wx} + ${off}, 0, ${spot.wz}); return 1; })()`); await w.page.waitForTimeout(1500);
    await w.page.screenshot({ path: 'tools/stress/results/kerb-' + name + '.png', clip: { x: 250, y: 150, width: 400, height: 300 } }); console.log(name, 'puddle y', await ev(w.page, `(() => { let y = null; __hh.leader.g.parent.traverse((o) => { if (o.isMesh && o.renderOrder === 11 && o.geometry.type === 'PlaneGeometry') y = +o.position.y.toFixed(3); }); return y; })()`)); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
