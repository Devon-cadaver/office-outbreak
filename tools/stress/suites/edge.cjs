/* Edge and chaos cases, every game (dev only). Each case runs in a fresh throwaway browser profile, so broken saves
   here never touch a real player's saves. After each case: did the page throw, is the game loop still running, does
   the game still answer. node tools/stress/run.cjs edge '{"games":["air"],"cases":["badjson"]}' */
const { GAMES, open, ev, watchdog, sample, save } = require('../lib.cjs');
const KEYS = ['ar_beaten', 'ar_craft', 'ar_fxq', 'ar_zoom', 'bl_zoom', 'bu_craft', 'bu_zoom', 'fs_pref', 'fs_tip', 'hh_zoom', 'kj_pick', 'kj_unlocked', 'kj_zoom', 'oo_best', 'oo_coins', 'oo_coins_earned', 'oo_crop_last', 'oo_music_off', 'oo_music_vol', 'oo_mute', 'oo_radio_off', 'oo_radio_shuffle', 'oo_radio_vol', 'oo_season', 'oo_seen', 'oo_sfx', 'oo_sfx_vol', 'oo_skins_equip', 'oo_skins_owned', 'oo_wins', 'oo_zoom', 'ta_season_start', 'ta_view', 'ta_zoom', 'tips_seen'];
const seed = (o) => `(() => { try { const o = ${JSON.stringify(o)}; for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} })();`;
const big = Array.from({ length: 20000 }, (_, i) => 'horde:fake' + i);
const CASES = {
  /* saves that are not JSON at all */
  badjson: { init: seed(Object.fromEntries(KEYS.map((k) => [k, '{bad']))) },
  /* JSON of the wrong shape everywhere */
  wrongtypes: { init: seed({ oo_skins_owned: '5', oo_skins_equip: '{"player":7,"npc":"x","car":{},"horde":3,"fx":[],"tornado":9,"blob":true,"cr_heli":5,"cr_plane":[],"cr_saucer":{},"kj_rex":4}', oo_coins: '"lots"', oo_coins_earned: '{}', oo_best: '[]', oo_wins: '{}', kj_unlocked: '7', tips_seen: '3', oo_radio_off: '{}', oo_season: '[]', ar_craft: '99', bu_craft: '{}', oo_music_vol: '"loud"', oo_sfx_vol: '-5', oo_radio_vol: 'null', oo_crop_last: '"x"', ta_view: '[]', kj_pick: '{}', oo_seen: '{"a":1}' }) },
  /* an old or edited save naming skins, craft and monsters that do not exist */
  unknownids: { init: seed({ oo_skins_owned: JSON.stringify(['horde:nope', 'craft:heli:zzz', 'kaiju:zz:qq', 'npc:gone', 'x', 'kaiju:rex']), oo_skins_equip: JSON.stringify({ player: 'npc:gone', npc: ['npc:gone', 'zzz'], car: ['car:gone'], horde: ['horde:nope'], fx: 'fx:gone', tornado: 'tornado:gone', blob: 'blob:gone', cr_heli: 'craft:heli:zzz', cr_plane: 'craft:plane:zzz', cr_saucer: 'craft:saucer:zzz', cr_walker: 'craft:walker:zzz', kj_rex: 'kaiju:rex' }), ar_craft: '"zeppelin"', bu_craft: '"teapot"', kj_pick: '"nobody"', kj_unlocked: '["nobody"]' }) },
  /* enormous values */
  huge: { init: seed({ oo_coins: '1e308', oo_coins_earned: '1e308', oo_skins_owned: JSON.stringify(big), oo_wins: JSON.stringify(Array.from({ length: 10000 }, (_, i) => 'w' + i)), oo_best: '1e308' }) },
  /* private mode / blocked storage: every touch of localStorage throws */
  nostorage: { init: `(() => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('blocked', 'SecurityError'); } }); })();` },
  /* no Web Audio at all */
  noaudio: { init: `(() => { delete window.AudioContext; delete window.webkitAudioContext; window.AudioContext = undefined; window.webkitAudioContext = undefined; })();` },
  /* the graphics card drops the WebGL context (driver reset), then gives it back */
  ctxlost: { act: async (w) => { const r = await ev(w.page, `(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; const g = c && (c.getContext('webgl2') || c.getContext('webgl')); const x = g && g.getExtension('WEBGL_lose_context'); if (!x) return 'no ext'; window.__lc = x; x.loseContext(); return 'lost'; })()`); await w.page.waitForTimeout(2500); await ev(w.page, 'window.__lc && window.__lc.restoreContext()'); await w.page.waitForTimeout(3000); return r; } },
  /* window resized hard: phone portrait, big screen, tiny, then twenty quick changes */
  resize: { act: async (w) => { for (const [a, b] of [[320, 568], [1920, 1080], [200, 200], [568, 320]]) { await w.page.setViewportSize({ width: a, height: b }); await w.page.waitForTimeout(700); } for (let i = 0; i < 20; i++) { await w.page.setViewportSize({ width: 300 + ((i * 137) % 900), height: 250 + ((i * 89) % 500) }); await w.page.waitForTimeout(60); } await w.page.setViewportSize({ width: 800, height: 500 }); await w.page.waitForTimeout(1500);
    return ev(w.page, `(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; return c ? { css: [c.clientWidth, c.clientHeight], px: [c.width, c.height], win: [innerWidth, innerHeight] } : null; })()`); } },
  /* tab switched away: the page says hidden, then the browser freezes it for 5 s (like a background tab), then back */
  hidden: { act: async (w) => { await ev(w.page, `(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('blur')); })()`);
    await w.cdp.send('Page.enable'); await w.cdp.send('Page.setWebLifecycleState', { state: 'frozen' }); await new Promise((r) => setTimeout(r, 5000)); await w.cdp.send('Page.setWebLifecycleState', { state: 'active' });
    await ev(w.page, `(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); })()`); await w.page.waitForTimeout(2500); return 'ok'; } },
  /* the main thread stalls (a 2.5 s busy wait, then a 4 s debugger pause): the next frame sees a huge time step */
  stall: { act: async (w) => { await ev(w.page, `(() => { const t = performance.now(); while (performance.now() - t < 2500) {} return 1; })()`, 10000); await w.cdp.send('Debugger.enable'); await w.cdp.send('Debugger.pause'); await new Promise((r) => setTimeout(r, 4000)); await w.cdp.send('Debugger.resume'); await w.cdp.send('Debugger.disable'); await w.page.waitForTimeout(2500); return 'ok'; } },
};
/* nobody left: no zombies in Air Raid, and the Horde Havoc horde shrunk to one */
const EMPTY = { air: { extra: '&z=0' }, horde: { act: async (w) => { for (let i = 0; i < 4; i++) await ev(w.page, '__hh.pop(1)'); await w.page.waitForTimeout(3000); return ev(w.page, '__hh.info().n'); } } };

