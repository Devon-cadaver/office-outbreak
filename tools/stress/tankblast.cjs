/* Horde Havoc! (dev only): a tank the horde tears open blows up in the middle of the horde. How many zombies does the blast take?
   Software drawing, one page. node tools/stress/tankblast.cjs [tries] */
const { open, ev } = require('./lib.cjs');
(async () => { const tries = +(process.argv[2] || 3); const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(6000);
  await ev(w.page, `(__hh.start(1), __hh.pop(60), __hh.army(), 1)`);
  for (let k = 0; k < 120; k++) { await w.page.waitForTimeout(1000); if ((await ev(w.page, `__hh.info().played`)) > 32) break; }
  for (let r = 0; r < tries; r++) {
    const before = await ev(w.page, `(() => { const A = __hh.armyNow; A.spawn('tank'); const t = A.tanks[A.tanks.length - 1], p = t.g.position, H = __hh.horde; if (H.length < 45) __hh.pop(60);
      for (const Z of __hh.horde) { const a = Math.random() * 6.28, d = 0.9 + Math.random() * 1.6; Z.g.position.x = p.x + Math.cos(a) * d; Z.g.position.z = p.z + Math.sin(a) * d; }
      window.__tb = { n: __hh.horde.length, lost: (__hh.info().stats.lost || 0), tanks: (__hh.info().stats.tanks || 0) }; const tg = A.nearest(p, 0.6, true); if (tg && tg.kind === 'tank') tg.hit(); return JSON.stringify(window.__tb); })()`);
    await w.page.waitForTimeout(2500);
    const after = await ev(w.page, `JSON.stringify({ n: __hh.horde.length, lost: (__hh.info().stats.lost || 0), tanks: (__hh.info().stats.tanks || 0) })`);
    console.log('try', r + 1, 'before', before, 'after', after); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
