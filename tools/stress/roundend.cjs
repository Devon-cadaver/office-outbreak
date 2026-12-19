/* The end of a round in every game (dev only, never in the build): a lost round, PLAY AGAIN, then a won round and its prize game.
   Random play rarely gets this far, so this goes there on purpose with each game's own finish hook. Future era, films off, one small
   software-drawn page at a time, a fresh throwaway profile per game.   node tools/stress/roundend.cjs [tornado,kaiju,air,beam,blob,horde]
   Per game: the round starts; finish('lose') reaches the score screen with its title; the again button starts a new round; finish('win')
   reaches the score screen; every button the prize game shows is pressed until it has none left; no page errors anywhere. */
const { GAMES, open, ev } = require('./lib.cjs'); const { deadline } = require('./pw.cjs'); deadline(30 * 60000, 'roundend');
const INIT = "try { localStorage.setItem('dc_era', 'future'); localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); } catch (e) {}";
const OUT = /menu|quit|home|shop|store|exit|back to|main|download|share|full ?screen|change|pick/i;
(async () => { const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(GAMES), res = [];
  for (const g of Object.keys(GAMES)) { if (!only.includes(g)) continue; const H = GAMES[g].hook, STATE = g === 'horde' ? '__hh.info().state' : H + '.state', out = { game: g };
    const w = await open(g, '', { gpu: false, w: 800, h: 500, init: INIT }), page = w.page;
    const until = (x, ms = 90000) => page.waitForFunction(x, null, { timeout: ms, polling: 250 }).then(() => true, () => false);
    const endScreen = () => ev(page, `(() => { const vis = (id) => { const e = document.getElementById(id); if (!e) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; }; /* (not offsetParent: these screens are position: fixed, where it is always null) */ const t = document.getElementById('taEndTitle'); return { end: vis('taEnd'), prize: vis('taPrize'), title: t ? t.innerText.replace(/\\s+/g, ' ').slice(0, 60) : '', again: vis('taAgain') }; })()`);
    /* the prize game: press whatever it offers (chests, the claw, COLLECT) until nothing is left to press or the score screen is back */
    const prize = async (tag) => { let n = 0; const L = out['prizeBtns' + tag] = []; for (let i = 0; i < 160; i++) /* (the claw machine is slow in software drawing: up to about 2.5 minutes) */ { const b = await ev(page, `(() => { const p = document.getElementById('taPrize'); if (!p || !p.getBoundingClientRect().width || getComputedStyle(p).display === 'none') return null; for (const b of p.querySelectorAll('button')) { let r = b.getBoundingClientRect(); if (!r.width || b.disabled || ${OUT}.test(b.textContent)) continue; b.scrollIntoView({ block: 'center' }); r = b.getBoundingClientRect(); /* (the prize screen scrolls: on a short window SEE YOUR SCORE can sit below the fold, where a player would scroll down to it) */ const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (top && (top === b || b.contains(top))) return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: (b.className + ' ' + b.textContent.trim()).slice(0, 30) }; } return 0; })()`);
        if (b === null) break; if (b) { await page.mouse.click(b.x, b.y); n++; L.length < 24 && L.push(b.t); } await page.waitForTimeout(900); } return n; };
    try { out.play1 = await until(STATE + " === 'play'"); await page.waitForTimeout(2500);
      await page.mouse.move(400, 250); await page.mouse.down(); await page.mouse.move(520, 180, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(1500);
      out.hasFinish = await ev(page, `typeof ${H}.finish`);
      await ev(page, `(${H}.finish('lose'), 1)`); out.over1 = await until(STATE + " === 'over'", 150000); await page.waitForTimeout(2500); out.lost = await endScreen(); out.prizeLost = out.lost.prize ? await prize('Lost') : 0; if (out.lost.prize) { await page.waitForTimeout(1500); out.lostAfterPrize = await endScreen(); }
      await ev(page, `(() => { const b = document.getElementById('taAgain'); if (b) b.click(); return 1; })()`); out.play2 = await until(STATE + " === 'play'"); await page.waitForTimeout(3000);
      await ev(page, `(${H}.finish('win'), 1)`); out.over2 = await until(STATE + " === 'over'", 150000); await page.waitForTimeout(2500); out.won = await endScreen(); out.prizeWon = out.won.prize ? await prize('Won') : 0; await page.waitForTimeout(1500); out.wonAfterPrize = await endScreen();
      await ev(page, `(() => { const b = document.getElementById('taAgain'); if (b) b.click(); return 1; })()`); out.play3 = await until(STATE + " === 'play'"); await page.waitForTimeout(2000);
    } catch (e) { out.harness = String(e.message).slice(0, 200); }
    out.errs = w.errs.slice(0, 5);
    out.pass = !!(out.play1 && out.over1 && out.play2 && out.over2 && out.play3 && (out.lost.end || out.lost.prize) && (out.won.end || out.won.prize) && out.wonAfterPrize && out.wonAfterPrize.end && !w.errs.length && !out.harness);
    res.push(out); console.log(JSON.stringify(out)); await w.browser.close(); }
  console.log('PASS ' + res.filter((r) => r.pass).length + ' / ' + res.length); process.exit(res.every((r) => r.pass) ? 0 : 1);
})();
