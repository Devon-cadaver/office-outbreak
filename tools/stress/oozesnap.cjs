/* dev only: the blob's lasting ooze trail (src/blob/ooze.js). The Sprawl, the bot driving; frame times with the trail and, with --off,
   without it (?ooze=0), then pictures: mid round and after a skin change.
   STRESS_SOFT=1 node tools/stress/oozesnap.cjs [--name=x] [--off] [--secs=40] */
const { open, ev } = require('./lib.cjs'); const fs = require('fs'), path = require('path');
const arg = (k, d) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
(async () => { const off = process.argv.includes('--off'), name = arg('name', off ? 'off' : 'on'), secs = +arg('secs', 40), dir = path.join(__dirname, 'results', 'ooze'); fs.mkdirSync(dir, { recursive: true });
  const w = await open('blob', off ? '&ooze=0' : '', { gpu: false, w: 1280, h: 760 }); const pg = w.page; await pg.waitForTimeout(7000);
  await ev(pg, '__bl.start(6); __bl.bot(true); 1', 30000); await pg.waitForTimeout(3000);
  /* frame times over the run */
  await ev(pg, `(() => { const a = (window.__ft = []); let l = performance.now(); const f = (t) => { a.push(t - l); l = t; if (a.length < 100000) requestAnimationFrame(f); }; requestAnimationFrame(f); return 1; })()`);
  const half = Math.round(secs / 2); await pg.waitForTimeout(half * 1000); await pg.screenshot({ path: path.join(dir, name + '-1.png') });
  await ev(pg, `__bl.blob.setSkin('lava'); __bl.grow(3); 1`).catch((e) => console.log('skin', String(e).slice(0, 120))); await pg.waitForTimeout((secs - half) * 1000); await pg.screenshot({ path: path.join(dir, name + '-2.png') });
  const ft = await ev(pg, `(() => { const a = window.__ft.slice(5).sort((x, y) => x - y), n = a.length, s = a.reduce((p, c) => p + c, 0); return { frames: n, mean: +(s / n).toFixed(2), p50: +a[n >> 1].toFixed(2), p95: +a[(n * 0.95) | 0].toFixed(2), max: +a[n - 1].toFixed(1) }; })()`);
  const st = await ev(pg, `({ on: __bl.blob.ooze.on, state: __bl.state, R: +__bl.blob.R.toFixed(2), skin: __bl.blob.G.skin, lim: __bl.T.lim.x })`);
  console.log(JSON.stringify({ name, off, ft, st, errs: w.errs.slice(0, 5) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
