/* one-off: end a Kaiju round, play the prize wheel, and check the TRY IT button switches the monster (software drawing) */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('kaiju', '&mini=wheel', { gpu: false, w: 900, h: 700 }); await w.page.waitForTimeout(8000);
  const before = await ev(w.page, "localStorage.getItem('kj_pick')"); await ev(w.page, 'window.__rnd = Math.random; Math.random = () => 0.01; __kj.finishNow()'); /* (a low roll: this round pays a monster) */ await w.page.waitForTimeout(2500);
  for (let i = 0; i < 5; i++) { const ok = await ev(w.page, "(() => { const b = document.querySelector('#taChests .clawBtn'); if (!b || b.disabled) return false; b.click(); return true; })()"); if (!ok) break; await w.page.waitForTimeout(3600); await ev(w.page, 'Math.random = window.__rnd'); }
  const wins = await ev(w.page, "[...document.querySelectorAll('#taChests .prizeWin')].map((d) => d.textContent)"), btn = await ev(w.page, "(() => { const b = document.querySelector('#taChests .tryBtn'); return b ? b.textContent : null; })()");
  console.log('won:', JSON.stringify(wins), '| try button:', btn); await w.page.screenshot({ path: 'tools/stress/results/kaiju-try.png' });
  if (btn) { await ev(w.page, "document.querySelector('#taChests .tryBtn').click()"); console.log('after click:', await ev(w.page, "document.querySelector('#taChests .tryBtn').textContent"), '| kj_pick', before, '->', await ev(w.page, "localStorage.getItem('kj_pick')")); await w.page.screenshot({ path: 'tools/stress/results/kaiju-try2.png' }); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
