/* The new designed towns in Tornado Time!, Kaiju and Zombie Air Raid (dev only, software drawing, one small page, short).
   node tools/stress/newtownA.cjs <tornado|kaiju|air> levels <from>-<to> [old] [era=past|future]
     each level in turn (the page opened with ?level=n): played ~7 s, frame cost + draw calls + town counts, a start picture
     tools/stress/results/newtown-<game>-L<n>[-old][-era].png
   node tools/stress/newtownA.cjs <game> water <level> [size] [cx,cy] [tag=x]
     the player put on the bank of the water nearest the middle (or cell cx,cy) and sent across it; pictures newtown-<game>-water-<tag>-<i>.png */
const { GAMES, open, ev } = require('./lib.cjs'); const { deadline, BASE } = require('./pw.cjs'); const path = require('path');
const game = process.argv[2] || 'tornado', mode = process.argv[3] || 'levels', args = process.argv.slice(4); deadline(170000, 'newtownA');
const H = GAMES[game].hook, old = args.includes('old'), era = (args.find((a) => a.startsWith('era=')) || '').slice(4), tagA = (args.find((a) => a.startsWith('tag=')) || '').slice(4);
const INIT = "try { localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); " + (era ? "localStorage.setItem('dc_era', '" + era + "'); " : '') + "} catch (e) {}";
const OUT = (n) => path.join(__dirname, 'results', 'newtown-' + game + '-' + n + '.png');
const lv = (n) => GAMES[game].url.replace(/([?&])level=\d+/, '$1') + '&level=' + n + (old ? '&town=old' : '');
(async () => { const w = await open(game, '&level=1' + (old ? '&town=old' : ''), { gpu: false, w: 960, h: 600, init: INIT }), page = w.page; let code = 0;
  const until = (x, ms = 60000) => page.waitForFunction(x, null, { timeout: ms, polling: 250 }).then(() => true, () => false);
  const go = async (n) => { if (n !== 1 || GAMES[game].url.includes('level=')) await page.goto(BASE + lv(n), { waitUntil: 'load', timeout: 60000 }); const ok = await until(`window.${H} && ${H}.town && ${H}.state === 'play'`, 60000); if (!ok) throw new Error('level ' + n + ' did not start'); await ev(page, 'window.__ntMark = 1'); };
const reloaded = async () => !(await ev(page, '!!window.__ntMark').catch(() => false)); /* (the dev server reloads the page when another helper saves a file) */
  try {
    if (mode === 'levels') { const [a, b] = (args[0] || '1-6').split('-').map(Number);
      for (let n = a; n <= (b || a); n++) { const t0 = Date.now(); await go(n); const built = Date.now() - t0; await page.waitForTimeout(2500);
        await page.waitForTimeout(7000); const fr = await ev(page, '(() => { try { return __diag.frames(7000); } catch (e) { return null; } })()'); const town = await ev(page, `${H}.town`); const gi = await ev(page, `${H}.info ? { calls: ${H}.info.calls, tris: ${H}.info.triangles } : null`);
        await page.screenshot({ path: OUT('L' + n + (old ? '-old' : '') + (era ? '-' + era : '')) });
        console.log(JSON.stringify({ game, level: n, old, era, loadMs: built, town, cost: fr && fr.cost, fps: fr && fr.fps, calls: gi ? gi.calls : fr && fr.calls, tris: gi ? gi.tris : fr && fr.tris, errs: w.errs.length, reloaded: await reloaded() })); if (w.errs.length) { console.log('ERR', w.errs.slice(0, 3).join(' | ')); w.errs.length = 0; code = 1; } } }
    else if (mode === 'bot') { const n = +(args[0] || 1), secs = Math.min(115, +(args[1] || 100)); await go(n); await page.waitForTimeout(500);
      /* a greedy autopilot through the test hooks: the nearest big target it is big enough for while targets are still needed, else the nearest building it can wreck */
      const R = await ev(page, `new Promise((done) => { const H = window.${H}, log = []; let goalT = null; const t0 = performance.now();
        const iv = setInterval(() => { const B = H.bot; if (!B || B.state !== 'play') { clearInterval(iv); done({ log, goalT, end: B && B.state }); return; }
          if (goalT === null && B.pct >= B.goal && B.got >= B.need) goalT = +B.t.toFixed(1);
          let best = null, bd = 1e9; const near = (x, z) => Math.hypot(x - B.x, z - B.z);
          if (B.got < B.need) for (const p of B.pois) if (p.ok) { const d = near(p.x, p.z); if (d < bd) { bd = d; best = p; } }
          if (!best) for (const x of H.buildings) { if (x.done || x.h > B.canH) continue; const d = near(x.pos.x, x.pos.z); if (d < bd) { bd = d; best = x.pos; } }
          if (best) H.goTo(best.x, best.z);
          if (!log.length || B.t - log[log.length - 1].t >= 10) log.push({ t: +B.t.toFixed(0), pct: B.pct, got: B.got, size: +B.size.toFixed(2), left: +B.tLeft.toFixed(0) });
          if (performance.now() - t0 > ${secs * 1000}) { clearInterval(iv); done({ log, goalT, end: B.state }); } }, 300); })`, (secs + 20) * 1000);
      const B = await ev(page, H + '.bot'); console.log(JSON.stringify({ game, level: n, goalT: R.goalT, final: { pct: B.pct, goal: B.goal, got: B.got, need: B.need, tLeft: +B.tLeft.toFixed(0), t: +B.t.toFixed(0) }, log: R.log, errs: w.errs.length, reloaded: await reloaded() }));
      await page.screenshot({ path: OUT('bot-L' + n + (old ? '-old' : '')) }); if (w.errs.length) { console.log('ERR', w.errs.slice(0, 3).join(' | ')); code = 1; } }
    else if (mode === 'water') { const n = +(args[0] || 1), size = +(args[1] || 1.5), at = args[2] && args[2].includes(',') ? args[2] : '', tag = tagA || ('L' + n);
      await go(n); await page.waitForTimeout(1500);
      const spot = await ev(page, `(() => { const m = ${H}.maze, C = m.length, toW = (x, y) => [(x - (C - 1) / 2) * 3, (y - (C - 1) / 2) * 3]; if (!m.isWater) return null; let best = null, bd = 1e9; const want = ${JSON.stringify(at)};
        for (let y = 1; y < C - 1; y++) for (let x = 1; x < C - 1; x++) { if (!m.isWater(x, y) || m.kindAt(x, y) !== 6) continue; let sea = 0; if (${args.includes('sea')}) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (m.isWater(x + i, y + j)) sea++; const d = want ? Math.abs(x - +want.split(',')[0]) + Math.abs(y - +want.split(',')[1]) : sea ? -sea + Math.hypot(x - (C - 1) / 2, y - (C - 1) / 2) * 0.01 : Math.hypot(x - (C - 1) / 2, y - (C - 1) / 2); if (d < bd) { bd = d; best = [x, y]; } }
        if (!best) return null; const [x, y] = best; let dx = 0, dy = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let k = 1; while (m.isWater(x + a * k, y + b * k)) k++; if ((!dx && !dy) || k < Math.abs(dx + dy)) { dx = a * k; dy = b * k; } } /* (the narrowest way across) */
        const w0 = toW(x - Math.sign(dx) * 2, y - Math.sign(dy) * 2), w1 = toW(x + dx + Math.sign(dx), y + dy + Math.sign(dy)); return { cell: best, from: w0, to: w1 }; })()`);
      if (!spot) throw new Error('no water in this town');
      await ev(page, `(${H}.setSize ? ${H}.setSize(${size}) : (${H}.size = ${size}), 1)`);
      const still = args.includes('still'), cw = [(spot.cell[0] - (await ev(page, H + '.maze.length') - 1) / 2) * 3, 0]; cw[1] = (spot.cell[1] - (await ev(page, H + '.maze.length') - 1) / 2) * 3; if (still) await ev(page, `(${H}.place(${cw[0]}, ${cw[1]}), 1)`); else await ev(page, `(${H}.place(${spot.from[0]}, ${spot.from[1]}, ${spot.to[0]}, ${spot.to[1]}), 1)`); if (still) await page.waitForTimeout(2500); console.log(JSON.stringify({ spot }));
      for (let i = 0; i < 4; i++) { await page.waitForTimeout(i ? 1400 : 1800); await page.screenshot({ path: OUT('water-' + tag + '-' + i) }); }
      const fr = await ev(page, '(() => { try { return __diag.frames(5000); } catch (e) { return null; } })()'); console.log(JSON.stringify({ cost: fr && fr.cost, errs: w.errs.length, reloaded: await reloaded() })); if (w.errs.length) { console.log('ERR', w.errs.slice(0, 3).join(' | ')); code = 1; } }
  } catch (e) { console.log('FAIL', e.message, w.errs.slice(0, 3).join(' | ')); code = 1; } finally { await w.browser.close(); } process.exit(code); })();
