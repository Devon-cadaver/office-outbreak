/* Do the prize page and the score page fit on one screen with no scrolling? (dev only, never in the build)
   Dec 18 2026, Sean: "resize and reformat the See your score, score page, so it all fits on one small page, i do not like scrolling".
   One small software-drawn page per game; the window is resized at each stop rather than the game reopened.
   node tools/stress/endfit.cjs [tornado,kaiju,air,beam,blob,horde] [win|lose] [--shots]
   Stops: the prize page as it opens, the prize page when its game is done (SEE YOUR SCORE showing), the score page. At every stop and
   every size: how far the page would scroll (0 = it fits), and whether any button is cut off or lies outside the window. */
const fs = require('fs'), path = require('path');
const { GAMES, open, ev } = require('./lib.cjs'); const { deadline } = require('./pw.cjs'); deadline(12 * 60000, 'endfit');
const INIT = "try { localStorage.setItem('dc_era', 'future'); localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); } catch (e) {}";
const SIZES = [[390, 844], [360, 640], [320, 568], [844, 390], [640, 360], [568, 320], [800, 500], [1024, 768]];
const args = process.argv.slice(2), shots = args.includes('--shots'), how = args.includes('lose') ? 'lose' : 'win', only = (args.find((a) => !/^--|^win$|^lose$/.test(a)) || Object.keys(GAMES).join(',')).split(',');
const OUTDIR = path.join(__dirname, 'results', 'endfit'); fs.mkdirSync(OUTDIR, { recursive: true });
const FIT = (id) => `(() => { const p = document.getElementById('${id}'); if (!p || !p.getBoundingClientRect().width || getComputedStyle(p).display === 'none') return null; const W = innerWidth, H = innerHeight, cut = [];
  for (const b of p.querySelectorAll('button, table, h1, canvas')) { const r = b.getBoundingClientRect(); if (!r.width || !r.height) continue; if (r.bottom > H + 1 || r.top < -1 || r.right > W + 1 || r.left < -1) cut.push((b.id || b.className || b.tagName).toString().split(' ')[0] + ' ' + Math.round(r.top) + '-' + Math.round(r.bottom)); }
  return { scroll: Math.max(0, p.scrollHeight - p.clientHeight), cut: cut.slice(0, 5) }; })()`;
(async () => { const res = []; let bad = 0;
  for (const g of Object.keys(GAMES)) { if (!only.includes(g)) continue; const H = GAMES[g].hook, STATE = g === 'horde' ? '__hh.info().state' : H + '.state';
    const w = await open(g, '', { gpu: false, w: 800, h: 500, init: INIT }), page = w.page;
    const until = (x, ms = 90000) => page.waitForFunction(x, null, { timeout: ms, polling: 250 }).then(() => true, () => false);
    const stop = async (stage, id) => { for (const [a, b] of SIZES) { await page.setViewportSize({ width: a, height: b }); await page.waitForTimeout(450); const f = await ev(page, FIT(id)); const ok = !!f && f.scroll <= 1 && !f.cut.length; if (!ok) bad++;
        res.push({ game: g, stage, size: a + 'x' + b, ok, ...(f || { missing: true }) }); console.log(JSON.stringify(res[res.length - 1])); if (shots) await page.screenshot({ path: path.join(OUTDIR, g + '-' + stage + '-' + a + 'x' + b + '.png') }); }
      await page.setViewportSize({ width: 800, height: 500 }); await page.waitForTimeout(300); };
    const press = (sel) => ev(page, `(() => { const b = document.querySelector('${sel}'); if (!b || b.disabled || !b.getBoundingClientRect().width) return false; b.click(); return true; })()`);
    try { await until(STATE + " === 'play'"); await page.waitForTimeout(2500); await ev(page, `(${H}.finish('${how}'), 1)`); await until(STATE + " === 'over'", 150000);
      await until("(() => { const p = document.getElementById('taPrize'); return p && p.getBoundingClientRect().width > 0 && getComputedStyle(p).display !== 'none' && !!p.querySelector('button'); })()", 60000); await page.waitForTimeout(1500);
      await stop('prize', 'taPrize');
      /* play the prize game through (the claw's goes), or skip it, until SEE YOUR SCORE is showing */
      for (let i = 0; i < 160; i++) { if (await ev(page, "!!document.querySelector('#taPrize .doneBtn')")) break; if (!(await press('#taPrize .clawBtn'))) await press('#taPrize .skipBtn'); await page.waitForTimeout(900); }
      await page.waitForTimeout(1200); await stop('prizeDone', 'taPrize');
      await press('#taPrize .doneBtn'); await page.waitForTimeout(1500); await stop('score', 'taEnd');
    } catch (e) { console.log(g, 'harness', String(e.message).slice(0, 200)); bad++; }
    if (w.errs.length) { console.log(g, 'errs', JSON.stringify(w.errs.slice(0, 3))); bad++; } await w.browser.close(); }
  console.log('NOT FITTING ' + bad + ' of ' + res.length); process.exit(bad ? 1 : 0);
})();
