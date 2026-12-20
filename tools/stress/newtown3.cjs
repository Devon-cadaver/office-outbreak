/* The designed towns in Beam 'Em Up!, Blob Unleashed! and Horde Havoc! (dev only, never in the build).
   node tools/stress/newtown3.cjs <beam|blob|horde> <levels, e.g. 1,2,3> [extra query, e.g. "&town=old"] [secs=12] [mode=start|water|walker]
   start: each level is opened, played for secs with nobody at the controls, then measured: the town (plan or old maze, buildings, sum of heights,
          big buildings, people, the farthest big target), anyone standing in the water or inside a building, vehicles off the road grid or
          not moving, page errors, frame cost and draw calls; a start picture tools/stress/results/newtown-<game>-L<n><tag>.png.
   water: the player is put over / at / beside the water (saucer hovering with the beam on, the blob swimming, the horde led over a bridge)
          and pictured: newtown-<game>-water.png. walker: the same with Beam 'Em Up!'s walker wading.
   Software drawing, one page at a time (take the GPU lock first, see the town build spec). */
const path = require('path');
const { ev, OUT } = require('./lib.cjs'); const { deadline, launch, BASE } = require('./pw.cjs');
const [game, lvArg = '1', extra = '', secsArg = '12', mode = 'start'] = process.argv.slice(2), secs = +secsArg || 12;
deadline(175000, 'newtown');
const URL = { beam: 'beamup.html?nocoach&quick=1', blob: 'blob.html?quick&nocoach', horde: 'horde.html?quick&nocoach' }[game];
const STATE = { beam: '__bu.state', blob: '__bl.state', horde: '__hh.info().state' }[game];
const INIT0 = mode === 'walker' ? "try { localStorage.setItem('bu_craft', 'walker'); } catch (e) {}" : mode === 'water' && game === 'beam' ? "try { localStorage.setItem('bu_craft', 'ufo'); } catch (e) {}" : null;
/* NT_ERA=past|future|now, NT_SEASON=christmas|halloween|..., NT_LITE=1: the era, the season and lite mode for the run (tag added to the picture names) */
const ENVI = [process.env.NT_ERA ? "localStorage.setItem('dc_era', '" + process.env.NT_ERA + "');" : '', process.env.NT_SEASON ? "localStorage.setItem('oo_season', '" + process.env.NT_SEASON + "');" : '', process.env.NT_LITE ? "localStorage.setItem('oo_gfx', 'lite');" : ''].join(' '), INIT = (INIT0 || '') + (ENVI.trim() ? ' try { ' + ENVI + ' } catch (e) {}' : '') || null, ETAG = [process.env.NT_ERA, process.env.NT_SEASON, process.env.NT_LITE ? 'lite' : ''].filter(Boolean).map((s) => '-' + s).join('');
/* everything measured inside the page */
const PROBE = `(() => { const G = window.__bu || window.__bl || window.__hh, T = window.__bu ? __bu.town : window.__bl ? __bl.T : __hh.T, m = T.maze, ob = T.city.obstacles;
  const people = (window.__bu ? __bu.people : window.__bl ? __bl.people : __hh.people) || [];
  const cars = window.__bu ? __bu.drivers.map((o) => o.g) : ((window.__hh || window.__bl).cars || []).map((o) => o.g);
  var cell = (x, z) => [Math.round(x / 3 + (T.cols - 1) / 2), Math.round(z / 3 + (T.rows - 1) / 2)]; const inBox = (o, x, z, e) => Math.abs(x - o.x) < o.hw - e && Math.abs(z - o.z) < o.hd - e;
  let wet = 0, walled = 0; const wl = []; for (const p of people) { const q = p.position || p; if (ob.some((o) => o.water && inBox(o, q.x, q.z, 0.02))) wet++; else { const o = ob.find((o) => !o.water && !o.edge && o.hw > 0.95 && o.hd > 0.95 && inBox(o, q.x, q.z, 0.1)); if (o) { walled++; const c = cell(q.x, q.z); if (wl.length < 4) wl.push({ x: +q.x.toFixed(2), z: +q.z.toFixed(2), cell: c, kind: m.kindAt ? m.kindAt(c[0], c[1]) : null, feat: T.plan ? (T.plan.feats.filter((f) => Math.abs(o.x / 3 + (T.cols - 1) / 2 - (f.x + (f.w - 1) / 2)) < f.w / 2 + 0.5 && Math.abs(o.z / 3 + (T.rows - 1) / 2 - (f.y + (f.h - 1) / 2)) < f.h / 2 + 0.5).map((f) => f.type + '@' + f.x + ',' + f.y + ' ' + f.w + 'x' + f.h + ' solid ' + f.solid).join('; ')) : null, box: [o.x, o.z, o.hw, o.hd].map((v) => +v.toFixed(2)) }); } } }
  var cell = (x, z) => [Math.round(x / 3 + (T.cols - 1) / 2), Math.round(z / 3 + (T.rows - 1) / 2)];
  let offRoad = 0; for (const g of cars) { const [cx, cy] = cell(g.position.x, g.position.z); const grid = m.drive || m; if (!grid[cy] || grid[cy][cx] !== false) offRoad++; }
  const B = T.buildings; let sumH = 0, big = 0, bigCells = 0; for (const b of B) { sumH += b.h; if (b.foot) { big++; bigCells += b.cells || 1; } }
  let far = 0; for (const k in T.pois) { const c = T.pois[k].center; far = Math.max(far, Math.hypot(c.x, c.z)); }
  return { wl, season: T.city.season && T.city.season.season, plan: T.plan ? T.plan.name : 'old maze', seed: T.seed, flip: T.plan ? T.plan.flip : null, size: T.cols, water: !!T.water, totalB: B.length, sumH: Math.round(sumH), big, bigCells, people: people.length, cars: cars.length, carPos: cars.map((g) => [+g.position.x.toFixed(2), +g.position.z.toFixed(2)]),
    pois: Object.keys(T.pois).length, farPoi: +far.toFixed(1), wet, walled, offRoad, spawnCells: T.roads.length, obstacles: ob.length, waterBoxes: ob.filter((o) => o.water).length }; })()`;
