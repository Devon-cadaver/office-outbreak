/* Horde Havoc! (dev only, software drawing, one page): the gunship's rotor and the bomber's propellers turn while they fly */
const { open, ev } = require('./lib.cjs');
(async () => { const w = await open('horde', '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(7000);
  await ev(w.page, '(__hh.start(2), 1)'); await w.page.waitForTimeout(2500); await ev(w.page, '(__hh.army(), 1)'); await w.page.waitForTimeout(1500);
  const get = (k) => `(() => { const a = __hh.airNow()['${k}']; return a ? a.g.userData.props.map((p) => +(p.rotation.y + p.rotation.z).toFixed(2)).concat(a.g.userData.tail ? [+a.g.userData.tail.rotation.x.toFixed(2)] : []) : null; })()`;
  for (const k of (process.argv[2] ? process.argv[2].split(',') : ['heli', 'bomber'])) { await ev(w.page, `(__hh.air('${k}'), 1)`); await w.page.waitForTimeout(1500);
    const s1 = await ev(w.page, get(k)); await w.page.waitForTimeout(1000); const s2 = await ev(w.page, get(k));
    console.log(k, 'angles', JSON.stringify(s1), 'one second later', JSON.stringify(s2), JSON.stringify(await ev(w.page, `(() => { const b = __hh.airNow()['${k}']; return b && { warn: b.warn, s: b.s, dead: !!b.dead, vis: b.g.visible }; })()`))); await w.page.screenshot({ path: 'tools/stress/results/airspin-' + k + '.png' }); await w.page.waitForTimeout(18000); }
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
