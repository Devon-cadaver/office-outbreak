/* Dev only: pictures of a game with each camera preset, the frame cost with and without the effects, and errors.
   Software drawing, one page.  node tools/stress/camfxshot.cjs [game] [presets json] [name] */
const path = require('path');
const { open, ev } = require('./lib.cjs');
const HOOK = { horde: '__hh', blob: '__bl', air: '__ar', beam: '__bu', tornado: '__ta', kaiju: '__kj' };
(async () => { const game = process.argv[2] || 'horde', presets = JSON.parse(process.argv[3] || '["classic","miniature"]'), name = process.argv[4] || game;
  const w = await open(game, '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(9000);
  if (game === 'horde') await ev(w.page, '(__hh.pop(60), 1)').catch(() => {});
  for (const p of presets) { await w.page.evaluate((p) => { const v = p === 'classic' ? { preset: 'classic', smooth: 0, shake: 1 } : null; return import('/src/camfx/settings.js').then((m) => { if (p.startsWith('{')) { const o = JSON.parse(p); for (const k in o) m.setCam(k, o[k]); } else m.usePreset(p); }); }, p);
    await w.page.waitForTimeout(2500);
    const ms = await w.page.evaluate(() => new Promise((res) => { const ts = []; let last = performance.now(); const f = (n) => { ts.push(n - last); last = n; if (ts.length < 40) requestAnimationFrame(f); else res(ts.sort((a, b) => a - b)[20]); }; requestAnimationFrame(f); }));
    const file = path.join(__dirname, 'results', `cfx-${name}-${p.replace(/[^a-z0-9]/gi, '').slice(0, 20)}.png`); await w.page.screenshot({ path: file }); console.log(p, 'median frame ms', ms.toFixed(1)); }
  console.log(JSON.stringify({ errs: w.errs.slice(0, 6) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
