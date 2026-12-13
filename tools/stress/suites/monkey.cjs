/* Randomised play from a seed: keys held and released (one or several at once), drags and taps on the playfield, and
   presses on any visible button that keeps you in the game (pause, resume, restart, zoom, skin swaps in the pause menu,
   sound and graphics toggles, play again / next level), with short and long waits between. Every action is logged; on a page
   error, a freeze or leaving the game page, the seed, the action number and the last 40 actions are saved to replay it:
   node tools/stress/run.cjs monkey '{"games":["horde"],"seed":123,"actions":400}' */
const { open, save, ev, watchdog, rng } = require('../lib.cjs');
const KEYS = ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Shift', 'q', 'e', 'f', 'r', 'Escape', 'p', '1', '2', '3', 'Enter'];
const BUTTONS = `(() => { const out = []; for (const b of document.querySelectorAll('button, .btn, [role=button]')) { const r = b.getBoundingClientRect(), cs = getComputedStyle(b); if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none' || b.disabled) continue;
  const t = (b.textContent || '').trim(); if (/menu|quit|home|shop|store|exit|back to|main|download|share|full ?screen/i.test(t) || b.closest('a')) continue; out.push({ id: b.id || '', t: t.slice(0, 24), x: r.x + r.width / 2, y: r.y + r.height / 2 }); } return out; })()`;
module.exports = async function monkey({ games = ['horde', 'air', 'beam', 'blob', 'tornado', 'kaiju'], seed = 20261213, actions = 1500 } = {}) { const res = {};
  for (const g of games) { const R = rng(seed + g.length * 7919), log = [], fails = []; let w = await open(g, '', { gpu: true, w: 800, h: 500 }), fr = [], wd = watchdog(w, { onFreeze: (i) => fr.push(i) }); const held = new Set(); let errSeen = 0, reopen = 0;
    const fail = (why) => { fails.push({ why, seed, game: g, at: log.length, last: log.slice(-40) }); console.log('FAIL', g, why, 'seed', seed, 'action', log.length); };
    try { await w.page.waitForTimeout(8000);
      for (let i = 0; i < actions; i++) { const r = R(); let a;
        if (r < 0.3) { const k = KEYS[(R() * KEYS.length) | 0]; if (held.has(k)) { a = ['up', k]; held.delete(k); await w.page.keyboard.up(k); } else { a = ['down', k]; held.add(k); await w.page.keyboard.down(k); } }
        else if (r < 0.55) { const x0 = 80 + R() * 640, y0 = 80 + R() * 340, x1 = 80 + R() * 640, y1 = 80 + R() * 340, n = 2 + ((R() * 6) | 0); a = ['drag', x0 | 0, y0 | 0, x1 | 0, y1 | 0, n]; await w.page.mouse.move(x0, y0); await w.page.mouse.down(); await w.page.mouse.move(x1, y1, { steps: n }); if (R() < 0.8) await w.page.mouse.up(); }
        else if (r < 0.7) { const x = 40 + R() * 720, y = 40 + R() * 420; a = ['tap', x | 0, y | 0]; const way = await ev(w.page, `(() => { const b = document.elementFromPoint(${x}, ${y}); const k = b && b.closest('button, a'); return k ? (k.textContent || '').trim().slice(0, 24) : ''; })()`); /* a random tap that would land on a way out (MAIN MENU, the shop) is skipped like the buttons are */ if (/menu|quit|home|shop|store|exit|back to|main|download|share|full ?screen/i.test(way)) a = ['tap skipped', way]; else await w.page.mouse.click(x, y); }
        else if (r < 0.85) { const bs = await ev(w.page, BUTTONS); if (bs.length) { const b = bs[(R() * bs.length) | 0]; a = ['button', b.id || b.t]; const top = await ev(w.page, `(() => { const e = document.elementFromPoint(${b.x}, ${b.y}); const k = e && e.closest('button, a, [role=button]'); return k ? (k.id || (k.textContent || '').trim().slice(0, 24)) : (e ? e.tagName + '#' + e.id + '.' + e.className : ''); })()`); /* what the click would really land on: a button can sit under another screen */ if (top !== (b.id || b.t)) a.push('under: ' + top); if (/menu|quit|home|shop|store|exit|back to|main|download|share|full ?screen/i.test(top)) a[0] = 'button skipped'; else await w.page.mouse.click(b.x, b.y); } else a = ['button', 'none'] }
        else if (r < 0.9) { for (const k of held) await w.page.keyboard.up(k); held.clear(); await w.page.mouse.up(); a = ['release all']; }
        else { const ms = R() < 0.8 ? 100 + R() * 600 : 1500 + R() * 3000; a = ['wait', ms | 0]; await w.page.waitForTimeout(ms); }
        log.push(a); await ev(w.page, `__diag.mark(${JSON.stringify(JSON.stringify(a))})`).catch(() => {}); await w.page.waitForTimeout(30 + R() * 120);
        if (w.errs.length > errSeen) { for (const e of w.errs.slice(errSeen)) fail('page error: ' + e.slice(0, 300)); errSeen = w.errs.length; }
        if (fr.length) { fail('freeze ' + JSON.stringify(fr.splice(0))); }
        if (!w.page.url().includes(w.G.url.split('?')[0])) { fail('left the game: ' + w.page.url()); reopen++; wd.stop(); await w.browser.close(); w = await open(g, '', { gpu: true, w: 800, h: 500 }); wd = watchdog(w, { onFreeze: (x) => fr.push(x) }); errSeen = 0; await w.page.waitForTimeout(8000); }
        if (i % 250 === 249) { const s = await ev(w.page, '({ f: __diag.frames(8000), r: __diag.res() })'); console.log(g, 'action', i + 1, 'cost med', s.f && s.f.cost.med, 'max', s.f && s.f.cost.max, 'heap', s.r.heapMB, 'listeners', s.r.listeners, 'timers', s.r.timers, 'loops', s.r.loopsMax, 'dup', s.r.dupLoop, 'fails', fails.length); } }
      res[g] = { seed, actions: log.length, fails, reopen, diagErr: await ev(w.page, '__diag.errors.slice(0, 10)').catch(() => null), res: await ev(w.page, '__diag.res()').catch(() => null) };
      console.log(g, 'DONE actions', log.length, 'fails', fails.length, 'left game', reopen); }
    catch (e) { fail('harness: ' + e.message); res[g] = { seed, actions: log.length, fails }; }
    finally { wd.stop(); await w.browser.close().catch(() => {}); } }
  return save('monkey', res); };
