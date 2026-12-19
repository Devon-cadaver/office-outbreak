/* Cinematics: the flows around them (dev only). One software-drawn page at a time.
   Since Dec 18 2026 (v1.91.1) a game's film plays when its last level is beaten (tools/stress/endfilm.cjs checks that); the opening and the
   first-time films are off for everyone and their switches are gone from the CINEMA settings. Their code is still there, so launch and first
   switch them on by hand (in the save) and check it still works; a new player gets no film at either place.
   node tools/stress/cineflow.cjs [launch|fail|robust|gallery|leak|first|games|all]
   launch:  the real start (index.html). A new player (nothing saved) gets the original intro, no film (Dec 18 2026). With OPENING CINEMATICS
            switched on in the CINEMA -> TAP TO PLAY over a film's first frame, the tap starts film and song together, the
            song plays on into the menu, the next launch plays a different film, back from a game plays none
   robust:  tab hidden mid-film (waits), resized (keeps going), graphics context lost (gives up cleanly to the menu)
   fail:    a cinematic's scene file can't load -> the menu still comes up, nothing left behind
   gallery: 🎬 CINEMA opens, a replay plays and comes back to it, the startup shuffle bag is untouched, settings switch
   leak:    12 replays in a row (skipped) -> heap, canvases, listeners and #cine stay flat
   first:   FIRST-TIME GAME FILMS (on for everyone since Dec 18 2026), a new player with nothing saved -> a game's film plays, then the game opens; a game's films in turn, then never again; none for Tornado Time!
   games:   after an opening cinematic, all six games open from the menu with no errors */
const { launch, deadline, BASE } = require('./pw.cjs');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'results', 'cine'); fs.mkdirSync(OUT, { recursive: true });
const which = process.argv[2] || 'all', want = (k) => which === 'all' || which === k;
deadline(30 * 60000, 'cineflow');
const ALL = ['lastflight', 'science', 'wall', 'pieces', 'leader', 'cow', 'fight', 'forecast', 'chasers', 'moving'];
const res = []; const ok = (name, pass, info) => { const r = { test: name, pass: !!pass, ...info }; res.push(r); console.log(JSON.stringify(r)); };
const watch = (page) => { const errs = []; page.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push('error: ' + m.text().slice(0, 200)); }); return errs; };
const cineGone = (page) => page.waitForFunction(() => !document.getElementById('cine'), null, { timeout: 60000 }).then(() => true, () => false);

