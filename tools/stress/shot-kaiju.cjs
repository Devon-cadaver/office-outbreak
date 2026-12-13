/* one-off: a close look at the player's Kaiju (software drawing), to check its look */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('kaiju', process.argv[2] || '', { gpu: false, w: 900, h: 700 }); await w.page.waitForTimeout(9000);
  await w.page.screenshot({ path: 'tools/stress/results/kaiju-look.png' });
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
