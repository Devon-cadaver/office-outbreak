const { open, sample, deadline, ev } = require('./lib.cjs');
(async () => { const t = deadline(120000, 'gpucheck'); const w = await open('air', '', { gpu: true, w: 800, h: 500 });
  await w.page.waitForTimeout(9000); const r = await ev(w.page, `(() => { const c = document.createElement('canvas').getContext('webgl2'); const d = c.getExtension('WEBGL_debug_renderer_info'); return c.getParameter(d.UNMASKED_RENDERER_WEBGL); })()`);
  const s = await sample(w, 8, 'gpu'); console.log(r, JSON.stringify(s.frames), JSON.stringify(s.count)); await w.browser.close(); clearTimeout(t); })().catch((e) => { console.error(e); process.exit(1); });
