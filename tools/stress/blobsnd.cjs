/* Blob: do the swallow and chomp sounds fire in play? (dev only) The test browser gets a copy of sound.js that also logs each
   sound by name (the file on disk is untouched), the autopilot plays a big blob for a few minutes, and we count sounds against
   buildings eaten. Software drawing, one page. node tools/stress/blobsnd.cjs [secs] */
const { open, ev } = require('./lib.cjs');
(async () => { const secs = +(process.argv[2] || 180);
  const w = await open('blob', '', { gpu: false, w: 800, h: 500, init: null }).catch((e) => { throw e; });
  await w.page.route('**/src/blob/sound.js*', async (route) => { const r = await route.fetch(); let s = await r.text(); const a = 'export function sfx(name, o = {}) {';
    if (s.split(a).length !== 2) throw new Error('sfx anchor'); s = s.replace(a, a + ' (window.__sfxLog = window.__sfxLog || []).push(name + (o && o.kind ? ":" + o.kind : ""));'); await route.fulfill({ response: r, body: s }); });
  await w.page.reload({ waitUntil: 'load' }); await w.page.waitForTimeout(6000); await w.page.mouse.click(400, 250); /* a tap: the sound engine starts on the first tap */
  await ev(w.page, `(__bl.start(1), __bl.bot(true), 1)`); await w.page.waitForTimeout(3000); await w.page.mouse.click(400, 250); await ev(w.page, `(__bl.grow(4), __bl.bot(true), 1)`);
  const TOWER = `(() => { const l = __bl.solids.filter((b) => !b.done && !b.melt && !b.poi && b.h > 6).sort((a, b) => b.h - a.h); const b = l[0]; if (!b) return "none"; __bl.at(b.cx + b.w / 2 + 1.2, b.cz); return "tower h" + b.h.toFixed(1); })()`; /* towers: send the blob to the tallest one left (process.argv[3] = "tower") */
  const t0 = Date.now(); while (Date.now() - t0 < secs * 1000) { if (process.argv[3] === "tower") console.log("  to", await ev(w.page, TOWER)); await w.page.waitForTimeout(15000);
    const s = JSON.parse(await ev(w.page, `JSON.stringify({ state: __bl.state, st: __bl.stats, log: (window.__sfxLog || []).reduce((a, n) => (a[n] = (a[n] || 0) + 1, a), {}) })`));
    const L = s.log; console.log(Math.round((Date.now() - t0) / 1000) + 's', s.state, 'swallow', L.swallow || 0, 'chomp', L.chomp || 0, 'gulp:building', L['gulp:building'] || 0, '| stats', JSON.stringify(s.st).slice(0, 300)); if (s.state !== 'play') break; }
  const fin = await ev(w.page, `JSON.stringify((window.__sfxLog || []).reduce((a, n) => (a[n] = (a[n] || 0) + 1, a), {}))`); console.log('all sounds', fin);
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
