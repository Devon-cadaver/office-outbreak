/* Dev only: do building parts (doors, frames, windows) move away from their walls while a Havoc round is played?
   Autopilot with a horde, army and foes on, checks __hh.doors() every few seconds. Software drawing, one page.
   node tools/stress/doorsplay.cjs [levels json] [secs] */
const { open, ev } = require('./lib.cjs');
(async () => { const levels = JSON.parse(process.argv[2] || '[1,3]'), secs = +(process.argv[3] || 60);
  const w = await open('horde', '', { gpu: false, w: 640, h: 400 }); await w.page.waitForTimeout(8000);
  for (const lv of levels) { await ev(w.page, `(__hh.start(${lv}), 1)`); await w.page.waitForTimeout(800); console.log('level', lv, 'start', await ev(w.page, '__hh.doors()'));
    await ev(w.page, '(__hh.pop(80), __hh.bot(true), __hh.army && __hh.army(), 1)').catch(() => {});
    for (let t = 10; t <= secs; t += 10) { await w.page.waitForTimeout(10000); console.log(' t', t, await ev(w.page, '__hh.doors()'), 'wrecked', await ev(w.page, '__hh.info().bDone !== undefined ? __hh.info().bDone : JSON.stringify(__hh.info()).slice(0,120)')); } }
  console.log(JSON.stringify({ errs: w.errs.slice(0, 4) })); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
