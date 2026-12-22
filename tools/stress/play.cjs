/* Turn-by-turn play (dev only): a tester who cannot react in real time (a language model looking at pictures) plays a game one
   short step at a time. The game's clock only moves when a step is asked for (tools/stress/turbo.cjs), so there is all the time in the
   world to look at the picture and decide. One small page, software drawing, one frame drawn per step.

   The server (one per tester, started first and left running):
     node tools/stress/play.cjs serve [port=5199] [dir of a built game, or nothing for the dev server]
   The tester's commands (each prints the picture's path and the words on screen):
     node tools/stress/play.cjs open <tornado|kaiju|airraid|beamup|blob|horde> [name]    a brand-new player, straight into a round
     node tools/stress/play.cjs look                                                    a picture of the screen as it is
     node tools/stress/play.cjs step <secs> [tap x y | hold x y | drag x1 y1 x2 y2 | keys a,d,Space]
                                               do that (a hold, a drag and keys last the whole step), let <secs> pass (6 at most), picture
     node tools/stress/play.cjs close
   Every step is also written to tools/stress/results/play/<name>.jsonl with what the game itself says (state, time, goals), which the
   tester is not shown. PLAY_PORT picks the server a command talks to. */
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = +(process.env.PLAY_PORT || 5199), OUT = path.join(__dirname, 'results', 'play');
const HOOK = { tornado: '__ta', kaiju: '__kj', airraid: '__ar', beamup: '__bu', blob: '__bl', horde: '__hh' };
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', woff2: 'font/woff2', webmanifest: 'application/manifest+json', ico: 'image/x-icon' };
if (process.argv[2] === 'serve') serve(+(process.argv[3] || PORT), process.argv[4] || ''); else client(process.argv.slice(2));

function client(a) { const body = JSON.stringify({ a }); const req = http.request({ host: '127.0.0.1', port: PORT, path: '/cmd', method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } }, (res) => { let s = ''; res.on('data', (c) => { s += c; }); res.on('end', () => { try { const r = JSON.parse(s); if (r.err) console.log('ERROR: ' + r.err); else { if (r.shot) console.log('PICTURE: ' + r.shot); if (r.t != null) console.log('GAME TIME: ' + r.t + ' s'); if (r.hud != null) console.log('WORDS ON SCREEN: ' + r.hud); if (r.note) console.log(r.note); } } catch (e) { console.log(s); } }); });
  req.on('error', (e) => console.log('ERROR: the play server is not running (' + e.message + ')')); req.end(body); }

