/* Dev only: checks Havoc's collection personality layer (src/hordeX/fx.js) in a real round (software drawing, one page).
   node tools/stress/xfxprobe.cjs '<json ids>' [out prefix]
   Reports: zombies with a personality, ones drawn close with an offset on, a forced horde moment, conversion effects and errors. */
const { open, ev } = require('./lib.cjs');
(async () => { const set = JSON.parse(process.argv[2] || '["astro","reaper","disco","duck"]'), out = process.argv[3];
  const owned = set.map((k) => 'horde:' + k), eq = { hhAll: 'pick', horde: owned };
  const init = `if (!sessionStorage.getItem('b')) { sessionStorage.setItem('b', 1); localStorage.setItem('oo_skins_owned', ${JSON.stringify(JSON.stringify(owned))}); localStorage.setItem('oo_skins_equip', ${JSON.stringify(JSON.stringify(eq))}); localStorage.setItem('hh_zoom', '1'); }`;
  const w = await open('horde', '', { gpu: false, w: 960, h: 600, init }); await w.page.waitForTimeout(8000);
  await ev(w.page, '(__hh.start(1), 1)'); await w.page.waitForTimeout(3000); await ev(w.page, '__hh.pop(24)', 90000); await ev(w.page, '(__hh.zoom(0.3), 1)'); await w.page.waitForTimeout(5000);
  const st = () => ev(w.page, `(() => { const H = __hh.horde; let pers = 0, near = 0, off = 0; const looks = {}; for (const Z of H) { if (Z.xa) pers++; const u = Z.g.userData; if (!u.far) { near++; if (Z.xm) off++; } looks[Z.look] = 1; } return { horde: H.length, pers, near, withOffset: off, looks: Object.keys(looks), fxCount: __hh.T ? 0 : 0 }; })()`);
  const a = await st();
  await ev(w.page, '(__hh.xfx.poke(), 1)'); await w.page.waitForTimeout(400); const e1 = await ev(w.page, 'JSON.stringify(__hh.xfx.event)');
  if (out) await w.page.screenshot({ path: out + '-ev.png' });
  /* turning effects: call the layer directly where each zombie stands (as turn() does), counting particles before and after */
  const c = await ev(w.page, `(() => { const H = __hh.horde.slice(0, 12); let ran = 0; for (const Z of H) if (Z.look) { __hh.xfx.conv(Z.look, Z.g.position); ran++; } return ran; })()`);
  await w.page.waitForTimeout(150); if (out) await w.page.screenshot({ path: out + '-conv.png' });
  await w.page.waitForTimeout(3000); const b = await st();
  console.log(JSON.stringify({ before: a, event: e1, convCalls: c, after: b, errs: w.errs.slice(0, 8) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
