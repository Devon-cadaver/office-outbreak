/* Dev only (software drawing, one page): do the feet slide? For zombies and townsfolk in a game, over about a second of game time:
   how far each really moved, against how far its legs' steps would carry it (step length from hip height and how far the legs swing).
   slip 1 = feet planted; 2 = the body goes twice as far as its steps (skating). node tools/stress/footslip.cjs [page] */
const { open, ev } = require('./lib.cjs');
const SNAP = `(() => { const sc = __hh.horde[0].g.parent, out = []; const add = (g, kind) => { const u = g.userData; if (!u || !u.legL || u.far) return; const wp = g.position, hip = u.legL.getWorldPosition(new (wp.constructor)()).y - g.getWorldPosition(new (wp.constructor)()).y;
  out.push({ id: g.id, kind, x: wp.x, z: wp.z, ph: u.phase, hip, amp: Math.abs(u.legL.rotation.x) }); };
  for (const Z of __hh.horde) add(Z.g, 'zombie'); for (const c of sc.children) if (c.userData && c.userData.mode && c.userData.legL) add(c, 'person'); return out; })()`;
(async () => { const w = await open(process.argv[2] || 'horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(7000);
  await ev(w.page, '(__hh.start(2), 1)'); await w.page.waitForTimeout(2500); await ev(w.page, '(__hh.pop(60), 1)');
  const res = { zombie: [], person: [] };
  for (let r = 0; r < 8; r++) { await ev(w.page, `__hh.go(${(Math.random() - 0.5) * 20}, ${(Math.random() - 0.5) * 20})`).catch(() => 0); await w.page.waitForTimeout(1500);
    const t0 = await ev(w.page, '__hh.info().played'), a = await ev(w.page, SNAP), amps = {}; for (let k = 0; k < 6; k++) { await w.page.waitForTimeout(150); for (const s of await ev(w.page, SNAP)) amps[s.id] = Math.max(amps[s.id] || 0, s.amp); }
    await w.page.waitForTimeout(200); const b = await ev(w.page, SNAP); const m = new Map(b.map((s) => [s.id, s]));
    for (const s of a) { const e = m.get(s.id); if (!e) continue; const d = Math.hypot(e.x - s.x, e.z - s.z), dph = e.ph - s.ph, amp = amps[s.id] || 0; if (d < 0.3 || dph <= 0 || amp < 0.05) continue; const steps = dph / (2 * Math.PI) * 4 * s.hip * Math.sin(amp); res[s.kind].push(d / steps); } }
  for (const k of ['zombie', 'person']) { const v = res[k].sort((p, q) => p - q); if (!v.length) { console.log(k, 'none moving'); continue; } console.log(k, 'n', v.length, 'slip median', v[v.length >> 1].toFixed(2), 'p25', v[(v.length * 0.25) | 0].toFixed(2), 'p90', v[(v.length * 0.9) | 0].toFixed(2)); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
