/* Dev only: how loud the games' own effects are against a song. Renders effects offline (no speakers, no game page) through the game's
   sound chain and measures the peak and the loudest 100 ms (RMS); then a song from the radio the same way, and what the two add up to.
   node tools/stress/mixlevel.cjs */
const { launch, BASE } = require('./pw.cjs');
const LIST = [['ray'], ['rayLite'], ['zap'], ['crunch', false], ['crunch', true], ['boom'], ['blast'], ['stomp', 2], ['hurt'], ['pop'], ['click'], ['FIGHT']];
(async () => { const { browser, ctx } = await launch({ diag: false }); const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(BASE + 'package.json'); const db = (v) => +(20 * Math.log10(Math.max(1e-6, v))).toFixed(1);
  const song = await page.evaluate(async () => { const ac = new OfflineAudioContext(1, 44100, 44100); const a = await (await fetch('/music/beam-beam-baby.mp3')).arrayBuffer(); const b = await ac.decodeAudioData(a); const d = b.getChannelData(0), SR = b.sampleRate; let pk = 0, best = 0; const W = Math.floor(SR * 0.1);
    for (let i = Math.floor(SR * 30); i < Math.min(d.length, SR * 60) - W; i += W) { let s = 0; for (let j = 0; j < W; j++) { const x = d[i + j]; s += x * x; pk = Math.max(pk, Math.abs(x)); } best = Math.max(best, Math.sqrt(s / W)); } return { pk, rms: best }; });
  console.log(JSON.stringify({ name: 'SONG file (30 to 60 s)', peak: +song.pk.toFixed(3), loud100ms: +song.rms.toFixed(3), peakDb: db(song.pk), loudDb: db(song.rms) }));
  for (const [name, arg] of LIST) { const r = await page.evaluate(async ([name, arg]) => { const runs = []; for (let k = 0; k < 4; k++) {
      const SR = 44100; let oc; const Real = window.__AC || (window.__AC = window.AudioContext); window.AudioContext = function () { oc = new OfflineAudioContext(1, SR * 3, SR); return oc; };
      const m = await import('/src/audio.js?r=' + name + k + Math.random()); m.unlockAudio();
      if (name === 'FIGHT') { /* a busy second in the walker: a tapped shot, two automatic ones, a building coming down and a hit taken */ m.sfx.ray(); m.sfx.zap(); m.sfx.rayLite(); m.sfx.crunch(true); m.sfx.boom(); m.sfx.hurt(); m.sfx.stomp(2); } else m.sfx[name](arg);
      const b = await oc.startRendering(), d = b.getChannelData(0); let pk = 0, best = 0; const W = Math.floor(SR * 0.1);
      for (let i = 0; i < d.length - W; i += W) { let s = 0; for (let j = 0; j < W; j++) { const x = d[i + j]; s += x * x; pk = Math.max(pk, Math.abs(x)); } best = Math.max(best, Math.sqrt(s / W)); } runs.push({ pk, rms: best }); }
    const av = (k) => runs.reduce((a, r) => a + r[k], 0) / runs.length, mx = Math.max(...runs.map((r) => r.pk)); return { pk: av('pk'), mx, rms: av('rms') }; }, [name, arg]);
    console.log(JSON.stringify({ name: name + (arg !== undefined ? ':' + arg : ''), peak: +r.pk.toFixed(3), worstPeak: +r.mx.toFixed(3), loud100ms: +r.rms.toFixed(3), peakDb: db(r.pk), loudDb: db(r.rms) })); }
  console.log('errs', errs.length, errs[0] || ''); await browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
