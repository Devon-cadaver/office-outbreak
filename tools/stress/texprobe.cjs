/* one-off: which code makes the textures that are never freed across RESTART LEVEL (software drawing). It catches every
   texture as it is first marked for upload, notes where it was made and whether it was ever disposed, then after a few
   restarts lists the places whose textures are neither in the scene nor disposed.
   Usage: node tools/stress/texprobe.cjs <game> <js expression for any Object3D in the scene> [restarts] */
const { open, ev, gc } = require('./lib.cjs');
const g = process.argv[2] || 'blob', pick = process.argv[3] || '__bl.people[0]', N = +(process.argv[4] || 3);
const click = (id) => `(() => { const b = document.getElementById('${id}'); if (!b) return 'missing'; b.click(); return 'ok'; })()`;
(async () => { const w = await open(g, '', { gpu: false, w: 800, h: 500 }); await w.page.waitForTimeout(9000); const cdp = await w.page.context().newCDPSession(w.page);
  const restart = async () => { await ev(w.page, click('taPause')); await w.page.waitForTimeout(250); await ev(w.page, click('taRestart')); await w.page.waitForTimeout(150); await ev(w.page, click('taRestart')); await w.page.waitForTimeout(4000); };
  const o3 = (await cdp.send('Runtime.evaluate', { expression: `(() => { let p = Object.getPrototypeOf(${pick}); while (p && !Object.prototype.hasOwnProperty.call(p, 'updateMatrixWorld')) p = Object.getPrototypeOf(p); return p; })()` })).result.objectId;
  const all = (await cdp.send('Runtime.queryObjects', { prototypeObjectId: o3, objectGroup: 'q' })).objects.objectId;
  const ok = await cdp.send('Runtime.callFunctionOn', { objectId: all, returnByValue: true, functionDeclaration: `function () { let tp = null; const top = (o) => { let p = o; while (p.parent) p = p.parent; return p; };
    for (const o of this) { if (!o || !o.material) continue; const m = Array.isArray(o.material) ? o.material[0] : o.material; for (const k in m) if (m[k] && m[k].isTexture) { tp = m[k]; break; } if (tp) { window.__scene = top(o); break; } }
    if (!tp) return 'no texture found'; let P = Object.getPrototypeOf(tp); while (P && !Object.prototype.hasOwnProperty.call(P, 'needsUpdate')) P = Object.getPrototypeOf(P);
    const d = Object.getOwnPropertyDescriptor(P, 'needsUpdate'), dis = P.dispose; window.__texReg = new Map();
    Object.defineProperty(P, 'needsUpdate', { configurable: true, get: d.get, set(v) { if (v && !window.__texReg.has(this)) window.__texReg.set(this, (new Error().stack || '').split('\\n').slice(2).filter((l) => l.includes('/src/')).slice(0, 3).map((l) => l.replace(/^.*\\/src\\//, '').replace(/[?]t=[0-9]+/, '').replace(/[)]$/, '')).join(' < ')); d.set.call(this, v); } });
    P.dispose = function () { this.__gone = true; return dis.call(this); }; return 'ok'; }` });
  console.log('hook', ok.result.value); await cdp.send('Runtime.releaseObjectGroup', { objectGroup: 'q' });
  await restart(); await ev(w.page, 'window.__texReg.clear()'); for (let i = 0; i < N; i++) await restart(); await gc(w);
  const out = await ev(w.page, `(() => { const live = new Set(); window.__scene.traverse((o) => { if (o.skeleton && o.skeleton.boneTexture) live.add(o.skeleton.boneTexture); const ms = !o.material ? [] : Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) for (const k in m) if (m[k] && m[k].isTexture) live.add(m[k]); });
    const by = {}; let n = 0; for (const [t, s] of window.__texReg) { if (t.__gone || live.has(t)) continue; n++; const im = t.image || {}; const k = s + ' [' + (t.isDataTexture ? 'data ' : '') + (im.width || '?') + 'x' + (im.height || '?') + ']'; by[k] = (by[k] || 0) + 1; } return { made: window.__texReg.size, kept: n, by: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 12) }; })()`);
  console.log(g, N, 'restarts: textures made', out.made, '| not in the scene and never freed', out.kept); for (const [s, n] of out.by) console.log('  ', n, s || '(made outside src)');
  console.log('errs', w.errs.length, w.errs[0] || ''); await w.browser.close(); })().catch((e) => { console.error(e); process.exit(1); });
