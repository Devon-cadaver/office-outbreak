/* Horde Havoc! prize test (dev only): wins a round (the __hh.win hook), plays the claw machine's goes and counts how often a zombie
   skin of your own comes. Fresh throwaway profile, software drawing, one page. node tools/stress/hhprize.cjs [rounds] [win|lose] */
const { open, ev } = require('./lib.cjs');
(async () => { const N = +(process.argv[2] || 10), how = process.argv[3] || 'win'; const w = await open('horde', '&mini=claw', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(7000); let own = 0, world = 0, other = 0, goesT = 0; const logs = [];
  for (let r = 0; r < N; r++) { await ev(w.page, `(__hh.start(1), 1)`); await w.page.waitForTimeout(2500); await ev(w.page, how === 'win' ? `__hh.win()` : `(__hh.horde.length = 0, 1)`).catch(() => {});
    let ok = false; for (let i = 0; i < 40 && !ok; i++) { await w.page.waitForTimeout(500); ok = await ev(w.page, `!document.getElementById('taPrize').classList.contains('hidden') && !!document.querySelector('#taChests .clawBtn')`); }
    if (!ok) { console.log('round', r + 1, 'no prize screen'); continue; }
    for (let i = 0; i < 12; i++) { const left = await ev(w.page, `!document.querySelector('#taChests .doneBtn')`); if (!left) break; await ev(w.page, `document.querySelector('#taChests .clawBtn').click()`); await w.page.waitForTimeout(2600); }
    const log = await ev(w.page, `[...document.querySelectorAll('#taChests .prizeWin')].map((d) => d.textContent).join(' | ')`), goes = await ev(w.page, `(document.querySelector('#taChests .chestWhy') || {}).textContent || ''`);
    const g = +(goes.match(/earned (\d+)/) || [0, 0])[1]; goesT += g; if (/join your horde next round/.test(log)) own++; if (/join the horde\./.test(log)) world++; if (/FREE SKIN|NEW TOWNSFOLK|NEW CAR/.test(log)) other++;
    const wear = await ev(w.page, `localStorage.getItem('hhWear')`); logs.push(log); console.log('round', r + 1, 'goes', g, '| wear', wear, '|', log.slice(0, 220)); }
  console.log(JSON.stringify({ rounds: N, how, ownZombieSkin: own, worldZombieSkin: world, otherSkins: other, goes: goesT })); console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