module.exports = async function edge({ games = Object.keys(GAMES), cases = [...Object.keys(CASES), 'empty'] } = {}) { const res = [];
  for (const g of games) for (const c of cases) { const C = c === 'empty' ? EMPTY[g] : CASES[c]; if (!C) continue;
    let w = null, wd = null; const fr = [], r = { game: g, case: c };
    try { w = await open(g, C.extra || '', { gpu: true, w: 800, h: 500, init: C.init || null }); wd = watchdog(w, { onFreeze: (i) => fr.push(i) }); await w.page.waitForTimeout(7000);
      r.before = await ev(w.page, '__diag.frames(2000)').then((f) => f.n).catch((e) => 'ERR ' + e.message);
      if (C.act) { w.quiet = c === 'hidden' || c === 'stall'; r.act = await C.act(w).catch((e) => 'ACT FAIL ' + e.message); w.quiet = false; }
      const s = await sample(w, 3, g + ' ' + c); r.ticks3s = s.frames.n; r.count = s.count; r.hook = await ev(w.page, 'typeof ' + GAMES[g].hook).catch((e) => 'ERR ' + e.message); r.path = await ev(w.page, 'location.pathname');
      r.ok = !w.errs.length && !fr.length && s.frames.n > (process.env.STRESS_SOFT ? 8 : 30) /* (software drawing runs at 6 to 8 frames a second: there the bar is only that the game is still running) */ && !(s.count && s.count.err); }
    catch (e) { r.ok = false; r.fail = String(e.message).slice(0, 300); }
    finally { if (wd) wd.stop(); if (w) { r.errs = w.errs.slice(0, 6); r.freezes = fr; await w.browser.close().catch(() => {}); } }
    res.push(r); console.log(g.padEnd(8), c.padEnd(11), r.ok ? 'OK  ' : 'FAIL', 'ticks/3s', r.ticks3s, r.act !== undefined ? 'act ' + JSON.stringify(r.act) : '', r.fail || '', (r.errs || []).length ? '| ' + r.errs[0].slice(0, 160) : ''); }
  return save('edge', res); };
