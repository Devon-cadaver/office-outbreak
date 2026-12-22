/* How long does a round last? (dev only, software drawing, one small page, turbo clock: tools/stress/turbo.cjs)
   A robot plays a town of one game from the start, as a brand-new player on NORMAL (a fresh profile: the first era), and we note
   when the town's goals are met (the moment NEXT LEVEL is offered), or how the round was lost.
     node tools/stress/looptime.cjs <tornado|kaiju|air|beam|blob|horde> <levels e.g. 1-3> [style=good|casual|careless] [runs=2] [era=present]
   Styles:  good      goes straight for the nearest thing worth having (a practised player)
            casual    the same, but picks among the nearest few, changes its mind late and dawdles (a first-time player)
            careless  wanders the town at random, never aiming for a goal
   Each game's robot is in tools/stress/loopbots.cjs. */
const { open } = require('./turbo.cjs'); const BOTS = require('./loopbots.cjs');
const game = process.argv[2] || 'tornado', lvA = (process.argv[3] || '1').split('-').map(Number), rest = process.argv.slice(4);
const arg = (k, d) => { const a = rest.find((x) => x.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d; };
const style = arg('style', 'good'), runs = +arg('runs', 2), era = arg('era', ''), extra = arg('q', ''), verbose = rest.includes('v');
const B = BOTS[game]; if (!B) { console.error('no robot for ' + game); process.exit(2); }
const kill = setTimeout(() => { console.error('TIMEOUT looptime'); process.exit(3); }, 9 * 60000);
const INIT = "try { localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); " + (era ? "localStorage.setItem('dc_era', '" + era + "'); " : '') + '} catch (e) {}';
(async () => { const out = [];
  for (let lv = lvA[0]; lv <= (lvA[1] || lvA[0]); lv++) for (let r = 0, again = 0; r < runs; r++) { const t0 = Date.now(); const w = await open(B.url(lv) + (extra ? '&' + extra : ''), { init: INIT }); let res;
    try { if (!(await w.until(B.ready, 90000))) throw new Error('did not start: ' + w.errs.slice(0, 2).join(' | '));
      await w.ev(`(${B.setup || '() => 0'})(${JSON.stringify(style)}, ${lv}, ${r})`); const limit = B.limit(lv); let s = null;
      for (let t = 0; t < limit; t += 1) { await w.run(1, 1); s = await w.ev(`(${B.tick})(${JSON.stringify(style)}, ${lv})`); if (verbose && t % 15 === 0) console.log('  ', JSON.stringify(s)); if (s.done) break; }
      res = { game, level: lv, style, run: r + 1, ...s, errs: w.errs.length + (await w.ev('__turbo.errs.length')), wall: Math.round((Date.now() - t0) / 1000) }; if (res.errs) res.err0 = w.errs[0] || (await w.ev('__turbo.errs[0]'));
    } catch (e) { res = { game, level: lv, style, run: r + 1, fail: String(e.message).slice(0, 300) }; }
    if (res.fail && /context was destroyed|navigation|Target closed/i.test(res.fail) && again < 3) { again++; r--; console.log('  (the page reloaded under the run: a file in src changed. Run again)'); await w.close(); await new Promise((r2) => setTimeout(r2, 4000)); continue; } /* (another session saved a file: Vite reloads the page) */
    delete res.done; console.log(JSON.stringify(res)); out.push(res); await w.close(); await new Promise((r2) => setTimeout(r2, 1500)); }
  clearTimeout(kill); })().catch((e) => { console.error(e); process.exit(1); });
