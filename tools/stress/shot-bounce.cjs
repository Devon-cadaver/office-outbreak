/* one-off: two even storms run into each other (software drawing): pictures of the spinning-top bounce and its sparks */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('tornado', '', { gpu: process.env.GPU === '1', w: 900, h: 600 }); await w.page.waitForTimeout(9000);
  for (let n = 0; n < 2; n++) {
    await ev(w.page, `(() => { const f = __ta.foes; let r = f.rival; if (!r) r = f.testRival(false); const P = __ta.twObj.position, s = __ta.size; r.s0 = s; r.mass = 0; r.fed = 0; r.cut = 0; r.shown = s; r.stun = 0; r.life = 1e9; r.bumpT = 0; r.g.position.set(P.x + 4.5, 0, P.z + 0.6); r.kv.set(-18, 0, 0); })()`);
    let shot = false; for (let i = 0; i < 40 && !shot; i++) { await w.page.waitForTimeout(40); const b = await ev(w.page, '__ta.foes.rival ? __ta.foes.rival.bumpT : -1'); if (b > 0.18) { shot = true; await w.page.waitForTimeout(60); await w.page.screenshot({ path: 'tools/stress/results/bounce-' + n + '.png' }); } }
    console.log('bounce', n, shot ? 'pictured' : 'no bump seen'); await w.page.waitForTimeout(2500); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