(async () => {
  const { browser, ctx } = await launch({ fps: 30, w: 800, h: 450, diag: false });

  if (want('launch')) { /* the real way in (index.html, the radio out in the frame), a new player with no settings saved: TAP TO PLAY waits over a
       film's first frame with no music; the tap starts the film and its own song together; the song plays on into the menu without starting again;
       the next launch plays a different film; coming back from a game plays none */
    const page = await ctx.newPage(), errs = watch(page), SONG = { lastflight: 'napalm-requiem', science: 'the-whole-damn-world', wall: 'napalm-requiem', pieces: 'beam-beam-baby', leader: 'little-green-man-at-the-rodeo', cow: 'little-green-man-at-the-rodeo', fight: 'tatsumaki-justice', forecast: 'tornado-alley', chasers: 'what-a-beautiful-disaster', moving: 'clean-slate' };
    await page.goto(BASE + 'menu.html'); await page.evaluate(() => localStorage.removeItem('oo_cine')); await page.goto('about:blank');
    { /* a new player: the original intro, no film, TAP TO PLAY, a tap brings the menu up (Dec 18 2026: films moved to the first time a game is picked) */
      await page.goto(BASE + 'index.html'); const tapUp = await page.waitForFunction(() => { const w = document.getElementById('app').contentWindow; return w && w.__menu && w.document.body.classList.contains('tap'); }, null, { timeout: 180000 }).then(() => true, () => false);
      const a = await page.evaluate(() => { const w = document.getElementById('app').contentWindow; return { film: w.__menu.cineId || null, cineEl: !!w.document.getElementById('cine') }; });
      await page.waitForTimeout(600); await page.mouse.click(400, 300); const menu0 = await page.waitForFunction(() => document.getElementById('app').contentWindow.document.body.classList.contains('ready'), null, { timeout: 60000 }).then(() => true, () => false);
      const p = await page.evaluate(() => JSON.parse(document.getElementById('app').contentWindow.localStorage.getItem('oo_cine') || 'null'));
      ok('launch, new player: the original intro plays (no film), then TAP TO PLAY, then the menu', tapUp && !a.film && !a.cineEl && menu0, { tapUp, ...a, menu0, saved: p, errs: errs.length, errList: errs.slice(0, 3) });
      await page.evaluate(() => localStorage.setItem('oo_cine', JSON.stringify({ open: true, first: false, offV: 5 }))); await page.goto('about:blank'); /* from here: openings switched on in the save by hand (the switch left the CINEMA settings on Dec 18 2026) */ }
    const state = () => page.evaluate(() => { const w = document.getElementById('app').contentWindow, b = w.document.body.classList, c = w.__menu.cine, st = window.__radio.songState(); return { id: w.__menu.cineId, tap: b.contains('tap'), ready: b.contains('ready'), phase: c && c.phase, t: c ? +(+c.t).toFixed(2) : -1, song: st && !st.paused ? st.src : null, songT: st ? +st.t.toFixed(2) : -1, cineEl: !!w.document.getElementById('cine'), tapSeen: +getComputedStyle(w.document.getElementById('tap')).opacity > 0.5 }; });
    const open = async () => { await page.goto(BASE + 'index.html'); return page.waitForFunction(() => { const w = document.getElementById('app').contentWindow; return w && w.__menu && w.__menu.cine && w.__menu.cine.phase === 'ready'; }, null, { timeout: 120000 }).then(() => true, () => false); };
    const up1 = await open(); await page.waitForTimeout(2500); const wait1 = await state(); /* nothing moves and nothing plays until the tap */
    await page.mouse.click(400, 300); const tap1 = Date.now(); await page.waitForFunction(() => document.getElementById('app').contentWindow.__menu.cine.t > 2, null, { timeout: 60000 }).catch(() => {}); const play1 = await state(), since1 = +((Date.now() - tap1) / 1000).toFixed(2); /* (the song keeps real time; a software-drawn film runs slow, so the song is checked against the clock, not the film) */
    const menu1 = await page.waitForFunction(() => { const w = document.getElementById('app').contentWindow; return w.document.body.classList.contains('ready') && !w.document.getElementById('cine'); }, null, { timeout: 240000 }).then(() => true, () => false); /* (played to its end, no skip) */
    await page.waitForTimeout(1500); const after1 = await page.evaluate(() => { const st = window.__radio.songState(); return { song: st && !st.paused ? st.src : null, songT: st ? +st.t.toFixed(2) : -1 }; });
    const want1 = 'music/' + SONG[wait1.id] + '.mp3';
    ok('launch: TAP TO PLAY waits over the first frame, no music yet', up1 && !!SONG[wait1.id] && wait1.tap && wait1.tapSeen && !wait1.ready && wait1.t === 0 && wait1.song === null, wait1);
    ok('launch: the tap starts the film and its own song together', play1.t > 2 && !play1.tap && play1.song === want1 && play1.songT > 0.5 && play1.songT <= since1 + 0.3 && play1.songT > since1 - 2.5, { ...play1, want: want1, secondsSinceTap: since1 });
    ok('launch: the film ends on the menu and the same song plays on', menu1 && after1.song === want1 && after1.songT > play1.songT + 3, { menu1, ...after1, filmSongT: play1.songT, errs: errs.length, errList: errs.slice(0, 3) });
    await page.goto('about:blank'); const up2 = await open(); const wait2 = await state(); await page.mouse.click(400, 300); await page.waitForTimeout(1500); await page.keyboard.press('Escape');
    const menu2 = await page.waitForFunction(() => { const w = document.getElementById('app').contentWindow; return w.document.body.classList.contains('ready') && !w.document.getElementById('cine'); }, null, { timeout: 60000 }).then(() => true, () => false);
    ok('launch: the next launch plays a different film; a skip goes to the menu', up2 && menu2 && !!SONG[wait2.id] && wait2.id !== wait1.id, { first: wait1.id, second: wait2.id, menu2 });
    await page.evaluate(() => { document.getElementById('app').src = 'menu.html'; }); await page.waitForFunction(() => { const w = document.getElementById('app').contentWindow; return w && w.__menu && w.document.body.classList.contains('ready'); }, null, { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(1200); const back = await page.evaluate(() => { const w = document.getElementById('app').contentWindow; return { film: w.__menu.cineId, cineEl: !!w.document.getElementById('cine'), ready: w.document.body.classList.contains('ready'), first: w.__firstIntro('beamup.html') }; });
    ok('launch: back from a game plays no film, and opening a game plays none', !back.film && !back.cineEl && back.ready && back.first === false, back);
    await page.goto('about:blank'); await page.close();
  }

  if (want('fail')) { /* a scene file that won't load (a bad network, a broken deploy) */
    const page = await ctx.newPage(), errs = watch(page); await page.route('**/src/cine/sc_air.js*', (r) => r.abort());
    await page.goto(BASE + 'menu.html?intro=1&cine=lastflight'); await page.waitForTimeout(1500); await page.mouse.click(400, 300);
    const ready = await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 30000 }).then(() => true, () => false);
    const gone = await cineGone(page);
    const st = await page.evaluate(() => ({ canv: document.querySelectorAll('canvas').length, bag: (JSON.parse(localStorage.getItem('oo_cine') || '{}').bag || []).length }));
    ok('fail: scene file blocked -> menu comes up', ready && gone, { ready, gone, ...st, errs: errs.length });
    await page.close();
  }

  if (want('robust')) { /* tab hidden mid-film (it waits), a resize (it keeps going), the graphics context lost (it gives up cleanly to the menu) */
    const page = await ctx.newPage(), errs = watch(page);
    await page.goto(BASE + 'menu.html?intro=1&cine=cow'); await page.waitForFunction(() => window.__menu && window.__menu.cine && window.__menu.cine.phase === 'ready', null, { timeout: 60000 });
    await page.mouse.click(400, 300); await page.waitForFunction(() => window.__menu.cine && window.__menu.cine.t > 1.5, null, { timeout: 30000 });
    const hide = (h) => page.evaluate((h) => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: h ? 'hidden' : 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, h);
    await hide(true); const t0 = await page.evaluate(() => window.__menu.cine.t); await page.waitForTimeout(2000); const t1 = await page.evaluate(() => window.__menu.cine.t);
    await hide(false); await page.waitForTimeout(1500); const t2 = await page.evaluate(() => window.__menu.cine && window.__menu.cine.t);
    ok('robust: tab hidden pauses it, back resumes', t1 - t0 < 0.2 && t2 > t1, { t0, t1, t2 });
    await page.setViewportSize({ width: 390, height: 780 }); await page.waitForTimeout(800); await page.setViewportSize({ width: 800, height: 450 }); await page.waitForTimeout(800);
    const still = await page.evaluate(() => { const c = window.__menu.cine; return c && c.phase; });
    ok('robust: resized twice mid-film, still playing', still === 'play' || still === 'logo', { phase: still, errs: errs.length });
    await page.evaluate(() => { const gl = document.querySelector('#cine canvas').getContext('webgl2') || document.querySelector('#cine canvas').getContext('webgl'); gl.getExtension('WEBGL_lose_context').loseContext(); });
    const ready = await page.waitForFunction(() => document.body.classList.contains('ready') && !document.getElementById('cine'), null, { timeout: 30000 }).then(() => true, () => false);
    ok('robust: graphics context lost -> menu', ready, { errs: errs.length, errList: errs.slice(0, 3) });
    await page.close();
  }

  if (want('gallery') || want('leak')) {
    const page = await ctx.newPage(), errs = watch(page), cdp = await ctx.newCDPSession(page);
    await page.goto(BASE + 'menu.html'); await page.waitForTimeout(1500);
    /* a player who has seen every cinematic once (startup) and has a shuffle bag going */
    await page.evaluate((ids) => { const s = JSON.parse(localStorage.getItem('oo_cine') || '{}'); s.seen = Object.fromEntries(ids.map((i) => [i, 1])); s.bag = ids.slice(3); s.last = ids[2]; localStorage.setItem('oo_cine', JSON.stringify(s)); }, ALL);
    await page.reload(); await page.waitForFunction(() => document.body.classList.contains('ready') || !!document.querySelector('.cineBtn'), null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const bag0 = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('oo_cine')).bag));
    const openBox = async () => { await page.evaluate(() => window.__cineOpen()); return page.waitForSelector('#cineBox .card[data-id]', { timeout: 10000 }).then(() => true, () => false); };
    const replay = async (id) => { await page.click('#cineBox [data-p="' + id + '"]'); const started = await page.waitForFunction(() => { const c = document.getElementById('cine'); return c && window.getComputedStyle(document.getElementById('cineBox')).display === 'none'; }, null, { timeout: 30000 }).then(() => true, () => false);
      await page.waitForFunction(() => !!document.querySelector('#cine canvas'), null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1500); await page.keyboard.press('Escape');
      const back = await page.waitForFunction(() => !document.getElementById('cine') && document.getElementById('cineBox') && window.getComputedStyle(document.getElementById('cineBox')).display !== 'none', null, { timeout: 30000 }).then(() => true, () => false); await page.waitForTimeout(800); /* (the director eats taps for 0.65 s after it ends, so a skip tap never lands on what is underneath) */ return { started, back }; };

    if (want('gallery')) {
      const opened = await openBox(); const n0 = await page.evaluate(() => document.querySelectorAll('#cineBox .card[data-id]').length);
      const r = opened ? await replay('cow') : {}; const st = await page.evaluate(() => JSON.parse(localStorage.getItem('oo_cine')));
      const bagSame = JSON.stringify(st.bag) === bag0;
      ok('gallery: open, replay, come back; bag untouched', opened && r.started && r.back && bagSame && n0 === ALL.length, { cards: n0, ...r, bagSame, seenCow: st.seen.cow, errs: errs.length });
      /* settings (Dec 18 2026): one switch, ENDING FILMS, and the reduced motion buttons; the opening, first-time and shuffle switches are gone */
      const gone = await page.evaluate(() => ['open', 'first', 'rand', 'avoid'].every((k) => !document.querySelector('#cineBox input[data-k=' + k + ']')) && !document.querySelector('#cineBox select[data-k=pick]'));
      const end0 = await page.evaluate(() => JSON.parse(localStorage.getItem('oo_cine')).end); await page.click('#cineBox input[data-k=end]'); await page.click('#cineBox [data-rm="true"]');
      const p = await page.evaluate(() => JSON.parse(localStorage.getItem('oo_cine'))); await page.click('#cineBox input[data-k=end]'); await page.click('#cineBox [data-rm="null"]'); const p2 = await page.evaluate(() => JSON.parse(localStorage.getItem('oo_cine')));
      ok('gallery: settings switch and save', gone && end0 === true && p.end === false && p.reduced === true && p2.end === true, { oldSwitchesGone: gone, end0, end: p.end, reduced: p.reduced, endBack: p2.end });
      await page.click('#cineBox [data-a=done]'); const closed = await page.evaluate(() => !document.getElementById('cineBox'));
      ok('gallery: DONE closes it', closed, {});
    }

    if (want('leak')) {
      const meas = async () => { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(300); await cdp.send('HeapProfiler.collectGarbage');
        const m = await cdp.send('Performance.getMetrics').catch(() => null); const g = (k) => m && (m.metrics.find((x) => x.name === k) || {}).value;
        const dom = await page.evaluate(() => ({ canv: document.querySelectorAll('canvas').length, cine: document.querySelectorAll('#cine').length, styles: document.querySelectorAll('style').length }));
        return { heapMB: +(g('JSHeapUsedSize') / 1048576).toFixed(1), nodes: g('Nodes'), listeners: g('JSEventListeners'), docs: g('Documents'), ...dom }; };
      await cdp.send('Performance.enable'); if (!await page.$('#cineBox')) await openBox();
      const ids = ['lastflight', 'science', 'wall', 'pieces', 'leader', 'fight', 'lastflight', 'science', 'wall', 'pieces', 'leader', 'fight'];
      await replay('cow'); const m0 = await meas(); const each = [];
      for (const id of ids) { const r = await replay(id); if (!r.back) each.push(id + ': did not come back'); }
      const m1 = await meas();
      ok('leak: 12 replays in a row', !each.length && m1.cine === 0 && m1.canv <= m0.canv && m1.listeners - m0.listeners < 40 && m1.heapMB - m0.heapMB < 12, { before: m0, after: m1, problems: each, errs: errs.length, errList: errs.slice(0, 5) });
    }
    await page.close();
  }

  if (want('first')) {
    const page = await ctx.newPage(), errs = watch(page);
    await page.goto(BASE + 'menu.html'); await page.waitForTimeout(1200);
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('oo_cine') || '{}'); void s; localStorage.removeItem('oo_cine'); localStorage.removeItem('oo_first_song_bu'); }); /* (a new player, nothing saved) */
    await page.reload(); await page.waitForTimeout(1500);
    const newNone = await page.evaluate(() => window.__firstIntro('beamup.html?quick=1')); /* Dec 18 2026: no film the first time a game is picked */
    await page.evaluate(() => localStorage.setItem('oo_cine', JSON.stringify({ first: true, offV: 5 }))); await page.reload(); await page.waitForTimeout(1500); /* (from here: first-time films switched on in the save by hand) */
    const took = await page.evaluate(() => window.__goGame('beamup.html?quick=1')); /* (as QUICK PLAY and SURPRISE ME send it) */
    const played = await page.waitForFunction(() => !!document.getElementById('cine'), null, { timeout: 30000 }).then(() => true, () => false);
    await page.waitForFunction(() => !!document.querySelector('#cine canvas'), null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1500);
    const which = await page.evaluate(() => (document.querySelector('#cine .ttl') || {}).textContent || ''); /* the film on screen, by its title card */
    await page.keyboard.press('Escape');
    const went = await page.waitForURL(/beamup\.html\?quick=1$/, { timeout: 90000 }).then(() => true, () => false);
    await page.goto('about:blank'); await page.goto(BASE + 'menu.html'); await page.waitForTimeout(1200);
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('oo_cine')));
    const song = await page.evaluate(() => localStorage.getItem('oo_first_song_bu')), none = await page.evaluate(() => window.__firstIntro('store.html')); /* (not a game: no film) */
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('oo_cine')); s.firstDone.bu = 3; localStorage.setItem('oo_cine', JSON.stringify(s)); }); await page.reload(); await page.waitForTimeout(1200);
    const again = await page.evaluate(() => window.__firstIntro('beamup.html'));
    ok('first-time film: a new player gets none; switched on by hand, a game picked plays its first film, then the game opens at the address asked for; none left -> none; a page that is not a game has none', newNone === false && played && went && /WE COME IN PIECES/.test(which) && s.first === true && s.firstDone.bu === 1 && song === '1' && none === false && again === false, { played, seenNow: which, went, first: s.first, firstDone: s.firstDone, ownSongMarked: song, notAGame: none, again, errs: errs.filter((e) => !/beamup|three|WebGL/i.test(e)).length });
    void took; await page.close();
  }

  if (want('games')) {
    for (const g of ['tornado.html', 'kaiju.html', 'airraid.html', 'beamup.html', 'blob.html', 'horde.html']) {
      const page = await ctx.newPage(), errs = watch(page);
      await page.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('oo_cine') || '{}'); s.first = false; localStorage.setItem('oo_cine', JSON.stringify(s)); } catch { /* none */ } }); /* (introductions off here: the first test switched them on) */
      await page.goto(BASE + 'menu.html?intro=1&cine=cow'); await page.waitForFunction(() => window.__menu && window.__menu.cine && window.__menu.cine.phase === 'ready', null, { timeout: 60000 }).catch(() => {});
      await page.mouse.click(400, 300); await page.waitForTimeout(1500); await page.keyboard.press('Escape');
      const ready = await page.waitForFunction(() => document.body.classList.contains('ready') && !document.getElementById('cine'), null, { timeout: 30000 }).then(() => true, () => false);
      await page.evaluate((h) => window.__goGame(h), g);
      const went = await page.waitForURL(new RegExp(g.replace('.', '\\.')), { timeout: 30000 }).then(() => true, () => false);
      await page.waitForTimeout(6000); const canv = await page.evaluate(() => document.querySelectorAll('canvas').length).catch(() => -1);
      ok('game opens after the cinematic: ' + g, ready && went && !errs.length && canv > 0, { ready, went, canv, errs });
      await page.goto('about:blank'); await page.close();
    }
  }

  fs.writeFileSync(path.join(OUT, 'flow-' + which + '.json'), JSON.stringify(res, null, 1));
  console.log('PASS ' + res.filter((r) => r.pass).length + ' / ' + res.length);
  await browser.close(); process.exit(0);
})();
