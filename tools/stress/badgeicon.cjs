/* Dev only (software drawing, one page): YOUR ICON. A fresh profile with a few towns cleared (so some badges are earned), the main
   menu, the PLAYER card, a tap on an earned badge: it becomes the emblem's picture on the card and on the menu's player chip. A tap on a
   locked badge does nothing, a second tap takes the icon off. Pictures in results/.
   node tools/stress/badgeicon.cjs */
const { launch, deadline, BASE } = require('./pw.cjs'); const path = require('path');
deadline(180000, 'badgeicon');
(async () => { const init = "if (!sessionStorage.getItem('z')) { sessionStorage.setItem('z', 1); localStorage.setItem('ta_level', '3'); localStorage.setItem('ar_level', '2'); }";
  const { browser, ctx } = await launch({ gpu: false, w: 800, h: 700, init }); const page = await ctx.newPage(), errs = [], out = {};
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 400))); page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  const ev = (x) => page.evaluate(x), chip = () => ev("(() => { const b = document.getElementById('pbMenu'); return b ? [...b.querySelectorAll('svg text')].map((t) => t.textContent).join(' ') : 'none'; })()");
  await page.goto(BASE + 'menu.html', { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(6000);
  out.chip0 = await chip(); await ev("document.getElementById('pbMenu').click()"); await page.waitForTimeout(500);
  out.got = await ev("document.querySelectorAll('#pbCard .pbMedal.got').length"); out.locked = await ev("document.querySelectorAll('#pbCard .pbMedal.lock').length");
  await ev("document.querySelector('#pbCard .pbMedal.lock').click()"); out.afterLocked = await ev("localStorage.getItem('oo_player_icon')");
  await ev("document.querySelectorAll('#pbCard .pbMedal.got')[1].click()"); await page.waitForTimeout(300);
  out.saved = await ev("localStorage.getItem('oo_player_icon')"); out.on = await ev("(() => { const m = document.querySelector('#pbCard .pbMedal.on'); return m ? m.innerText.replace(/\\s+/g, ' ') : 'none'; })()");
  out.cardEmblem = await ev("[...document.querySelectorAll('#pbCard .pbHead svg text')].map((t) => t.textContent).join(' ')"); out.chip1 = await chip();
  await page.screenshot({ path: path.join(__dirname, 'results', 'badgeicon-card.png') });
  await ev("document.querySelector('#pbCard .pbClose').click()"); await page.waitForTimeout(300); await page.screenshot({ path: path.join(__dirname, 'results', 'badgeicon-menu.png') });
  await ev("document.getElementById('pbMenu').click()"); await page.waitForTimeout(300); await ev("document.querySelector('#pbCard .pbMedal.on').click()"); await page.waitForTimeout(300);
  out.off = await ev("localStorage.getItem('oo_player_icon')"); out.chip2 = await chip();
  console.log(JSON.stringify(out, null, 1)); console.log('errs', errs.length, errs.slice(0, 3).join(' | ')); await browser.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
