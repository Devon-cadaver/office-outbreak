/* Horde Havoc!: can the horde walk between two neighbouring houses (and two shops)? (dev only, never in the build)
   node tools/stress/gaptest.cjs <level> [extra query, e.g. "&town=old"]
   Finds two houses side by side with open ground in front of and behind the gap between them, puts the leader and a small horde
   on one side and sends the leader straight through to the other; then the same for two shops. Reports the gap (from the obstacle
   boxes the game walks against), whether the leader got through, how close it came to either wall, how many zombies followed
   through the gap, and pictures tools/stress/results/gaptest-L<n>[-old]-house.png / -shop.png. Software drawing, one page. */
const path = require('path');
const { ev, OUT } = require('./lib.cjs'); const { deadline, launch, BASE } = require('./pw.cjs');
const [lvArg = '1', extra = ''] = process.argv.slice(2), lv = +lvArg; deadline(170000, 'gaptest');
const FIND = (kind) => `(() => { const T = __hh.T, m = T.maze, ob = T.city.obstacles, C = T.cols, R = T.rows, lp = __hh.leader.g.position;
  const W = (x, y) => ({ x: (x - (C - 1) / 2) * 3, z: (y - (R - 1) / 2) * 3 }), open = (x, y) => !!m[y] && m[y][x] === false;
  const boxAt = (x, y) => { const w = W(x, y); return ob.find((o) => !o.water && !o.edge && Math.abs(o.x - w.x) < 0.3 + Math.max(0, o.hw - 1.5) && Math.abs(o.z - w.z) < 0.3 + Math.max(0, o.hd - 1.5)); };
  const bAt = (x, y) => { const w = W(x, y); return T.buildings.find((b) => !b.done && !b.foot && Math.abs(b.pos.x - w.x) < 0.3 && Math.abs(b.pos.z - w.z) < 0.3); };
  const want = (b) => b && (${kind === 'house' ? "b.obj !== b.b" : "b.obj === b.b && b.h > 1.2 && b.h <= 4.8"});
  let best = null, bd = 1e9;
  for (let y = 2; y < R - 2; y++) for (let x = 1; x < C - 2; x++) for (const ax of [0, 1]) { /* ax 0: the two side by side along x (walk along z); ax 1: one above the other (walk along x) */
    const x2 = ax ? x : x + 1, y2 = ax ? y + 1 : y; const a = bAt(x, y), b = bAt(x2, y2); if (!want(a) || !want(b)) continue;
    const fr = ax ? [[x - 1, y], [x - 1, y2]] : [[x, y - 1], [x2, y - 1]], bk = ax ? [[x + 1, y], [x + 1, y2]] : [[x, y + 1], [x2, y + 1]]; if (!fr.every(([p, q]) => open(p, q)) || !bk.every(([p, q]) => open(p, q))) continue;
    const oa = boxAt(x, y), obb = boxAt(x2, y2); if (!oa || !obb) continue; const gap = ax ? (obb.z - obb.hd) - (oa.z + oa.hd) : (obb.x - obb.hw) - (oa.x + oa.hw);
    const wa = W(x, y), wb = W(x2, y2), seam = ax ? { x: wa.x, z: ((oa.z + oa.hd) + (obb.z - obb.hd)) / 2 } : { x: ((oa.x + oa.hw) + (obb.x - obb.hw)) / 2, z: wa.z };
    const d = Math.hypot(seam.x - lp.x, seam.z - lp.z); if (d < bd) { bd = d; best = { ax, cells: [[x, y], [x2, y2]], gap: +gap.toFixed(3), seam, from: ax ? { x: seam.x - 3, z: seam.z } : { x: seam.x, z: seam.z - 3 }, to: ax ? { x: seam.x + 3.2, z: seam.z } : { x: seam.x, z: seam.z + 3.2 }, boxes: [oa, obb].map((o) => [o.x, o.z, o.hw, o.hd].map((v) => +v.toFixed(2))) }; } }
  return best; })()`;
