/* The main menu's one radar (dev only, never in the build). Dec 18 2026, Sean: "make it obvious that tornado time is the main game, the bonus
   games are separate". One small software-drawn page at a time.   node tools/stress/menuflow.cjs
   Checks: the first screen has the main game in the middle (tagged MAIN GAME) and five blips tagged BONUS; the middle goes straight into
   Tornado Time! (?quick=1); a bonus blip goes straight into its game; SURPRISE ME goes straight into a game, never the same one twice
   running, in the saved era (set to Future here); PICK A TOWN lists all six and opens a game's own start screen (no ?quick); CHALLENGES
   lists the daily challenge, the town streak and endless, each opens its own screen, and BACK comes back; no page errors. */
const { launch, deadline, BASE } = require('./pw.cjs'); deadline(15 * 60000, 'menuflow');
(async () => {
  const { browser, ctx } = await launch({ fps: 30, w: 390, h: 844, diag: false, mobile: true });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('dc_era')) localStorage.setItem('dc_era', 'future'); const s = JSON.parse(localStorage.getItem('oo_cine') || '{}'); s.first = false; s.open = false; s.offV = 4; localStorage.setItem('oo_cine', JSON.stringify(s)); } catch (e) { /* none */ } }); /* (films off here: this test is about the trip into the game) */
  const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 160)));
  const res = [], ok = (name, pass, info) => { res.push({ name, pass: !!pass }); console.log(JSON.stringify({ test: name, pass: !!pass, ...info })); };
  const menu = async () => { await page.goto('about:blank'); await page.goto(BASE + 'menu.html'); await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 }); await page.waitForTimeout(700); };
  const went = (re) => page.waitForURL(re, { timeout: 30000 }).then(() => new URL(page.url()), () => null);
  await menu();
  const first = await page.evaluate(() => ({ mid: (document.querySelector('#radar #quickBtn') || {}).innerText || '', blips: [...document.querySelectorAll('#radar .choice.bz')].map((b) => b.innerText.replace(/\s+/g, ' ')), under: [...document.querySelectorAll('.rbar.rplay .rb')].map((w) => w.innerText.replace(/\s+/g, ' ').trim()), settings: [...document.querySelectorAll('.rbar.rset .rb')].map((w) => w.innerText.trim()) }));
  ok('first screen: the main game in the middle, five bonus blips round it', /MAIN GAME/.test(first.mid) && /TORNADO TIME!/.test(first.mid) && /PLAY/.test(first.mid) && /LEVEL \d/.test(first.mid) && first.blips.length === 5 && first.blips.every((t) => /^BONUS /.test(t)) && first.under.length === 5 && first.settings.length === 6, { ...first, mid: first.mid.replace(/\s+/g, ' ') });
  await page.click('#quickBtn'); let u = await went(/tornado\.html/); ok('the middle goes straight into Tornado Time!', u && u.search === '?quick=1', { url: u && u.pathname + u.search });
  await menu(); await page.click('#radar .choice.bz[data-go="blob.html"]'); u = await went(/blob\.html/); ok('a bonus blip goes straight into its game', u && u.search === '?quick=1', { url: u && u.pathname + u.search });
  const trips = []; for (let i = 0; i < 4; i++) { await menu(); await page.click('#surpriseBtn'); u = await went(/quick=1/); if (!u) break; await page.waitForSelector('#eraRow .eraBtn.on', { state: 'attached', timeout: 60000 }).catch(() => {}); trips.push({ game: u.pathname.split('/').pop(), query: u.search, era: await page.evaluate(() => (document.querySelector('#eraRow .eraBtn.on') || {}).title || '') }); }
  ok('SURPRISE ME: straight in, a different game each time, in the saved era', trips.length === 4 && trips.every((t, i) => t.query === '?quick=1' && t.era === 'Future' && (!i || t.game !== trips[i - 1].game)), { trips });
  await menu(); await page.click('#townsBtn'); await page.waitForSelector('#quickBox .game', { timeout: 10000 }); const towns = await page.evaluate(() => ({ h: document.querySelector('#quickBox h2').innerText, games: [...document.querySelectorAll('#quickBox .game')].map((g) => g.dataset.go), mid: document.querySelector('#quickBox .game.mid').dataset.go }));
  await page.click('#quickBox .game[data-go="kaiju.html"]'); u = await went(/kaiju\.html/); ok('PICK A TOWN lists all six and opens the game\'s own start screen', u && u.search === '' && towns.games.length === 6 && towns.mid === 'tornado.html', { ...towns, url: u && u.pathname + u.search });
  await menu(); await page.click('#bonusBtn'); await page.waitForSelector('#quickBox .game', { timeout: 10000 }); const fun = await page.evaluate(() => [...document.querySelectorAll('#quickBox .game')].map((g) => g.dataset.fun)); const seen = [];
  for (const k of fun) { await page.click('#quickBox .game[data-fun="' + k + '"]'); await page.waitForTimeout(300); seen.push(await page.evaluate(() => ({ h: document.querySelector('#quickBox h2').innerText, n: document.querySelectorAll('#quickBox .game').length }))); await page.click('#quickBox .back'); await page.waitForTimeout(300); }
  const backTo = await page.evaluate(() => document.querySelector('#quickBox h2').innerText); await page.click('#quickBox .back'); await page.waitForTimeout(300); const closed = await page.evaluate(() => document.getElementById('quickBox').classList.contains('hidden'));
  ok('CHALLENGES: daily, streak and endless each open, BACK comes back, then closes', fun.length === 3 && seen.length === 3 && seen.every((s) => s.n >= 1) && /CHALLENGES/.test(backTo) && closed, { fun, seen, backTo, closed });
  await page.click('#quickBox', { trial: true }).catch(() => {}); ok('no page errors', !errs.length, { errs });
  console.log('PASS ' + res.filter((r) => r.pass).length + ' / ' + res.length); await browser.close(); process.exit(res.every((r) => r.pass) ? 0 : 1);
})();
