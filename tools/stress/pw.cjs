/* Shared launcher for the stress harness (dev only, never in the build).
   Uses the Playwright already in the npx cache and the installed headless Chromium, with SOFTWARE rendering
   (SwiftShader) by default so tests never load the graphics card; gpu:true renders on the card for real frame times, always one small 30 fps page at a time: Sean's PC blue-screened from GPU overload once (see memory). */
const path = require('path'), fs = require('fs');
const LOCAL = (process.env.LOCALAPPDATA || '').replace(/\\/g, '/'), NPX = path.join(LOCAL, 'npm-cache/_npx'); /* (Windows: the npx cache and Playwright's browsers live under %LOCALAPPDATA%) */
function findPw() { for (const d of fs.readdirSync(NPX)) { const p = path.join(NPX, d, 'node_modules/playwright-core'); if (fs.existsSync(p)) return require(p); } throw new Error('playwright-core not found in the npx cache'); }
function findExe() { const base = path.join(LOCAL, 'ms-playwright'); for (const d of fs.readdirSync(base).filter((x) => x.startsWith('chromium_headless_shell-')).sort().reverse()) { const e = path.join(base, d, 'chrome-headless-shell-win64/chrome-headless-shell.exe'); if (fs.existsSync(e)) return e; } throw new Error('no headless chromium'); }
const BASE = process.env.GAME_URL || 'http://localhost:5188/';
/* launch(): one browser, one page at a time. fps: the rAF cap (30 by default, like every test page here). */
async function launch({ fps = 30, w = 960, h = 600, gpu = false, diag = true, init = null, mobile = false, engine = 'chromium', more = [] } = {}) { /* more: extra browser switches (keysound.cjs: the normal tap-first sound rule) */
  const { chromium, webkit } = findPw();
  if (process.env.STRESS_SOFT) gpu = false; /* STRESS_SOFT=1: software drawing even for suites that ask for the card (while someone is playing on this PC) */
  const args = gpu ? ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'];
  const browser = engine === 'webkit' ? await webkit.launch({ executablePath: path.join(LOCAL, 'ms-playwright', fs.readdirSync(path.join(LOCAL, 'ms-playwright')).filter((d) => d.startsWith('webkit-')).sort().pop(), 'Playwright.exe'), headless: true }) /* Safari's engine (Playwright's WebKit build for Windows) */
    : await chromium.launch({ executablePath: findExe(), headless: true, args: [...args, '--js-flags=--expose-gc', '--enable-precise-memory-info', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...more] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...(mobile ? { isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' } : {}) }); /* a fresh, throwaway profile every launch: the real saves in Sean's own browser are never touched */
  if (init) await ctx.addInitScript(init); /* runs before the game: broken saves, no storage, no audio... (edge suite) */
  await ctx.addInitScript(`(() => { const ms = ${1000 / fps}; const st = window.setTimeout.bind(window); window.__stSafe = st; const r = window.requestAnimationFrame.bind(window); let last = 0; window.requestAnimationFrame = (f) => r(function step(ts) { if (ts !== last && ts - last < ms - 4) return r(step); last = ts; f(ts); }); })();`);
  if (diag) await ctx.addInitScript({ path: path.join(__dirname, 'diag.js') });
  return { browser, ctx };
}
/* a hard wall-clock limit for any test, so nothing can hang the machine */
function deadline(ms, label) { return setTimeout(() => { console.error('TIMEOUT: ' + label + ' after ' + ms + ' ms'); process.exit(3); }, ms); }
module.exports = { launch, deadline, BASE };