(async () => { const { browser, ctx } = await launch({ gpu: false, w: 960, h: 600 }), page = await ctx.newPage(), errs = [], res = { level: lv, extra };
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 400)));
  try { await page.goto(BASE + 'horde.html?quick&nocoach&level=' + lv + extra, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction("__hh.info().state === 'play'", null, { timeout: 60000, polling: 250 }); await page.waitForTimeout(1500);
    for (const kind of ['house', 'shop']) { const g = await ev(page, FIND(kind)); const r = res[kind] = { found: !!g }; if (!g) continue; Object.assign(r, g);
      /* the leader and a small horde on the near side, everyone else far away */
      await ev(page, `(() => { __hh.pop(7); const H = __hh.horde, f = ${JSON.stringify(g.from)}; H.forEach((Z, i) => { Z.g.position.x = f.x + (i ? (Math.random() - 0.5) * 1.2 : 0) - ${g.ax ? 1 : 0} * (i ? 0.8 : 0); Z.g.position.z = f.z + (i ? (Math.random() - 0.5) * 1.2 : 0) - ${g.ax ? 0 : 1} * (i ? 0.8 : 0); }); return H.length; })()`);
      await page.waitForTimeout(400); await ev(page, `(__hh.go(${g.to.x}, ${g.to.z}), 1)`);
      let near = 9, pic = false; const across = (p) => (g.ax ? p.x - g.seam.x : p.z - g.seam.z);
      const via = new Set(); let lt = -1; for (let t = 0; t < 140; t++) { await page.waitForTimeout(250); const all = await ev(page, `__hh.horde.map((Z, i) => [Z.g === __hh.leader.g ? -1 : i, Z.g.position.x, Z.g.position.z])`); const p = (() => { const q = all.find((e) => e[0] === -1); return { x: q[1], z: q[2] }; })();
        for (const [i, x, z] of all) if (i >= 0 && Math.abs(g.ax ? x - g.seam.x : z - g.seam.z) < 0.9 && (g.ax ? Math.abs(z - g.seam.z) : Math.abs(x - g.seam.x)) < g.gap / 2 + 0.05) via.add(i); r.via = via.size;
        const side = g.ax ? Math.abs(p.z - g.seam.z) : Math.abs(p.x - g.seam.x); if (Math.abs(across(p)) < 1.6) near = Math.min(near, g.gap / 2 - side);
        if (across(p) > 2.6 && lt < 0) lt = t; if (lt >= 0 && (t - lt > 36 || via.size >= 6)) break; if (!pic && across(p) > -0.4) { pic = true; await page.screenshot({ path: path.join(OUT, `gaptest-L${lv}${extra.includes('old') ? '-old' : ''}-${kind}.png`) }); } }
      const end = await ev(page, `(() => { const p = __hh.leader.g.position, s = ${JSON.stringify(g.seam)}, ax = ${g.ax}; const a = (q) => ax ? q.x - s.x : q.z - s.z, lat = (q) => ax ? Math.abs(q.z - s.z) : Math.abs(q.x - s.x);
        const nearOb = __hh.T.city.obstacles.filter((o) => Math.abs(o.x - p.x) < o.hw + 0.6 && Math.abs(o.z - p.z) < o.hd + 0.6).map((o) => [o.x, o.z, o.hw, o.hd].map((v) => +v.toFixed(2)).concat(o.water ? ["water"] : o.edge ? ["edge"] : [])); return { nearOb, sp: +(__hh.leader.sp || 0).toFixed(2), leader: [+p.x.toFixed(2), +p.z.toFixed(2)], through: a(p) > 1.4, followed: __hh.horde.filter((Z) => Z.g !== __hh.leader.g && a(Z.g.position) > 1.2).length, followedViaGap: __hh.horde.filter((Z) => Z.g !== __hh.leader.g && a(Z.g.position) > 1.2 && lat(Z.g.position) < 2.2).length, horde: __hh.horde.length }; })()`);
      Object.assign(r, end, { closestToWall: +near.toFixed(3) }); }
  } catch (e) { res.harness = String(e.message).slice(0, 300); }
  res.errs = errs.slice(0, 4); console.log(JSON.stringify(res)); await browser.close(); process.exit(res.harness || errs.length ? 1 : 0);
})();
