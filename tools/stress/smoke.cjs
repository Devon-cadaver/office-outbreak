const { launch, deadline, BASE } = require('./pw.cjs');
(async () => { const t = deadline(90000, 'smoke'); const { browser, ctx } = await launch(); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(BASE + 'horde.html?quick&level=1', { waitUntil: 'load' }); await p.waitForTimeout(6000);
  const info = await p.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const d = c && c.getExtension('WEBGL_debug_renderer_info'); return { renderer: d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'none', hh: typeof window.__hh, horde: window.__hh && window.__hh.horde && window.__hh.horde.length }; });
  console.log(JSON.stringify(info), 'errors:', errs.slice(0, 3)); await browser.close(); clearTimeout(t); })().catch((e) => { console.error(e); process.exit(1); });
