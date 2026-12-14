/* Opening cinematics test (dev only): plays cinematics through the real menu launch (menu.html?intro=1&cine=<id>) in one
   software-drawn page at a time, and records what happened: errors, how long it took, where it ended, the frames drawn, and a
   contact sheet of six moments (results/cine/<id>.png).
   node tools/stress/cine.cjs [ids...|all] [--skip=<seconds>] [--mobile]
   --gpu: draw on the graphics card instead of software, for real frame times (still one page at a time, 30 fps)
   --skip: tap to skip at that many seconds into the cinematic, and check the menu comes up with nothing pressed underneath */
const { launch, deadline, BASE } = require('./pw.cjs');
const fs = require('fs'), path = require('path');
const ALL = ['kansas', 'chasers', 'lastflight', 'chow', 'airport', 'outer', 'buffet', 'science', 'monday', 'lawn', 'wall', 'pieces', 'leader', 'cow', 'beneath', 'parking', 'steps', 'king', 'fight'];
const argv = process.argv.slice(2), opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
let ids = argv.filter((a) => !a.startsWith('--')); if (!ids.length || ids[0] === 'all') ids = ALL;
const OUT = path.join(__dirname, 'results', 'cine'); fs.mkdirSync(OUT, { recursive: true });
deadline(ids.length * 240000 + 60000, 'cine');
(async () => {
  const { browser, ctx } = await launch({ fps: 30, w: opt.mobile ? 390 : 800, h: opt.mobile ? 780 : 450, mobile: !!opt.mobile, diag: false, gpu: !!opt.gpu }); /* --gpu: the real graphics card (one page, 30 fps cap) for frame-time numbers */
  const rows = [];
  for (const id of ids) {
    const page = await ctx.newPage(), errs = [], shots = [];
    page.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /cinematic/.test(m.text()))) errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
    const t0 = Date.now(); await page.goto(BASE + 'menu.html?intro=1&cine=' + id, { waitUntil: 'load' });
    let ok = await page.waitForFunction(() => window.__menu && window.__menu.cine && window.__menu.cine.phase === 'ready', null, { timeout: 60000 }).then(() => true, () => false);
    const buildMs = Date.now() - t0; if (!ok) errs.push('never got ready');
    if (ok) shots.push(await page.screenshot({ type: 'jpeg', quality: 70 }));
    let clicked = 0; await page.evaluate(() => { window.__clicks = 0; document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button')) window.__clicks++; }); });
    await page.mouse.click(400, 300); const tPlay = Date.now(); const meta = { frames: 0 };
    const marks = [1.5, 4.5, 7.5, 10.5, 99]; let mi = 0, end = null, skipAt = opt.skip ? +opt.skip : null;
    while (Date.now() - tPlay < 200000) {
      const s = await page.evaluate(() => { const c = window.__menu.cine; return c ? { ph: c.phase, t: c.t, st: c.stats && { ...c.stats }, logo: !!document.querySelector('#cine .logo[class*=" "]') } : { ph: 'gone', ready: document.body.classList.contains('ready') }; }).catch(() => ({ ph: 'gone' }));
      if (s.st) meta.st = s.st; if (s.ph === 'done' || s.ph === 'gone') { end = s; break; }
      if (skipAt != null && s.t >= skipAt) { await page.mouse.click(400, 300); skipAt = null; continue; }
      if (s.ph === 'logo' && marks[mi] === 99) { await page.waitForTimeout(900); shots.push(await page.screenshot({ type: 'jpeg', quality: 70 })); mi++; }
      else if (mi < marks.length && s.t >= marks[mi]) { shots.push(await page.screenshot({ type: 'jpeg', quality: 70 })); mi++; }
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(800);
    const after = await page.evaluate(() => ({ ready: document.body.classList.contains('ready'), cineEl: !!document.getElementById('cine'), clicks: window.__clicks, quick: !document.getElementById('quickBox') || document.getElementById('quickBox').classList.contains('hidden'), saved: JSON.parse(localStorage.getItem('oo_cine') || '{}'), scene: !!(window.__menu && window.__menu.scene) }));
    shots.push(await page.screenshot({ type: 'jpeg', quality: 70 })); clicked = after.clicks;
    const wall = (Date.now() - tPlay) / 1000;
    /* the contact sheet */
    const imgs = shots.map((b) => 'data:image/jpeg;base64,' + b.toString('base64'));
    const sheet = await ctx.newPage(); await sheet.setViewportSize({ width: 1200, height: Math.ceil(imgs.length / 4) * (opt.mobile ? 520 : 170) + 30 });
    await sheet.setContent('<body style="margin:0;background:#111;color:#fff;font:12px sans-serif"><div style="padding:6px">' + id + '</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:2px">' + imgs.map((s) => '<img src="' + s + '" style="width:100%">').join('') + '</div></body>');
    await sheet.screenshot({ path: path.join(OUT, id + (opt.mobile ? '-m' : '') + (opt.skip ? '-skip' : '') + '.png'), fullPage: true }); await sheet.close();
    const row = { id, buildMs, wall: +wall.toFixed(1), end: end && end.ph, menuReady: after.ready, cineGone: !after.cineEl, menuScene: after.scene, buttonsPressed: clicked, watched: !!(after.saved.watched || {})[id], seen: (after.saved.seen || {})[id] || 0, stats: meta.st, errs };
    rows.push(row); console.log(JSON.stringify(row)); await page.close();
  }
  fs.writeFileSync(path.join(OUT, 'last.json'), JSON.stringify(rows, null, 1)); await browser.close(); process.exit(0);
})();
