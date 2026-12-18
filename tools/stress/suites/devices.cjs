/* Browsers and devices (dev only). All EMULATED on this PC, no real phones or tablets:
   - phone: Chromium with a touch screen, a phone browser's user agent and a portrait 412x915 screen, then landscape;
   - old phone: the same, with the CPU slowed 4x (Chrome's CPU throttling);
   - slow laptop: desktop 1366x768 with the CPU slowed 4x;
   - webkit: Safari's engine (Playwright's WebKit build for Windows), desktop size: the nearest thing here to an iPhone or Mac.
   Each game: start, touch input (taps and a drag), then 5 s of frame stats and any errors.
   node tools/stress/run.cjs devices '{"modes":["webkit"],"games":["air"]}' */
const { GAMES, open, ev, sample, save } = require('../lib.cjs');
const MODES = { phone: { w: 412, h: 915, mobile: true }, phoneLand: { w: 915, h: 412, mobile: true }, oldPhone: { w: 412, h: 915, mobile: true, cpu: 4 }, slowLaptop: { w: 1366, h: 768, cpu: 4 }, webkit: { w: 1024, h: 640, engine: 'webkit' } };
async function touchDrag(w, x0, y0, x1, y1) { if (!w.cdp) { await w.page.mouse.move(x0, y0); await w.page.mouse.down(); await w.page.mouse.move(x1, y1, { steps: 8 }); await w.page.mouse.up(); return; }
  const tp = (x, y) => [{ x, y, id: 1 }]; await w.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(x0, y0) });
  for (let i = 1; i <= 8; i++) await w.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8) }); await w.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
module.exports = async function devices({ modes = Object.keys(MODES), games = Object.keys(GAMES) } = {}) { const res = [];
  for (const m of modes) for (const g of games) { const M = MODES[m]; let w = null; const r = { mode: m, game: g, emulated: true };
    try { w = await open(g, '', { gpu: true, w: M.w, h: M.h, mobile: !!M.mobile, cpu: M.cpu || 1, engine: M.engine || 'chromium' }); await w.page.waitForTimeout(M.cpu ? 12000 : 8000);
      const cx = M.w / 2, cy = M.h / 2; if (M.mobile && w.cdp) { await w.page.touchscreen.tap(cx, cy); await w.page.waitForTimeout(300); } await touchDrag(w, cx, cy, cx + M.w * 0.2, cy - M.h * 0.15); await w.page.waitForTimeout(300); await touchDrag(w, cx, cy, cx - M.w * 0.2, cy + M.h * 0.1);
      const s = await sample(w, 5, m + ' ' + g); r.frames = s.frames; r.count = s.count; r.ua = await ev(w.page, 'navigator.userAgent.slice(0, 60)'); r.touch = await ev(w.page, "'ontouchstart' in window");
      r.ok = !w.errs.length && s.frames && s.frames.n > (process.env.STRESS_SOFT ? 12 : 50); /* (software drawing runs at 5 to 8 frames a second: there the bar is only that the game is still running) */ const f = s.frames || { cost: {}, gap: {} };
      console.log(m.padEnd(10), g.padEnd(8), r.ok ? 'OK  ' : 'FAIL', 'fps', f.fps, '1% low', f.low1, 'cost med/p99/max', f.cost.med, f.cost.p99, f.cost.max, 'gaps>50', f.gap.o50, 'calls', f.calls, 'touch', r.touch, w.errs.length ? '| ' + w.errs[0].slice(0, 160) : ''); }
    catch (e) { r.ok = false; r.fail = e.message; console.log(m, g, 'FAIL', e.message.slice(0, 200)); } finally { if (w) { r.errs = w.errs.slice(0, 5); await w.browser.close().catch(() => {}); } } res.push(r); }
  return save('devices', res); };
