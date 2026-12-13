/* Dev only: does a round pause when the window loses focus (alt-tab), and does the radio stay on? Software drawing, one page. */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 640, h: 400 }); await w.page.waitForTimeout(8000);
  await w.page.mouse.click(320, 200); await w.page.waitForTimeout(1500);
  const before = await ev(w.page, '__hh.info().state');
  await ev(w.page, "(document.hasFocus = () => false, window.dispatchEvent(new Event('blur')), 1)"); await w.page.waitForTimeout(1500);
  const after = await ev(w.page, '__hh.info().state');
  const radio = await w.page.evaluate(() => import('/src/audio.js').then((m) => JSON.stringify(m.songState())));
  console.log(JSON.stringify({ before, after, radio })); console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
