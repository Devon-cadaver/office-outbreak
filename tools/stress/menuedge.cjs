/* The main menu with damaged or odd saves (dev only, never in the build). One small software-drawn page at a time; every case runs in a
   fresh throwaway profile, so a real player's saves are never touched.   node tools/stress/menuedge.cjs [case,case]
   Each case: the menu comes up, nothing throws, the middle button shows a real level and town, PICK A TOWN lists six games, CHALLENGES
   lists three, and the middle, a bonus blip and SURPRISE ME each still start a game (or its first-time film). */
const { launch, deadline, BASE } = require('./pw.cjs'); deadline(20 * 60000, 'menuedge');
const KEYS = ['dc_era', 'ta_level', 'ta_last', 'ta_level_future', 'ta_last_future', 'kj_level', 'kj_last', 'oo_cine', 'oo_surprise', 'oo_coins', 'oo_coins_earned', 'oo_wins', 'oo_best', 'oo_skins_owned', 'oo_skins_equip', 'oo_mute', 'oo_music_off', 'oo_music_vol', 'oo_sfx_vol', 'oo_radio_off', 'oo_radio_shuffle', 'oo_radio_vol', 'oo_season', 'oo_seen', 'oo_daily', 'oo_streak', 'oo_player', 'oo_lite', 'oo_camfx', 'fs_pref', 'tips_seen'];
const seed = (o) => `(() => { try { const o = ${JSON.stringify(o)}; for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} })();`;
const CASES = {
  fresh: '',
  badjson: seed(Object.fromEntries(KEYS.map((k) => [k, '{bad']))),
  fraction: seed({ ta_level: '3.5', ta_last: '2.5', kj_level: '2.2', kj_last: '1.7' }), /* a level that is not a whole number */
  futureFraction: seed({ dc_era: 'future', ta_level_future: '7.9', ta_last_future: '6.01' }),
  huge: seed({ ta_level: '1e308', ta_last: '-4', oo_coins: '1e308', oo_surprise: 'nowhere.html' }),
  infinite: seed({ ta_level: 'Infinity', ta_last: 'Infinity', dc_era: 'someday' }),
  veteran: seed({ dc_era: 'future', ta_level_future: '12', ta_last_future: '12', oo_coins: '5731', oo_cine: JSON.stringify({ open: false, first: false, offV: 5 }) }),
  nostorage: `(() => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('blocked', 'SecurityError'); } }); })();`,
};
(async () => { const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(CASES), res = [];
  for (const name of only) { const { browser, ctx } = await launch({ fps: 30, w: 390, h: 844, diag: false, mobile: true, init: CASES[name] || null });
    const page = await ctx.newPage(), errs = [], out = { case: name }; page.on('pageerror', (e) => errs.push(e.message.slice(0, 200))); page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon|vibrate/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
    const menu = async () => { await page.goto('about:blank'); await page.goto(BASE + 'menu.html'); return page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 }).then(() => page.waitForTimeout(700)).then(() => true, () => false); };
    /* a tap that starts a game: the page changes, or the game's first-time film comes up over the menu */
    const starts = async (sel, re) => { if (!(await menu())) return 'menu never ready'; await page.click(sel).catch((e) => e); return page.waitForFunction((src) => new RegExp(src).test(location.href) || !!document.getElementById('cine'), re.source, { timeout: 30000 }).then(async () => (re.test(page.url()) ? page.url().split('/').pop() : 'film'), () => 'nothing happened'); };
    try { out.ready = await menu();
      out.lv = await page.evaluate(() => (document.getElementById('quickLv') || {}).textContent || '');
      out.shape = await page.evaluate(() => ({ blips: document.querySelectorAll('#radar .choice.bz').length, play: document.querySelectorAll('.rbar.rplay .rb').length, set: document.querySelectorAll('.rbar.rset .rb').length, coins: (document.querySelector('.rbar.rplay small') || {}).textContent || '' }));
      await page.click('#townsBtn').catch(() => {}); await page.waitForTimeout(400); out.towns = await page.evaluate(() => document.querySelectorAll('#quickBox:not(.hidden) .game').length); await page.click('#quickBox .back').catch(() => {}); await page.waitForTimeout(300);
      await page.click('#bonusBtn').catch(() => {}); await page.waitForTimeout(400); out.fun = await page.evaluate(() => document.querySelectorAll('#quickBox:not(.hidden) .game').length); await page.click('#quickBox .back').catch(() => {}); await page.waitForTimeout(300);
      out.mid = await starts('#quickBtn', /tornado\.html\?quick=1/);
      out.blip = await starts('#radar .choice.bz[data-go="horde.html"]', /horde\.html\?quick=1/);
      out.surprise = await starts('#surpriseBtn', /quick=1/);
    } catch (e) { out.harness = String(e.message).slice(0, 200); }
    out.errs = errs.slice(0, 5);
    out.pass = !!out.ready && /^LEVEL \d+ · \S/.test(out.lv) && out.shape && out.shape.blips === 5 && out.shape.play === 5 && out.shape.set === 6 && out.towns === 6 && out.fun === 3 && /quick=1|film/.test(out.mid) && /quick=1|film/.test(out.blip) && /quick=1|film/.test(out.surprise) && !errs.length && !out.harness;
    res.push(out); console.log(JSON.stringify(out)); await browser.close(); }
  console.log('PASS ' + res.filter((r) => r.pass).length + ' / ' + res.length); process.exit(res.every((r) => r.pass) ? 0 : 1);
})();
