/* one-off checks (dev only), Horde Havoc!: the bowling and circus power-ups, the headstone where you tap, pinch zoom, the level clock and the
   horde's moans. Software drawing, one page. node tools/stress/shot-hhpow.cjs */
const { open, ev } = require('./lib.cjs');
const R = 'tools/stress/results/';
(async () => { const w = await open('horde', '', { gpu: false, w: 1200, h: 750, init: "localStorage.setItem('hh_zoom', '0.4');" }); await w.page.waitForTimeout(6000);
  await w.page.mouse.click(600, 375); await ev(w.page, `(__hh.start(1), __hh.pop(14), 1)`); await w.page.waitForTimeout(2500);
  console.log('clock', JSON.stringify(await ev(w.page, `__hh.info().t`)));
  for (const k of ['bowl', 'circus']) { await ev(w.page, `(__hh.pow('${k}'), 1)`); for (let i = 0; i < 3; i++) { await w.page.waitForTimeout(450); await w.page.screenshot({ path: R + 'pow-' + k + '-' + i + '.png' }); }
    console.log(k, await ev(w.page, `(() => { let lo = 9, hi = -9; for (const Z of __hh.horde) { const m = Z.g.userData.mesh; m.updateMatrixWorld(true); const b = new (Z.g.position.constructor)(); m.getWorldPosition(b); lo = Math.min(lo, b.y); hi = Math.max(hi, b.y); } return 'mesh origin y ' + lo.toFixed(2) + '..' + hi.toFixed(2); })()`)); await w.page.waitForTimeout(9500); }
  /* the headstone */
  await ev(w.page, `(() => { const L = __hh.leader.g.position; __hh.go(L.x + 3, L.z + 3); return 1; })()`); for (const t of [120, 450]) { await w.page.waitForTimeout(t); await w.page.screenshot({ path: R + 'stone-' + t + '.png' }); }
  await w.page.waitForTimeout(6000); await w.page.screenshot({ path: R + 'stone-after.png' });
  /* pinch: two touch pointers moving apart */
  const z0 = await ev(w.page, `localStorage.getItem('hh_zoom')`);
  await ev(w.page, `(() => { const c = document.querySelector('canvas'), f = (type, id, x, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: id === 1 }));
    f('pointerdown', 1, 560, 375); f('pointerdown', 2, 640, 375); for (let i = 1; i <= 10; i++) { f('pointermove', 1, 560 - i * 8, 375); f('pointermove', 2, 640 + i * 8, 375); } f('pointerup', 1, 480, 375); f('pointerup', 2, 720, 375); return 1; })()`);
  console.log('pinch zoom', z0, '->', await ev(w.page, `localStorage.getItem('hh_zoom')`));
  await w.page.waitForTimeout(3000);
  console.log('sound', await ev(w.page, `JSON.stringify({ ctx: __sfx.ctx() && __sfx.ctx().state, horde: __sfx.hordeNow(), ready: __sfx.ready().length, wants: __sfx.wants() })`));
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
