/* Dev only: a picture of Horde Havoc!'s zombie collections (tools/stress/xlineup.html), software-rendered (no graphics card).
   node tools/stress/shot-xlineup.cjs <out.png> [ids] [extra query, e.g. side=1] [w] [h] */
const { launch, deadline, BASE } = require('./pw.cjs');
(async () => { const [out, ids = '', extra = '', w = 1600, h = 900] = process.argv.slice(2); deadline(120000, 'xlineup');
  const { browser, ctx } = await launch({ w: +w, h: +h, diag: false }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + 'tools/stress/xlineup.html?' + (ids ? 'ids=' + ids + '&' : '') + extra); await p.waitForFunction(() => window.__ready !== undefined || document.title === 'x', null, { timeout: 90000 }).catch(() => {});
  await p.screenshot({ path: out }); console.log(JSON.stringify({ ready: await p.evaluate(() => window.__ready), errs })); await browser.close(); process.exit(0); })();
