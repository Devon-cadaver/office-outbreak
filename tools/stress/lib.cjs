/* Stress harness helpers (dev only). One game page at a time, software rendering, hard time limits. */
const fs = require('fs'), path = require('path');
const { launch, deadline, BASE } = require('./pw.cjs');
const OUT = path.join(__dirname, 'results'); fs.mkdirSync(OUT, { recursive: true });

/* each game: its page, its quick-start URL, its hook and how to count what is alive */
const GAMES = {
  horde: { url: 'horde.html?quick&level=3&nocoach', hook: '__hh', count: `(() => { const i = __hh.info(); return { state: i.state, zombies: i.n, people: i.people, cops: i.cops }; })()` },
  air: { url: 'airraid.html?quick=1&level=3&craft=heli&nocoach', hook: '__ar', count: `({ state: __ar.state, zombies: __ar.zombies, civs: __ar.civs, giants: __ar.giants.length, ufos: (__ar.ufos || []).length, scene: __ar.sceneN })` },
  beam: { url: 'beamup.html?nocoach&quick=1&level=1', hook: '__bu', count: `({ state: __bu.state, people: __bu.people.length, soldiers: __bu.soldiers.length, tanks: __bu.tanks.length, lifted: (__bu.lifted || []).length, scene: __bu.sceneN })` },
  blob: { url: 'blob.html?quick&level=1&nocoach', hook: '__bl', count: `({ state: __bl.state, people: __bl.people.length })` },
  tornado: { url: 'tornado.html?quick&nocoach', hook: '__ta', count: `({ people: __ta.people.length })` },
  kaiju: { url: 'kaiju.html?quick&nocoach', hook: '__kj', count: `({ keys: Object.keys(__kj).length })` },
};

/* open a game page with diagnostics; returns { browser, page, errs, cdp } */
async function open(game, extra = '', opt = {}) { const G = GAMES[game]; const { browser, ctx } = await launch(opt); const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 500)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  const cdp = opt.engine === 'webkit' ? null : await ctx.newCDPSession(page); /* (WebKit has no CDP: no CPU slow-down, profiler or freeze stack there) */ if (cdp && opt.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: opt.cpu }); /* a slower phone or old laptop */
  await page.goto(BASE + G.url + extra, { waitUntil: 'load', timeout: 60000 });
  return { browser, ctx, page, errs, cdp, G }; }

/* evaluate with a time limit: a frozen main thread shows up as a timeout instead of hanging the harness */
async function ev(page, expr, ms = 8000) { let t; const to = new Promise((_, rej) => { t = setTimeout(() => rej(new Error('EVAL_TIMEOUT ' + ms + 'ms')), ms); }); try { return await Promise.race([page.evaluate(expr), to]); } finally { clearTimeout(t); } }

/* watchdog: an independent heartbeat from this Node process. If the page stops answering, pause it in the
   debugger and record where the main thread is stuck (the call stack), then resume. */
function watchdog(w, { every = 2000, limit = 6000, onFreeze } = {}) { let stop = false, busy = false, misses = 0; const log = [];
  const id = setInterval(async () => { if (stop || busy || w.quiet) return; /* quiet: the test itself is stalling the page on purpose */ busy = true; const t0 = Date.now();
    try { await ev(w.page, '__diag.beat()', limit); misses = 0; log.push(Date.now() - t0); if (log.length > 60) log.shift(); }
    catch (e) { misses++; const info = { at: new Date().toISOString(), misses, err: String(e.message) };
      try { await w.cdp.send('Debugger.enable'); const paused = new Promise((res) => w.cdp.once('Debugger.paused', res)); await w.cdp.send('Debugger.pause'); const p = await Promise.race([paused, new Promise((r) => setTimeout(() => r(null), 4000))]);
        if (p) info.stack = p.callFrames.slice(0, 12).map((f) => f.functionName + ' @ ' + (f.url || '').split('/').pop() + ':' + (f.location.lineNumber + 1)); await w.cdp.send('Debugger.resume').catch(() => {}); } catch (e2) { info.stackErr = String(e2.message); }
      if (onFreeze) onFreeze(info); }
    busy = false; }, every);
  return { stop: () => { stop = true; clearInterval(id); }, log }; }

/* sample frame stats and resources over a window */
async function sample(w, secs, label = '') { await ev(w.page, `__diag.mark(${JSON.stringify('sample ' + label)})`); await w.page.waitForTimeout(secs * 1000);
  return { label, frames: await ev(w.page, `__diag.frames(${secs * 1000})`), res: await ev(w.page, '__diag.res()'), count: await ev(w.page, w.G.count).catch((e) => ({ err: e.message })) }; }

async function gc(w) { await ev(w.page, 'window.gc && (gc(), gc())').catch(() => {}); await w.page.waitForTimeout(500); }
function save(name, data) { const f = path.join(OUT, name + '-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.json'); fs.writeFileSync(f, JSON.stringify(data, null, 1)); return f; }
/* a small seeded random (mulberry32), so a failing random run can be replayed from its seed */
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
module.exports = { GAMES, open, ev, watchdog, sample, gc, save, rng, deadline, OUT };
