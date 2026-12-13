/* Dev only: pictures of the camera settings screen from a pause menu, and the main menu's button. Software drawing, one page at a time. */
const path = require('path');
const { open, ev } = require('./lib.cjs'); const { launch } = require('./pw.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 800, h: 560 }); await w.page.waitForTimeout(8000);
  await ev(w.page, "(document.getElementById('taPause') || document.querySelector('[id*=Pause]')).click(), 1").catch(() => {}); await w.page.waitForTimeout(800);
  await w.page.screenshot({ path: path.join(__dirname, 'results', 'cfx-pause.png') });
  await w.page.click('.camBtn'); await w.page.waitForTimeout(800); await w.page.screenshot({ path: path.join(__dirname, 'results', 'cfx-panel.png') });
  await w.page.evaluate(() => { document.querySelector('.cfx .box').scrollTop = 520; }); await w.page.waitForTimeout(300); await w.page.screenshot({ path: path.join(__dirname, 'results', 'cfx-panel2.png') });
  console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close();
  const b = await launch({ gpu: false, w: 800, h: 560 }); const p = await b.ctx.newPage(); await p.goto('http://127.0.0.1:5173/menu.html'); await p.waitForTimeout(7000); await p.screenshot({ path: path.join(__dirname, 'results', 'cfx-menu.png') }); await b.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
