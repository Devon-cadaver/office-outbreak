/* Dev only: the radio plays on while away (alt-tab, hidden), only the game stops. Software drawing, one page. */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 640, h: 400 }); await w.page.waitForTimeout(8000); await w.page.mouse.click(320, 200); await w.page.waitForTimeout(800);
  const r = await w.page.evaluate(async () => { const m = await import('/src/audio.js'); const out = {}; m.unlockAudio(); m.playSongs(); m.setMusicDuck(1); await new Promise((r) => setTimeout(r, 1500));
    out.start = m.songState() && !m.songState().paused; document.hasFocus = () => false; window.dispatchEvent(new Event('blur')); await new Promise((r) => setTimeout(r, 600));
    out.state = __hh.info().state; m.setMusicDuck(0); await new Promise((r) => setTimeout(r, 800)); out.awayPlaying = !m.songState().paused;
    document.hasFocus = () => true; window.dispatchEvent(new Event('focus')); m.setMusicDuck(0); await new Promise((r) => setTimeout(r, 400)); out.backPausedGameStillPlays = !m.songState().paused;
    m.setMusicDuck(1); out.resumed = !m.songState().paused; m.setMusicDuck(0); await new Promise((r) => setTimeout(r, 300)); out.laterPauseStops = m.songState().paused; return out; });
  console.log(JSON.stringify(r)); console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
