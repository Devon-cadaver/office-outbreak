/* Dev only: do Havoc's vehicles ever sit inside each other? Starts each level a few times, checks the cars right after spawning,
   then watches every vehicle the collision list holds (town cars, tanks, missile trucks, foe trucks, bosses, parked cars, wrecks)
   for a while with the autopilot on. Software drawing, one page.  node tools/stress/carover.cjs [levels json] [starts] [secs] */
const { open, ev } = require('./lib.cjs');
const OVER = `(() => { const T = window.__traffic; const L = T && T[T.length - 1] ? T[T.length - 1].list : []; const reach = (e, nx, nz) => e.hw + (e.hl - e.hw) * Math.abs(Math.sin(e.yaw) * nx + Math.cos(e.yaw) * nz);
  let worst = 0, pairs = 0, kinds = {}; const kind = (e) => e.m === 0 ? (e.o.isObject3D ? 'parked' : e.o.line ? 'launcher' : 'wreck') : e.m === 1 ? 'car' : e.m === 4 ? (e.o.F ? 'foe' : 'tank') : 'boss';
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (!a.m && !b.m) continue; const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, d = Math.hypot(dx, dz) || 1e-4, R = reach(a, dx / d, dz / d) + reach(b, dx / d, dz / d), deep = (R - d) / R; if (deep > 0.35) { pairs++; worst = Math.max(worst, deep); const k = kind(a) + '+' + kind(b); kinds[k] = (kinds[k] || 0) + 1; } }
  const cars = __hh.cars.map((o) => o.g.position); let spawnTight = 0; for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) if (Math.hypot(cars[i].x - cars[j].x, cars[i].z - cars[j].z) < 1.2) spawnTight++;
  return { n: L.length, deepPairs: pairs, worst: +worst.toFixed(2), kinds, carsTight: spawnTight }; })()`;
(async () => { const levels = JSON.parse(process.argv[2] || '[1,3,5]'), starts = +(process.argv[3] || 3), secs = +(process.argv[4] || 30);
  const w = await open('horde', '', { gpu: false, w: 640, h: 400 }); await w.page.waitForTimeout(8000); const out = [];
  for (const lv of levels) for (let s = 0; s < starts; s++) { await ev(w.page, `(__hh.start(${lv}), 1)`); await w.page.waitForTimeout(600); const at0 = await ev(w.page, OVER);
    await ev(w.page, '(__hh.pop(60), __hh.bot(true), __hh.army && __hh.army(), 1)').catch(() => {}); let worstRun = { deepPairs: 0, worst: 0, kinds: {} }, samples = 0, bad = 0;
    for (let t = 0; t < secs; t += 1) { await w.page.waitForTimeout(1000); const r = await ev(w.page, OVER); samples++; if (r.deepPairs) { bad++; for (const k in r.kinds) worstRun.kinds[k] = (worstRun.kinds[k] || 0) + r.kinds[k]; } worstRun.worst = Math.max(worstRun.worst, r.worst); worstRun.n = r.n; }
    out.push({ lv, start: s, atSpawn: at0, samples, samplesWithDeepOverlap: bad, worst: worstRun.worst, kinds: worstRun.kinds, vehicles: worstRun.n }); console.log(JSON.stringify(out[out.length - 1])); }
  console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
