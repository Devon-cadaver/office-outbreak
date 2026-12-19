/* The CHANGE page (a game's own start screen) after the one-game-at-a-time menu (dev only, never in the build).
   Dec 18 2026, Sean: "Sub menus are confusing" / "I want the least amount of buttons but with all the options".
   The main menu now holds the era, the season and the town, so a game's own page keeps only its look picker, the difficulty,
   PLAY and HOW TO PLAY; the pause menu gets HOW TO PLAY as well; the score page loses its MENU button to this page.
   node tools/stress/changepage.cjs [tornado,kaiju,air,beam,blob,horde] [--shots]
   One small software-drawn page per game, one at a time. A throwaway profile is seeded: Future, town 4 open, town 2 played last. */
const fs = require('fs'), path = require('path');
const { launch, deadline, BASE } = require('./pw.cjs'); deadline(8 * 60000, 'changepage');
const G = { tornado: ['tornado.html', 'ta', '__ta'], kaiju: ['kaiju.html', 'kj', '__kj'], air: ['airraid.html', 'ar', '__ar'], beam: ['beamup.html', 'bu', '__bu'], blob: ['blob.html', 'bl', '__bl'], horde: ['horde.html', 'hh', '__hh'] };
const args = process.argv.slice(2), shots = args.includes('--shots'), only = (args.find((a) => !/^--/.test(a)) || Object.keys(G).join(',')).split(',');
const OUT = path.join(__dirname, 'results', 'menu'); fs.mkdirSync(OUT, { recursive: true });
const SEEN = (sel) => `(() => { const e = document.querySelector('${sel}'); if (!e) return 'none'; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden' ? 'shown' : 'hidden'; })()`;
(async () => { let bad = 0; const say = (g, what, ok, more) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + g + ': ' + what + (more !== undefined ? ' -> ' + JSON.stringify(more) : '')); };
  for (const g of Object.keys(G)) { if (!only.includes(g)) continue; const [url, key, hook] = G[g];
    const init = `try { localStorage.setItem('dc_era', 'future'); localStorage.setItem('${key}_level_future', '4'); localStorage.setItem('${key}_last_future', '2'); localStorage.setItem('oo_cine', JSON.stringify({ open: false, first: false, offV: 5 })); } catch (e) {}`;
    const { browser, ctx } = await launch({ w: 390, h: 844, gpu: false, init, mobile: true }); const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
    const ev = (x) => page.evaluate(x); const seen = (sel) => ev(SEEN(sel));
    try { await page.goto(BASE + url + '?nocoach', { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(2500);
      say(g, 'start screen shows', await seen('#taStart') === 'shown');
      for (const s of ['#taLevels', '#eraRow', '#seasonRow']) say(g, s + ' is gone from the start screen', await seen('#taStart ' + s) !== 'shown', await seen('#taStart ' + s));
      for (const s of ['#taPlay', '#taHow']) say(g, s + ' is there', await seen(s) === 'shown');
      const fit = await ev(`(() => { const p = document.getElementById('taStart'), W = innerWidth, H = innerHeight, cut = []; for (const b of p.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (!r.width || !r.height) continue; if (r.right > W + 1 || r.left < -1) cut.push((b.id || b.className || b.textContent).toString().slice(0, 18)); } return { scroll: Math.max(0, p.scrollHeight - p.clientHeight), cut, buttons: [...p.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 2).length }; })()`);
      say(g, 'start screen: no button off the sides', !fit.cut.length, fit);
      if (shots) await page.screenshot({ path: path.join(OUT, 'change-' + g + '.png') });
      if (shots) { await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(600); await page.screenshot({ path: path.join(OUT, 'change-' + g + '-wide.png') }); await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(400); }
      await ev(`document.getElementById('taPlay').click()`);
      const going = await page.waitForFunction(`(() => { const s = document.getElementById('taStart'); return !s || s.getBoundingClientRect().width < 2 || getComputedStyle(s).display === 'none'; })()`, null, { timeout: 90000, polling: 300 }).then(() => true, () => false);
      say(g, 'PLAY starts a round', going); await page.waitForTimeout(2500);
      const lv = await ev(`(() => { const h = window['${hook}']; return { level: h && h.level, last: localStorage.getItem('${key}_last_future') }; })()`);
      say(g, 'the round is the town played last (2 of 4 open)', (lv.level === undefined ? +lv.last : lv.level) === 2, lv);
      await ev(`document.getElementById('taPause').click()`); await page.waitForTimeout(900);
      say(g, 'pause menu opens', await seen('#taPaused') === 'shown');
      const hb = await ev(`(() => { const b = document.querySelector('#taPaused .howBtn'); if (!b) return null; const r = b.getBoundingClientRect(); return { w: Math.round(r.width), top: Math.round(r.top), bottom: Math.round(r.bottom), inWin: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, n: document.querySelectorAll('#taPaused .howBtn').length }; })()`);
      say(g, 'pause menu has one HOW TO PLAY button, on screen', !!hb && hb.w > 2 && hb.inWin && hb.n === 1, hb);
      if (shots) await page.screenshot({ path: path.join(OUT, 'pause-' + g + '.png') });
      await ev(`(() => { const b = document.querySelector('#taPaused .howBtn'); if (b) b.click(); })()`); await page.waitForTimeout(500);
      say(g, 'HOW TO PLAY opens from the pause menu', await ev(`!!document.querySelector('#howto.show')`));
      say(g, 'still paused under it', await seen('#taPaused') === 'shown');
      await ev(`(() => { const b = document.querySelector('#howto .skip'); if (b) b.click(); })()`); await page.waitForTimeout(300);
      say(g, 'closing it goes back to the pause menu', !(await ev(`!!document.querySelector('#howto.show')`)) && await seen('#taPaused') === 'shown');
      say(g, 'score page has no MENU button to this page', await ev(`![...document.querySelectorAll('#taEnd button')].some((b) => /^MENU$/.test(b.textContent.trim()))`));
      say(g, 'no page errors', !errs.length, errs.slice(0, 3));
    } catch (e) { say(g, 'ran to the end', false, String(e).slice(0, 200)); }
    await browser.close(); await new Promise((r) => setTimeout(r, 6000)); /* a gap between games: short, spaced runs (see memory: GPU load limit) */
  }
  console.log(bad ? 'FAILED: ' + bad : 'PASS'); process.exit(bad ? 1 : 0); })();
