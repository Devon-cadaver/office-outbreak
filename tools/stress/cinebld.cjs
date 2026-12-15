/* Opening cinematics (dev only): list a film's town buildings (x, z, height) inside a box, to keep cameras out of them.
   node tools/stress/cinebld.cjs <id> x0,x1,z0,z1 */
const { launch, deadline, BASE } = require('./pw.cjs');
const [id, box] = process.argv.slice(2); deadline(120000, 'cinebld');
(async () => { const { browser, ctx } = await launch({ fps: 30, w: 640, h: 360, diag: false }); const page = await ctx.newPage();
  await page.goto(BASE + 'menu.html?intro=1&cine=' + id, { waitUntil: 'load' }); await page.waitForFunction(() => window.__menu && window.__menu.cine && window.__menu.cine.phase === 'ready', null, { timeout: 60000 });
  const r = await page.evaluate((b) => { const c = window.__menu.cine.kit.city; if (!c) return null; const all = c.blds.map((x) => [+x.pos.x.toFixed(1), +x.pos.z.toFixed(1), +x.h.toFixed(1), x.done ? 1 : 0]); return { n: all.length, max: Math.max(...all.map((a) => a[2])), inBox: all.filter((a) => a[0] >= b[0] && a[0] <= b[1] && a[1] >= b[2] && a[1] <= b[3]) }; }, (box || '-99,99,-99,99').split(',').map(Number));
  console.log(JSON.stringify(r)); await browser.close(); process.exit(0); })();
