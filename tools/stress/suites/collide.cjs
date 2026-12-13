/* Vehicle and storm collisions (dev only).
   1. Tornado Time!: a rogue twister of even size shoved into your storm (does it bounce off, glance sideways, wobble?),
      then a bigger one that hunts you (can it get inside your storm? does its grip still count?).
   2. Every game with traffic: 40 s of play, checking every 0.5 s for vehicles sitting inside one another, plus crashes.
   node tools/stress/run.cjs collide '{"parts":[1]}' */
const { open, ev, save } = require('../lib.cjs');
const OVER = `(() => { const T = (window.__traffic || [])[0]; if (!T) return null; const L = T.list; let deep = 0, pairs = 0, wrecks = 0, moving = 0; const out = [];
  const reach = (e, nx, nz) => e.hw + (e.hl - e.hw) * Math.abs(Math.sin(e.yaw) * nx + Math.cos(e.yaw) * nz);
  for (const e of L) { if (e.wreck) wrecks++; if (e.m === 1) moving++; }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (!a.m && !b.m) continue; const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, d = Math.hypot(dx, dz); if (d > 4) continue; const R = reach(a, dx / (d || 1), dz / (d || 1)) + reach(b, dx / (d || 1), dz / (d || 1)); pairs++; if (d < R * 0.75) { deep++; if (out.length < 4) out.push([a.m, b.m, +d.toFixed(2), +R.toFixed(2)]); } }
  return { n: L.length, moving, wrecks, deep, near: pairs, ex: out }; })()`;
const RIVAL = (big) => `(async () => { const f = __ta.foes, r = f.testRival(false); if (!r) return 'no rival'; const P = __ta.twObj.position, s = __ta.size;
  r.s0 = s * ${big ? 1.4 : 1.0}; r.mass = 0; r.fed = 0; r.cut = 0; r.shown = r.s0; r.stun = 0; r.life = 1e9; r.g.position.set(P.x + ${big ? 7 : 5}, 0, P.z + 0.6); ${big ? '' : 'r.kv.set(-16, 0, 0);'}
  const log = []; const t0 = performance.now(); let maxGrip = 0, minGap = 99, bumps = 0, lastB = 0, maxWob = 0, side = 0;
  while (performance.now() - t0 < ${big ? 6000 : 2500}) { await new Promise((res) => requestAnimationFrame(res)); const p = r.g.position, d = Math.hypot(p.x - P.x, p.z - P.z), R = 1.6 * s, touch = (R * 0.9 + 1.6 * r.shown) * 0.8;
    minGap = Math.min(minGap, d / ((s * 1.6 + 1.6 * r.shown) * 0.8)); if (r.bumpT > 0.25 && performance.now() - lastB > 200) { bumps++; lastB = performance.now(); } maxWob = Math.max(maxWob, r.wob || 0); maxGrip = Math.max(maxGrip, r.holdT || 0); side = Math.max(side, Math.abs(p.z - P.z));
    log.push([+(performance.now() - t0).toFixed(0), +d.toFixed(2), +(r.kv.x).toFixed(1), +(r.kv.z).toFixed(1), +(r.holdT || 0).toFixed(2)]); if (r.out != null) break; }
  return { ratio: +(r.shown / s).toFixed(2), closestVsTouch: +minGap.toFixed(2), bumps, maxWob: +maxWob.toFixed(2), sideways: +side.toFixed(2), grip: +(r.holdT || 0).toFixed(2), maxGrip: +maxGrip.toFixed(2), ended: r.out != null, log: log.filter((_, i) => i % 6 === 0).slice(0, 30) }; })()`;
module.exports = async function collide({ parts = [1, 2], secs = 40 } = {}) { const out = {};
  if (parts.includes(1)) { const w = await open('tornado', '&level=3', { gpu: true, w: 800, h: 500 });
    try { await w.page.waitForTimeout(7000); out.even = await ev(w.page, RIVAL(false), 20000); console.log('even rival:', JSON.stringify({ ...out.even, log: undefined }));
      await ev(w.page, '__ta.foes.rival && (__ta.foes.rival.life = -1)'); await w.page.waitForTimeout(3000);
      out.big = await ev(w.page, RIVAL(true), 20000); console.log('big rival :', JSON.stringify({ ...out.big, log: undefined })); }
    catch (e) { out.rivalFail = e.message; console.log('rival FAIL', e.message); } finally { out.rivalErrs = w.errs.slice(0, 5); console.log('errors', w.errs.length, w.errs[0] || ''); await w.browser.close(); } }
  if (parts.includes(2)) { out.traffic = [];
    for (const [g, extra] of [['tornado', '&level=4'], ['kaiju', ''], ['beam', ''], ['blob', ''], ['horde', '']]) { const w = await open(g, extra, { gpu: true, w: 800, h: 500 }); const r = { game: g, samples: 0, deepMax: 0, deepSum: 0, wrecks: 0, moving: 0 };
      try { await w.page.waitForTimeout(7000); const t1 = Date.now() + secs * 1000; while (Date.now() < t1) { const o = await ev(w.page, OVER); if (o) { r.samples++; r.deepSum += o.deep; r.deepMax = Math.max(r.deepMax, o.deep); r.wrecks = Math.max(r.wrecks, o.wrecks); r.moving = Math.max(r.moving, o.moving); if (o.deep && !r.ex) r.ex = o.ex; } await w.page.waitForTimeout(500); }
        r.ticks = await ev(w.page, '__diag.frames(3000).n'); } catch (e) { r.fail = e.message; } finally { r.errs = w.errs.slice(0, 4); await w.browser.close(); }
      out.traffic.push(r); console.log(g.padEnd(8), 'samples', r.samples, 'cars', r.moving, '| overlapping pairs: max', r.deepMax, 'avg', r.samples ? +(r.deepSum / r.samples).toFixed(2) : '-', '| crashes', r.wrecks, '| errs', r.errs.length, r.errs[0] ? r.errs[0].slice(0, 150) : '', r.ex ? JSON.stringify(r.ex) : '', r.fail || ''); } }
  return save('collide', out); };
