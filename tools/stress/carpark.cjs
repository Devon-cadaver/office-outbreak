/* Horde Havoc! (dev only): do town cars keep off the parks? Samples every car each half second while the autopilot plays,
   and counts the samples where a car sits on a park cell, split by whether it is running from the horde. Software drawing.
   node tools/stress/carpark.cjs [seconds] [runs] */
const { open, ev } = require('./lib.cjs');
const SAMPLE = `(() => { const T = __hh.T, i = __hh.info(), L = i.lead || [0, 0], n = i.n, CELL = T.lim.x * 2 / (T.cols - 1); let park = 0, road = 0, parkScared = 0, parkCalm = 0;
  for (const o of __hh.cars) { if (o.wrecked || o.done) continue; const p = o.g.position, cx = Math.round(p.x / CELL + (T.cols - 1) / 2), cy = Math.round(p.z / CELL + (T.rows - 1) / 2);
    const isPark = T.maze[cy] && T.maze[cy][cx] === false && T.maze.park(cx, cy); const scared = Math.hypot(p.x - L[0], p.z - L[1]) < 3 + Math.sqrt(n) * 0.5;
    if (isPark) { park++; if (scared) parkScared++; else parkCalm++; } else road++; }
  return { park, road, parkScared, parkCalm, cars: __hh.cars.length, t: i.played }; })()`;
(async () => { const secs = +(process.argv[2] || 60), runs = +(process.argv[3] || 2), tot = { park: 0, road: 0, parkScared: 0, parkCalm: 0 };
  const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(6000);
  const cell = await ev(w.page, `(() => { const T = __hh.T; let p = 0, o = 0; for (let y = 0; y < T.rows; y++) for (let x = 0; x < T.cols; x++) if (T.maze[y][x] === false) { o++; if (T.maze.park(x, y)) p++; } return { open: o, park: p, lim: T.lim.x, cols: T.cols }; })()`); console.log('town', JSON.stringify(cell));
  for (let r = 0; r < runs; r++) { await ev(w.page, `(__hh.start(1), __hh.bot(1), 1)`); const t0 = Date.now();
    while (Date.now() - t0 < secs * 1000) { await w.page.waitForTimeout(500); const s = await ev(w.page, SAMPLE); for (const k in tot) tot[k] += s[k]; }
    console.log('run', r + 1, JSON.stringify(tot)); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
