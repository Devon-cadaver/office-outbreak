/* TEST DRIVE (deadcity.html?drive): a close look (dev only). One software-drawn 30 fps page: drives the car with the real keys
   through a few moves, takes a picture after each, and lays them out on one sheet (results/drive/snap-<name>.png).
   node tools/stress/drivesnap.cjs [--w=960 --h=540] [--name=x] [--mobile] */
const { launch, deadline, BASE } = require('./pw.cjs');
const fs = require('fs'), path = require('path');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const OUT = path.join(__dirname, 'results', 'drive'); fs.mkdirSync(OUT, { recursive: true });
deadline(420000, 'drivesnap');
(async () => {
  const W = +(opt.w || 960), H = +(opt.h || 540);
  const { browser, ctx } = await launch({ fps: 30, w: W, h: H, diag: false, mobile: !!opt.mobile });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /test drive/.test(m.text()))) errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
  await page.goto(BASE + 'deadcity.html?drive', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__drive && window.__drive.K.t > 0.3, null, { timeout: 120000 });
  const shots = [], log = [];
  const state = () => page.evaluate(() => { const d = window.__drive; return { x: +d.car.position.x.toFixed(2), z: +d.car.position.z.toFixed(2), h: +d.C.h.toFixed(2), sf: +d.C.sf.toFixed(2), hits: d.hits, score: d.score, fps: Math.round(d.fps), mode: d.mode, riders: d.riders.length, drop: d.drop.on }; });
  const snap = async (label) => { const s = await state(); log.push({ label, ...s }); shots.push({ label: label + ' ' + JSON.stringify(s), b: await page.screenshot({ type: 'jpeg', quality: 75 }) }); };
  const set = (o) => page.evaluate((o) => Object.assign(window.__drive.input, o), o);
  const step = async (label, keys, ms) => { await set({ gas: 0, brake: 0, left: 0, right: 0, drift: 0, ...keys }); await page.waitForTimeout(ms); await snap(label); };
  await snap('start, chase cam');
  /* the start screen (TAP TO START): it must be there, and one tap must take it away and wake the sound */
  const tapped = await page.evaluate(() => [...document.querySelectorAll('div')].some((d) => d.textContent === 'TAP TO START')); await page.mouse.click(W / 2, H / 2); await page.waitForTimeout(300); const gone = await page.evaluate(() => ![...document.querySelectorAll('div')].some((d) => d.textContent === 'TAP TO START')); const audio = await page.evaluate(() => import('/src/audio.js').then((m) => m.audioState())); log.push({ label: 'start screen', shown: tapped, gone, audio }); await snap('after the tap');
  await step('gas 2.5 s', { gas: 1 }, 2500);
  await step('gas + left', { gas: 1, left: 1 }, 900);
  await step('gas straight', { gas: 1 }, 2500);
  await page.evaluate(() => { window.__drive.mode = 1; });
  await step('driver seat, gas', { gas: 1 }, 1500);
  await step('driver seat, right', { gas: 1, right: 1 }, 900);
  await step('driver seat, gas', { gas: 1 }, 2500);
  await step('driver seat, stopped', { brake: 1 }, 1500);
  await page.evaluate(() => { window.__drive.mode = 0; });
  await step('chase cam, drift left', { gas: 1, left: 1, drift: 1 }, 1200);
  await step('chase cam, gas', { gas: 1 }, 3000);
  await step('reverse', { brake: 1 }, 2500);
  await step('rest', {}, 1000);
  /* the joystick: a drag up and to the left, then straight down */
  await set({ gas: 0, brake: 0, left: 0, right: 0, drift: 0 }); await page.mouse.move(W * 0.3, H * 0.7); await page.mouse.down(); await page.mouse.move(W * 0.3 - 30, H * 0.7 - 55, { steps: 4 }); await page.waitForTimeout(2200); await snap('stick up-left ' + JSON.stringify(await page.evaluate(() => { const i = window.__drive.input; return [+i.tx.toFixed(2), +i.tg.toFixed(2), +i.tb.toFixed(2)]; })));
  await page.mouse.move(W * 0.3, H * 0.7 + 60, { steps: 4 }); await page.waitForTimeout(2500); await snap('stick down ' + JSON.stringify(await page.evaluate(() => { const i = window.__drive.input; return [+i.tx.toFixed(2), +i.tg.toFixed(2), +i.tb.toFixed(2)]; }))); await page.mouse.up(); await page.waitForTimeout(300); await snap('stick let go');
  /* pick-up and drop-off: four townsfolk put beside the stopped car get in; the car put on the drop-off lets them out */
  await page.evaluate(() => { const d = window.__drive; d.C.vel.x = d.C.vel.z = 0; let n = 0; for (const o of d.folk) { if (o.userData.st !== 'walk' || n >= 4) continue; const a = n * 1.57 + 0.8; o.position.set(d.car.position.x + Math.cos(a) * 1.6, 0, d.car.position.z + Math.sin(a) * 1.6); n++; } });
  await page.waitForTimeout(1200); await snap('people walking to the car'); await page.waitForTimeout(2500); await snap('people in the car');
  await page.evaluate(() => { window.__drive.mode = 1; }); await step('driver seat with the drop-off arrow', { gas: 1, left: 1 }, 1500); await page.evaluate(() => { window.__drive.mode = 0; });
  await set({ gas: 0, left: 0 }); await page.evaluate(() => { const d = window.__drive; d.C.vel.x = d.C.vel.z = 0; d.car.position.x = d.drop.x - 6; d.car.position.z = d.drop.z; d.C.h = Math.PI / 2; }); await page.waitForTimeout(500); await snap('near the drop-off');
  await page.evaluate(() => { const d = window.__drive; d.C.vel.x = d.C.vel.z = 0; d.car.position.x = d.drop.x - 0.5; d.car.position.z = d.drop.z; }); await page.waitForTimeout(700); await snap('dropped off');
  const cols = 3, cw = Math.floor(1800 / cols), chh = Math.round(cw * H / W);
  const sheet = await ctx.newPage(); await sheet.setViewportSize({ width: 1800, height: Math.ceil(shots.length / cols) * (chh + 18) + 30 });
  await sheet.setContent('<body style="margin:0;background:#111;color:#fff;font:11px sans-serif"><div style="padding:6px">test drive' + (errs.length ? ' — ' + errs.length + ' errors' : '') + '</div><div style="display:grid;grid-template-columns:repeat(' + cols + ',1fr);gap:2px">' + shots.map((s) => '<div><div style="padding:1px 4px;white-space:nowrap;overflow:hidden">' + s.label.replace(/</g, '&lt;') + '</div><img src="data:image/jpeg;base64,' + s.b.toString('base64') + '" style="width:100%;display:block"></div>').join('') + '</div></body>');
  const file = path.join(OUT, 'snap-' + (opt.name || 'drive') + '.png'); await sheet.screenshot({ path: file, fullPage: true }); await sheet.close();
  console.log(JSON.stringify({ file, errs, log }, null, 0));
  await browser.close(); process.exit(0);
})();