(async () => { const levels = lvArg.split(',').map(Number), res = [];
  for (const lv of levels) { const t0 = Date.now(), tag = (extra.includes('town=old') ? '-old' : '') + ETAG;
    const { browser, ctx } = await launch({ gpu: false, w: 960, h: 600, init: INIT }), page = await ctx.newPage(), w = { browser, page, errs: [] }, out = { game, level: lv, extra, mode };
    page.on('pageerror', (e) => w.errs.push(String(e && e.stack || e).slice(0, 600))); page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) w.errs.push('console: ' + m.text().slice(0, 300)); });
    try { await page.goto(BASE + URL + '&level=' + lv + extra, { waitUntil: 'load', timeout: 60000 });
      out.play = await page.waitForFunction(STATE + " === 'play'", null, { timeout: 60000, polling: 250 }).then(() => true, () => false); out.loadS = +((Date.now() - t0) / 1000).toFixed(1);
      if (!out.play) throw new Error('never reached play');
      await page.waitForTimeout(1500); const a = await ev(page, PROBE);
      if (mode === 'start') { await ev(page, `__diag.mark('newtown')`); await page.waitForTimeout(secs * 1000); out.frames = await ev(page, `__diag.frames(${secs * 1000})`); const b = await ev(page, PROBE);
        let moved = 0; for (let i = 0; i < Math.min(a.carPos.length, b.carPos.length); i++) if (Math.hypot(a.carPos[i][0] - b.carPos[i][0], a.carPos[i][1] - b.carPos[i][1]) > 1) moved++;
        delete a.carPos; delete b.carPos; Object.assign(out, a, { wetAfter: b.wet, walledAfter: b.walled, offRoadAfter: b.offRoad, carsMoved: moved + '/' + Math.min(a.cars, b.cars) });
        const f = path.join(OUT, `newtown-${game}-L${lv}${tag}.png`); await page.screenshot({ path: f }); out.pic = f; }
      else if (mode === 'wreck') { delete a.carPos; Object.assign(out, a); const W = out.wreck = [];
        /* the big buildings of this town: a stadium stand, a mall block, the grain elevator (else any big building), wrecked the game's own way */
        const list = await ev(page, `(() => { const T = window.__bu ? __bu.town : window.__bl ? __bl.T : __hh.T, B = window.__bl ? __bl.T.buildings : window.__hh ? __hh.T.buildings : __bu.buildings; const pick = []; for (const t of ['stadium', 'mall', 'elevator', 'port', 'campus', 'terminal', 'school']) { const b = B.find((x) => !x.done && x.b.userData.feat === t && !pick.includes(x)); if (b && pick.length < 2) pick.push(b); } return pick.map((b) => ({ i: B.indexOf(b), feat: b.b.userData.feat, x: b.pos.x, z: b.pos.z, hw: b.foot.hw, hd: b.foot.hd, h: b.h, hp: b.hp, cells: b.cells, pts: b.pts })); })()`);
        for (const q of list) { const B = window => 0; const getB = game === 'beam' ? '__bu.buildings' : game === 'blob' ? '__bl.T.buildings' : '__hh.T.buildings';
          if (game === 'beam') { await ev(page, `(() => { const s = __bu.ship; s.x = ${q.x + q.hw + 1.5}; s.z = ${q.z}; s.vel.set(0, 0, 0); __bu.moveTo = null; return 1; })()`); for (let k = 0; k < 8; k++) { const done = await ev(page, `(() => { const b = __bu.buildings[${q.i}]; if (!b.done) __bu.stomp(b.pos.clone().setX(b.pos.x + ${q.hw * 0.5})); return b.done; })()`); if (done) break; await page.waitForTimeout(300); } }
          if (game === 'blob') { await ev(page, `(__bl.grow(3), __bl.at(${q.x + q.hw + 1.6}, ${q.z}), 1)`); for (let k = 0; k < 40; k++) { await page.waitForTimeout(500); const d = await ev(page, `(() => { const b = __bl.T.buildings[${q.i}]; if (!b.done && !b.melt) __bl.at(${q.x + q.hw + 0.9}, ${q.z}); return b.done; })()`); if (d) break; } }
          if (game === 'horde') await ev(page, `(__hh.blastTown({ x: ${q.x}, z: ${q.z}, y: 0 }, 0.5, true), 1)`);
          await page.waitForTimeout(2500); const r = await ev(page, `(() => { const T = window.__bu ? __bu.town : window.__bl ? __bl.T : __hh.T, b = ${getB}[${q.i}], ob = T.city.obstacles; return { done: !!b.done, wallLeft: ob.filter((o) => !o.water && !o.edge && Math.abs(o.x - b.pos.x) < Math.max(0.3, ${q.hw} - 0.2) && Math.abs(o.z - b.pos.z) < Math.max(0.3, ${q.hd} - 0.2) && o.hw > 0.6).length, inScene: !!(b.obj.parent && b.obj.visible && b.obj.parent.type !== 'Scene' && b.obj.parent.parent) }; })()`);
          W.push({ ...q, ...r }); await page.screenshot({ path: path.join(OUT, `newtown-${game}-wreck-${q.feat}.png`) }); } }
      else { delete a.carPos; Object.assign(out, a);
        /* the nearest open water to the middle, and (horde) a bridge with its two banks */
        const spot = await ev(page, `(() => { const T = window.__bu ? __bu.town : window.__bl ? __bl.T : __hh.T, m = T.maze, p = T.plan; if (!p) return null; let best = null, bd = 1e9, br = null, bb = 1e9;
          for (let y = 1; y < T.rows - 1; y++) for (let x = 1; x < T.cols - 1; x++) { const i = y * T.cols + x, wx = (x - (T.cols - 1) / 2) * 3, wz = (y - (T.rows - 1) / 2) * 3, d = Math.hypot(wx, wz);
            if (p.kind[i] === 6 && d < bd) { bd = d; best = { x: wx, z: wz }; }
            if (p.bridge[i] && p.kind[i] === 4 && d < bb) { const ns = (p.conn[i] & 5) && !(p.conn[i] & 10), dx = ns ? 0 : 1, dy = ns ? 1 : 0; let a = [x, y], b = [x, y]; while (p.bridge[(a[1] - dy) * T.cols + a[0] - dx]) a = [a[0] - dx, a[1] - dy]; while (p.bridge[(b[1] + dy) * T.cols + b[0] + dx]) b = [b[0] + dx, b[1] + dy];
              const W = (c) => ({ x: (c[0] - (T.cols - 1) / 2) * 3, z: (c[1] - (T.rows - 1) / 2) * 3 }); bb = d; br = { near: W([a[0] - dx, a[1] - dy]), mid: W([x, y]), far: W([b[0] + dx, b[1] + dy]), ns, len: Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) + 1 }; } }
          return { water: best, bridge: br }; })()`);
        out.spot = spot; if (!spot || !spot.water) throw new Error('no water in this town');
        if (game === 'beam') { await ev(page, `(() => { const s = __bu.ship; __bu.moveTo = null; s.x = ${spot.water.x}; s.z = ${spot.water.z}; s.vel.set(0, 0, 0); __bu.beam = true; return 1; })()`); await page.waitForTimeout(2500);
          await ev(page, `(() => { const s = __bu.ship; s.vel.set(5, 0, 2); return 1; })()`); await page.waitForTimeout(700); }
        if (game === 'blob') { await ev(page, `(__bl.at(${spot.water.x - 4}, ${spot.water.z}), 1)`); await page.waitForTimeout(800); await ev(page, `(__bl.at(${spot.water.x}, ${spot.water.z}), 1)`); await page.waitForTimeout(1500); }
        if (game === 'horde') { const B = spot.bridge; if (!B) throw new Error('no road bridge');
          /* the horde's own way across: from a spot on the far bank back to the leader on the near one, on its nav grid; does it go over the bridge? */
          const back = 4.5, nx = B.ns ? 0 : Math.sign(B.near.x - B.mid.x), nz = B.ns ? Math.sign(B.near.z - B.mid.z) : 0;
          const L0 = { x: B.near.x + nx * back, z: B.near.z + nz * back }, F0 = { x: B.far.x - nx * back, z: B.far.z - nz * back };
          await ev(page, `(() => { const p = __hh.leader.g.position; p.x = ${L0.x}; p.z = ${L0.z}; for (const Z of __hh.horde) { Z.g.position.x = ${L0.x} + (Math.random() - 0.5) * 2; Z.g.position.z = ${L0.z} + (Math.random() - 0.5) * 2; } return 1; })()`).catch((e) => { out.moveErr = e.message; });
          const np = await ev(page, `__hh.navPath(${F0.x}, ${F0.z}, ${L0.x}, ${L0.z})`); const onBridge = np.path.filter(([x, z]) => Math.abs(x - B.mid.x) + Math.abs(z - B.mid.z) < 3 * B.len).length;
          const wetSteps = await ev(page, `(() => { const ob = __hh.T.city.obstacles.filter((o) => o.water); return ${JSON.stringify(np.path)}.filter(([x, z]) => ob.some((o) => Math.abs(x - o.x) < o.hw && Math.abs(z - o.z) < o.hd)).length; })()`);
          out.nav = { from: F0, to: L0, d0: np.d0, steps: np.path.length, nearBridgeSteps: onBridge, stepsInWater: wetSteps, straight: +Math.hypot(F0.x - L0.x, F0.z - L0.z).toFixed(1), walked: +(np.path.length * 0.3).toFixed(1) };
          /* and the horde led over it: near bank, the middle, the far bank */
          await ev(page, `(() => { __hh.pop(12); const p = __hh.leader.g.position; p.x = ${B.near.x}; p.z = ${B.near.z}; for (const Z of __hh.horde) if (Z.g !== __hh.leader.g) { Z.g.position.x = ${B.near.x + nx * 2} + (Math.random() - 0.5) * 1.5; Z.g.position.z = ${B.near.z + nz * 2} + (Math.random() - 0.5) * 1.5; } return 1; })()`); await page.waitForTimeout(600);
          await ev(page, `(__hh.go(${B.far.x}, ${B.far.z}), 1)`); for (let i = 0; i < 80; i++) { await page.waitForTimeout(400); const q = await ev(page, `(() => { const p = __hh.leader.g.position; return [p.x, p.z]; })()`); if (Math.abs(q[0] - B.near.x) + Math.abs(q[1] - B.near.z) > 4.5) break; }
          out.leaderMid = await ev(page, `(() => { const p = __hh.leader.g.position; return [+p.x.toFixed(1), +p.z.toFixed(1)]; })()`);
          }
        out.wetNow = (await ev(page, PROBE)).wet;
        const f = path.join(OUT, `newtown-${game}${mode === 'walker' ? '-walker' : ''}-water${tag}.png`); await page.screenshot({ path: f }); out.pic = f;
        if (game === 'horde') { await ev(page, `(__hh.go(${spot.bridge.far.x + (spot.bridge.ns ? 0 : Math.sign(spot.bridge.far.x - spot.bridge.mid.x) * 4)}, ${spot.bridge.far.z + (spot.bridge.ns ? Math.sign(spot.bridge.far.z - spot.bridge.mid.z) * 4 : 0)}), 1)`); for (let i = 0; i < 60; i++) { await page.waitForTimeout(500); const q = await ev(page, `(() => { const p = __hh.leader.g.position; return [p.x, p.z]; })()`); if (Math.abs(q[0] - spot.bridge.far.x) + Math.abs(q[1] - spot.bridge.far.z) > 4.5 && (spot.bridge.ns ? Math.sign(q[1] - spot.bridge.mid.z) === Math.sign(spot.bridge.far.z - spot.bridge.mid.z) : true)) break; } await page.waitForTimeout(4000);
          out.leaderEnd = await ev(page, `(() => { const p = __hh.leader.g.position; return [+p.x.toFixed(1), +p.z.toFixed(1)]; })()`); out.zombiesFar = await ev(page, `(() => { const B = ${JSON.stringify(spot.bridge)}; const s = (p) => B.ns ? Math.sign(p.z - B.mid.z) : Math.sign(p.x - B.mid.x), far = s(B.far); return __hh.horde.filter((Z) => s(Z.g.position) === far).length + '/' + __hh.horde.length; })()`);
          await page.screenshot({ path: path.join(OUT, `newtown-horde-water-2.png`) }); } }
    } catch (e) { out.harness = String(e.message).slice(0, 300); }
    out.errs = w.errs.slice(0, 4); out.secs = Math.round((Date.now() - t0) / 1000); res.push(out); console.log(JSON.stringify(out)); await w.browser.close(); }
  process.exit(res.every((r) => !r.harness && !r.errs.length) ? 0 : 1);
})();
