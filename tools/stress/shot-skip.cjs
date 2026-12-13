/* one-off: the prize game's SKIP button (software drawing): end a round, skip the prize game, check the coins and the buttons.
   Usage: node tools/stress/shot-skip.cjs [tornado|kaiju] [playFirst: 0|1] */
const { open, ev } = require('./lib.cjs');
const g = process.argv[2] || 'tornado', playFirst = process.argv[3] === '1', hook = g === 'kaiju' ? '__kj' : '__ta';
(async () => { const w = await open(g, '&mini=wheel', { gpu: false, w: 900, h: 700 }); await w.page.waitForTimeout(8000);
  await ev(w.page, hook + '.finishNow()'); await w.page.waitForTimeout(2500);
  const coins = () => ev(w.page, "+(localStorage.getItem('oo_coins') || 0)"), c0 = await coins();
  const label = () => ev(w.page, "(() => { const b = document.querySelector('#taChests .skipBtn'); return b ? b.textContent : null; })()");
  console.log('skip button:', await label(), '| head:', await ev(w.page, "document.querySelector('#taChests .chestHead').textContent"));
  if (playFirst) { await ev(w.page, "document.querySelector('#taChests .clawBtn').click()"); await w.page.waitForTimeout(3800); console.log('after one go:', await label()); }
  const c1 = await coins(); await w.page.screenshot({ path: 'tools/stress/results/skip-' + g + '-before.png' });
  await ev(w.page, "document.querySelector('#taChests .skipBtn').click()"); await w.page.waitForTimeout(600);
  const c2 = await coins(), out = await ev(w.page, "({ wins: [...document.querySelectorAll('#taChests .prizeWin')].map((d) => d.textContent), skipLeft: !!document.querySelector('#taChests .skipBtn'), done: !!document.querySelector('#taChests .doneBtn'), shop: !!document.querySelector('#taChests .shopBtn'), head: document.querySelector('#taChests .chestHead').textContent, spinOk: (() => { const b = document.querySelector('#taChests .clawBtn'); return b ? !b.disabled && getComputedStyle(document.querySelector('#taChests .prizeBox')).pointerEvents : 'no button'; })() })");
  console.log('coins', c0, '->', c1, '->', c2, '| paid', +(c2 - c1).toFixed(2)); console.log(JSON.stringify(out));
  await w.page.screenshot({ path: 'tools/stress/results/skip-' + g + '.png' }); console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
