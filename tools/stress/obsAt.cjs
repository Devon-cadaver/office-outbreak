/* one-off: what is round the spots where Air Raid zombies got stuck (level 3, z=470 town) */
const { open, ev, deadline } = require('./lib.cjs');
(async () => { const t = deadline(120000, 'obsAt'); const w = await open('air', '&z=700&level=3', { gpu: true, w: 640, h: 400 }); await w.page.waitForTimeout(8000);
  const out = await ev(w.page, `(() => { const pts = [[-26.2, -34.96, -26.47, -39.39], [36.06, -40.55, 36.76, -38.23], [-28.41, -22.94, -26.52, -20.73], [-40.46, -7.83, -38.93, -8.16]]; const c = __ar.city; return { cols: c.cols, rows: c.rows, nObs: c.obstacles.length,
    walkAt: pts.map(([x, z, tx, tz]) => { const S = __ar.hordeSys; return null; }), pts: pts.map(([x, z, tx, tz]) => ({ at: [x, z], to: [tx, tz], near: __ar.obstaclesNear(x, z).filter((o) => Math.abs(o.x - x) < o.hw + 2 && Math.abs(o.z - z) < o.hd + 2).map((o) => [+o.x.toFixed(2), +o.z.toFixed(2), +o.hw.toFixed(2), +o.hd.toFixed(2), Object.keys(o).filter((k) => !['x', 'z', 'hw', 'hd'].includes(k)).join('|')]),
      all: c.obstacles.filter((o) => Math.abs(o.x - x) < o.hw + 2 && Math.abs(o.z - z) < o.hd + 2).map((o) => [+o.x.toFixed(2), +o.z.toFixed(2), +o.hw.toFixed(2), +o.hd.toFixed(2)]) })) }; })()`);
  console.log(JSON.stringify(out, null, 1)); await w.browser.close(); clearTimeout(t); })().catch((e) => { console.error(e); process.exit(1); });
