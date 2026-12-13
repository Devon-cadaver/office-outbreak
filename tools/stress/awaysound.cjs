/* dev only: leaving the page and coming back. Fakes the page being hidden and shown again, and reads the sound engine and the song.
   Software drawing, one page. node tools/stress/awaysound.cjs [game] */
const { open, ev } = require('./lib.cjs');
(async () => { const g = process.argv[2] || 'horde', w = await open(g, '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(6000); if (g === 'horde') await ev(w.page, '(__hh.start(1), 1)'); await w.page.waitForTimeout(1500); await w.page.mouse.click(400, 250); await w.page.waitForTimeout(3000);
  const read = async () => { await w.page.waitForTimeout(400); return ev(w.page, `JSON.stringify({ ctx: __sfx.ctx() && __sfx.ctx().state, song: __sfx.songNow() })`); };
  console.log('before ', await read());
  await ev(w.page, `(Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }), document.dispatchEvent(new Event('visibilitychange')), 1)`); console.log('hidden ', await read());
  await ev(w.page, `(Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }), document.dispatchEvent(new Event('visibilitychange')), 1)`); console.log('back   ', await read());
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
