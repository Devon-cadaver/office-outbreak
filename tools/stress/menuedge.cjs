/* The main menu with damaged or odd saves (dev only, never in the build). One small software-drawn page at a time; every case runs in a
   fresh throwaway profile, so a real player's saves are never touched.   node tools/stress/menuedge.cjs [case,case]
   The menu is one game at a time since Dec 18 2026 (see menue.cjs). Each case: the menu comes up, nothing throws, the stops are all
   there, the main game's button shows a real town, the three round buttons (ERA, SEASON, MODE) have words, and PLAY on the main game,
   on the next game along and on SURPRISE ME each go to a round (a round is not started here: only the address is read); SETTINGS opens. */
const { launch, deadline, BASE } = require('./pw.cjs'); deadline(12 * 60000, 'menuedge');
const KEYS = ['dc_era', 'ta_level', 'ta_last', 'ta_level_future', 'ta_last_future', 'kj_level', 'kj_last', 'oo_cine', 'oo_surprise', 'oo_menu_stop', 'oo_coins', 'oo_coins_earned', 'oo_wins', 'oo_best', 'oo_skins_owned', 'oo_skins_equip', 'oo_mute', 'oo_music_off', 'oo_music_vol', 'oo_sfx_vol', 'oo_radio_off', 'oo_radio_shuffle', 'oo_radio_vol', 'oo_season', 'oo_seen', 'oo_daily', 'oo_streak', 'oo_player', 'oo_lite', 'oo_camfx', 'fs_pref', 'tips_seen'];
const seed = (o) => `(() => { try { const o = ${JSON.stringify(o)}; for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} })();`;
const CASES = {
  fresh: '',
  badjson: seed(Object.fromEntries(KEYS.map((k) => [k, '{bad']))),
  fraction: seed({ ta_level: '3.5', ta_last: '2.5', kj_level: '2.2', kj_last: '1.7' }), /* a level that is not a whole number */
  futureFraction: seed({ dc_era: 'future', ta_level_future: '7.9', ta_last_future: '6.01' }),
  huge: seed({ ta_level: '1e308', ta_last: '-4', oo_coins: '1e308', oo_surprise: 'nowhere.html', oo_menu_stop: 'nowhere' }),
  infinite: seed({ ta_level: 'Infinity', ta_last: 'Infinity', dc_era: 'someday', oo_season: 'never' }),
  veteran: seed({ dc_era: 'future', ta_level_future: '12', ta_last_future: '12', oo_coins: '5731', oo_menu_stop: 'hh', oo_wins: JSON.stringify([1, 2, 3, 4, 5, 6].map((n) => 'ta:future:' + n).concat(['zz:future:9', 'ta:someday:1', 7, null])), oo_cine: JSON.stringify({ open: false, first: false, offV: 5 }) }), /* (every town beaten in the main game, and junk in the list of wins) */
  nostorage: `(() => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('blocked', 'SecurityError'); } }); })();`,
};
(async () => { const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(CASES), res = [];
  for (const name of only) { const { browser, ctx } = await launch({ fps: 30, w: 390, h: 844, diag: false, mobile: true, init: CASES[name] || null });
    const page = await ctx.newPage(), errs = [], out = { case: name }; page.on('pageerror', (e) => errs.push(e.message.slice(0, 200))); page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon|vibrate|ERR_FAILED/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
    let went = null; await page.route(/(tornado|kaiju|airraid|beamup|blob|horde|store)\.html/, (r) => { went = r.request().url().replace(BASE, ''); r.abort(); });
    const menu = () => page.goto(BASE + 'menu.html').then(() => page.waitForFunction(() => document.body.classList.contains('ready') && !!window.__menuE, null, { timeout: 60000 })).then(() => page.waitForTimeout(700)).then(() => true, () => false);
    /* PLAY on a stop: where the menu goes. With every town beaten PLAY opens the six towns first, and a town is tapped. */
    const plays = async (stop) => { if (!(await menu())) return 'menu never ready'; await page.evaluate((k) => { __menuE.stop = k === 'next' ? 'ta' : k; }, stop); await page.waitForTimeout(250); if (stop === 'next') { await page.click('#stopNext').catch((e) => e); await page.waitForTimeout(350); }
      went = null; await page.click('#quickBtn').catch((e) => e); await page.waitForTimeout(600); if (went === null && await page.evaluate(() => __menuE.ring)) { await page.click('#radar .town >> nth=2').catch((e) => e); await page.waitForTimeout(600); return went === null ? 'towns opened, a town did nothing' : 'towns > ' + went; } return went === null ? 'nothing happened' : went; };
    try { out.ready = await menu();
      out.shape = await page.evaluate(() => { const first = __menuE.stop; __menuE.stop = 'ta'; const tx = (id) => ((document.getElementById(id) || {}).innerText || '').replace(/\s+/g, ' ').trim(); return { first, stops: __menuE.stops.length, town: ((document.querySelector('#quickBtn .saved') || {}).textContent || ''), era: tx('eraDial'), season: tx('seasonDial'), mode: tx('modeDial'), under: document.querySelectorAll('.rbar .rb').length, coins: tx('coins') }; });
      out.main = await plays('ta'); out.next = await plays('next'); out.surprise = await plays('surprise');
      await menu(); await page.click('#setBtn').catch((e) => e); await page.waitForTimeout(400); out.settings = await page.evaluate(() => document.querySelectorAll('#quickBox:not(.hidden) .game').length);
    } catch (e) { out.harness = String(e.message).slice(0, 200); }
    out.errs = errs.slice(0, 5); const s = out.shape || {};
    out.pass = !!out.ready && s.stops >= 7 && /^TOWN [1-6] · \S/.test(s.town) && /^ERA \S/.test(s.era) && /^SEASON \S/.test(s.season) && /^MODE \S/.test(s.mode) && s.under === 3 && /tornado\.html\?quick=1$/.test(out.main) && /kaiju\.html\?quick=1$/.test(out.next) && /quick=1$/.test(out.surprise) && out.settings === 7 && !errs.length && !out.harness;
    res.push(out); console.log(JSON.stringify(out)); await browser.close(); await new Promise((r) => setTimeout(r, 2500)); }
  console.log('PASS ' + res.filter((r) => r.pass).length + ' / ' + res.length); process.exit(res.every((r) => r.pass) ? 0 : 1);
})();
