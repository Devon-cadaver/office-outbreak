/* Opening cinematics: a close look at one film (dev only). Plays it through the real menu launch in one software-drawn page, stops
   its clock at each moment asked for, takes a picture, and lays them out on one sheet with the times (results/cine/snap-<id>.png).
   node tools/stress/cinesnap.cjs <id> [times, comma separated; default every second] [--w=960 --h=540] [--cols=4] [--name=x]
   --cam=x,y,z,lx,ly,lz[,fov]: look at each moment from a camera of your own instead of the film's (drawn plain, without the film's look) */
const { launch, deadline, BASE } = require('./pw.cjs');
const fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const [id, list] = argv.filter((a) => !a.startsWith('--'));
if (!id) { console.log('usage: node tools/stress/cinesnap.cjs <id> [t1,t2,...]'); process.exit(1); }
const OUT = path.join(__dirname, 'results', 'cine'); fs.mkdirSync(OUT, { recursive: true });
deadline(420000, 'cinesnap');
(async () => {
  const W = +(opt.w || 960), H = +(opt.h || 540);
  const { browser, ctx } = await launch({ fps: 30, w: W, h: H, diag: false });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /cinematic/.test(m.text()))) errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
  await page.goto(BASE + 'menu.html?intro=1&cine=' + id, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__menu && window.__menu.cine && window.__menu.cine.phase === 'ready', null, { timeout: 60000 });
  /* in the page: stop the film's clock the frame it passes the next moment */
  await page.evaluate(() => { window.__snapT = 1e9; window.__hit = false; const loop = () => { const c = window.__menu.cine; if (!c) return; if (!window.__hit && c.t >= window.__snapT) { c.pause(true); window.__hit = true; } requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
  await page.mouse.click(W / 2, H / 2);
  const dur = await page.evaluate(() => 30);
  const times = list ? list.split(',').map(Number) : Array.from({ length: dur }, (_, i) => i + 0.5);
  const shots = [];
  for (const tt of times) {
    const live = await page.evaluate((tt) => { const c = window.__menu.cine; if (!c) return false; window.__hit = false; window.__snapT = tt; c.pause(false); return true; }, tt);
    if (!live) break;
    const ok = await page.waitForFunction(() => window.__hit || !window.__menu.cine, null, { timeout: 120000 }).then(() => true, () => false);
    if (!ok || !(await page.evaluate(() => !!window.__menu.cine))) break;
    if (opt.cam) await page.evaluate((c) => { const k = window.__menu.cine, cam = k.kit.cam; cam.position.set(c[0], c[1], c[2]); cam.up.set(0, 1, 0); cam.lookAt(c[3], c[4], c[5]); cam.fov = c[6] || 40; cam.updateProjectionMatrix(); k.renderer.render(k.scene, cam); }, String(opt.cam).split(',').map(Number));
    await page.waitForTimeout(150);
    const t = await page.evaluate(() => window.__menu.cine.t);
    shots.push({ t, b: await page.screenshot({ type: 'jpeg', quality: 72 }) });
  }
  const cols = +(opt.cols || 4), cw = Math.floor(1600 / cols), chh = Math.round(cw * H / W);
  const sheet = await ctx.newPage(); await sheet.setViewportSize({ width: 1600, height: Math.ceil(shots.length / cols) * (chh + 18) + 30 });
  await sheet.setContent('<body style="margin:0;background:#111;color:#fff;font:12px sans-serif"><div style="padding:6px">' + id + (errs.length ? ' — ' + errs.length + ' errors' : '') + '</div><div style="display:grid;grid-template-columns:repeat(' + cols + ',1fr);gap:2px">' + shots.map((s) => '<div><div style="padding:1px 4px">' + s.t.toFixed(2) + ' s</div><img src="data:image/jpeg;base64,' + s.b.toString('base64') + '" style="width:100%;display:block"></div>').join('') + '</div></body>');
  const file = path.join(OUT, 'snap-' + (opt.name || id) + '.png'); await sheet.screenshot({ path: file, fullPage: true }); await sheet.close();
  console.log(JSON.stringify({ id, shots: shots.length, file, errs }));
  await browser.close(); process.exit(0);
})();
