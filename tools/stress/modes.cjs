/* Dev only (software drawing, one page at a time): Blob Unleashed! and Horde Havoc! in the DAILY CHALLENGE, TOWN STREAK and ENDLESS modes.
   endless: no clock, a wave comes (it is hurried along), people arrive, a wrecked building is put back by the crews, and the score screen
   has the ENDLESS line. streak: a won town goes straight on to the next (L2, 🔥 2), a lost one ends the streak with its line. daily: the
   page's clock is moved to a day whose challenge is this game, and winning pays the daily line. Software drawing runs the game slowly,
   so every step waits for the game itself rather than for a fixed time.
   node tools/stress/modes.cjs <bl | hh> <endless | streak | daily> */
const { launch, deadline, BASE } = require('./pw.cjs');
const fs = require('fs'), path = require('path');
const game = process.argv[2] || 'bl', mode = process.argv[3] || 'endless', H = game === 'bl' ? '__bl' : '__hh', page0 = game === 'bl' ? 'blob.html' : 'horde.html';
deadline(420000, 'modes ' + game + ' ' + mode);
/* the day offset that makes today's daily challenge this game (the same sum as fun.js) */
function dayShift() { const s = fs.readFileSync(path.join(__dirname, '../../src/fun.js'), 'utf8'), a = s.indexOf('export const GAMES ='), b = s.indexOf('export function daily()');
  const dayGame = new Function(s.slice(a, b).replace('export const', 'const').replace(/const p2[\s\S]*/, '') + ';return dayGame;')(), d = new Date(), n = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
  for (let k = 0; k < 14; k++) if (dayGame(n + k)[0] === game) return k; return -1; }
(async () => { const k = mode === 'daily' ? dayShift() : 0; if (k < 0) throw new Error('no day for ' + game);
  const init = k ? `(() => { const R = Date, off = ${k} * 86400000; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } } window.Date = D; })();` : null;
  const { browser, ctx } = await launch({ gpu: false, w: 800, h: 500, init }); const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 400))); page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  const ev = (x) => page.evaluate(x), lvl = () => ev("document.getElementById('taLevel').textContent"), goal = () => ev("document.getElementById('taGoalLine').innerText"), out = {};
  const until = (x, ms = 60000) => page.waitForFunction(x, null, { timeout: ms, polling: 250 }).then(() => true, () => false);
  const STATE = game === 'bl' ? '__bl.state' : '__hh.info().state', over = () => until(STATE + " === 'over' && document.getElementById('taGoalLine').innerText.length > 0", 120000);
  const PEOPLE = game === 'bl' ? '__bl.people.length' : '__hh.info().people';
  await page.goto(BASE + page0 + '?nocoach&' + mode + '=1', { waitUntil: 'load', timeout: 60000 }); out.playing = await until(STATE + " === 'play'", 60000); await page.waitForTimeout(3000);
  out.mode = await ev(H + '.mode'); out.level = await lvl();
  if (mode === 'endless') {
    const t0 = await ev("document.getElementById('taTime').textContent"); out.people0 = await ev(PEOPLE);
    await ev(H + '.waves.tick(Math.max(0, 45 - ' + H + '.waves.secs - 0.1))'); out.waveSeen = await until(H + '.waves.n === 2', 30000); await page.waitForTimeout(500);
    out.levelAfter = await lvl(); out.people1 = await ev(PEOPLE); out.clock = t0 + ' -> ' + await ev("document.getElementById('taTime').textContent");
    /* wreck buildings away from the player, then let the crews come early */
    out.wrecked = await ev(game === 'hh' ? '__hh.ghosts(2)' : '(() => { __bl.grow(3); const c = __bl.blob.G.c, l = __bl.solids.filter((b) => !b.done && !b.poi && b.h < 2.5).sort((p, q) => Math.hypot(p.cx - c.x, p.cz - c.z) - Math.hypot(q.cx - c.x, q.cz - c.z)); const b = l[0]; if (!b) return 0; __bl.at(b.cx, b.cz); return 1; })()');
    out.gone = await until(H + '.bDone > 0', 90000); out.bDone0 = await ev(H + '.bDone'); out.waiting = await ev(H + '.rebuilder.waiting');
    if (game === 'bl') { await ev('(() => { const c = __bl.blob.G.c; __bl.at(c.x + 30, c.z + 30); })()'); await page.waitForTimeout(1500); }
    await ev(H + '.rebuilder.tick(0, 1e9)'); out.building = await ev(H + '.rebuilder.building'); await ev(H + '.rebuilder.tick(5, 1e9)'); await page.waitForTimeout(500); out.bDone1 = await ev(H + '.bDone');
    await page.screenshot({ path: path.join(__dirname, 'results', 'modes-' + game + '-endless-play.png') });
    await ev(H + ".finish('dead')"); out.over = await over(); out.end = (await goal()).replace(/\s+/g, ' ').slice(0, 300); }
  if (mode === 'streak') { await ev(H + ".finish('win')"); out.cardUp = await until("(() => { const c = document.getElementById('funCard'); return !!c && c.classList.contains('show'); })()", 90000);
    out.card = await ev("(() => { const c = document.getElementById('funCard'); return c ? c.innerText.replace(/\\s+/g, ' ') : 'none'; })()");
    out.next = await until("document.getElementById('taLevel').textContent.includes('L2')", 60000); out.level2 = await lvl(); out.playing2 = await until(STATE + " === 'play'", 30000); await page.waitForTimeout(2000);
    await ev(H + ".finish('dead')"); out.over = await over(); out.end = (await goal()).replace(/\s+/g, ' ').slice(0, 300); }
  if (mode === 'daily') { await ev(H + ".finish('win')"); out.over = await over(); out.end = (await goal()).replace(/\s+/g, ' ').slice(0, 300); out.coins = await ev("localStorage.getItem('oo_coins')"); }
  await page.screenshot({ path: path.join(__dirname, 'results', 'modes-' + game + '-' + mode + '.png') });
  console.log(JSON.stringify(out, null, 1)); console.log('errs', errs.length, errs.slice(0, 3).join(' | ')); await browser.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
