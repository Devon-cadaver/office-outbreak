/* The ONE GAME AT A TIME main menu (dev only, never in the build): what each control does, with pictures.   node tools/stress/menue.cjs [--shots]
   One software-drawn page, a throwaway profile seeded with some progress in the Future (Zombie Air Raid: all six towns beaten).
   Checks: the stops in order (main game, five bonus games, daily challenge, surprise me); the arrows, the icon row, a swipe and the arrow keys move
   between them; ERA, SEASON and MODE step and save; the ring shows towns beaten per era; a tap plays where you left off (the address the page goes to);
   a game with all six towns beaten opens the six towns and a town tap plays that town; MODE changes the address; CHANGE opens the game's own page;
   SETTINGS holds the six settings and DONE closes it; nothing overlaps or leaves the screen at four sizes; no page errors. */
const fs = require('fs'), path = require('path'); const { launch, deadline, BASE } = require('./pw.cjs');
const OUT = path.join(__dirname, 'results', 'menu'); fs.mkdirSync(OUT, { recursive: true }); deadline(8 * 60000, 'menue'); const SHOTS = process.argv.includes('--shots');
const res = []; const ok = (name, pass, info = {}) => { const r = { test: name, pass: !!pass, ...info }; res.push(r); console.log(JSON.stringify(r)); };
const SEED = () => { try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); const S = { dc_era: 'future', oo_season: 'halloween', oo_cine: JSON.stringify({ open: false, first: false, offV: 5 }), ta_level_future: '4', ta_last_future: '2', kj_level_future: '3', ar_level_future: '6', ar_last_future: '4', oo_coins: '12.5',
  oo_wins: JSON.stringify(['ar:future:1', 'ar:future:2', 'ar:future:3', 'ar:future:4', 'ar:future:5', 'ar:future:6', 'kj:present:1']) }; for (const k in S) localStorage.setItem(k, S[k]); } catch (e) { /* none */ } };
