/* Blob sound levels (dev only): renders Blob sounds offline (no speakers, no game page) through the game's own sound chain and
   measures peak, loudness (RMS over the loud part) and how much of it is above 300 Hz, the part a phone speaker can play.
   node tools/stress/sndlevel.cjs */
const { launch, BASE } = require('./pw.cjs');
const LIST = [['swallow', {}], ['chomp', {}], ['gulp', { kind: 'building' }], ['gulp', {}], ['splat', { big: 2 }], ['smash', {}], ['bite', {}], ['grab', {}], ['hurt', {}]];
(async () => { const { browser, ctx } = await launch({ diag: false }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(BASE + 'package.json'); const out = [];
  for (const [name, o] of LIST) { const r = await page.evaluate(async ([name, o]) => { const runs = []; for (let k = 0; k < 5; k++) {
      const SR = 44100; let oc; window.AudioContext = function () { oc = new OfflineAudioContext(1, SR * 2, SR); return oc; };
      const m = await import('/src/blob/sound.js?r=' + name + k + Math.random()); m.unlock(); m.sfx(name, o); const b = await oc.startRendering(), d = b.getChannelData(0);
      let pk = 0, a1 = 0, y1 = 0, x1 = 0, len = 0, s = 0, sh = 0; const c = Math.exp(-2 * Math.PI * 300 / SR); /* a one-pole high-pass at 300 Hz, twice */ let x2 = 0, y2 = 0;
      for (let i = 0; i < d.length; i++) { const x = d[i]; pk = Math.max(pk, Math.abs(x)); const h1 = c * (y1 + x - x1); x1 = x; y1 = h1; const h2 = c * (y2 + h1 - x2); x2 = h1; y2 = h2; s += x * x; sh += h2 * h2; if (Math.abs(x) > 0.002) len = i; }
      runs.push({ pk, en: s / SR * 1000, hi: sh / SR * 1000, dur: len / SR }); } /* energy (x1000) over the whole sound, all of it and the part above 300 Hz; dur: until it fades under 0.002 */
    const av = (k) => +(runs.reduce((a, r) => a + r[k], 0) / runs.length).toFixed(3); return { peak: av('pk'), energy: av('en'), energyAbove300Hz: av('hi'), secs: av('dur') }; }, [name, o]);
    const row = { name: name + (o.kind ? ':' + o.kind : ''), ...r }; out.push(row); console.log(JSON.stringify(row)); }
  console.log('errs', errs.length, errs[0] || ''); await browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
