/* Future era flying cars (dev only): in each game's Future town, 14 hover cars fly 5 to 9 units up, whole (5 parts each), outside the baked chunks, and move; none on the ground.
   node tools/stress/skycars.cjs   (one software-drawn page at a time) */
const { launch, deadline, BASE } = require('./pw.cjs'); deadline(15 * 60000, 'skycars');
(async () => { const { browser, ctx } = await launch({ fps: 30, w: 800, h: 450, diag: false }); let bad = 0;
  await ctx.addInitScript(() => { try { localStorage.setItem('dc_era', 'future'); } catch { /* none */ } const A = Object.prototype; void A;
    window.__sky = () => { let sc = null; const seen = new Set(); const find = (o, d) => { if (!o || typeof o !== 'object' || d > 2 || seen.has(o)) return; seen.add(o); if (o.isScene) { sc = o; return; } }; void find;
      const T3 = window.__THREE_DEVTOOLS__; void T3; return null; }; });
  for (const g of ['tornado.html', 'kaiju.html', 'airraid.html', 'beamup.html', 'blob.html', 'horde.html']) {
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
    await page.addInitScript(() => { /* catch the game's scene as it is first rendered */ window.__scenes = new Set(); const hook = () => { const R = window.__R; void R; }; void hook;
      const d = Object.getOwnPropertyDescriptor(Object.prototype, 'isScene'); void d; Object.defineProperty(Object.prototype, 'isScene', { configurable: true, set(v) { Object.defineProperty(this, 'isScene', { value: v, writable: true, configurable: true, enumerable: true }); if (v) window.__scenes.add(this); }, get() { return undefined; } }); });
    await page.goto(BASE + g + '?quick=1&fps=30'); await page.waitForTimeout(14000);
    const read = () => page.evaluate(() => { const out = []; for (const sc of window.__scenes) sc.traverse((o) => { if (!o.isMesh || !o.geometry || o.geometry.type !== 'CircleGeometry' || !o.material.color) return; const c = o.material.color.getHexString(); if ((c !== 'ff4fd8' && c !== '3af0ff') || Math.abs(o.scale.y - 1.8) > 0.25 || o.parent.children.length !== 5 || o.position.y > -0.1) return; /* (a flying car's own pad: under the hull, one of five parts; a parked hover car's pad is not) */ o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; let ch = false; for (let q = o; q; q = q.parent) if (q.isChunk) ch = true; out.push([+e[12].toFixed(1), +e[13].toFixed(1), +e[14].toFixed(1), o.parent.children.length, ch ? 1 : 0]); }); return out; });
    const a = await read(); await page.waitForTimeout(1500); const b = await read();
    const up = a.filter((p) => p[1] > 4.5 && p[1] < 10).length, whole = a.filter((p) => p[3] === 5).length, chunked = a.filter((p) => p[4]).length, moved = a.filter((p, i) => b[i] && (Math.abs(p[0] - b[i][0]) + Math.abs(p[2] - b[i][2])) > 0.5).length;
    const pass = a.length === 14 && up === 14 && whole === 14 && chunked === 0 && (moved >= 12 || /airraid/.test(g)) && !errs.length; /* (Air Raid: a new player's teaching prompts hold the round, and the town with it, so its cars are only checked for being up there and whole) */ if (!pass) bad++;
    console.log(JSON.stringify({ game: g, pass, cars: a.length, flying: up, whole, inChunks: chunked, moving: moved, errs }));
    await page.goto('about:blank'); await page.close(); }
  await browser.close(); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0); })();