function serve(port, root) { if (root) root = path.resolve(root); const { open } = require('./turbo.cjs'); fs.mkdirSync(OUT, { recursive: true }); let w = null, name = '', n = 0, game = '', busy = false, T0 = 0, last = Date.now();
  const base = root ? 'http://127.0.0.1:' + port + '/' : (process.env.GAME_URL || 'http://localhost:5188/');
  const HUD = `(() => { const out = [], W = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let nd; while ((nd = W.nextNode())) { const s = nd.nodeValue.replace(/\\s+/g, " ").trim(), e = nd.parentElement; if (!s || !e || /^(SCRIPT|STYLE)$/.test(e.tagName)) continue; if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue; out.push(s); } const t = out.join(" | "); return t.length > 700 ? t.slice(0, 700) + "…" : t; })()`;
  const facts = async () => { const H = HOOK[game]; try { return await w.ev(`(() => { const h = window.${H}; if (!h) return null; const g = document.getElementById('goalBtn'); const o = { state: typeof h.info === 'function' ? h.info().state : h.state, goalBtn: !!(g && g.isConnected) }; try { if (h.bot && typeof h.bot === 'object') { const b = h.bot; o.t = b.t; o.pct = b.pct; o.got = b.got; o.tLeft = b.tLeft; } } catch (e) {} try { if (h.stats) { const s = h.stats; o.abd = s.abd; o.pct = s.pct; o.pois = s.pois; o.tLeft = s.tLeft; } } catch (e) {} try { if (typeof h.info === 'function') { const i = h.info(); o.n = i.n; o.pois = i.pois; o.tLeft = i.t; o.played = i.played; } } catch (e) {} try { if (h.zombies != null) { o.z = h.zombies; o.civ = h.civs; o.tLeft = h.tLeft; o.why = h.endWhy; } } catch (e) {} return o; })()`); } catch (e) { return { err: String(e.message).slice(0, 80) }; } };
  const snap = async (extra) => { n++; const file = path.join(OUT, name + '-' + String(n).padStart(3, '0') + '.png'); await w.shot(file); const hud = await w.ev(HUD).catch(() => ''); const t = +(((await w.ev('__turbo.t')) - T0) / 1000).toFixed(1); fs.appendFileSync(path.join(OUT, name + '.jsonl'), JSON.stringify({ n, t, ...extra, facts: await facts(), errs: w.errs.length }) + '\n'); return { shot: file.replace(/\\/g, '/'), t, hud }; };
  const run = async (a) => { const cmd = a[0];
    if (cmd === 'open') { if (w) await w.close().catch(() => {}); game = a[1]; if (!HOOK[game]) return { err: 'games: ' + Object.keys(HOOK).join(', ') }; name = (a[2] || game) + '-' + new Date().toISOString().slice(11, 19).replace(/:/g, ''); n = 0;
      w = await open((root ? base : '') + game + '.html?quick', root ? { abs: true } : {}); await w.until(`window.${HOOK[game]} && !document.body.classList.contains('booting')`, 60000); await w.page.waitForTimeout(2500); await w.ev('__turbo.step(34)'); T0 = await w.ev('__turbo.t'); const r = await snap({ cmd: 'open' }); r.note = 'The screen is 800 wide and 500 high; x runs left to right, y top to bottom.'; return r; }
    if (!w) return { err: 'no game open: use open <game> first' };
    if (cmd === 'look') return snap({ cmd: 'look' });
    if (cmd === 'close') { await w.close().catch(() => {}); w = null; return { note: 'closed' }; }
    if (cmd === 'step') { const secs = Math.max(0.2, Math.min(6, +a[1] || 1)), act = a[2], v = a.slice(3).map(Number), M = w.page.mouse, K = w.page.keyboard; const ok = (k) => v.length >= k && v.slice(0, k).every((x) => Number.isFinite(x));
      if (act === 'tap') { if (!ok(2)) return { err: 'tap x y' }; await M.move(v[0], v[1]); await M.down(); await w.ev('__turbo.step(70)'); await M.up(); await w.run(secs, 2); }
      else if (act === 'hold') { if (!ok(2)) return { err: 'hold x y' }; await M.move(v[0], v[1]); await M.down(); await w.run(secs, 2); await M.up(); }
      else if (act === 'drag') { if (!ok(4)) return { err: 'drag x1 y1 x2 y2' }; await M.move(v[0], v[1]); await M.down(); await w.ev('__turbo.step(70)'); for (let i = 1; i <= 4; i++) { await M.move(v[0] + (v[2] - v[0]) * i / 4, v[1] + (v[3] - v[1]) * i / 4); await w.ev('__turbo.step(34)'); } await w.run(secs, 2); await M.up(); }
      else if (act === 'keys') { const ks = String(a[3] || '').split(',').filter(Boolean).map((k) => (k.length === 1 ? k.toLowerCase() : k === 'Space' ? ' ' : k)); for (const k of ks) await K.down(k === ' ' ? 'Space' : k); await w.run(secs, 2); for (const k of ks) await K.up(k === ' ' ? 'Space' : k); }
      else if (act) return { err: 'actions: tap x y | hold x y | drag x1 y1 x2 y2 | keys a,d,Space' };
      else await w.run(secs, 2);
      return snap({ cmd: 'step', secs, act: act || '', v: a.slice(3) }); }
    return { err: 'commands: open, look, step, close' }; };
  http.createServer((req, res) => { last = Date.now();
    if (req.method === 'POST' && req.url === '/cmd') { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', async () => { if (busy) { res.end(JSON.stringify({ err: 'busy: wait for the last command' })); return; } busy = true; let r; try { r = await run(JSON.parse(b).a || []); } catch (e) { r = { err: String(e.message).slice(0, 300) }; } busy = false; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(r)); }); return; }
    if (!root) { res.statusCode = 404; res.end('no files here'); return; }
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; res.end('not found'); return; }
    res.setHeader('content-type', MIME[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream'); fs.createReadStream(f).pipe(res); }).listen(port, '127.0.0.1', () => console.log('play server on ' + port + (root ? ' serving ' + root : ' (dev server pages)')));
  setInterval(() => { if (Date.now() - last > 40 * 60000) { console.log('idle 40 min: closing'); process.exit(0); } }, 60000); /* never left running by mistake */ }