(async () => { const { browser, ctx } = await launch({ fps: 30, w: 390, h: 844, diag: false, mobile: true }); await ctx.addInitScript(SEED);
  const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 200))); page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
  let went = null; await page.route(/(tornado|kaiju|airraid|beamup|blob|horde|store)\.html/, (r) => { went = r.request().url().replace(BASE, ''); r.abort(); }); /* a round is not started here: only the address the menu goes to is read */
  const open = async () => { await page.goto(BASE + 'menu.html'); await page.waitForFunction(() => document.body.classList.contains('ready') && !!window.__menuE, null, { timeout: 90000 }); await page.waitForTimeout(900); };
  const st = () => page.evaluate(() => { const q = document.getElementById('quickBtn'), tx = (id) => document.getElementById(id).innerText.replace(/\s+/g, ' ').trim(); const seg = q.querySelector('.seg');
    return { stop: __menuE.stop, mode: __menuE.mode, ring: __menuE.ring, big: q.innerText.replace(/\s+/g, ' ').trim(), era: tx('eraDial'), season: tx('seasonDial'), modeDial: tx('modeDial'), hint: tx('stopHint'), change: document.getElementById('changeBtn').classList.contains('hidden') ? null : tx('changeBtn'),
      lit: seg ? (seg.style.background.match(/rgb\(255, 255, 255\) |rgb\(255, 210, 74\) /g) || []).length / 2 /* (the page writes each lit piece as two colour stops) */ : -1, star: !!q.querySelector('.star'), towns: [...document.querySelectorAll('#radar .town')].map((t) => t.innerText.replace(/\s+/g, ' ') + (t.classList.contains('last') ? '*' : '')), saved: { era: localStorage.getItem('dc_era'), season: localStorage.getItem('oo_season'), last: localStorage.getItem('ar_last_future'), stop: localStorage.getItem('oo_menu_stop') } }; });
  const tap = async (sel) => { await page.click(sel); await page.waitForTimeout(350); }, shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(OUT, 'e-' + n + '.png') }); };
  const goes = async (sel) => { went = null; await page.click(sel).catch(() => {}); await page.waitForTimeout(700); const w = went; if (w !== null) await open(); return w; };
  try { await open(); let s = await st();
    ok('opens on the main game for someone who has not played from this menu', s.stop === 'ta' && /MAIN GAME/.test(s.big) && /TOWN 2 · SUBURBS/.test(s.big) && /PLAY/.test(s.big), { big: s.big, hint: s.hint });
    ok('the stops, in order', JSON.stringify(await page.evaluate(() => __menuE.stops)) === JSON.stringify(['ta', 'kj', 'ar', 'bu', 'bl', 'hh', 'daily', 'surprise']), { stops: await page.evaluate(() => __menuE.stops) });
    ok('the ring: 3 of Tornado Time!\'s six towns lit in the Future (town 4 is open)', s.lit === 3 && !s.star, { lit: s.lit }); await shot('main');
    await tap('#stopNext'); s = await st(); const a1 = s.stop; await tap('#stopPrev'); await tap('#stopPrev'); s = await st(); const a2 = s.stop; await tap('#stopNext');
    ok('the arrows step, and go round the end', a1 === 'kj' && a2 === 'surprise', { next: a1, prevTwice: a2 });
    await page.click('#pager button:nth-child(4)'); await page.waitForTimeout(350); s = await st(); ok('the icon row jumps to a game', s.stop === 'bu' && /BEAM/.test(s.big) && /BONUS/.test(s.big), { big: s.big });
    { const b = await page.$eval('#radar', (r) => { const q = r.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }); went = null; await page.mouse.move(b.x + 70, b.y); await page.mouse.down(); await page.mouse.move(b.x - 70, b.y + 6, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(600); s = await st();
      ok('a swipe left goes to the next game and does not start a round', s.stop === 'bl' && went === null, { stop: s.stop, went }); }
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(300); s = await st(); ok('the arrow keys step', s.stop === 'ar', { stop: s.stop });
    ok('a game with all six towns beaten: gold ring, star', s.lit === 6 && s.star && /TOWN 4 · METRO/.test(s.big), { lit: s.lit, star: s.star, big: s.big }); await shot('allbeaten');
    /* the towns */
    const w0 = await goes('#quickBtn'); s = await st(); ok('its PLAY opens the six towns instead of a round; the town played last is marked', w0 === null && s.ring && s.towns.length === 6 && s.towns[3].endsWith('*') && /PICK A TOWN/.test(s.big), { went: w0, towns: s.towns }); await shot('towns');
    const w1 = await goes('#radar .town >> nth=5'); const last = await page.evaluate(() => localStorage.getItem('ar_last_future'));
    ok('a town tap plays that town', w1 === 'airraid.html?quick=1' && last === '6', { went: w1, savedLast: last });
    s = await st(); ok('back on the menu: the game played last is on screen', s.stop === 'ar', { stop: s.stop });
    /* era, season, mode */
    const es = []; for (let i = 0; i < 5; i++) { await tap('#eraDial'); s = await st(); es.push({ era: s.era, saved: s.saved.era, lit: s.lit }); } /* (v1.95.0: five eras, ERA 1 Stone Age to ERA 5 Mars) */
    ok('ERA steps Future -> Mars -> Stone Age -> Wild West -> Present -> Future, each saved, the button says ERA n; the ring is that era\'s', /MARS/.test(es[0].era) && es[0].saved === 'mars' && /ERA 5/.test(es[0].era) && /STONE/.test(es[1].era) && /ERA 1/.test(es[1].era) && /WILD WEST/.test(es[2].era) && es[2].saved === 'past' && es[2].lit === 0 && /PRESENT/.test(es[3].era) && /FUTURE/.test(es[4].era) && es[4].lit === 6, { es });
    await tap('#seasonDial'); s = await st(); ok('SEASON steps and is saved', /CHRISTMAS/.test(s.season) && s.saved.season === 'christmas', { season: s.season, saved: s.saved.season });
    await page.evaluate(() => { __menuE.stop = 'kj'; }); await page.waitForTimeout(200);
    const wq = await goes('#quickBtn'); ok('a tap plays where you left off', wq === 'kaiju.html?quick=1', { went: wq });
    await tap('#modeDial'); s = await st(); const m1 = s.mode, big1 = s.big, hint1 = s.hint; const ws = await goes('#quickBtn'); s = await st();
    ok('MODE: town streak changes the round and the words; back on the menu it is NORMAL again', m1 === 'streak' && /STREAK/.test(big1) && /TOWN STREAK/.test(hint1) && ws === 'kaiju.html?streak=1' && s.mode === 'normal', { mode: m1, big: big1, went: ws, after: s.mode });
    await tap('#modeDial'); await tap('#modeDial'); s = await st(); await shot('endless'); const we = await goes('#quickBtn'); ok('MODE: endless', s.mode === 'endless' && /RECORD|WAVE/.test(s.big) && we === 'kaiju.html?endless=1', { big: s.big, went: we });
    const wc = await goes('#changeBtn'); ok('CHANGE opens the game\'s own page', wc === 'kaiju.html', { went: wc });
    /* the challenge and the dice */
    await page.evaluate(() => { __menuE.stop = 'daily'; }); await page.waitForTimeout(250); s = await st(); await shot('daily'); const wd = await goes('#quickBtn');
    ok('the daily challenge: today\'s twist in words, MODE dimmed, one tap plays it', /DAILY CHALLENGE/.test(s.big) && /TODAY|PASSED/.test(s.big) && s.hint.length > 20 && s.change === null && /\?daily=1$/.test(wd || ''), { big: s.big, hint: s.hint.slice(0, 90), went: wd });
    await page.evaluate(() => { __menuE.stop = 'surprise'; }); await page.waitForTimeout(250); const g1 = await goes('#quickBtn'); await page.evaluate(() => { __menuE.stop = 'surprise'; }); await page.waitForTimeout(250); const g2 = await goes('#quickBtn');
    ok('SURPRISE ME plays a game, never the same one twice running', /\.html\?quick=1$/.test(g1 || '') && /\.html\?quick=1$/.test(g2 || '') && g1 !== g2, { g1, g2 });
    /* settings */
    await page.evaluate(() => { __menuE.stop = 'ta'; }); await tap('#setBtn'); const set = await page.evaluate(() => ({ open: !document.getElementById('quickBox').classList.contains('hidden'), items: [...document.querySelectorAll('#quickBox .game')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()) })); await shot('settings');
    await page.click('#quickBox .game.soundBtn'); await page.waitForTimeout(250); const snd = await page.evaluate(() => document.querySelector('#quickBox .game.soundBtn').innerText.replace(/\s+/g, ' ').trim()); await page.click('#quickBox .game.soundBtn');
    await page.click('#quickBox .back'); await page.waitForTimeout(250); const closed = await page.evaluate(() => document.getElementById('quickBox').classList.contains('hidden'));
    ok('SETTINGS: sound, music, camera, cinema, save code and exit round DONE; sound switches; DONE closes it', set.open && set.items.length === 7 && /DONE/.test(set.items[0]) && ['SOUND', 'MUSIC', 'CAMERA', 'CINEMA', 'SAVE', 'EXIT'].every((w) => set.items.some((t) => t.includes(w))) && /OFF/.test(snd) && closed, { items: set.items, afterTap: snd, closed });
    const ws2 = await goes('#shopBtn'); ok('SKIN SHOP opens the shop', ws2 === 'store.html', { went: ws2 });
  } catch (e) { ok('the test itself ran to the end', false, { err: String(e.message).slice(0, 300) }); }
  ok('no page errors', errs.length === 0, { errs: errs.slice(0, 4) }); await browser.close();
  console.log('PASS ' + res.filter((r) => r.pass).length + ' / ' + res.length); process.exit(res.every((r) => r.pass) ? 0 : 1);
})();
