/* The main menu at phone and tablet sizes (dev only, never in the build): pictures and what is on the first screen.
   node tools/stress/menushot.cjs [name] [--open=settings|next|a selector]   one software-drawn page at a time; results in tools/stress/results/menu */
const fs = require('fs'), path = require('path'); const { launch, deadline, BASE } = require('./pw.cjs');
const OUT = path.join(__dirname, 'results', 'menu'); fs.mkdirSync(OUT, { recursive: true }); deadline(10 * 60000, 'menushot');
const args = process.argv.slice(2), name = args.find((a) => !a.startsWith('--')) || 'menu', openArg = (args.find((a) => a.startsWith('--open=')) || '').slice(7);
const SIZES = [['phone', 390, 844], ['wide', 844, 390], ['small', 360, 640], ['tablet', 820, 1180]];
(async () => { const out = [];
  for (const [label, w, h] of SIZES) { const { browser, ctx } = await launch({ fps: 30, w, h, diag: false, mobile: label !== 'tablet' });
    await ctx.addInitScript(() => { try { localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); } catch (e) { /* none */ } });
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 160)));
    await page.goto(BASE + 'menu.html'); await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 }); await page.waitForTimeout(1500);
    if (openArg) { await page.evaluate((k) => { const b = document.querySelector(k === 'settings' ? '#setBtn' : k === 'next' ? '#stopNext' : k); if (b) b.click(); }, openArg); await page.waitForTimeout(600); }
    const info = await page.evaluate(() => { const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.1; };
      const btns = [...document.querySelectorAll('button, [role=button]')].filter(vis).map((b) => { const r = b.getBoundingClientRect(); return { t: (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 34), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), off: r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 }; });
      /* buttons that overlap one another (by more than a few pixels) */ const over = []; for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) { const a = btns[i], b = btns[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (ox > 4 && oy > 4) over.push(a.t + ' / ' + b.t); }
      return { n: btns.length, off: btns.filter((b) => b.off).map((b) => b.t), small: btns.filter((b) => Math.min(b.w, b.h) < 30).map((b) => b.t + ' ' + b.w + 'x' + b.h), over, scroll: document.scrollingElement.scrollHeight > innerHeight + 2, btns }; });
    const file = path.join(OUT, name + '-' + label + '.png'); await page.screenshot({ path: file });
    out.push({ size: label, w, h, buttons: info.n, offScreen: info.off, small: info.small, overlapping: info.over, errs }); console.log(JSON.stringify(out[out.length - 1]));
    fs.writeFileSync(path.join(OUT, name + '-' + label + '.json'), JSON.stringify(info.btns, null, 0)); await browser.close(); }
  process.exit(0); })();
