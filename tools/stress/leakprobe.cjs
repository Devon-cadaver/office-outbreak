/* one-off: what grows on each RESTART LEVEL in one game (software drawing). Usage: node tools/stress/leakprobe.cjs <game> [restarts] */
const { open, ev, gc } = require('./lib.cjs');
const g = process.argv[2] || 'kaiju', N = +(process.argv[3] || 4);
const click = (id) => `(() => { const b = document.getElementById('${id}'); if (!b) return 'missing'; b.click(); return 'ok'; })()`;
const snap = `(() => { const r = __diag.res(); return { heap: r.heapMB, gl: r.gl, top: __diag.listeners(99).top }; })()`;
(async () => { const w = await open(g, '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(9000);
  const restart = async () => { await ev(w.page, click('taPause')); await w.page.waitForTimeout(250); await ev(w.page, click('taRestart')); await w.page.waitForTimeout(150); await ev(w.page, click('taRestart')); await w.page.waitForTimeout(4000); };
  await restart(); await gc(w); const a = await ev(w.page, snap);
  for (let i = 0; i < N; i++) await restart(); await gc(w); const b = await ev(w.page, snap);
  console.log(g, 'after', N, 'restarts: heap', a.heap, '->', b.heap, 'buf', a.gl.buf, '->', b.gl.buf, 'tex', a.gl.tex, '->', b.gl.tex);
  const am = Object.fromEntries(a.top); for (const [k, v] of b.top) if (v !== (am[k] || 0)) console.log('  listeners', k, am[k] || 0, '->', v);
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
