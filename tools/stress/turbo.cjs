/* Turbo test pages (dev only, never in the build): a game page whose clock is ours.
   The page's time (performance.now, Date.now, setTimeout, setInterval, requestAnimationFrame) is a counter we move in 33.4 ms frames,
   so a whole round can be played out in a few seconds of real time, or one step at a time with a picture after each step
   (tools/stress/play.cjs: a tester that looks, decides, moves, looks again). Drawing is switched off between pictures:
   the game still does all its sums, but nothing is sent to the screen, so software drawing costs next to nothing.
   One small page at a time, software drawing only (this PC has crashed under GPU load). */
const path = require('path'), fs = require('fs');
const LOCAL = (process.env.LOCALAPPDATA || '').replace(/\\/g, '/'), NPX = path.join(LOCAL, 'npm-cache/_npx');
function findPw() { for (const d of fs.readdirSync(NPX)) { const p = path.join(NPX, d, 'node_modules/playwright-core'); if (fs.existsSync(p)) return require(p); } throw new Error('playwright-core not found in the npx cache'); }
function findExe() { const base = path.join(LOCAL, 'ms-playwright'); for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium_headless_shell-')).sort().reverse()) { const e = path.join(base, d, 'chrome-headless-shell-win64/chrome-headless-shell.exe'); if (fs.existsSync(e)) return e; } throw new Error('no headless chromium'); }
const BASE = process.env.GAME_URL || 'http://localhost:5188/';
const CLOCK = `(() => { if (window.__turbo) return; const FR = 33.4, rST = window.setTimeout.bind(window), rSI = window.setInterval.bind(window), D0 = Date.now();
  let vt = 0, seq = 1, timers = [], rafQ = [];
  performance.now = () => vt; Date.now = () => D0 + Math.round(vt);
  window.setTimeout = (f, ms, ...a) => { const id = seq++; if (typeof f === 'function') timers.push({ id, at: vt + Math.max(0, +ms || 0), f, a }); return id; };
  window.setInterval = (f, ms, ...a) => { const id = seq++, ev = Math.max(1, +ms || 0); if (typeof f === 'function') timers.push({ id, at: vt + ev, f, a, ev }); return id; };
  window.clearTimeout = window.clearInterval = (id) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); };
  window.requestAnimationFrame = (f) => { const id = seq++; rafQ.push({ id, f }); return id; };
  window.cancelAnimationFrame = (id) => { const i = rafQ.findIndex((t) => t.id === id); if (i >= 0) rafQ.splice(i, 1); };
  const T = window.__turbo = { mode: 'real', draw: true, errs: [], frames: 0, get t() { return vt; } };
  const fail = (e) => { if (T.errs.length < 20) T.errs.push(String(e && e.stack || e).slice(0, 400)); };
  function tick(draw) { vt += FR; T.draw = draw; T.frames++;
    for (let guard = 0; guard < 500; guard++) { let k = -1; for (let i = 0; i < timers.length; i++) if (timers[i].at <= vt && (k < 0 || timers[i].at < timers[k].at)) k = i; if (k < 0) break; const t = timers[k]; if (t.ev) t.at += t.ev; else timers.splice(k, 1); try { t.f(...t.a); } catch (e) { fail(e); } }
    const q = rafQ; rafQ = []; for (const r of q) { try { r.f(vt); } catch (e) { fail(e); } } }
  rSI(() => { if (T.mode === 'real') tick(true); }, 33); /* real pace until a test takes the clock (pages load their pictures and sounds in real time) */
  /* step(ms, drawLast): play ms of game time as fast as the PC allows; promises settle between frames, and the page breathes every 8 frames */
  T.step = async (ms, drawLast = false) => { T.mode = 'hold'; const n = Math.max(1, Math.round(ms / FR)); for (let i = 0; i < n; i++) { tick(drawLast && i === n - 1); await null; if (i % 8 === 7) await new Promise((r) => rST(r, 0)); } return vt; };
  /* no drawing unless a picture is wanted */
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear']) { const o = C.prototype[k]; if (o) C.prototype[k] = function (...a) { if (T.draw) return o.apply(this, a); }; } }
})();`;
/* open(url, opt): { browser, page, errs, until, run, shot, ev, close }. url is the page and its query, e.g. 'tornado.html?quick&nocoach' */
async function open(url, { w = 800, h = 500, init = '', mobile = false, abs = false } = {}) { /* abs: url is a whole address (a built copy of the game served somewhere else) */ const { chromium } = findPw();
  const browser = await chromium.launch({ executablePath: findExe(), headless: true, args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--disable-gpu-compositing', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--mute-audio'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...(mobile ? { isMobile: true, hasTouch: true } : {}) }); /* a fresh, throwaway profile: a brand-new player every time */
  await ctx.addInitScript(CLOCK); if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 400)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await page.goto((abs ? '' : BASE) + url, { waitUntil: 'load', timeout: 60000 });
  const ev = (x, ms = 60000) => { let t; const to = new Promise((_, rej) => { t = setTimeout(() => rej(new Error('EVAL_TIMEOUT')), ms); }); return Promise.race([page.evaluate(x), to]).finally(() => clearTimeout(t)); };
  const until = (x, ms = 60000) => page.waitForFunction(x, null, { timeout: ms, polling: 250 }).then(() => true, () => false); /* at real pace */
  const run = async (secs, chunk = 2) => { let left = secs; while (left > 1e-6) { const s = Math.min(chunk, left); await ev(`__turbo.step(${Math.round(s * 1000)})`); left -= s; } };
  const shot = async (file) => { await ev('__turbo.step(34, true)'); await page.waitForTimeout(120); if (file) await page.screenshot({ path: file }); };
  return { browser, ctx, page, errs, ev, until, run, shot, close: () => browser.close() }; }
module.exports = { open, BASE };
