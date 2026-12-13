/* Dev only: a real Havoc round with the achievement lift on: conversions are counted by the game's own hooks and the round end reaches ach.js */
const { ev } = require('./lib.cjs'); const { launch, BASE } = require('./pw.cjs');
async function open() { const { browser, ctx } = await launch({ gpu: false, w: 800, h: 500 }); const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300))); await page.goto(BASE + 'horde.html?quick&nocoach', { waitUntil: 'load', timeout: 60000 }); return { browser, page, errs }; }
(async () => { const w = await open(); await w.page.waitForTimeout(6000);
  await ev(w.page, '(window.__achT.free(), __hh.start(1), 1)'); await w.page.waitForTimeout(1500);
  const s0 = await ev(w.page, 'window.__achT.state'); await ev(w.page, '(__hh.bot && __hh.bot(true), 1)'); await w.page.waitForTimeout(25000);
  const s1 = await ev(w.page, '({ ...window.__achT.state, bitten: __hh.info().n })');
  let left = -1; for (let i = 0; i < 400; i++) { left = await ev(w.page, "(__hh.kill(), __hh.horde.length)"); if (!left) break; } console.log("left", left, await ev(w.page, "__hh.info().state"));
  await w.page.waitForTimeout(12000); console.log("state", await ev(w.page, "__hh.info().state")); const s2 = await ev(w.page, "({ ...window.__achT.state, end: !document.getElementById('taEnd').classList.contains('hidden') })");
  console.log(JSON.stringify({ s0, s1, s2, errs: w.errs.slice(0, 5) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
