/* geometry count, called from heapprobe: every live BufferGeometry, its bytes, and whether a mesh in the scene uses it */
module.exports = async (cdp, all) => {
  const gp = (await cdp.send('Runtime.callFunctionOn', { objectId: all, functionDeclaration: `function () { for (const o of this) if (o && o.geometry) { let p = Object.getPrototypeOf(o.geometry); while (p && !Object.prototype.hasOwnProperty.call(p, 'computeBoundingBox')) p = Object.getPrototypeOf(p); return p; } }` })).result.objectId;
  const geos = (await cdp.send('Runtime.queryObjects', { prototypeObjectId: gp, objectGroup: 'q' })).objects.objectId;
  const r = await cdp.send('Runtime.callFunctionOn', { objectId: geos, arguments: [{ objectId: all }], functionDeclaration: `function (objs) { const inScene = new Set(), used = new Set(); const top = (o) => { let p = o; while (p.parent) p = p.parent; return p; };
    for (const o of objs) if (o && o.geometry && Array.isArray(o.children)) { used.add(o.geometry); if (top(o).isScene) inScene.add(o.geometry); }
    let n = 0, bytes = 0, nIn = 0, nUsedOut = 0, nOrphan = 0, bOrphan = 0; const by = {};
    for (const g of this) { if (!g || !g.attributes) continue; n++; let b = 0; for (const k in g.attributes) { const a = g.attributes[k]; if (a && a.array) b += a.array.byteLength; } if (g.index && g.index.array) b += g.index.array.byteLength; bytes += b;
      if (inScene.has(g)) nIn++; else if (used.has(g)) nUsedOut++; else { nOrphan++; bOrphan += b; const k = g.type + ':' + Object.keys(g.attributes).join(',') + ':' + (g.index ? 'i' : '') + ':' + JSON.stringify(g.userData).slice(0, 40); by[k] = (by[k] || [0, 0]); by[k][0]++; by[k][1] += b; } }
    return JSON.stringify({ n, MB: +(bytes / 1048576).toFixed(1), inScene: nIn, usedOutside: nUsedOut, orphan: nOrphan, orphanMB: +(bOrphan / 1048576).toFixed(1), top: Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).slice(0, 8).map(([k, v]) => [k, v[0], +(v[1] / 1048576).toFixed(1)]) }); }`, returnByValue: true });
  return r.result.value || JSON.stringify(r).slice(0, 400); };
