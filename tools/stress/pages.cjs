/* Every page of the game opens without an error (dev only, never in the build). One small software-drawn page at a time, each in a fresh
   throwaway profile (set to the Future, films off).   node tools/stress/pages.cjs [text to match in the address]
   For each address: page errors, console errors, and files the page asked for that did not arrive (missing or failed). */
const { launch, deadline, BASE } = require('./pw.cjs'); deadline(25 * 60000, 'pages');
const GAMES = ['tornado', 'kaiju', 'airraid', 'beamup', 'blob', 'horde'];
const URLS = ['index.html', 'menu.html', 'store.html', 'store.html?from=horde', 'store.html?from=tornado', 'editor.html', 'zombieville.html', 'deadcity.html', 'deadcity.html?drive',
  ...GAMES.map((g) => g + '.html'), /* each game's own start screen */
  ...GAMES.flatMap((g) => [g + '.html?endless=1', g + '.html?streak=1', g + '.html?daily=1'])];
const INIT = "try { localStorage.setItem('dc_era', 'future'); localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 4 })); } catch (e) {}";
(async () => { const only = process.argv[2], res = [];
  for (const u of URLS) { if (only && !u.includes(only)) continue; const { browser, ctx } = await launch({ fps: 30, w: 800, h: 500, diag: false, init: INIT });
    const page = await ctx.newPage(), errs = [], lost = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 220)));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon|vibrate/.test(m.text())) errs.push('console: ' + m.text().slice(0, 220)); });
    page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) lost.push(r.status() + ' ' + r.url().replace(BASE, '')); });
    page.on('requestfailed', (r) => { if (!/favicon/.test(r.url()) && !/ERR_ABORTED/.test((r.failure() || {}).errorText || '')) lost.push('failed ' + r.url().replace(BASE, '')); });
    const out = { url: u }; try { await page.goto(BASE + u, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(8000); out.at = page.url().replace(BASE, ''); out.title = (await page.title()).slice(0, 40); out.canvas = await page.evaluate(() => document.querySelectorAll('canvas').length); }
    catch (e) { out.harness = String(e.message).slice(0, 200); }
    out.errs = errs.slice(0, 4); out.lost = lost.slice(0, 4); out.pass = !errs.length && !lost.length && !out.harness; res.push(out); console.log(JSON.stringify(out)); await browser.close(); }
  console.log('PASS ' + res.filter((r) => r.pass).length + ' / ' + res.length); process.exit(res.every((r) => r.pass) ? 0 : 1);
})();
