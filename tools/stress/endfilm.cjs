/* ENDING FILMS (dev only, never in the build): beat a game's last level and its film plays before the prize game (src/cine/ending.js).
   One small software-drawn page at a time, a fresh throwaway profile per game.   node tools/stress/endfilm.cjs [tornado,kaiju,air,beam,blob,horde] [last|early|lost|off]
   last  (default): the last town, a won round -> the film comes up over the game, the game stops drawing under it, the prize page waits (empty);
                    a tap skips the film; the prize game then starts and its buttons lead to the score page; the count for that game goes up by one
   early: the first town, a won round -> no film, straight to the prize page
   lost:  the last town, a lost round -> no film
   off:   the last town, a won round with ENDING FILMS switched off in the CINEMA settings -> no film */
const { GAMES, ev } = require('./lib.cjs'); const { launch, deadline, BASE } = require('./pw.cjs'); deadline(20 * 60000, 'endfilm');
const PAGE = { tornado: ['tornado.html?quick&nocoach', 'ta'], kaiju: ['kaiju.html?quick&nocoach', 'kj'], air: ['airraid.html?quick=1&craft=heli&nocoach', 'ar'], beam: ['beamup.html?nocoach&quick=1', 'bu'], blob: ['blob.html?quick&nocoach', 'bl'], horde: ['horde.html?quick&nocoach', 'hh'] };
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : Object.keys(PAGE), how = process.argv[3] || 'last';
const init = (lv, end) => "try { localStorage.setItem('dc_era', 'future'); localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, end: " + end + ", offV: 5 })); for (const g of ['ta', 'kj', 'ar', 'bu', 'bl', 'hh']) localStorage.setItem(g + '_level_future', '" + lv + "'); } catch (e) {}";
(async () => { const res = [];
  for (const g of only) { const [url, key] = PAGE[g], H = GAMES[g].hook, STATE = g === 'horde' ? '__hh.info().state' : H + '.state', out = { game: g, how }, errs = [];
    const { browser, ctx } = await launch({ gpu: false, w: 800, h: 500, init: init(how === 'early' ? 1 : 6, how !== 'off') }), page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
    const until = (x, ms = 120000) => page.waitForFunction(x, null, { timeout: ms, polling: 250 }).then(() => true, () => false);
    const prizeUp = `(() => { const p = document.getElementById('taPrize'); return !!p && p.getBoundingClientRect().width > 0 && getComputedStyle(p).display !== 'none' && p.querySelectorAll('button').length > 0; })()`;
    try { await page.goto(BASE + url, { waitUntil: 'load', timeout: 60000 }); out.play = await until(STATE + " === 'play'", 180000); await page.waitForTimeout(2500);
      out.level = await ev(page, "+localStorage.getItem('" + key + "_last_future')" /* (not every hook has the level: the town the game saved as last played) */); if (how !== 'lost' && (g === 'tornado' || g === 'kaiju')) await ev(page, `(() => { ${H}.bDone = ${H}.totalB; for (const k in ${H}.pois) ${H}.pois[k].done = true; return 1; })()`); /* these two work a win out from the town itself: everything destroyed, every big target down */
      await ev(page, `(${H}.finish('${how === 'lost' ? 'lose' : 'win'}'), 1)`);
      if (how === 'last') { out.film = await until("!!document.getElementById('cine')", 150000); out.hold = await ev(page, 'window.__cineHold === true');
        out.playing = await until("document.getElementById('cine') && document.getElementById('cine').classList.contains('on')", 60000); /* built and running */
        out.prizeWaits = !(await ev(page, prizeUp)); await page.waitForTimeout(1500); await page.screenshot({ path: require('path').join(__dirname, 'results', 'endfilm-' + g + '.png') }).catch(() => {});
        await page.mouse.click(400, 250); out.skipped = await until("!document.getElementById('cine')", 20000); out.holdOff = await ev(page, '!window.__cineHold');
        out.prize = await until(prizeUp, 30000); out.count = await ev(page, `(JSON.parse(localStorage.getItem('oo_cine')).endDone || {}).${key} || 0`);
        /* the prize game works after the film: press what it offers until the score page is up */
        for (let i = 0; i < 160; i++) { const b = await ev(page, `(() => { const e = document.getElementById('taEnd'); if (e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none') return null; const p = document.getElementById('taPrize'); if (!p) return 0; for (const b of p.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (r.width > 0 && !b.disabled && !/menu|quit|home|shop|store|exit|back to|main|download|share|full ?screen|change|pick/i.test(b.textContent)) { b.scrollIntoView({ block: 'center' }); const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; } } return 0; })()`);
          if (b === null) { out.score = true; break; } if (b) await page.mouse.click(b.x, b.y); await page.waitForTimeout(900); }
        out.pass = !!(out.play && out.level === 6 && out.film && out.hold && out.playing && out.prizeWaits && out.skipped && out.holdOff && out.prize && out.count === 1 && out.score && !errs.length);
      } else { out.prize = await until(prizeUp + ' || (() => { const e = document.getElementById("taEnd"); return !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== "none"; })()', 150000);
        out.film = await ev(page, "!!document.getElementById('cine') || !!window.__cineHold"); await page.waitForTimeout(2000); out.filmLater = await ev(page, "!!document.getElementById('cine') || !!window.__cineHold");
        out.count = await ev(page, `(JSON.parse(localStorage.getItem('oo_cine')).endDone || {}).${key} || 0`);
        out.pass = !!(out.play && out.level === (how === 'early' ? 1 : 6) && out.prize && !out.film && !out.filmLater && out.count === 0 && !errs.length); }
    } catch (e) { out.harness = String(e.message).slice(0, 200); out.pass = false; }
    out.errs = errs.slice(0, 5); res.push(out); console.log(JSON.stringify(out)); await browser.close(); }
  console.log('PASS ' + res.filter((r) => r.pass).length + ' / ' + res.length); process.exit(res.every((r) => r.pass) ? 0 : 1);
})();
