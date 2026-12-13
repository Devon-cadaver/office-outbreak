/* Dev only: when Havoc wrecks a house, does anything of it (door, frame, porch, windows) stay standing on the empty lot?
   Wrecks 40 buildings with loose parts on each level, then lists the parts still drawn, and takes a picture of one wrecked lot.
   Software drawing, one page.  node tools/stress/houseghosts.cjs [levels json] */
const path = require('path');
const { open, ev } = require('./lib.cjs');
(async () => { const levels = JSON.parse(process.argv[2] || '[1,2,3]');
  const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(8000);
  for (const lv of levels) { await ev(w.page, `(__hh.start(${lv}), 1)`); await w.page.waitForTimeout(1500);
    console.log('level', lv, 'wrecked', await ev(w.page, '__hh.ghosts(40)')); await w.page.waitForTimeout(2500);
    console.log('level', lv, await ev(w.page, '__hh.ghosts()'));
    console.log(' shot', await ev(w.page, '__hh.houseAt ? __hh.houseAt(0, 2.5, 0.6) : 0')); await w.page.waitForTimeout(1000);
    await w.page.screenshot({ path: path.join(__dirname, 'results', `houseghost-l${lv}.png`) }); }
  console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
