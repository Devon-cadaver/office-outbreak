/* one-off: which three.js objects stay alive after RESTART LEVEL (software drawing). Counts every live Object3D and
   BufferGeometry with the DevTools queryObjects call, then groups the ones that are no longer in the scene.
   Usage: node tools/stress/heapprobe.cjs <game> <js expression for any Object3D in the scene> [restarts] */
const { open, ev, gc } = require('./lib.cjs');
const g = process.argv[2] || 'beam', pick = process.argv[3] || '__bu.people[0]', N = +(process.argv[4] || 2);
const click = (id) => `(() => { const b = document.getElementById('${id}'); if (!b) return 'missing'; b.click(); return 'ok'; })()`;
(async () => { const w = await open(g, '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(9000); const cdp = await w.page.context().newCDPSession(w.page);
  const restart = async () => { await ev(w.page, click('taPause')); await w.page.waitForTimeout(250); await ev(w.page, click('taRestart')); await w.page.waitForTimeout(150); await ev(w.page, click('taRestart')); await w.page.waitForTimeout(4000); };
  const count = async (label) => { await gc(w);
    const proto = async (expr) => (await cdp.send('Runtime.evaluate', { expression: expr })).result.objectId;
    const o3 = await proto(`(() => { let p = Object.getPrototypeOf(${pick}); while (p && !Object.prototype.hasOwnProperty.call(p, 'updateMatrixWorld')) p = Object.getPrototypeOf(p); return p; })()`);
    const all = (await cdp.send('Runtime.queryObjects', { prototypeObjectId: o3, objectGroup: 'q' })).objects.objectId;
    const r = await cdp.send('Runtime.callFunctionOn', { objectId: all, functionDeclaration: `function () { const top = (o) => { let p = o; while (p.parent) p = p.parent; return p; }; const by = {}; let n = 0, out = 0;
      for (const o of this) { if (!Array.isArray(o.children)) continue; n++; const t = top(o); if (t.isScene) continue; if (t !== o) continue; out++; const k = o.type + ':' + (o.name || '') + ':' + (o.children.length) + ':' + Object.keys(o.userData || {}).slice(0, 4).join(','); by[k] = (by[k] || 0) + 1; }
      return JSON.stringify({ n, out, top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 14) }); }`, returnByValue: true });
    console.log('  sweep', JSON.stringify((await cdp.send('Runtime.evaluate', { expression: 'JSON.stringify(window.__sweep)', returnByValue: true })).result.value)); console.log('  geometry', await require('./geoprobe.part.cjs')(cdp, all)); await cdp.send('Runtime.releaseObjectGroup', { objectGroup: 'q' }); if (!r.result.value) { console.log(JSON.stringify(r).slice(0, 600)); throw new Error("query failed"); } const j = JSON.parse(r.result.value); console.log(label, 'Object3D alive', j.n, 'roots outside the scene', j.out); for (const [k, v] of j.top) console.log('   ', v, k); return j; };
  await restart(); await count('after 1 restart'); for (let i = 0; i < N; i++) await restart(); await count('after ' + (N + 1) + ' restarts');
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
